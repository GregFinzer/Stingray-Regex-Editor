# Main Page

Start with the [Regular Expression Tutorial](Regular-Expression-Tutorial.md) or the [Language Difference Tutorial](Language-Difference-Tutorial.md).

Matches update as you type or paste in Regular Expression or Input Text. Matching spans are highlighted in Input Text. Press F5 to run again. Hover over a colored pattern token for an explanation. The default project finds four dates. Expand a match to see groups and select a group to highlight it. Offsets count UTF-16 units and exclude the end position.

## Main Page Fields

### Language

Required. Defaults to .NET (C#). Changing language updates the parser and flags. Choose Convert from beside the pattern to translate from the previous language. See [Languages](Languages.md).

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

Use [Design Mode](Design-Mode.md) to build a pattern.

![Design Mode](Images/Main-Page-Design-Mode.png)

### Substitution

In [Substitution](Substitution.md), replace matches and keep the surrounding text. Leave the replacement empty to remove matches. In .NET, use `$1` for the first capture or `$&` for the whole match. Clear Global (g) to change only the first match.

![Substitution](Images/Main-Page-Substitution.png)

### Extraction

Use [Extraction](Extraction.md) to build output from matches alone. In .NET, use `$1\n` to put each first capture on its own line. The template supplies every separator, including the final newline. No matches produce empty output.

![Extraction](Images/Main-Page-Extraction.png)

### Debugger

Open [Debugger](Debugger.md) to replay the first match or jump to the attempt that got furthest. For example, try `^ID-\d{3}$` with `ID-12x`. The highlighted digit test fails at offset 5 because it encounters `x`. Select a step, drag the slider, or press Play to follow the pattern and input. To investigate a later example, place the caret in Input Text and choose Try at cursor. This tests only that starting position.

The replay simulates backtracking using JavaScript character tests. Find first match compares the result with the selected engine. Use Test Mode for the definitive result. POSIX, right-to-left matching, lookbehind, and some engine-specific syntax are unavailable in replay. Long traces stop at a work limit.

![Debugger](Images/Main-Page-Debugger.png)

### Expression Library

Show saved patterns and recent expressions.

![Expression Library](Images/Main-Page-Expression-Library.png)

### Visualizer

Explore the pattern in the interactive [Visualizer](Visualizer.md).

![Visualizer](Images/Main-Page-Visualizer.png)

### Left pane width

Drag the vertical divider or focus it and press Left or Right. The left side can occupy 20% to 80% of Test Mode.

![Left pane width](Images/Main-Page-Left-Pane-Width.png)

### Top pane height

Drag the horizontal divider or focus it and press Up or Down. The top can occupy 20% to 80%. Each arrow press changes the split by one percentage point.

![Top pane height](Images/Main-Page-Top-Pane-Height.png)

### Match

Expand the result to see captured groups and highlight the matched text.

![Match](Images/Main-Page-Match.png)
