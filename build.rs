use std::{env, path::Path, process::Command};

fn git(args: &[&str]) -> Option<String> {
    let output = Command::new("git").args(args).output().ok()?;
    output.status.success().then_some(())?;
    Some(String::from_utf8(output.stdout).ok()?.trim().to_owned())
}

fn main() {
    build_engines();
    println!("cargo:rerun-if-changed=build.rs");
    println!(
        "cargo:rustc-env=BUILD_TARGET={}",
        env::var("TARGET").unwrap()
    );
    if let Ok(output) = Command::new(env::var_os("RUSTC").unwrap())
        .arg("--version")
        .output()
        && output.status.success()
    {
        println!(
            "cargo:rustc-env=RUST_VERSION={}",
            String::from_utf8_lossy(&output.stdout).trim()
        );
    }

    // Source archives may be unpacked inside an unrelated checkout.
    if !Path::new(".git").exists() {
        return;
    }
    // Watch both branch switches and commits, including in linked worktrees.
    let branch = git(&["symbolic-ref", "-q", "HEAD"]);
    for name in ["HEAD", "packed-refs"].into_iter().chain(branch.as_deref()) {
        if let Some(path) = git(&["rev-parse", "--git-path", name])
            && Path::new(&path).exists()
        {
            println!("cargo:rerun-if-changed={path}");
        }
    }
    if let Some(sha) = git(&["rev-parse", "--verify", "HEAD"])
        && matches!(sha.len(), 40 | 64)
        && sha.bytes().all(|c| c.is_ascii_hexdigit())
    {
        println!("cargo:rustc-env=GIT_SHA={sha}");
    }
}

fn build_engines() {
    cc::Build::new()
        .cpp(true)
        .file("engines/posix.cpp")
        .compile("posix_match");
    println!("cargo:rerun-if-changed=engines");
    let output = std::path::PathBuf::from(env::var_os("OUT_DIR").expect("Cargo output directory"));
    let dotnet = Command::new("dotnet")
        .args([
            "build",
            "engines/Match.csproj",
            "--configuration",
            "Release",
            "-o",
        ])
        .arg(&output)
        .arg(format!(
            "-p:BaseIntermediateOutputPath={}/obj/",
            output.display()
        ))
        .status();
    assert!(
        dotnet.is_ok_and(|s| s.success()),
        "Install the .NET 10 SDK to build the C# adapter"
    );
    let os = match env::var("CARGO_CFG_TARGET_OS").as_deref() {
        Ok("macos") => "darwin",
        Ok("windows") => "windows",
        _ => "linux",
    };
    let arch = if env::var("CARGO_CFG_TARGET_ARCH").as_deref() == Ok("aarch64") {
        "arm64"
    } else {
        "amd64"
    };
    let go = Command::new("go")
        .env("GOOS", os)
        .env("GOARCH", arch)
        .env("CGO_ENABLED", "0")
        .args(["build", "-trimpath", "-ldflags=-s -w", "-o"])
        .arg(output.join("match-go.exe"))
        .arg("engines/match.go")
        .status();
    if !go.is_ok_and(|s| s.success()) {
        println!("cargo:warning=Go not found, Go mode requires go on PATH at runtime");
        std::fs::write(output.join("match-go.exe"), []).expect("Cargo output writable");
    }
}
