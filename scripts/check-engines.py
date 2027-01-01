"""Exercise the actual worker process for every supported language."""
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile


def evaluate(binary, language, pattern, text="😀123", lines=False, *, env=None):
    data = dict(language=language, pattern=pattern, sample=text, flags="", lines=lines)
    result = subprocess.check_output([binary, "--evaluate"], input=json.dumps(data).encode(), timeout=8, env=env)
    return json.loads(result)


def verify_adapter_failures(binary):
    # Only the evaluator sees this PATH. Use a stand-in for the Python runtime
    # to exercise process failures without relying on a slow regex.
    with tempfile.TemporaryDirectory() as directory:
        env = dict(os.environ, PATH=directory)
        runtime = Path(directory, "python3")
        assert "Cannot start" in evaluate(binary, "Python", "x", env=env)["Err"]
        for command, expected in [
            ("exit 1", "Python failed"),
            ("echo '[]'", "Incomplete response"),
            ("exec /bin/sleep 10", "exceeded five seconds"),
        ]:
            runtime.write_text(f"#!/bin/sh\n{command}\n")
            runtime.chmod(0o700)
            result = evaluate(binary, "Python", "x", env=env)
            assert expected in result["Err"], result


def verify(binary):
    for lang in "DotNet JavaScript Python Go Java Rust Ere Bre Pcre2 Pcre".split():
        pattern = r"\([0-9][0-9]*\)" if lang == "Bre" else "([0-9]+)"
        result = evaluate(binary, lang, pattern)
        assert result.get("Ok", {}).get("rows") == [[[[2, 5], [2, 5]]]], (lang, result)
        assert "Err" in evaluate(binary, lang, "[")
        lines = evaluate(binary, lang, "^x$", "x\nno\nx", True)
        assert list(map(bool, lines["Ok"]["rows"])) == [True, False, True], (lang, lines)
        print(lang, "passed")


if __name__ == "__main__":
    verify(sys.argv[1])
    if sys.platform == "linux":
        verify_adapter_failures(sys.argv[1])
    for path in Path("examples").glob("*.json"):
        project = json.loads(path.read_text())
        for entry in project["library"]:
            assert entry["name"] and entry["pattern"]
            data = dict(entry, sample=project["sample"], lines=False)
            response = subprocess.check_output([sys.argv[1], "--evaluate"], input=json.dumps(data).encode())
            assert "Ok" in json.loads(response), (entry["name"], response)
        print(path.name, len(project["library"]), "expressions passed")
