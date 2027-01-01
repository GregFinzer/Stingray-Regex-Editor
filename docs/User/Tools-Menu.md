# Tools Menu

Choose **Tools** on the menu bar. Press Escape to close the menu.

## Tools Menu Actions

### Run Match

Press F5 to find all non-overlapping matches. Select a result to highlight its position in Input Text.

![Run Match](Images/Tools-Menu-Run-Match.png)

### Partial Match

Select part of the pattern and press Ctrl+P to test only that fragment.

![Partial Match](Images/Tools-Menu-Partial-Match.png)

### Exclude Match

Select part of the pattern and press Ctrl+U to test the rest without changing the editor.

![Exclude Match](Images/Tools-Menu-Exclude-Match.png)

### Replace

Apply the replacement from Substitution. The output pane shows a preview and leaves Input Text unchanged.

![Replace](Images/Tools-Menu-Replace.png)

### Validate

Test each line independently. A match anywhere on a line counts. Use anchors to require a complete line.

![Validate](Images/Tools-Menu-Validate.png)

### Split

Separate the sample at each match. Captured separators are included on separate lines.

![Split](Images/Tools-Menu-Split.png)

### Design Mode

Press Ctrl+D to build a pattern.

![Design Mode](Images/Tools-Menu-Design-Mode.png)

### Regex Converter

Select the source language and enter a pattern and sample. Choose **Tools → Regex Converter** or press **Alt+Shift+C**. If you already changed the language, choose **Convert from** above the pattern to use the previous language as the source.

Choose a target under **Convert to**. For a JavaScript or PCRE expression such as `/abc/gi`, check **Read /pattern/flags** to treat the slashes as delimiters and use the suffix for flags and global matching.

For example, converting Python `(?P<word>\w+)` to JavaScript gives `(?<word>\w+)`. The substitution and extraction templates change from `\g<word>` to `$<word>`. Open the converter from either mode to compare its output.

**Compare all languages** runs the engines on your input and shows match counts, elapsed times including startup, and issues. Select a row to inspect it. Previews show the first 2,000 characters. Matching on one sample cannot guarantee equivalent behavior on other inputs.

**Copy pattern** copies only the pattern. **Load into editor** applies the target language, pattern, flags and templates after both engines run successfully. **Cancel** leaves the editor as it was when the dialog opened.

### View Code

Show a starter snippet for the selected language.

![View Code](Images/Tools-Menu-View-Code.png)

### Copy Results

Copy the output as plain text with Ctrl+Shift+C.

![Copy Results](Images/Tools-Menu-Copy-Results.png)

### Export Results

Save the output as plain text.

![Export Results](Images/Tools-Menu-Export-Results.png)

### Export CSV

Save numbered output lines as comma-separated values.

![Export CSV](Images/Tools-Menu-Export-CSV.png)

### Export TSV

Save numbered output lines as tab-separated values.

![Export TSV](Images/Tools-Menu-Export-TSV.png)

### Export XML

Save each output line as an XML item.

![Export XML](Images/Tools-Menu-Export-XML.png)

### Timing Test

Measure repeated end-to-end evaluations.

![Timing Test](Images/Tools-Menu-Timing-Test.png)
