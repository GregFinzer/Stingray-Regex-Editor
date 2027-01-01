use super::*;
use crate::engine::Language;
use std::path::Path;

#[derive(Default)]
struct Mock {
    messages: Vec<Value>,
    report: Option<PathBuf>,
    clipboard: String,
    fail: bool,
}
impl Platform for Mock {
    fn send(&mut self, data: Value) -> bool {
        self.messages.push(data);
        !self.fail
    }
    fn copy(&mut self, text: &str) -> bool {
        self.clipboard = text.into();
        !self.fail
    }
    fn clipboard_text(&mut self) -> Option<String> {
        (!self.fail).then(|| self.clipboard.clone())
    }
    fn choose_path(&self, _: &str, _: bool) -> Option<PathBuf> {
        self.report.clone()
    }
    fn report_path(&self) -> Option<PathBuf> {
        self.report.clone()
    }
    fn open(&mut self, _: &Path) -> io::Result<()> {
        if self.fail {
            Err(io::ErrorKind::NotFound.into())
        } else {
            Ok(())
        }
    }
    fn post_message(&mut self) -> impl FnOnce(Message) + Send + 'static {
        |_| {}
    }
}
fn desktop(path: &Path) -> Desktop<Mock> {
    Desktop::new(
        Mock {
            report: Some(path.join("report.md")),
            ..Default::default()
        },
        Some(path.join("settings.json")),
        Diagnostics::isolated(path),
    )
}
#[test]
fn preferences_and_session_round_trip() {
    use Message::*;
    let dir = tempfile::tempdir().unwrap();
    let mut app = desktop(dir.path());
    app.handle(Ready);
    assert_eq!(app.platform.messages[0]["library"], Value::Null);
    app.handle(StoreLibrary("[]".into()));
    assert_eq!(
        fs::read_to_string(dir.path().join("library.json")).unwrap(),
        "[]"
    );
    app.handle(Theme(AppTheme::Dark));
    app.handle(Log("Theme changed".into()));
    assert_eq!(app.handle(Exit), Outcome::Continue);
    assert_eq!(app.handle(Session("project".into())), Outcome::Exit);
    let mut next = desktop(dir.path());
    assert_eq!(next.handle(Ready), Outcome::ThemeChanged(AppTheme::Dark));
    assert_eq!(next.handle(Reference), Outcome::Reference(AppTheme::Dark));
    assert_eq!(next.preferences.theme, AppTheme::Dark);
    assert_eq!(next.platform.messages[0]["session"], "project");
    assert_eq!(next.platform.messages[0]["library"], "[]");
    assert_eq!(AppTheme::Silver.name(), "Silver");
    assert!(storage::webview_dir().is_some());
    assert!(storage::settings_path().is_some());
}
#[test]
fn failed_settings_report_and_dismiss() {
    let dir = tempfile::tempdir().unwrap();
    let mut app = desktop(dir.path());
    app.settings_path = None;
    app.ready();
    assert!(app.platform.messages.last().unwrap()["report"].is_string());
    assert!(!app.save_session("".into()));
    assert!(app.close());
    assert_eq!(app.handle(Message::Dismiss), Outcome::Exit);
}
#[test]
fn clipboard_reports_and_targets() {
    use Message::*;
    let dir = tempfile::tempdir().unwrap();
    let mut app = desktop(dir.path());
    app.handle(Copy("results".into()));
    assert_eq!(app.platform.clipboard, "results");
    app.handle(Paste);
    assert_eq!(app.platform.messages.last().unwrap()["paste"], "results");
    app.handle(CopyReport("report".into()));
    app.handle(SaveReport("report".into()));
    assert_eq!(
        fs::read_to_string(dir.path().join("report.md")).unwrap(),
        "report"
    );
    for target in [
        Target::Website,
        Target::Help,
        Target::Issues,
        Target::License,
        Target::Latest,
        Target::Logs,
    ] {
        app.handle(Open(target));
    }
    app.platform.fail = true;
    app.handle(Paste);
    assert_eq!(
        app.platform.messages.last().unwrap()["status"],
        "No clipboard text available."
    );
    app.platform.report = Some(dir.path().into());
    app.handle(SaveReport("".into()));
    app.handle(Copy("".into()));
    app.handle(Open(Target::Help));
    assert!(app.platform.messages.last().unwrap()["report"].is_string());
}
#[test]
fn evaluation_and_error_handling() {
    let dir = tempfile::tempdir().unwrap();
    let mut app = desktop(dir.path());
    app.handle(Message::Run(Request {
        language: Language::Python,
        pattern: "".into(),
        sample: "".into(),
        flags: "".into(),
        lines: false,
        first_only: false,
    }));
    assert!(app.busy);
    app.handle(Message::Finished(Ok(Err("invalid".into()))));
    assert_eq!(app.platform.messages.last().unwrap()["invalid"], "invalid");
    app.finish(Ok(Ok(Matches {
        names: vec![],
        rows: vec![],
    })));
    app.finish(Err(test_error()));
    assert!(!app.busy);
    app.handle(Message::TestErrorDialog);
    assert!(app.platform.messages.last().unwrap()["report"].is_string());
}

#[test]
fn file_dialog_defaults_match_export_formats() {
    for (kind, ext) in [("Markdown", "md"), ("PNG", "png"), ("PDF", "pdf")] {
        assert_eq!(file_defaults(kind), (kind, ext, "Railroad Diagram"));
    }
    for (kind, ext) in [("CSV", "CSV"), ("Sample", "txt"), ("Project", "json")] {
        assert_eq!(file_defaults(kind), (ext, ext, kind));
        let _dialog = file_dialog(kind);
    }
}

#[test]
fn unavailable_storage_reports_library_save_failure() {
    let dir = tempfile::tempdir().unwrap();
    let mut app = desktop(dir.path());
    app.settings_path = None;
    app.handle(Message::StoreLibrary("[]".into()));
    assert_eq!(
        app.platform.messages.last().unwrap()["operation"],
        "Saving library"
    );
    assert_eq!(app.handle(Message::Dismiss), Outcome::Continue);
}

#[test]
fn file_commands_preserve_contents_and_report_io_errors() {
    let dir = tempfile::tempdir().unwrap();
    let mut app = desktop(dir.path());
    let content = include_str!("../../examples/Sample.json");
    app.handle(Message::Save("Project".into(), content.into()));
    app.handle(Message::Read("Project".into()));
    assert_eq!(app.platform.messages.last().unwrap()["data"], content);
    app.platform.report = Some(dir.path().to_owned());
    app.save("Sample", "fail");
    assert_eq!(
        app.platform.messages.last().unwrap()["operation"],
        "Saving file"
    );
    app.read("Sample");
    assert_eq!(
        app.platform.messages.last().unwrap()["operation"],
        "Reading file"
    );
}

#[test]
fn diagram_saves_preserve_binary_and_markdown_contents() {
    let dir = tempfile::tempdir().unwrap();
    let mut app = desktop(dir.path());
    let path = dir.path().join("report.md");
    let markdown = "~~~mermaid\nflowchart LR\n~~~";
    app.save("Markdown", markdown);
    assert_eq!(fs::read_to_string(&path).unwrap(), markdown);
    for kind in ["PNG", "PDF"] {
        let bytes = [0, 255, 128, 10];
        app.save(kind, &STANDARD.encode(bytes));
        assert_eq!(fs::read(&path).unwrap(), bytes);
        app.save(kind, "invalid!");
        assert_eq!(fs::read(&path).unwrap(), bytes);
    }
}

#[test]
fn save_reuses_only_an_accepted_project_path() {
    let dir = tempfile::tempdir().unwrap();
    let mut app = desktop(dir.path());
    app.handle(Message::Save("Project As".into(), "first".into()));
    app.handle(Message::NewProject);
    assert!(app.project_path.is_none());
    app.platform.report = None;
    app.save("Project", "cancelled");
    let path = dir.path().join("report.md");
    assert_eq!(fs::read_to_string(&path).unwrap(), "first");
    app.platform.report = Some(path);
    app.read("Project");
    assert!(app.project_path.is_none());
    app.handle(Message::AcceptProject);
    app.platform.report = None;
    app.save("Project", "second");
    assert_eq!(
        fs::read_to_string(app.project_path.unwrap()).unwrap(),
        "second"
    );
}
