"""Capture the embedded UI, with a red arrow at each documented control."""
import re
from pathlib import Path
from check_ui import open_view,run,sync_playwright

ROOT=Path('docs/User')
IMAGES=ROOT/'Images'


def slug(name):
    return '-'.join(word[:1].upper()+word[1:] for word in re.findall('[A-Za-z0-9]+',name))


def shot(page,selector,name):
    target=page.locator(selector).first
    if selector.startswith('#categories '):
        target.click()
    target.scroll_into_view_if_needed()
    target.evaluate("""e=>{
      const r=e.getBoundingClientRect();
      const a=document.createElement("div");
      a.id="pointer";
      const right=r.left<180;
      const x=right?Math.min(innerWidth-90,r.right+3):r.left-82;
      const y=Math.max(4,Math.min(innerHeight-32,r.y+r.height/2-14));
      a.style.cssText="position:fixed;z-index:99999;background:#f31821;width:80px;height:28px;clip-path:polygon(0 37%,66% 37%,66% 0,100% 50%,66% 100%,66% 63%,0 63%);left:"+x+"px;top:"+y+"px;transform:rotate("+(right?180:0)+"deg)";
      if(right && r.right>innerWidth-90)a.style.left=(r.left+12)+"px";
      (e.closest("dialog")||document.body).append(a);
    }""")
    page.screenshot(path=IMAGES/(name+'.png'),animations='disabled')
    page.evaluate('document.getElementById("pointer").remove()')


def guide(page,title,description,fields,actions):
    text=f'# {title}\n\n{description}\n'
    for group,items in [('Fields',fields),('Actions',actions)]:
        if not items:continue
        text+=f'\n## {title} {group}\n'
        for label,selector,help_text in items:
            filename=slug(title)+'-'+slug(label)
            shot(page,selector,filename)
            text+=f'\n### {label}\n\n{help_text}\n\n![{label}](Images/{filename}.png)\n'
    (ROOT/(slug(title)+'.md')).write_text(text)


def buttons(parent,items):
    return [(name,parent+' button[title="'+name+'"]',desc) for name,desc in items.items()]


tools={
'Regex Converter':'Press Alt+Shift+C to translate the current pattern, flags and templates. Select the target language, review warnings and compare matches before choosing Load into editor.',
'View Code':'Show a starter snippet for the selected language.',
'Railroad Diagram':'View and export a diagram of the current pattern.',
'Copy Results':'Copy the output as plain text with Ctrl+Shift+C.',
'Export Results':'Save the output as plain text.',
'Export CSV':'Save numbered output lines as comma-separated values.',
'Export TSV':'Save numbered output lines as tab-separated values.',
'Export XML':'Save each output line as an XML item.',
'Timing Test':'Measure repeated end-to-end evaluations.'}
menus={
'File':{
'New Project':'Start with empty editors and retain the current library. Save changes first.',
'Open Project':'Choose a JSON project. The shared expression library stays available when you switch projects.',
'Save Project':'Write JSON to the current project file. Choose a location on the first save.',
'Save Project As':'Choose a different JSON file and use that location for future saves.',
'Sample Project':'Load the sample dates and contact details.',
'Tutorial':'Load the tutorial pattern and input text.',
'Validation Example':'Load the date validation pattern and input text.',
'Split Example':'Load a delimiter pattern and sample text.',
'Parse Nested HTML':'Load the .NET example for balanced nested tags.',
'Read Input Data':'Replace Input Text with a UTF-8 file of up to 10,485,760 characters.',
'Save Input Data':'Save Input Text to a UTF-8 text file.',
'Exit':'Save the session and theme, then close the window. Ctrl+Q also exits.'},
'Edit':{'Undo':'Undo the last supported edit in the focused editor.','Redo':'Restore an undone edit.',
'Cut':'Move selected text to the clipboard.','Copy':'Copy the selection without removing it.',
'Paste':'Insert clipboard text at the cursor or replace the selection.',
'Select All':'Select the entire active text area.','Find and Replace':'Search the active text area for literal text.',
'Insert Unicode':'Open the builder with a Unicode escape. Change the hexadecimal digits and click Insert.'},
'Settings':{'Word Wrap':'Toggle wrapping in the text areas.','Larger Text':'Increase editor text up to 32 pixels.',
'Smaller Text':'Reduce editor text down to 10 pixels.','Reset Settings':'Restore wrapping, 15-pixel text and the Blue theme.'},
'Library':{'Expression Library':'Show saved patterns and recent expressions.','Add Expression':'Name the current pattern and add a description and examples.',
'Edit Expression':'Modify the selected library item.','Read Library':'Replace the list with an array of JSON entries.',
'Append Library':'Add all entries from a JSON library.','Save Library':'Save the list as JSON.',
'Restore Library':'Replace the list with the 500 built-in expressions. Export your custom entries first.'},
'Tools':tools,
'Help':{'About':'Show the application version and project links.','Help':'Open the online guide in the default browser with F1.',
'View Log Files':'Open the local Logs directory. The app keeps today and the previous four UTC days.',
'Test Error Dialog':'When launched by RustRover, open a sample error report to check diagnostics.'}}
flag_notes=['Compile the .NET pattern.','Ignore differences in case.','Apply line anchors at line boundaries.',
'Capture only explicitly named groups.','Request .NET ECMAScript compatibility.','Ignore pattern whitespace and allow comments.',
'Let the dot match newlines.','Search backwards.','Use invariant culture.']


def flags(page,box):
    labels=page.locator('#'+box+' label').all_text_contents()
    return [(label,f'#{box} label:nth-child({i+1})','Optional. '+flag_notes[i]) for i,label in enumerate(labels)]


def design_guide(page):
    categories={
      'Characters':'Choose a character class, a single character, or a custom set. Use Match only if absent to negate it. Set repetitions on the right.',
      'Groups':'Enter a subexpression and choose a capture, balancing group, lookaround, atomic group, or comment. Comments disable repetitions.',
      'Special':'Choose a control character or metacharacter, or enter an octal, hexadecimal, Unicode, or control code.',
      'Position':'Choose a line, string, search, or word boundary. The first two anchors depend on Multiline.',
      'Misc':'Build a conditional with an optional No branch, a backreference, or a comment. X-mode comments require Ignore White.',
      'Repetitions':'Enter the item to repeat. Wrap multiple elements in a non-capturing group to repeat them together. Set n and m for a range and select As few as possible for lazy matching.',
      'Options':'Choose the scope and cycle each checkbox through Off, On, and No Change. These options apply inside the pattern.',
      'Alternatives':'Add, remove, and reorder branches. Clear the checkbox to omit the surrounding non-capturing group.',
      'ASCII':'Hover over a character to see its codes. Select a character and format, then choose Insert or send it to Repetitions.',
      'Substitutions':'Select a replacement token, then choose Insert to add it to the Substitution tab.'}
    page.evaluate('mode("design")')
    page.click('#categories button[title="Characters"]')
    guide(page,'Design Mode','Select a tab and use its controls to build an expression. Each tab keeps its own settings. The builder uses .NET syntax. Support varies by engine.',[
      ('Regex','#fragment','Review or edit the generated text before inserting. Changing a builder control regenerates the preview.')],
      [('Insert','#insert','Insert at the caret or replace the selection in the pattern. Inserting a replacement token opens the Substitution tab.'),
       ('Undock','#dock','Float the builder inside the editor. Drag the blank area beside Dock to move it. Choose Dock to return it to the bottom.')]
      +buttons('#categories',categories))


def workspace(page):
    run(page,'Run Match')
    text='# Stingray Regex Editor Themes\n'
    for name in ['Blue','Dark','Silver']:
        page.select_option('#theme',name)
        page.screenshot(path=IMAGES/(name+'.png'))
        text+=f'\n## {name}\n\n![{name}](Images/{name}.png)\n'
    (ROOT/'Themes.md').write_text(text)
    Path('docs/Images/Dark-Mode.png').write_bytes((IMAGES/'Dark.png').read_bytes())
    page.select_option('#theme','Blue')
    workspace_guide(page)
    analyzer_guide(page)


def workspace_guide(page):
    tabs={'Test Mode':'Return to Input Text and Match Results.','Design Mode':'Build a pattern.',
          'Substitution':'Replace matches and keep the surrounding text. Leave the replacement empty to remove matches. Use `$1` for the first capture or `$&` for the whole match. Clear Global (g) to change only the first match.',
          'Extraction':'Build output from matches alone. Use `$1\\n` to put each first capture on its own line. The template supplies every separator, including the final newline. No matches produce empty output.',
          'Debugger':'Open Debugger to replay the first match or jump to the attempt that got furthest. For example, try `^ID-\\d{3}$` with `ID-12x`. The highlighted digit test fails at offset 5 because it encounters `x`. Select a step, drag the slider, or press Play to follow the pattern and input. To investigate a later example, place the caret in Input Text and choose Try at cursor. This tests only that starting position.\n\nThe replay simulates backtracking using JavaScript character tests. Find first match compares the result with the selected engine. Use Test Mode for the definitive result. POSIX, right-to-left matching, lookbehind, and some engine-specific syntax are unavailable in replay. Long traces stop at a work limit.',
          'Expression Library':menus['Library']['Expression Library'],'Visualizer':'View a railroad diagram of the current pattern.'}
    guide(page,'Main Page','Matches update as you type or paste in Regular Expression or Input Text. Hover over a pattern token for an explanation. The default project finds four dates. Expand a match to see groups and select a group to highlight it. Offsets count UTF-16 units and exclude the end position.',[
      ('Language','#language','Required. Defaults to .NET (C#). Changing language changes the parser and available flags. See [Languages](Languages.md).'),
      ('Theme','#theme','Required. Choose Blue, Dark or Silver. The setting is saved on exit.'),
      ('Regular Expression','#pattern','Required to run a test. Enter up to 65,536 characters without language delimiters.'),
      ('Input Text','#sample','Optional. Enter up to 10,485,760 characters. An empty sample can still match an anchor.'),
      *flags(page,'flags')],buttons('#tabs',tabs)+[
      ('Match','#results summary','Expand the result to see captured groups and highlight the matched text.')])
    guide(page,'Toolbar','Use these shortcuts from any workspace. Hover over an icon to see its command.',[],
        buttons('#toolbar',{k:(menus['File']|menus['Edit']|tools|menus['Help']|{'Reference':'Open the regular expression reference.'})[k] for k in page.locator('#toolbar button').evaluate_all('bs=>bs.map(b=>b.title)')}))


def analyzer_guide(page):
    guide(page,'Regex Analyzer','Hover over a token or group to highlight its source. Right-click a token to edit it. The active engine checks validity as you type. Errors appear in red when their location is known.',[
      ('Show Whitespace','#spaces','Optional. Include whitespace in the tree.')],
      buttons('#analysisBar',{'Collapse':'Close all groups.','Expand':'Show the contents of all groups.'}))
    page.evaluate('token=analyze(pattern.value,false)[0];editToken()')
    guide(page,'Edit Token','Change one part of the expression.',[('Expression','#tokenText','Optional. Up to 65,536 characters, subject to the total pattern limit.')],
          [('Apply','#applyToken','Replace the token.'),('Cancel','#token .ok','Keep the original pattern.')])
    page.evaluate('byId("token").close();mode("design")')
    design_guide(page)
    library_guide(page)


def library_guide(page):
    page.evaluate('mode("library");byId("recent").open=true')
    guide(page,'Expression Library','The editor saves changes automatically in `library.json` beside `settings.json`. All projects share this library. Expand Recent Expressions to reuse up to 30 recent patterns.',[
      ('Filter','#libraryFilter','Type part of a name or description. The first matching entry opens automatically. Clear the filter to see all entries.'),
      ('Library','#entries','Names stay in alphabetical order. Select a name to preview its pattern and examples on the right. Double-click to use it.'),
      ('Recent Expressions','#history','Select a recent pattern to load, save or remove.')],
      buttons('#libraryBar',{'Select':'Load the entry and its flags into Test Mode.','Add':'Create a named entry.','Edit':'Change the selected entry.',
      'Delete':'Remove the selected entry.'})+
      [('Recent '+k,s,d) for k,s,d in buttons('#recentBar',{'Select':'Reuse this pattern.','Add to Library':'Name this recent expression and save it.',
      'Delete':'Remove this expression from history.','Delete All':'Clear the recent list.'})])
    page.evaluate('editEntry(selectedEntry())')
    guide(page,'Edit Expression Library','Save a pattern with its own flags.',[
      ('Name','#entryName','Required. Enter a name of up to 256 characters.'),
      ('Description','#description','Explain what the pattern matches. This text is searchable.'),
      ('Regular Expression','#editPattern','Required. Maximum 65,536 characters.'),
      ('Match Examples','#exampleMatches','Enter examples that should match, one per line.'),
      ('Non-Match Examples','#exampleNonMatches','Enter examples that should fail, one per line.'),
      ('Language','#editLanguage','Required. Select the engine for this entry.'),*flags(page,'editFlags')],
      [('Save','#commit','Update the shared library. Choose Library > Save Library to export a separate copy.'),('Cancel','#editor .ok','Discard this edit.')])
    page.evaluate('byId("editor").close();mode("test")')


def menu_guide(page,name):
    page.locator('nav summary',has_text=name).first.click()
    commands=menus[name]
    items=buttons("nav details[open]",commands)
    if name=='File':
        page.click('nav summary:text-is("Examples")')
        items.insert(4,('Examples','nav details details summary','Expand Examples to open one of the following five projects. Your shared library stays unchanged.'))
    if name=='Help':items[-1]=('Test Error Dialog','#testError',commands['Test Error Dialog'])
    guide(page,name+' Menu','Choose **'+name+'** on the menu bar. Press Escape to close the menu.',[],items)
    page.keyboard.press('Escape')


def dialogs(page):
    for name in menus:
        menu_guide(page,name)
    for title,id_,fields,actions in [
        ('Find and Replace','find',[('Find','#needle','Required literal text, up to 4,096 characters.'),
        ('Replace with','#sub','Optional replacement up to 4,096 characters. Leave blank to remove all occurrences.')],
        [('Find Next','#next','Select the next occurrence, wrapping to the start.'),('Replace All','#change','Replace every occurrence in the active editable field.')]),
        ('View Code','code',[],[('Copy Code','#copyCode','Copy the example to the clipboard.'),('Save Code','#saveCode','Save the snippet to a text file.')]),
        ('Timing Test','timing',[('Iterations','#iterations','Required integer from 0 to 1,000,000. Zero requests no runs.')],
        [('Test','#benchmark','Measure total and average elapsed time, including process startup. Close to stop after the current evaluation.')]),
        ('About','about',[],[('License','#about [data-open=License]','Read the repository license.'),('Website','#about [data-open=Website]','Open the project repository.')])]:
        page.evaluate('name=>execute(name)',title)
        guide(page,title,{'View Code':'Use this snippet as a starting point. Supply the input variable and imports.',
         'Find and Replace':'Search within the most recently focused text editor.','Timing Test':'Measure repeated runs of the same expression.',
         'About':'Check the installed version and open project links.'}[title],fields,actions+
         [('OK' if id_=='about' else 'Close','#'+id_+' .ok','Return to the workspace.')])
        page.keyboard.press('Escape')
    page.evaluate('showReport({operation:"Reading file",report:"Example report"})')
    guide(page,'Error Dialog','Review diagnostics before sharing. Nothing is submitted automatically.',[
      ('What were you doing','#doing','Optional. Describe the steps in up to 1,500 characters. Omit private data.'),
      ('Expected behavior','#expected','Optional. Describe the expected result in up to 1,500 characters.'),
      ('Reproducibility','#frequency','Optional. Choose Unknown, Always, Sometimes or Only Once.')],
      [('Show Details','#toggle','Show or hide the report.'),('Copy Error Report','#copyReport','Copy the report including your notes.'),
       ('Save Error Report','#saveReport','Choose where to save a Markdown report.'),
       ('Report Issue on GitHub','#error [data-open=Issues]','Open an empty issue form. Review and paste the details yourself.'),
       ('View Log File','#error [data-open=Latest]','Open the current daily log.'),('Open Log Folder','#error [data-open=Logs]','Show the log directory.'),
       ('OK','#error .ok','Dismiss the report.')])

if __name__=='__main__':
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
        page=open_view(browser)
        page.set_default_timeout(3500)
        workspace(page)
        dialogs(page)
        browser.close()
