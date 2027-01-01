use super::*;
#[cfg(target_os = "linux")]
use tao::platform::unix::EventLoopBuilderExtUnix;
#[cfg(windows)]
use tao::platform::windows::EventLoopBuilderExtWindows;

#[test]
#[ignore = "requires a desktop display and an isolated event loop"]
fn quick_reference_lifecycle() {
    let events = tao::event_loop::EventLoopBuilder::with_user_event()
        .with_any_thread(true)
        .build();
    let dir = tempfile::tempdir().unwrap();
    let mut desktop = create_desktop(&events, Diagnostics::isolated(dir.path())).unwrap();
    let mut reference = None;
    let mut flow = ControlFlow::Wait;
    let mut send = |event| {
        dispatch(&mut desktop, &mut reference, &events, event, &mut flow);
        reference.as_ref().map(|r| r.window.id())
    };
    let id = send(Event::UserEvent(Message::Reference)).unwrap();
    assert_eq!(send(Event::UserEvent(Message::Reference)), Some(id));
    for theme in [storage::Theme::Dark, storage::Theme::Silver] {
        assert_eq!(send(Event::UserEvent(Message::Theme(theme))), Some(id));
    }
    assert_eq!(send(Event::LoopDestroyed), None);
    assert_eq!(flow, ControlFlow::Wait);
}
