use crate::{
    REPOSITORY,
    diagnostics::{Diagnostics, ReportContext},
    engine::{Matches, Request},
    failure::{Failure, catch_failure},
    storage::{self, Preferences, Theme as AppTheme},
};
#[cfg(not(target_os = "linux"))]
use arboard::Clipboard;
use base64::{Engine, engine::general_purpose::STANDARD};
use serde::Deserialize;
use serde_json::{Value, json};
use std::{fs, io, path::PathBuf, thread};
use tao::{
    event_loop::EventLoopProxy,
    window::{Theme as WindowTheme, Window},
};
use wry::WebView;

#[derive(Deserialize)]
#[serde(tag = "action", content = "data")]
pub(crate) enum Message {
    Ready,
    Reference,
    NewProject,
    AcceptProject,
    Theme(AppTheme),
    Log(String),
    Run(Request),
    Read(String),
    Save(String, String),
    Session(String),
    StoreLibrary(String),
    Copy(String),
    Paste,
    TestErrorDialog,
    Open(Target),
    SaveReport(String),
    CopyReport(String),
    Exit,
    Dismiss,
    #[serde(skip)]
    Finished(Result<Result<Matches, String>, Failure>),
}

#[derive(Deserialize)]
pub(crate) enum Target {
    Website,
    License,
    Help,
    Issues,
    Logs,
    Latest,
}

pub(crate) fn set_theme(window: &Window, name: AppTheme) {
    let theme = if name == AppTheme::Dark {
        WindowTheme::Dark
    } else {
        WindowTheme::Light
    };
    #[cfg(target_os = "linux")]
    {
        use gtk::prelude::*;
        use tao::platform::unix::WindowExtUnix;

        let context = window.gtk_window().style_context();
        if theme == WindowTheme::Dark {
            context.add_class("stingray-dark");
        } else {
            context.remove_class("stingray-dark");
        }
    }
    window.set_theme(Some(theme));
}

#[derive(Debug, PartialEq)]
pub(crate) enum Outcome {
    Continue,
    Exit,
    Reference(AppTheme),
    ThemeChanged(AppTheme),
}

impl Outcome {
    fn exit_if(close: bool) -> Self {
        if close { Self::Exit } else { Self::Continue }
    }
}

pub(crate) trait Platform {
    fn send(&mut self, data: Value) -> bool;
    fn copy(&mut self, text: &str) -> bool;
    fn clipboard_text(&mut self) -> Option<String>;
    fn report_path(&self) -> Option<PathBuf>;
    fn choose_path(&self, kind: &str, save: bool) -> Option<PathBuf> {
        if save {
            file_dialog(kind).save_file()
        } else {
            file_dialog(kind).pick_file()
        }
    }
    fn open(&mut self, path: &std::path::Path) -> io::Result<()>;
    fn post_message(&mut self) -> impl FnOnce(Message) + Send + 'static;
}

pub(crate) struct Native {
    pub view: WebView,
    pub window: Window,
    pub proxy: EventLoopProxy<Message>,
    #[cfg(not(target_os = "linux"))]
    pub clipboard: Option<Clipboard>,
}

impl Platform for Native {
    fn send(&mut self, data: Value) -> bool {
        self.view
            .evaluate_script(&format!("receive({data})"))
            .is_ok()
    }

    fn copy(&mut self, text: &str) -> bool {
        #[cfg(target_os = "linux")]
        {
            gtk::gdk::Display::default()
                .and_then(|display| gtk::Clipboard::default(&display))
                .is_some_and(|clipboard| {
                    clipboard.set_text(text);
                    true
                })
        }
        #[cfg(not(target_os = "linux"))]
        {
            if self.clipboard.is_none() {
                self.clipboard = Clipboard::new().ok();
            }
            self.clipboard
                .as_mut()
                .is_some_and(|clipboard| clipboard.set_text(text).is_ok())
        }
    }

    fn clipboard_text(&mut self) -> Option<String> {
        #[cfg(target_os = "linux")]
        {
            gtk::Clipboard::default(&gtk::gdk::Display::default()?)?
                .wait_for_text()
                .map(|text| text.to_string())
        }
        #[cfg(not(target_os = "linux"))]
        {
            if self.clipboard.is_none() {
                self.clipboard = Clipboard::new().ok();
            }
            self.clipboard.as_mut()?.get_text().ok()
        }
    }

    fn report_path(&self) -> Option<PathBuf> {
        rfd::FileDialog::new()
            .set_title("Save Error Report")
            .set_file_name("Stingray-Error.md")
            .add_filter("Markdown", &["md"])
            .save_file()
    }

    fn open(&mut self, path: &std::path::Path) -> io::Result<()> {
        open::that(path)
    }

    fn post_message(&mut self) -> impl FnOnce(Message) + Send + 'static {
        let proxy = self.proxy.clone();
        move |message| {
            // The window may have closed during evaluation.
            let _ = proxy.send_event(message);
        }
    }
}

pub(crate) struct Desktop<P> {
    pub platform: P,
    settings_path: Option<PathBuf>,
    log: Diagnostics,
    preferences: Preferences,
    project_path: Option<PathBuf>,
    candidate: Option<PathBuf>,
    closing: bool,
    busy: bool,
}

impl<P: Platform> Desktop<P> {
    pub fn new(platform: P, settings_path: Option<PathBuf>, log: Diagnostics) -> Self {
        Self {
            platform,
            settings_path,
            log,
            preferences: Preferences::default(),
            project_path: None,
            candidate: None,
            closing: false,
            busy: false,
        }
    }

    fn send(&mut self, data: Value) {
        if !self.platform.send(data) {
            self.log.record("Updating window failed");
        }
    }

    pub fn failure(&mut self, operation: &'static str, error: Failure) {
        let report = self
            .log
            .report(operation, &error, ReportContext::Desktop(&self.preferences));
        self.send(json!({"report":report,"operation":operation}));
    }

    fn path(&self) -> io::Result<&std::path::Path> {
        self.settings_path
            .as_deref()
            .ok_or(io::ErrorKind::NotFound.into())
    }

    fn ready(&mut self) {
        self.log.record("Loading preferences");
        let result = self.path().and_then(Preferences::load);
        let error = result
            .as_ref()
            .err()
            .map(|e| Failure::new(e.kind().to_string()));
        self.preferences = result.unwrap_or_default();
        let session = self
            .path()
            .ok()
            .and_then(|path| fs::read_to_string(path.with_file_name("session.json")).ok());
        let library = self
            .path()
            .and_then(|path| fs::read_to_string(path.with_file_name("library.json")));
        match library {
            Ok(data) => self.send(json!({"session":session,"library":data})),
            Err(e) if e.kind() == io::ErrorKind::NotFound => {
                self.send(json!({"session":session,"library":null}));
            }
            Err(e) => {
                self.send(json!({"session":session}));
                self.failure("Loading library", Failure::new(e.kind().to_string()));
            }
        }
        self.send(json!({"preferences":self.preferences,"version":env!("CARGO_PKG_VERSION")}));
        if let Some(error) = error {
            self.send(json!({"status":"Could not load saved settings. Using defaults."}));
            self.failure("Loading preferences", error);
        }
        self.log.record("Main window opened");
    }

    pub fn close(&mut self) -> bool {
        if self.closing {
            return true;
        }
        self.send(json!({"closing":true}));
        false
    }

    fn store_library(&mut self, data: &str) {
        let save = || -> io::Result<()> {
            let path = self.path()?.with_file_name("library.json");
            fs::create_dir_all(path.parent().ok_or(io::ErrorKind::InvalidInput)?)?;
            storage::write_file(&path, data.as_bytes())
        };
        if let Err(error) = save() {
            self.failure("Saving library", Failure::new(error.kind().to_string()));
        }
    }

    fn save_session(&mut self, session: String) -> bool {
        self.log.record("Saving preferences");
        let save = || -> io::Result<()> {
            let path = self.path()?;
            self.preferences.save(path)?;
            storage::write_file(&path.with_file_name("session.json"), session.as_bytes())
        };
        if let Err(error) = save() {
            self.closing = true;
            self.failure("Saving preferences", Failure::new(error.kind().to_string()));
            return false;
        }
        self.log.record("Main window closed");
        true
    }

    pub fn handle(&mut self, message: Message) -> Outcome {
        use Message::*;
        let update_theme = matches!(message, Ready | Theme(_));
        match message {
            Ready => self.ready(),
            Reference => return Outcome::Reference(self.preferences.theme),
            NewProject => self.project_path = None,
            AcceptProject => self.project_path = self.candidate.take(),
            Exit => return Outcome::exit_if(self.close()),
            Dismiss => return Outcome::exit_if(self.closing),
            Theme(theme) => {
                self.log.record("Theme changed");
                self.preferences.theme = theme;
            }
            StoreLibrary(data) => self.store_library(&data),
            Session(data) => return Outcome::exit_if(self.save_session(data)),
            Log(label) => self.log.record(
                &label
                    .chars()
                    .filter(|c| !c.is_control())
                    .take(80)
                    .collect::<String>(),
            ),
            Run(request) => self.run(request),
            Finished(result) => self.finish(result),
            Read(kind) => self.read(&kind),
            Save(kind, text) => self.save(&kind, &text),
            Copy(text) => self.copy(&text, false),
            Paste => match self.platform.clipboard_text() {
                Some(text) => self.send(json!({"paste": text})),
                None => self.send(json!({"status": "No clipboard text available."})),
            },
            CopyReport(text) => self.copy(&text, true),
            SaveReport(report) => self.save_report(&report),
            TestErrorDialog => {
                if self.log.under_rust_rover() {
                    let error = test_error();
                    self.failure("Test Error Dialog", error);
                }
            }
            Open(target) => self.open(target),
        }
        if update_theme {
            Outcome::ThemeChanged(self.preferences.theme)
        } else {
            Outcome::Continue
        }
    }

    fn run(&mut self, request: Request) {
        if self.busy {
            return;
        }
        self.busy = true;
        self.log.record(&format!("Evaluate {:?}", request.language));
        let post = self.platform.post_message();
        if let Err(error) = thread::Builder::new().spawn(move || {
            post(Message::Finished(catch_failure("Matching failed", || {
                request.run()
            })));
        }) {
            self.finish(Err(Failure::new(error.kind().to_string())));
        }
    }
    fn finish(&mut self, result: Result<Result<Matches, String>, Failure>) {
        self.busy = false;
        match result {
            Ok(Ok(matches)) => self.send(json!({"matches":matches})),
            Ok(Err(error)) => {
                self.log.record("Evaluation failed");
                self.send(json!({"invalid":error}));
            }
            Err(error) => self.failure("Matching", error),
        }
    }
    fn read(&mut self, kind: &str) {
        self.log.record("Read file");
        if let Some(path) = self.platform.choose_path(kind, false) {
            if kind == "Project" {
                self.candidate = Some(path.clone());
            }
            match fs::read_to_string(path) {
                Ok(data) => self.send(json!({"file":kind,"data":data})),
                Err(e) => self.failure("Reading file", Failure::new(e.kind().to_string())),
            }
        }
    }
    fn save(&mut self, kind: &str, text: &str) {
        self.log.record("Save file");
        let current = self.project_path.clone().filter(|_| kind == "Project");
        let Some(path) = current.or_else(|| self.platform.choose_path(kind, true)) else {
            return;
        };
        if let Err(e) = save_content(&path, kind, text) {
            self.failure("Saving file", Failure::new(e.kind().to_string()));
            return;
        }
        if matches!(kind, "Project" | "Project As") {
            self.project_path = Some(path);
        }
        self.send(json!({"status":"File saved."}));
    }
    fn copy(&mut self, text: &str, report: bool) {
        self.log.record("Copy to clipboard");
        let message = if self.platform.copy(text) {
            "Copied."
        } else {
            "Clipboard unavailable."
        };
        if report {
            self.send(json!({"notice":message}));
        } else {
            self.send(json!({"status":message}));
        }
    }

    fn save_report(&mut self, report: &str) {
        if let Some(path) = self.platform.report_path() {
            if fs::write(path, report).is_ok() {
                self.send(json!({"notice":"Report saved."}));
            } else {
                self.log.record("Saving error report failed");
                self.send(json!({"notice":"Save Error Report failed."}));
            }
        }
    }

    fn open(&mut self, target: Target) {
        self.log.record("Opening external link or logs");
        let path = match target {
            Target::Website => Some(PathBuf::from(REPOSITORY)),
            Target::Help => Some(PathBuf::from(env!("CARGO_PKG_HOMEPAGE"))),
            Target::License => Some(format!("{REPOSITORY}/blob/main/LICENSE").into()),
            Target::Issues => Some(format!("{REPOSITORY}/issues/new/choose").into()),
            Target::Logs => storage::log_dir(),
            Target::Latest => self.log.current_log().map(PathBuf::from),
        };
        let result = path
            .ok_or(io::ErrorKind::NotFound.into())
            .and_then(|path| self.platform.open(&path));
        if let Err(error) = result {
            self.failure(
                "Opening external link or logs",
                Failure::new(error.kind().to_string()),
            );
        }
    }
}

#[inline(never)]
fn test_error() -> Failure {
    catch_failure("This is a test", || panic!("This is a test")).unwrap_err()
}

fn save_content(path: &std::path::Path, kind: &str, text: &str) -> io::Result<()> {
    if matches!(kind, "PNG" | "PDF") {
        let data = STANDARD
            .decode(text)
            .map_err(|_| io::ErrorKind::InvalidData)?;
        storage::write_file(path, &data)
    } else {
        storage::write_file(path, text.as_bytes())
    }
}

fn file_dialog(kind: &str) -> rfd::FileDialog {
    let (filter, ext, name) = file_defaults(kind);
    rfd::FileDialog::new()
        .add_filter(filter, &[ext])
        .set_file_name(format!("{name}.{ext}"))
}

fn file_defaults(kind: &str) -> (&str, &str, &str) {
    if let Some(ext) = match kind {
        "Markdown" => Some("md"),
        "PNG" => Some("png"),
        "PDF" => Some("pdf"),
        _ => None,
    } {
        return (kind, ext, "Railroad Diagram");
    }
    let ext = if matches!(kind, "CSV" | "TSV" | "XML") {
        kind
    } else if matches!(kind, "Sample" | "Results" | "Code") {
        "txt"
    } else {
        "json"
    };
    (ext, ext, kind)
}

#[cfg(test)]
mod tests;
