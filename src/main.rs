#![cfg_attr(all(windows, not(test)), windows_subsystem = "windows")]

mod desktop;
mod diagnostics;
mod engine;
mod failure;
#[cfg(target_os = "linux")]
mod linux_identity;
mod storage;
#[cfg(all(test, any(windows, target_os = "linux")))]
mod tests;
use desktop::{Desktop, Message, Outcome};
use diagnostics::{Diagnostics, ReportContext};
use failure::Failure;
use rfd::MessageDialog;
use tao::{
    dpi::{LogicalSize, PhysicalPosition},
    event::{Event, WindowEvent},
    event_loop::{ControlFlow, EventLoop, EventLoopProxy, EventLoopWindowTarget},
    window::{Icon, Window, WindowBuilder},
};
use wry::{WebView, WebViewBuilder};

const NAME: &str = "Stingray Regex Editor";
const REPOSITORY: &str = env!("CARGO_PKG_REPOSITORY");

fn main() {
    if std::env::args().nth(1).as_deref() == Some("--evaluate") {
        let result = serde_json::from_reader::<_, engine::Request>(std::io::stdin())
            .map_err(|e| e.to_string())
            .and_then(|request| request.run());
        println!("{}", serde_json::json!(result));
        return;
    }
    let mut args = std::env::args().skip(1);
    if args.next().as_deref() == Some("--engine") {
        if let Err(error) = engine::worker(&args.next().unwrap_or_default()) {
            println!("{}", serde_json::json!(error));
        }
        return;
    }
    let mut diagnostics = Diagnostics::new();
    diagnostics.record("Starting application");
    if let Err(report) = run(diagnostics) {
        MessageDialog::new()
            .set_title(NAME)
            .set_description(report)
            .set_level(rfd::MessageLevel::Error)
            .show();
        std::process::exit(1);
    }
}

fn window_icon() -> Result<Icon, Failure> {
    let image = image::load_from_memory(include_bytes!("../assets/Icon.png"))
        .map_err(|_| Failure::new("Could not decode the window icon."))?
        .into_rgba8();
    let (width, height) = image.dimensions();
    Icon::from_rgba(image.into_raw(), width, height)
        .map_err(|_| Failure::new("Could not create the window icon."))
}

fn window(events: &EventLoop<Message>) -> Result<Window, Failure> {
    let window = WindowBuilder::new()
        .with_title(NAME)
        .with_window_icon(Some(window_icon()?))
        .with_inner_size(LogicalSize::new(1240, 830))
        .with_min_inner_size(LogicalSize::new(910, 620))
        .with_visible(false)
        .build(events)
        .map_err(|_| Failure::new("Could not create the desktop window."))?;
    #[cfg(target_os = "linux")]
    {
        use gtk::prelude::*;
        use tao::platform::unix::WindowExtUnix;

        if let Some(icon) = window.gtk_window().icon() {
            gtk::Window::set_default_icon(&icon);
        }

        if let Some(screen) = WidgetExt::screen(window.gtk_window()) {
            let provider = gtk::CssProvider::new();
            provider
                .load_from_data(include_bytes!("../ui/gtk.css"))
                .map_err(|_| Failure::new("Could not load dropdown styles."))?;
            gtk::StyleContext::add_provider_for_screen(
                &screen,
                &provider,
                gtk::STYLE_PROVIDER_PRIORITY_APPLICATION,
            );
        }
    }
    if let Some(monitor) = window.current_monitor() {
        let origin = monitor.position();
        let screen = monitor.size();
        let size = window.outer_size();
        window.set_outer_position(PhysicalPosition::new(
            origin.x + (screen.width.saturating_sub(size.width) / 2) as i32,
            origin.y + (screen.height.saturating_sub(size.height) / 2) as i32,
        ));
    }
    Ok(window)
}

fn application_html(rust_rover: bool) -> String {
    use base64::{Engine, engine::general_purpose::STANDARD};

    let test_menu = if rust_rover {
        r#"<button id="testError" data-action="TestErrorDialog">Test Error Dialog</button>"#
    } else {
        ""
    };
    include_str!("../ui/index.html")
        .replace("<!--RUSTROVER-->", test_menu)
        .replace("/*CSS*/", include_str!("../ui/theme.css"))
        .replace(
            "/*JS*/",
            concat!(
                include_str!("../ui/model.js"),
                "\n",
                include_str!("../ui/builder.js"),
                "\n",
                include_str!("../ui/railroad.js"),
                "\n",
                include_str!("../ui/converter.js"),
                "\n",
                include_str!("../ui/debugger.js"),
                "\n",
                include_str!("../ui/app.js")
            ),
        )
        .replace("/*EXAMPLES*/", &examples())
        .replace(
            "/*LIBRARY*/[]",
            &include_str!("../assets/CommonRegexVersion3.json").replace('<', "\\u003c"),
        )
        .replace(
            "{{COMMANDS}}",
            &STANDARD.encode(include_bytes!("../assets/Commands.png")),
        )
        .replace(
            "{{LOGO}}",
            &STANDARD.encode(include_bytes!("../assets/Icon.png")),
        )
}

fn webview(
    window: &Window,
    proxy: Option<EventLoopProxy<Message>>,
    html: String,
) -> wry::Result<WebView> {
    // Only the initial embedded document may navigate the WebView.
    let initial_navigation = std::cell::Cell::new(true);
    let mut context = wry::WebContext::new(storage::webview_dir());
    let builder = WebViewBuilder::new_with_web_context(&mut context)
        .with_html(html)
        .with_incognito(true)
        .with_devtools(false)
        .with_navigation_handler(move |_| initial_navigation.replace(false))
        .with_new_window_req_handler(|_, _| wry::NewWindowResponse::Deny)
        .with_drag_drop_handler(|_| true);
    let builder = if let Some(proxy) = proxy {
        // Keep Mermaid outside the size-limited WebView2 HTML document.
        builder
            .with_initialization_script(concat!(
                // Some WebViews scope initialization scripts to a function. Share
                // the bundle's export object with its globalThis lookup.
                "window.loadMermaid = () => { if (window.mermaid) return;\n",
                "var __esbuild_esm_mermaid_nm = globalThis.__esbuild_esm_mermaid_nm = {};\n",
                include_str!("../ui/vendor/mermaid.min.js"),
                "\n};"
            ))
            .with_ipc_handler(move |request| {
                if let Ok(message) = serde_json::from_str(request.body()) {
                    // A closed event loop no longer has a window to update.
                    let _ = proxy.send_event(message);
                }
            })
    } else {
        builder
    };
    #[cfg(windows)]
    let builder = {
        use wry::WebViewBuilderExtWindows;
        builder.with_browser_accelerator_keys(false)
    };
    #[cfg(target_os = "linux")]
    {
        use tao::platform::unix::WindowExtUnix;
        use wry::WebViewBuilderExtUnix;
        builder.build_gtk(
            window
                .default_vbox()
                .expect("Tao creates a default GTK container"),
        )
    }
    #[cfg(not(target_os = "linux"))]
    builder.build(window)
}

fn startup_report(diagnostics: &mut Diagnostics, error: Failure) -> String {
    let report = diagnostics.report("Starting application", &error, ReportContext::FatalStartup);
    format!(
        "{}\nThe application needs to close.\n\n{report}",
        error.message
    )
}

fn create_desktop(
    events: &EventLoop<Message>,
    mut diagnostics: Diagnostics,
) -> Result<Desktop<desktop::Native>, String> {
    let rust_rover = diagnostics.under_rust_rover();
    let mut failure = |error| startup_report(&mut diagnostics, error);
    let window = window(events).map_err(&mut failure)?;
    let view = webview(
        &window,
        Some(events.create_proxy()),
        application_html(rust_rover),
    )
    .map_err(|_| failure(Failure::new("Could not start the system WebView.")))?;
    window.set_visible(true);
    let platform = desktop::Native {
        view,
        window,
        proxy: events.create_proxy(),
        #[cfg(not(target_os = "linux"))]
        clipboard: None,
    };
    Ok(Desktop::new(
        platform,
        storage::settings_path(),
        diagnostics,
    ))
}

struct Reference {
    view: WebView,
    window: Window,
}

impl Reference {
    fn show(
        slot: &mut Option<Self>,
        events: &EventLoopWindowTarget<Message>,
        theme: storage::Theme,
    ) -> Result<(), Failure> {
        if let Some(reference) = slot {
            if reference.window.is_minimized() {
                reference.window.set_minimized(false);
            }
            reference.window.set_focus();
            return Ok(());
        }
        let window = WindowBuilder::new()
            .with_title("Regular Expression Quick Reference")
            .with_window_icon(Some(window_icon()?))
            .with_inner_size(LogicalSize::new(1100, 790))
            .with_min_inner_size(LogicalSize::new(380, 300))
            .with_resizable(true)
            .with_visible(false)
            .build(events)
            .map_err(|_| Failure::new("Could not open the reference window."))?;
        desktop::set_theme(&window, theme);
        let html = include_str!("../assets/Reference.html")
            .replace("/*CSS*/", include_str!("../ui/theme.css"))
            .replace(
                "class=\"blue\"",
                &format!("class=\"{}\"", theme.name().to_lowercase()),
            );
        let view = webview(&window, None, html)
            .map_err(|_| Failure::new("Could not display the quick reference."))?;
        window.set_visible(true);
        *slot = Some(Self { view, window });
        Ok(())
    }

    fn set_theme(&self, theme: storage::Theme) -> Result<(), Failure> {
        desktop::set_theme(&self.window, theme);
        self.view
            .evaluate_script(&format!(
                "document.documentElement.className = '{}'",
                theme.name().to_lowercase()
            ))
            .map_err(|_| Failure::new("Could not update the reference theme."))
    }
}

fn dispatch(
    desktop: &mut Desktop<desktop::Native>,
    reference: &mut Option<Reference>,
    events: &EventLoopWindowTarget<Message>,
    event: Event<Message>,
    flow: &mut ControlFlow,
) {
    *flow = ControlFlow::Wait;
    let outcome = match event {
        Event::WindowEvent {
            window_id,
            event: WindowEvent::CloseRequested,
            ..
        } if window_id == desktop.platform.window.id() => desktop.handle(Message::Exit),
        Event::WindowEvent {
            window_id,
            event: WindowEvent::CloseRequested,
            ..
        } => {
            if reference
                .as_ref()
                .is_some_and(|r| r.window.id() == window_id)
            {
                *reference = None;
            }
            return;
        }
        Event::UserEvent(message) => desktop.handle(message),
        Event::LoopDestroyed => {
            *reference = None;
            desktop.platform.window.set_visible(false);
            return;
        }
        _ => return,
    };
    match outcome {
        Outcome::Exit => *flow = ControlFlow::Exit,
        Outcome::Continue => (),
        Outcome::Reference(theme) => {
            if let Err(error) = Reference::show(reference, events, theme) {
                desktop.failure("Opening quick reference", error);
            }
        }
        Outcome::ThemeChanged(theme) => {
            desktop::set_theme(&desktop.platform.window, theme);
            if let Some(reference) = reference
                && let Err(error) = reference.set_theme(theme)
            {
                desktop.failure("Updating quick reference", error);
            }
        }
    }
}

fn run(diagnostics: Diagnostics) -> Result<(), String> {
    #[cfg(target_os = "linux")]
    let diagnostics = {
        let mut diagnostics = diagnostics;
        if linux_identity::prepare().is_err() {
            diagnostics.record("Could not register Linux desktop icon");
        }
        diagnostics
    };
    let events = {
        let mut builder = tao::event_loop::EventLoopBuilder::with_user_event();
        #[cfg(target_os = "linux")]
        {
            use tao::platform::unix::EventLoopBuilderExtUnix;
            let app_id = linux_identity::application_id();
            gtk::glib::set_prgname(Some(app_id));
            builder.with_app_id(app_id);
        }
        builder.build()
    };
    let mut desktop = create_desktop(&events, diagnostics)?;
    let mut reference = None;
    events
        .run(move |event, target, flow| dispatch(&mut desktop, &mut reference, target, event, flow))
}

fn examples() -> String {
    let files = [
        include_str!("../examples/Sample.json"),
        include_str!("../examples/Tutorial.json"),
        include_str!("../examples/DateValidationExample.json"),
        include_str!("../examples/SplitExample.json"),
        include_str!("../examples/XML-Parser.json"),
    ];
    files.join(",").replace('<', "\\u003c")
}
