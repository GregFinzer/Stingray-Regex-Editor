# Design Mode

Select a category and a fragment. Edit the fragment, then choose Insert. An ellipsis wraps the current selection. Syntax support depends on the engine.

## Design Mode Fields

### Replacement String

Optional. Up to 65,536 characters. Blank removes matches. Use `$&` for the match, `$1` for a capture and `${Day}` for a named capture.

![Replacement String](Images/Design-Mode-Replacement-String.png)

### Regex

Optional builder fragment, up to 4,096 characters.

![Regex](Images/Design-Mode-Regex.png)

### Minimum

Required for Apply range. Enter 0 to 1,000,000.

![Minimum](Images/Design-Mode-Minimum.png)

### Maximum

Required for Apply range. Enter Minimum through 1,000,000.

![Maximum](Images/Design-Mode-Maximum.png)

### Lazy

Optional. Prefer the shortest repetition.

![Lazy](Images/Design-Mode-Lazy.png)

## Design Mode Actions

### Insert

Insert at the selection or caret.

![Insert](Images/Design-Mode-Insert.png)

### Apply range

Append a bounded quantifier to the fragment.

![Apply range](Images/Design-Mode-Apply-Range.png)

### Fragment choices

Select a fragment to preview its syntax. No text is inserted until you choose Insert.

![Fragment choices](Images/Design-Mode-Fragment-Choices.png)

### Characters

Choose character classes and sets.

![Characters](Images/Design-Mode-Characters.png)

### Groups

Wrap a selection in a group or insert a reference.

![Groups](Images/Design-Mode-Groups.png)

### Special

Insert escapes for control characters and punctuation.

![Special](Images/Design-Mode-Special.png)

### Position

Choose anchors or assertions.

![Position](Images/Design-Mode-Position.png)

### Misc

Choose comments, conditionals, Unicode or hex escapes.

![Misc](Images/Design-Mode-Misc.png)

### Repetitions

Choose a quantifier.

![Repetitions](Images/Design-Mode-Repetitions.png)

### Options

Set inline flags for compatible engines.

![Options](Images/Design-Mode-Options.png)

### Alternatives

Choose alternative branches.

![Alternatives](Images/Design-Mode-Alternatives.png)

### ASCII

Choose a hexadecimal code from 00 to 7F.

![ASCII](Images/Design-Mode-ASCII.png)

### Substitutions

Insert a substitution in Replacement String.

![Substitutions](Images/Design-Mode-Substitutions.png)
