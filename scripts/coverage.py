"""Measure Rust test line coverage on Linux."""
import json
import os
from pathlib import Path
import subprocess
import tempfile


def output(*args):
    return subprocess.check_output(args, text=True)


os.chdir(Path(__file__).resolve().parents[1])
host = next(line.split()[1] for line in output("rustc", "-vV").splitlines()
            if line.startswith("host:"))
tools = Path(output("rustc", "--print", "sysroot").strip()) / "lib/rustlib" / host / "bin"
if not (tools / "llvm-cov").exists():
    raise SystemExit("Install coverage tools with rustup component add llvm-tools-preview")

# Instrument the application only, reusing Cargo's normal dependency builds.
build = output("cargo", "rustc", "--locked", "--tests", "--message-format=json-render-diagnostics",
               "--", "-C", "instrument-coverage")
(binary,) = [item["executable"] for item in map(json.loads, build.splitlines())
             if item.get("executable") and item["profile"]["test"]]
output("cargo","rustc","--locked","--bin","stingray-regex-editor","--","-C","instrument-coverage")
app = str(Path("target/debug/stingray-regex-editor").resolve())
report = Path("target/coverage").resolve()
report.mkdir(parents=True, exist_ok=True)
profile = report / "coverage.profdata"
with tempfile.TemporaryDirectory() as tmp:
    root = Path(tmp)
    env = dict(os.environ, LLVM_PROFILE_FILE=str(root / "%p-%m.profraw"))
    subprocess.run([binary], env=env, check=True)
    subprocess.run(["python3","scripts/check-engines.py",app],env=env,check=True)
    subprocess.run(["xvfb-run", "-a", "-s", "-screen 0 1440x1000x24",
                    "dbus-run-session", "--", "bash", "scripts/smoke.sh", tmp, app, binary],
                   env=env, check=True, timeout=65)
    subprocess.run([tools / "llvm-profdata", "merge", "-sparse", *root.glob("*.profraw"),
                    "-o", profile], check=True)

# Measure the Rust application including its entry point, excluding test source.
args = [binary,"-object",app, f"-instr-profile={profile}", r"-ignore-filename-regex=/tests\.rs$", "src"]
cov = tools / "llvm-cov"
subprocess.run([cov, "report", *args], check=True)
(report / "lcov.info").write_text(output(cov, "export", "-format=lcov", *args))
subprocess.run([cov, "show", "-format=html", f"-output-dir={report / 'html'}", *args], check=True)
lines = json.loads(output(cov, "export", "-summary-only", *args))["data"][0]["totals"]["lines"]
print(f"Line coverage: {lines['covered']}/{lines['count']} ({lines['percent']:.2f}%)")
if lines["covered"] * 100 < lines["count"] * 90:
    raise SystemExit("Line coverage is below 90%")

# Publish the measured percentage directly as a GitHub Pages image.
percent = f"{lines['percent']:.2f}%"
(report / "coverage.svg").write_text(f"""<svg xmlns="http://www.w3.org/2000/svg" width="130" height="20"
    role="img" aria-label="Rust unit coverage: {percent}">
  <title>Rust unit coverage: {percent}</title>
  <rect width="130" height="20" rx="3" fill="#555"/>
  <path fill="#167539" d="M68 0h59q3 0 3 3v14q0 3-3 3H68z"/>
  <g fill="white" font-family="Verdana, sans-serif" font-size="11" text-anchor="middle">
    <text x="34" y="14">coverage</text>
    <text x="99" y="14">{percent}</text>
  </g>
</svg>
""")
