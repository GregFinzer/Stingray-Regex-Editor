//! Match positions use UTF-16 code units, as required by the editor selection API.
use base64::{Engine, engine::general_purpose::STANDARD};
use serde::{Deserialize, Serialize};
use std::io::{self, BufRead, Write};

mod native;
mod process;

const LIMIT: usize = 10_000;
pub(crate) type Groups = Vec<Option<(usize, usize)>>;
type Rows = Vec<Groups>;
type Outcome<T> = Result<T, String>;

#[derive(Debug, Deserialize, Serialize, Clone, Copy, PartialEq, Eq)]
pub(crate) enum Language {
    DotNet,
    JavaScript,
    Python,
    Go,
    Java,
    Rust,
    Ere,
    Bre,
    Pcre2,
    Pcre,
}

#[derive(Deserialize, Serialize)]
pub(crate) struct Request {
    pub language: Language,
    pub pattern: String,
    pub sample: String,
    pub flags: String,
    pub lines: bool,
    #[serde(default)]
    pub first_only: bool,
}

#[derive(Serialize, Debug)]
pub(crate) struct Matches {
    pub names: Vec<String>,
    pub rows: Vec<Rows>,
}

impl Request {
    fn encode(&self) -> Outcome<Vec<u8>> {
        if self.pattern.is_empty()
            || self.pattern.encode_utf16().count() > 65_536
            || self.sample.encode_utf16().count() > 10_485_760
            || !self.flags.chars().all(|c| "imsxnrcve".contains(c))
        {
            return Err("Check the pattern, sample length and flags.".into());
        }
        let mode = if self.lines || self.first_only {
            "L"
        } else {
            ""
        };
        let mut data = format!("{}{mode}\n{}\n", self.flags, STANDARD.encode(&self.pattern));
        let mut add = |subject: &str| {
            data.push_str(&STANDARD.encode(subject));
            data.push('\n');
        };
        if self.lines {
            for line in self.sample.split('\n').take(LIMIT + 1) {
                add(line);
            }
        } else {
            add(&self.sample);
        }
        Ok(data.into_bytes())
    }

    pub fn run(&self) -> Outcome<Matches> {
        let data = self.encode()?;
        let raw = process::execute(self.language, data)?;
        let mut lines = raw.lines();
        let names = decode(lines.next())?;
        let mut rows = Vec::new();
        for line in lines {
            let matches: Rows = decode(Some(line))?;
            if matches.len() > LIMIT || rows.len() >= LIMIT {
                return Err("More than 10,000 matches or lines. Narrow the search.".into());
            }
            rows.push(matches);
        }
        let expected = if self.lines {
            self.sample.split('\n').count()
        } else {
            1
        };
        if rows.len() != expected {
            return Err("Incomplete response from the regex engine.".into());
        }
        Ok(Matches { names, rows })
    }
}

fn decode<T: serde::de::DeserializeOwned>(line: Option<&str>) -> Outcome<T> {
    let line = line.ok_or("The engine returned no results.")?;
    serde_json::from_str(line).map_err(|_| {
        serde_json::from_str::<String>(line)
            .unwrap_or_else(|_| "Unexpected engine response.".into())
    })
}

fn read_text(line: io::Result<String>) -> Outcome<String> {
    let bytes = STANDARD
        .decode(line.map_err(|e| e.to_string())?)
        .map_err(|e| e.to_string())?;
    String::from_utf8(bytes).map_err(|e| e.to_string())
}

pub(crate) fn worker(language: &str) -> Outcome<()> {
    let mut lines = io::stdin().lock().lines();
    let flags = lines
        .next()
        .ok_or("Missing flags")?
        .map_err(|e| e.to_string())?;
    let pattern = read_text(lines.next().ok_or("Missing expression")?)?;
    let limit = if flags.contains('L') { 1 } else { LIMIT + 1 };
    let mut engine = compile(language, &pattern, &flags.replace('L', ""))?;
    let mut output = io::BufWriter::new(io::stdout().lock());
    let mut emit = |value: String| writeln!(output, "{value}").map_err(|e| e.to_string());
    emit(serde_json::json!(engine.names).to_string())?;
    for line in lines {
        let text = read_text(line)?;
        let rows = (engine.search)(&text, limit)?;
        let spans = to_utf16(&text, rows)?;
        emit(serde_json::json!(spans).to_string())?;
    }
    Ok(())
}

fn to_utf16(text: &str, mut rows: Rows) -> Outcome<Rows> {
    if text.is_ascii() {
        return Ok(rows);
    }
    let mut positions = vec![usize::MAX; text.len() + 1];
    let mut offset = 0;
    for (index, c) in text.char_indices() {
        positions[index] = offset;
        offset += c.len_utf16();
    }
    positions[text.len()] = offset;
    for (start, end) in rows.iter_mut().flatten().flatten() {
        *start = positions[*start];
        *end = positions[*end];
        if *start == usize::MAX || *end == usize::MAX {
            return Err("A byte match split a Unicode character.".into());
        }
    }
    Ok(rows)
}

type Search = Box<dyn FnMut(&str, usize) -> Outcome<Rows>>;
struct Compiled {
    names: Vec<String>,
    search: Search,
}

fn compile(language: &str, pattern: &str, flags: &str) -> Outcome<Compiled> {
    match language {
        "Rust" => {
            let re = regex::RegexBuilder::new(pattern)
                .case_insensitive(flags.contains('i'))
                .multi_line(flags.contains('m'))
                .dot_matches_new_line(flags.contains('s'))
                .ignore_whitespace(flags.contains('x'))
                .build()
                .map_err(|e| e.to_string())?;
            let names = re
                .capture_names()
                .map(|n| n.unwrap_or_default().to_owned())
                .collect();
            Ok(Compiled {
                names,
                search: Box::new(move |text, limit| {
                    Ok(re
                        .captures_iter(text)
                        .take(limit)
                        .map(|c| c.iter().map(|m| m.map(|m| (m.start(), m.end()))).collect())
                        .collect())
                }),
            })
        }
        "JavaScript" => {
            let re = regress::Regex::with_flags(pattern, format!("{flags}u").as_str())
                .map_err(|e| e.to_string())?;
            Ok(Compiled {
                names: vec![],
                search: Box::new(move |text, limit| {
                    Ok(re
                        .find_iter(text)
                        .take(limit)
                        .map(|m| m.groups().map(|g| g.map(|g| (g.start, g.end))).collect())
                        .collect())
                }),
            })
        }
        "Pcre2" => pcre2_engine(pattern, flags),
        "Pcre" => native::legacy(pattern, flags),
        "Ere" | "Bre" => native::posix(pattern, flags, language == "Ere"),
        _ => Err("Unknown language".into()),
    }
}

fn pcre2_engine(pattern: &str, flags: &str) -> Outcome<Compiled> {
    let re = pcre2::bytes::RegexBuilder::new()
        .utf(true)
        .caseless(flags.contains('i'))
        .multi_line(flags.contains('m'))
        .dotall(flags.contains('s'))
        .extended(flags.contains('x'))
        .build(pattern)
        .map_err(|e| e.to_string())?;
    let names = re
        .capture_names()
        .iter()
        .map(|n| n.clone().unwrap_or_default())
        .collect();
    Ok(Compiled {
        names,
        search: Box::new(move |text, limit| {
            let mut rows = vec![];
            for captures in re.captures_iter(text.as_bytes()).take(limit) {
                let c = captures.map_err(|e| e.to_string())?;
                rows.push(
                    (0..c.len())
                        .map(|i| c.get(i).map(|m| (m.start(), m.end())))
                        .collect(),
                );
            }
            Ok(rows)
        }),
    })
}

#[cfg(test)]
mod tests;
