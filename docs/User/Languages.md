# Languages

Choose the language on the toolbar before testing. Enter the pattern itself without quotes, slashes or trailing flags. Each engine decides whether the syntax is valid. Changing languages preserves the text and keeps compatible flags.

| Language | Engine | Try it |
| --- | --- | --- |
| .NET (C#) | System.Text.RegularExpressions, .NET 10 runtime | `(?<day>[0-9]+)` |
| JavaScript | regress with Unicode mode | `(?<=ID:)[0-9]+` |
| Python | Python 3 re | `(?P<day>[0-9]+)` |
| Golang | Go regexp | `(?P<day>[0-9]+)` |
| Java | java.util.regex with JDK 17+ | `[a-z]++` |
| Rust | regex crate | `[[:digit:]]+` |
| POSIX ERE | C++ extended grammar | `(ab)+` |
| POSIX BRE (grep/sed) | C++ basic grammar | `\(ab\)\{1,3\}` |
| PCRE2 (PHP) | PCRE2 with UTF enabled | `(?<day>[0-9]++)` |
| PCRE (Legacy) | PCRE 8.45 in byte mode | `(?>ab)` |

The POSIX modes use standard grammars. GNU extensions can differ. A legacy or POSIX byte match that splits a Unicode character is rejected. The analyzer and builder offer shared syntax hints, including features unsupported by some engines.

## Replacement and output

The editor uses a shared replacement syntax. Use `$&` for the whole match, `$1` or `\1` for the first group, `$` followed by a name in braces for a named group, and `$$` for a dollar sign. Use `\n` for a line break. Split includes captured delimiters. Check the output before copying a pattern into application code. Native language replacement and split APIs can differ.

The tree shows the first 1,000 matches. Output supports up to 10,000 matches or validation lines per request. The analyzer shows up to 1,500 tokens. Evaluation stops after five seconds. .NET also limits individual matches to one second. Reduce the sample or simplify the pattern if you reach these limits.
