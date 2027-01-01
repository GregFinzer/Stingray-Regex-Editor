# Regular Expression Tutorial

Find order numbers in a status report, change how they appear and export just the digits. By the end you should be able to explain why `ORD-42` fails and why `ORD-00420` needs a separate test.

## Set up a small test

Save any work you want to keep. Choose **File > New Project**, select **JavaScript** and clear all flags. In **Test Mode**, paste these three lines into **Input Text**.

```text
ORD-0042 pending
ORD-0187 sent
ORD-42 invalid
```

Enter each pattern below in **Regular Expression**, without surrounding slashes. Results update while you type. Watch which parts of the original lines change color.

| Pattern | What to look for |
| --- | --- |
| `ORD-` | Three literal prefixes match, including the invalid one. |
| `ORD-[0-9]` | A character class consumes one digit. Only the first digit of each number is highlighted. |
| `ORD-[0-9]+` | The plus takes one or more digits. All three numbers still qualify. |
| `ORD-[0-9]{4}` | Exactly four digits are required. The short number drops out. |

Append `ORD-00420` and `XORD-0042` on separate lines. Both contain a four-digit order pattern. To exclude these partial hits, put a word boundary at each end and capture the digits in parentheses.

```text
\bORD-([0-9]{4})\b
```

A boundary tests a position without consuming a character. There is no boundary between the fourth and fifth digits, or between X and O. Remove the two extra lines. Expand the first result. The full match is `ORD-0042` and group 1 is `0042`. Select that group to locate it in the input.

![Two matching order numbers and one rejected line](Images/Order-Matches.png)

## Use the capture twice

Open [Substitution](Substitution.md), select **Global (g)** and enter `Order $1`. The dollar reference inserts group 1, preserving its leading zeros. Check the result against these lines.

```text
Order 0042 pending
Order 0187 sent
ORD-42 invalid
```

Clear **Global (g)**. Only the first line changes. Select it again before switching to [Extraction](Extraction.md). Enter `$1\n` using a backslash and the letter n. The output now consists of `0042` and `0187`, each followed by a newline. The status words and invalid line disappear. **Copy result** copies this list. **Copy template** copies the instructions that created it.

## Match a whole line

Return to Test Mode. To accept only complete lines ending in one of two known statuses, turn on **Multiline** and try this pattern.

```text
^ORD-([0-9]{4}) (?:pending|sent)$
```

The anchors `^` and `$` check the start and end of each line. The space after the number is literal. The vertical bar offers two choices. The `(?:...)` group keeps those choices together without adding a capture. Change `sent` to `sent today` and the second match disappears. Turn off Multiline and neither line matches because the anchors now refer to the entire input.

Open [Visualizer](Visualizer.md) and follow the two paths for the status. Hover over a branch to find its text in the expression. To investigate a failed match step by step, try the short example in [Debugger](Debugger.md).

## Practice

Allow both `ORD-` and `RET-` while keeping the number in group 1. Test with `RET-1234 sent` and `RETURN-1234 sent`. Only the first should match.

One solution uses a second noncapturing group. Enable Multiline for a multi-line sample.

```text
^(?:ORD|RET)-([0-9]{4}) (?:pending|sent)$
```

Save the pattern, input and templates with **File > Save Project As**. Next, [translate the pattern to another language](Language-Difference-Tutorial.md).
