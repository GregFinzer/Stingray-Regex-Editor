use super::*;
impl Diagnostics {
    pub(crate) fn isolated(path: &Path) -> Self {
        Self {
            directory: Some(path.into()),
            rust_rover: false,
            ..Self::new()
        }
    }
}
#[test]
fn keeps_five_calendar_days_and_unrelated_files() {
    let dir = tempfile::tempdir().unwrap();
    let day = |n| {
        dir.path().join(format!(
            "regex-{}.log",
            (Utc::now() - chrono::Duration::days(n)).format("%Y%m%d")
        ))
    };
    for i in 1..8 {
        fs::write(day(i), "").unwrap();
    }
    fs::write(dir.path().join("other.log"), "").unwrap();
    let mut log = Diagnostics::isolated(dir.path());
    for _ in 0..205 {
        log.record("Run Match");
    }
    assert_eq!(log.events.len(), 200);
    assert!(day(4).exists());
    assert!(!day(5).exists());
    assert!(dir.path().join("other.log").exists());
    assert_eq!(dir.path().read_dir().unwrap().count(), 6);
    assert!(
        fs::read_to_string(log.current_log().unwrap())
            .unwrap()
            .contains("Run Match")
    );
}
#[test]
fn reports_startup_context() {
    assert!(is_rust_rover("RustRover64.exe"));
    assert_eq!(session_value("/private/path"), UNKNOWN);
    let dir = tempfile::tempdir().unwrap();
    let mut log = Diagnostics::isolated(dir.path());
    let text = crate::startup_report(&mut log, Failure::new("Startup failed"));
    assert!(text.contains("Startup failed"));
    assert!(text.contains("Fatal Error: true"));
}

#[test]
fn ide_reports_preserve_theme() {
    let dir = tempfile::tempdir().unwrap();
    let mut log = Diagnostics::isolated(dir.path());
    log.rust_rover = true;
    let settings = Preferences {
        theme: crate::storage::Theme::Dark,
    };
    let report = log.report(
        "Test",
        &Failure::new("example"),
        ReportContext::Desktop(&settings),
    );
    assert!(report.contains("Theme: Dark"));
    assert!(crate::application_html(true).contains("Test Error Dialog"));
}
