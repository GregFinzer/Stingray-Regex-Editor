# Debugger

Try `^ID-\d{3}$` on `ID-12x`. The third digit test fails at offset 5. Change x to 3 and compare the last steps. Select a row to inspect the token, input and captures. Replay simulates backtracking with JavaScript character tests. Check actual results in Test Mode. POSIX, right-to-left searches and lookbehind are unsupported. Long traces can stop early.

## Debugger Fields

### Trace step

Optional. Drag from step 1 to the last recorded step.

![Trace step](Images/Debugger-Trace-Step.png)

## Debugger Actions

### Find first match

Search from the beginning and check the result against the selected engine.

![Find first match](Images/Debugger-Find-First-Match.png)

### Try at cursor

Place the caret in Input Text first. Replay only the attempt starting there.

![Try at cursor](Images/Debugger-Try-At-Cursor.png)

### First

Return to the beginning of the trace.

![First](Images/Debugger-First.png)

### Previous

Move back one step.

![Previous](Images/Debugger-Previous.png)

### Play

Advance automatically. Choose Pause to stop.

![Play](Images/Debugger-Play.png)

### Next

Advance one step.

![Next](Images/Debugger-Next.png)

### Last

Jump to the final recorded step.

![Last](Images/Debugger-Last.png)

### Closest failure

Inspect the failure that reached furthest into the input.

![Closest failure](Images/Debugger-Closest-Failure.png)
