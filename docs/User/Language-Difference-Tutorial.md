# Language Difference Tutorial

A pattern can compile in two engines and still select different text. Use the same input in both, then compare **match spans**, **capture values** and **template output**. The following exercises use Stingray’s engines and default flags unless a step says otherwise.

## Translate a named capture

1. Save your current project. Start a new one in **JavaScript** with all flags cleared.
2. Paste the sample below into **Input Text**. Enter `/ORD-(?<id>[0-9]{4})/gi` in **Regular Expression**. This exercise uses a JavaScript literal to demonstrate the converter. Test Mode normally expects the bare pattern and treats the slashes as text.
3. In **Substitution**, enter `Order $<id>`. Press **Alt+Shift+C** to open [Regex Converter](Regex-Converter.md).
4. Select **Read /pattern/flags** and choose **Python**. The converter reads `i` as Ignore Case and `g` as Global. Both previews should find two orders and leave the short number alone.

```text
ORD-0042 pending
ord-0187 sent
ORD-42 invalid
```

![JavaScript and Python patterns, templates and a warning about different output](Images/Language-Comparison.png)

Look for **Template output differs on this input**. Both sides found the same spans. Stingray’s JavaScript adapter returns group numbers without names, so the left preview prints `$<id>` literally. To make both outputs agree, choose **Cancel**, change the source template to `Order $1` and reopen the converter with Alt+Shift+C. Repeat step 4. Check that both previews now show `Order 0042 pending`.

Python spells the group `(?P<id>[0-9]{4})` and refers to it in the template as `\g<id>`. Choose **Load into editor** and confirm that the second line reads `Order 0187 sent` in the preview. Change the template back to `$<id>` in Python. The dollar reference now appears literally. Restore `Order \g<id>`.

**Copy pattern** copies only the expression. When moving to application code, carry over flags separately and check string escaping. For example, a single regex backslash in the editor can be written as `r"\d+"` in a Python raw string or `"\\d+"` in a Java string.

## Compare all ten implementations

In Test Mode, clear flags and use `ID-42 ٣ aa` as input. Start with `ID-([0-9]{2})`. Open the converter and choose **Compare all languages**. Select a target to inspect its syntax and warnings. Each engine should capture `42` with the spelling in the table. A missing runtime is a setup issue, so check [Languages](Languages.md) before changing a working expression.

Next try `\d+` directly in each language. The middle character in the sample is the Arabic-Indic digit three. Direct tests matter because a converter may rewrite a shorthand.

| Language | Pattern for ID-42 | What `\d+` finds | A difference to test |
| --- | --- | --- | --- |
| .NET (C#) | `ID-([0-9]{2})` | `42` and `٣` | Explicit Capture suppresses unnamed groups. Use `(?<id>...)` to keep one. |
| JavaScript | `ID-([0-9]{2})` | `42` | Unicode mode still uses ASCII digits for this shorthand. |
| Python | `ID-([0-9]{2})` | `42` and `٣` | Named captures use `(?P<id>...)`. |
| Golang | `ID-([0-9]{2})` | `42` | Go regexp rejects lookaround and pattern backreferences. |
| Java | `ID-([0-9]{2})` | `42` | The adapter returns numbered captures. Use `$1` for the first group in a preview. |
| Rust | `ID-([0-9]{2})` | `42` and `٣` | The regex crate rejects lookaround and pattern backreferences. |
| POSIX ERE | `ID-([0-9]{2})` | Unsupported | Parentheses group directly. The longest match wins at the earliest position. |
| POSIX BRE (grep/sed) | `ID-\([0-9]\{2\}\)` | Unsupported | Escape grouping parentheses and interval braces. |
| PCRE2 (PHP) | `ID-([0-9]{2})` | `42` | UTF mode alone leaves this shorthand ASCII-based. |
| PCRE (Legacy) | `ID-([0-9]{2})` | `42` | Byte mode can split a multibyte character. Stingray rejects such ranges. |

Use `[0-9]` for ASCII identifiers. To see the impact of byte mode, compare a single dot on `é` in the two PCRE modes. A UTF-aware dot can take the entire character. A byte-oriented dot can end inside it.

## When two valid patterns disagree

Try the following on `aa` in JavaScript, then in POSIX ERE.

```text
(a|aa)
```

JavaScript takes the first successful branch and produces two one-character matches. ERE chooses the longest match at the first position and returns one `aa`. Reverse the branches to make them agree on this sample. In standard BRE the unescaped parentheses and vertical bar do not express this choice.

## Replace a feature the target lacks

On `ID-42`, try `(?<=ID-)[0-9]+` in JavaScript. The lookbehind checks the prefix while the match contains only `42`. Go and Rust cannot run this assertion. Instead use `ID-([0-9]+)` and extract `$1`. This preserves the extracted digits but expands the full match to `ID-42`. For substitution, put the prefix back with `ID-$1` if it must remain.

A pattern backreference such as `([a-z]+)-\1` requires the same captured text twice. In Go or Rust, capture the two sides separately and compare them in application code. A template reference can print captured text but cannot enforce equality during matching.

## Check before loading

Run both versions on valid input, a near miss, repeated matches, non-ASCII text and an empty sample. Review the highlighted ranges and compare the output from the active template tab. A matching count alone can hide different spans. **Cancel** preserves the editor contents. See [Languages](Languages.md) for engine details and template spellings.
