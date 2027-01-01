# Design Mode

Select a tab and use its controls to build an expression. Each tab keeps its own settings. The builder uses .NET syntax. Support varies by engine.

## Design Mode Fields

### Replacement String

Optional. Up to 65,536 characters. Blank removes matches. Use `$&` for the match, `$1` for a capture and `${Day}` for a named capture.

![Replacement String](Images/Design-Mode-Replacement-String.png)

### Regex

Review or edit the generated text before inserting. Changing a builder control regenerates the preview.

![Regex](Images/Design-Mode-Regex.png)

## Design Mode Actions

### Insert

Insert at the caret or replace the selection in the pattern. Substitutions targets the replacement field.

![Insert](Images/Design-Mode-Insert.png)

### Undock

Float the builder inside the editor. Drag the blank area beside Dock to move it. Choose Dock to return it to the bottom.

![Undock](Images/Design-Mode-Undock.png)

### Characters

Choose a character class, a single character, or a custom set. Use Match only if absent to negate it. Set repetitions on the right.

![Characters](Images/Design-Mode-Characters.png)

### Groups

Enter a subexpression and choose a capture, balancing group, lookaround, atomic group, or comment. Comments disable repetitions.

![Groups](Images/Design-Mode-Groups.png)

### Special

Choose a control character or metacharacter, or enter an octal, hexadecimal, Unicode, or control code.

![Special](Images/Design-Mode-Special.png)

### Position

Choose a line, string, search, or word boundary. The first two anchors depend on Multiline.

![Position](Images/Design-Mode-Position.png)

### Misc

Build a conditional with an optional No branch, a backreference, or a comment. X-mode comments require Ignore White.

![Misc](Images/Design-Mode-Misc.png)

### Repetitions

Enter the item to repeat. Wrap multiple elements in a non-capturing group to repeat them together. Set n and m for a range and select As few as possible for lazy matching.

![Repetitions](Images/Design-Mode-Repetitions.png)

### Options

Choose the scope and cycle each checkbox through Off, On, and No Change. These options apply inside the pattern.

![Options](Images/Design-Mode-Options.png)

### Alternatives

Add, remove, and reorder branches. Clear the checkbox to omit the surrounding non-capturing group.

![Alternatives](Images/Design-Mode-Alternatives.png)

### ASCII

Hover over a character to see its codes. Select a character and format, then choose Insert or send it to Repetitions.

![ASCII](Images/Design-Mode-ASCII.png)

### Substitutions

Select a replacement token, then choose Insert to put it in Replacement String.

![Substitutions](Images/Design-Mode-Substitutions.png)
