# Main Page

Matches update as you type or paste in Regular Expression or Input Text. Hover over a pattern token for an explanation. The default project finds four dates. Expand a match to see groups and select a group to highlight it. Offsets count UTF-16 units and exclude the end position.

## Main Page Fields

### Language

Required. Defaults to .NET (C#). Changing language changes the parser and available flags. See [Languages](Languages.md).

![Language](Images/Main-Page-Language.png)

### Theme

Required. Choose Blue, Dark or Silver. The setting is saved on exit.

![Theme](Images/Main-Page-Theme.png)

### Regular Expression

Required to run a test. Enter up to 65,536 characters without language delimiters.

![Regular Expression](Images/Main-Page-Regular-Expression.png)

### Input Text

Optional. Enter up to 10,485,760 characters. An empty sample can still match an anchor.

![Input Text](Images/Main-Page-Input-Text.png)

### Compiled

Optional. Compile the .NET pattern.

![Compiled](Images/Main-Page-Compiled.png)

### Ignore Case

Optional. Ignore differences in case.

![Ignore Case](Images/Main-Page-Ignore-Case.png)

### Multiline

Optional. Apply line anchors at line boundaries.

![Multiline](Images/Main-Page-Multiline.png)

### Explicit Capture

Optional. Capture only explicitly named groups.

![Explicit Capture](Images/Main-Page-Explicit-Capture.png)

### ECMA Script

Optional. Request .NET ECMAScript compatibility.

![ECMA Script](Images/Main-Page-ECMA-Script.png)

### Ignore White

Optional. Ignore pattern whitespace and allow comments.

![Ignore White](Images/Main-Page-Ignore-White.png)

### Singleline

Optional. Let the dot match newlines.

![Singleline](Images/Main-Page-Singleline.png)

### Right to Left

Optional. Search backwards.

![Right to Left](Images/Main-Page-Right-To-Left.png)

### Culture Invariant

Optional. Use invariant culture.

![Culture Invariant](Images/Main-Page-Culture-Invariant.png)

## Main Page Actions

### Test Mode

Return to Input Text and Match Results.

![Test Mode](Images/Main-Page-Test-Mode.png)

### Design Mode

Press Ctrl+D to build a pattern.

![Design Mode](Images/Main-Page-Design-Mode.png)

### Substitution

Replace matches and keep the surrounding text. Leave the replacement empty to remove matches. Use `$1` for the first capture or `$&` for the whole match. Clear Global (g) to change only the first match.

![Substitution](Images/Main-Page-Substitution.png)

### Extraction

Build output from matches alone. Use `$1\n` to put each first capture on its own line. The template supplies every separator, including the final newline. No matches produce empty output.

![Extraction](Images/Main-Page-Extraction.png)

### Expression Library

Show saved patterns and recent expressions.

![Expression Library](Images/Main-Page-Expression-Library.png)

### Run Match

Press F5 to find all non-overlapping matches. Select a result to highlight its position in Input Text.

![Run Match](Images/Main-Page-Run-Match.png)

### Partial Match

Select part of the pattern and press Ctrl+P to test only that fragment.

![Partial Match](Images/Main-Page-Partial-Match.png)

### Exclude Match

Select part of the pattern and press Ctrl+U to test the rest without changing the editor.

![Exclude Match](Images/Main-Page-Exclude-Match.png)

### Replace

Apply the replacement from Substitution. The output pane shows a preview and leaves Input Text unchanged.

![Replace](Images/Main-Page-Replace.png)

### Validate

Test each line independently. A match anywhere on a line counts. Use anchors to require a complete line.

![Validate](Images/Main-Page-Validate.png)

### Split

Separate the sample at each match. Captured separators are included on separate lines.

![Split](Images/Main-Page-Split.png)

### Match

Expand the result to see captured groups and highlight the matched text.

![Match](Images/Main-Page-Match.png)
