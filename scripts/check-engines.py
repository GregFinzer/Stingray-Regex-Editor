"""Exercise the actual worker process for every supported language."""
import json
import subprocess
import sys


def evaluate(binary, language, pattern, text="😀123", lines=False):
    data = dict(language=language, pattern=pattern, sample=text, flags="", lines=lines)
    result = subprocess.check_output([binary, "--evaluate"], input=json.dumps(data).encode(), timeout=8)
    return json.loads(result)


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
    from pathlib import Path
    for path in Path("examples").glob("*.json"):
        project = json.loads(path.read_text())
        for entry in project["library"]:
            assert entry["name"] and entry["pattern"]
            data = dict(entry, sample=project["sample"], lines=False)
            response = subprocess.check_output([sys.argv[1], "--evaluate"], input=json.dumps(data).encode())
            assert "Ok" in json.loads(response), (entry["name"], response)
        print(path.name, len(project["library"]), "expressions passed")
