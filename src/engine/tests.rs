use super::*;

fn request(language: Language) -> Request {
    Request {
        language,
        pattern: "(?<digits>[0-9]+)".into(),
        sample: "😀12\nnone\n5".into(),
        flags: "i".into(),
        lines: true,
        first_only: false,
    }
}

#[test]
fn capture_offsets_are_utf16() {
    for language in ["Rust", "JavaScript", "Pcre2", "Pcre", "Ere", "Bre"] {
        let expression = if language == "Bre" {
            r"\([0-9][0-9]*\)"
        } else {
            "([0-9]+)"
        };
        let mut engine = compile(language, expression, "i").unwrap();
        let text = "😀12 345";
        let rows = (engine.search)(text, 10).unwrap();
        assert_eq!(
            to_utf16(text, rows).unwrap(),
            vec![vec![Some((2, 4)); 2], vec![Some((5, 8)); 2]]
        );
        assert!((engine.search)("abc", 5).unwrap().is_empty());
        assert!(compile(language, "[", "").is_err());
    }
    assert!(compile("Invalid", "a", "").is_err());
    assert!(to_utf16("😀", vec![vec![Some((0, 1))]]).is_err());
}

#[test]
fn dialects_have_distinct_grammars() {
    assert!(compile("Rust", "(?=b)", "").is_err());
    assert!(compile("JavaScript", "(?=b)", "").is_ok());
    assert!(compile("Pcre2", "(?|a|b)", "").is_ok());
    let mut basic = compile("Bre", "a+", "").unwrap();
    assert!((basic.search)("aaa", 1).unwrap().is_empty());
    let mut extended = compile("Ere", "a|aa", "").unwrap();
    assert_eq!((extended.search)("aaa", 1).unwrap()[0][0], Some((0, 2)));
    let mut legacy = compile("Pcre", "a*", "").unwrap();
    assert_eq!((legacy.search)("b", 10).unwrap().len(), 2);
}
#[test]
fn dotnet_supports_named_captures_and_validation() {
    let mut q = request(Language::DotNet);
    let m = q.run().unwrap();
    assert_eq!(m.names[1], "digits");
    assert_eq!(m.rows.len(), 3);
    assert!(m.rows[1].is_empty());
    assert_eq!(m.rows[0][0][1], Some((2, 4)));
    q.lines = false;
    q.pattern = "[".into();
    assert!(q.run().is_err());
    q.pattern.clear();
    assert!(q.encode().is_err());
}
#[test]
fn python_uses_python_group_names() {
    let mut q = request(Language::Python);
    q.pattern = "(?P<digits>[0-9]+)".into();
    q.lines = false;
    let m = q.run().unwrap();
    assert_eq!(m.names[1], "digits");
    assert_eq!(m.rows[0].len(), 2);
    q.pattern = ".".into();
    q.sample = "x".repeat(LIMIT + 1);
    assert!(q.run().unwrap_err().contains("10,000"));
}
#[test]
fn rejects_bad_protocol() {
    assert!(read_text(Ok("!".into())).is_err());
    assert_eq!(read_text(Ok("YQ==".into())).unwrap(), "a");
    assert!(decode::<Rows>(None).is_err());
    assert!(decode::<Rows>(Some("not json")).is_err());
}
#[test]
fn bundled_projects_compile() {
    let examples: Vec<serde_json::Value> =
        serde_json::from_str(&format!("[{}]", crate::examples())).unwrap();
    assert_eq!(examples.len(), 5);
    for mut example in examples {
        example["lines"] = example["pattern"]
            .as_str()
            .unwrap()
            .contains("Validate Dates")
            .into();
        let request: Request = serde_json::from_value(example).unwrap();
        assert!(
            request
                .run()
                .unwrap()
                .rows
                .iter()
                .any(|line| !line.is_empty())
        );
    }
}

#[test]
fn embedded_markup_and_examples_are_complete() {
    let html = crate::application_html(false);
    assert!(html.contains("const examples = [{"));
    assert!(!html.contains("/*EXAMPLES*/"));
    assert!(!html.contains("{{LOGO}}"));
    assert!(!html.contains("{{COMMANDS}}"));
}
