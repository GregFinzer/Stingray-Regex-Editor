use super::*;
#[test]
fn registration_preserves_custom_launchers() -> io::Result<()> {
    let dir = tempfile::tempdir()?;
    let path = dir.path();
    assert!(!application_id().is_empty());
    register(path, Path::new("/tmp/a b%"))?;
    register(path, Path::new("/tmp/a b%"))?;
    let entry = path
        .join("applications")
        .join(format!("{NATIVE_ID}.desktop"));
    assert!(fs::read_to_string(&entry)?.contains("a b%%"));
    fs::write(&entry, "custom")?;
    register(path, path)?;
    assert_eq!(fs::read_to_string(entry)?, "custom");
    assert!(desktop_entry(Path::new("bad\npath"), path).is_err());
    Ok(())
}
