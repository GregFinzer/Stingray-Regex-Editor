//! Only the fixed adapter receives the pattern and subject over standard input.
use super::{Language, Outcome};
use std::{
    fs,
    io::{Read, Write},
    path::Path,
    process::{Command, Stdio},
    thread,
    time::{Duration, Instant},
};

const GO: &[u8] = include_bytes!(concat!(env!("OUT_DIR"), "/match-go.exe"));
const TIMEOUT: Duration = Duration::from_secs(5);
const OUTPUT_LIMIT: u64 = 32 << 20;

fn adapter(language: Language, dir: &Path) -> std::io::Result<Command> {
    use Language::*;
    let mut command = match language {
        DotNet => {
            let dll = dir.join("Match.dll");
            fs::write(&dll, include_bytes!(concat!(env!("OUT_DIR"), "/Match.dll")))?;
            fs::write(
                dir.join("Match.runtimeconfig.json"),
                include_bytes!(concat!(env!("OUT_DIR"), "/Match.runtimeconfig.json")),
            )?;
            let mut cmd = Command::new("dotnet");
            cmd.arg(dll);
            cmd
        }
        Python => {
            let mut cmd = Command::new(if cfg!(windows) { "python" } else { "python3" });
            cmd.args(["-I", "-c", include_str!("../../engines/python.py")]);
            cmd
        }
        Java => {
            let source = dir.join("MatcherApp.java");
            fs::write(&source, include_bytes!("../../engines/MatcherApp.java"))?;
            let mut cmd = Command::new("java");
            cmd.arg(source);
            cmd
        }
        Go if GO.is_empty() => {
            let source = dir.join("match.go");
            fs::write(&source, include_bytes!("../../engines/match.go"))?;
            let mut cmd = Command::new("go");
            cmd.arg("run").arg(source);
            cmd
        }
        Go => go_command(dir)?,
        _ => {
            let mut cmd = Command::new(std::env::current_exe()?);
            cmd.arg("--engine").arg(format!("{language:?}"));
            cmd
        }
    };
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        command.creation_flags(0x08000000);
    }
    command
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::null());
    Ok(command)
}

fn go_command(dir: &Path) -> std::io::Result<Command> {
    let path = dir.join("match-go.exe");
    fs::write(&path, GO)?;
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        fs::set_permissions(&path, fs::Permissions::from_mode(0o700))?;
    }
    Ok(Command::new(path))
}

pub(super) fn execute(language: Language, data: Vec<u8>) -> Outcome<String> {
    let dir = tempfile::tempdir().map_err(|e| e.to_string())?;
    let mut cmd = adapter(language, dir.path()).map_err(|e| e.to_string())?;
    let mut child = cmd.spawn().map_err(|e| {
        format!(
            "Cannot start {:?}. Check its installation. {e}",
            cmd.get_program()
        )
    })?;
    let mut stdin = child.stdin.take().ok_or("No engine input")?;
    let stdout = child.stdout.take().ok_or("No engine output")?;
    let writer = thread::spawn(move || stdin.write_all(&data));
    let reader = thread::spawn(move || {
        let mut raw = String::new();
        stdout
            .take(OUTPUT_LIMIT)
            .read_to_string(&mut raw)
            .map(|_| raw)
    });
    let start = Instant::now();
    while child.try_wait().map_err(|e| e.to_string())?.is_none() {
        if start.elapsed() > TIMEOUT {
            let _ = child.kill();
            let _ = child.wait();
            return Err("Regex evaluation exceeded five seconds.".into());
        }
        thread::sleep(Duration::from_millis(5));
    }
    let output = reader
        .join()
        .map_err(|_| "Engine read failed")?
        .map_err(|e| e.to_string())?;
    // A compilation error can close stdin before the entire subject is written.
    if writer.join().is_err() || output.is_empty() {
        return Err(format!(
            "{language:?} failed. Check that the required runtime is installed."
        ));
    }
    if output.len() >= OUTPUT_LIMIT as usize {
        return Err("Too many captures. Narrow the search.".into());
    }
    Ok(output)
}
