# Regular Expression Quick Reference

Choose **Reference** on the [toolbar](Toolbar.md) to open a separate, resizable window. Keep it beside the editor while you work. Choosing Reference again brings the existing window forward. Its colors follow the editor theme.

![Quick reference tables in the Blue theme](Images/Regular-Expression-Quick-Reference.png)

Scroll to **Assertions** for tests that consume no characters. For example, in JavaScript, `[0-9]+(?= kg)` finds `12` in `12 kg` and leaves the space and unit outside the match. Try `12 lb` to see the assertion fail.

The tables include common character classes, repetition, positions, groups and examples for each language. Check engine-specific behavior with the [Language Difference Tutorial](Language-Difference-Tutorial.md).
