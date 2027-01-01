"""Capture the embedded UI, with a red arrow at each documented control."""
import os
import re
from pathlib import Path
from check_ui import finish,open_view,run,sync_playwright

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
      if(e.id==="rowSplit"){
        a.style.left="25%";
        a.style.top=(r.top-57)+"px";
        a.style.transform="rotate(90deg)";
      }else if(right && r.right>innerWidth-90)a.style.left=(r.left+12)+"px";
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
'Regex Converter':'Open the [Regex Converter](Regex-Converter.md) with Alt+Shift+C to translate the current pattern, flags and templates. Select the target language, review warnings and compare matches before choosing Load into editor.',
'View Code':'Show a starter snippet for the selected language.',
'Railroad Diagram':'Open the [Railroad Diagram](Railroad-Diagram.md) to export Markdown, PNG or PDF.',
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
'Smaller Text':'Reduce editor text down to 10 pixels.','Reset Settings':'Restore wrapping, 15-pixel text, the Blue theme and the original Test Mode layout. The editor saves both divider positions on exit.'},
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
    tabs={'Test Mode':'Return to Input Text and Match Results.','Design Mode':'Use [Design Mode](Design-Mode.md) to build a pattern.',
          'Substitution':'In [Substitution](Substitution.md), replace matches and keep the surrounding text. Leave the replacement empty to remove matches. In .NET, use `$1` for the first capture or `$&` for the whole match. Clear Global (g) to change only the first match.',
          'Extraction':'Use [Extraction](Extraction.md) to build output from matches alone. In .NET, use `$1\\n` to put each first capture on its own line. The template supplies every separator, including the final newline. No matches produce empty output.',
          'Debugger':'Open [Debugger](Debugger.md) to replay the first match or jump to the attempt that got furthest. For example, try `^ID-\\d{3}$` with `ID-12x`. The highlighted digit test fails at offset 5 because it encounters `x`. Select a step, drag the slider, or press Play to follow the pattern and input. To investigate a later example, place the caret in Input Text and choose Try at cursor. This tests only that starting position.\n\nThe replay simulates backtracking using JavaScript character tests. Find first match compares the result with the selected engine. Use Test Mode for the definitive result. POSIX, right-to-left matching, lookbehind, and some engine-specific syntax are unavailable in replay. Long traces stop at a work limit.',
          'Expression Library':menus['Library']['Expression Library'],'Visualizer':'Explore the pattern in the interactive [Visualizer](Visualizer.md).'}
    guide(page,'Main Page','Start with the [Regular Expression Tutorial](Regular-Expression-Tutorial.md) or the [Language Difference Tutorial](Language-Difference-Tutorial.md).\n\nMatches update as you type or paste in Regular Expression or Input Text. Matching spans are highlighted in Input Text. Press F5 to run again. Hover over a colored pattern token for an explanation. The default project finds four dates. Expand a match to see groups and select a group to highlight it. Offsets count UTF-16 units and exclude the end position.',[
      ('Language','#language','Required. Defaults to .NET (C#). Changing language updates the parser and flags. Choose Convert from beside the pattern to translate from the previous language. See [Languages](Languages.md).'),
      ('Theme','#theme','Required. Choose Blue, Dark or Silver. The setting is saved on exit.'),
      ('Regular Expression','#pattern','Required to run a test. Enter up to 65,536 characters without language delimiters.'),
      ('Input Text','#sample','Optional. Enter up to 10,485,760 characters. An empty sample can still match an anchor.'),
      *flags(page,'flags')],buttons('#tabs',tabs)+[
      ('Left pane width','#columnSplit','Drag the vertical divider or focus it and press Left or Right. The left side can occupy 20% to 80% of Test Mode.'),
      ('Top pane height','#rowSplit','Drag the horizontal divider or focus it and press Up or Down. The top can occupy 20% to 80%. Each arrow press changes the split by one percentage point.'),
      ('Match','#results summary','Expand the result to see captured groups and highlight the matched text.')])
    guide(page,'Toolbar','Use these shortcuts from any workspace. Hover over an icon to see its command.',[],
        buttons('#toolbar',{k:(menus['File']|menus['Edit']|tools|menus['Help']|{'Reference':'Open the [Regular Expression Quick Reference](Regular-Expression-Quick-Reference.md) in a separate window.'})[k] for k in page.locator('#toolbar button').evaluate_all('bs=>bs.map(b=>b.title)')}))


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
      ('Description','#description','Optional. Explain what the pattern matches in up to 65,536 characters. This text is searchable.'),
      ('Regular Expression','#editPattern','Required. Maximum 65,536 characters.'),
      ('Match Examples','#exampleMatches','Optional. Enter up to 65,536 characters of examples that should match, one per line.'),
      ('Non-Match Examples','#exampleNonMatches','Optional. Enter up to 65,536 characters of examples that should fail, one per line.'),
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


def settle(page):
    while page.evaluate("messages.some(m=>m.action==='Run')"):
        finish(page)


def feature_guides(page):
    settle(page)
    page.select_option('#language','JavaScript')
    page.fill('#pattern',r'\bORD-([0-9]{4})\b')
    page.fill('#sample','ORD-0042 pending\nORD-0187 sent\nORD-42 invalid')
    settle(page)
    page.screenshot(path=IMAGES/'Order-Matches.png')
    for title,field,value,description in [
        ('Substitution','replacement','Order $1',
         'Change matching text while keeping the rest. Here the first line becomes **Order 0042 pending**. The third line stays unchanged.'),
        ('Extraction','extraction',r'$1\n',
         'Collect only the text generated for each match. Here the output contains 0042 and 0187 on separate lines. Include a separator in the template. It also follows the last match.')]:
        page.evaluate('name=>execute(name)',title)
        page.fill('#'+field,value)
        settle(page)
        guide(page,title,description+' See the [tutorial](Regular-Expression-Tutorial.md) for this example and [Languages](Languages.md) for template syntax.',[
            ('Replacement String' if field=='replacement' else 'Extraction template','#'+field,
             'Optional. Enter up to 65,536 characters. An empty template '+('deletes matched text.' if field=='replacement' else 'produces empty output.')),
            ('Global (g)','#globalMatches','Optional. Select to process every match or clear for the first match only. Both tabs share this setting.')],
            buttons('#substitution',{'Copy template':'Copy the template exactly as entered.',
                'Find':'Search the read-only output for literal text.',
                'Copy result':'Copy the generated output. Input Text stays unchanged.'}))
    page.evaluate('mode("test")')
    page.fill('#pattern',r'^ID-\d{3}$')
    page.fill('#sample','ID-12x')
    page.evaluate('mode("debugger")')
    settle(page)
    guide(page,'Debugger',r'Try `^ID-\d{3}$` on `ID-12x`. The third digit test fails at offset 5. Change x to 3 and compare the last steps. Select a row to inspect the token, input and captures. Replay simulates backtracking with JavaScript character tests. Check actual results in Test Mode. POSIX, right-to-left searches and lookbehind are unsupported. Long traces can stop early.',[
        ('Trace step','#debugRange','Optional. Drag from step 1 to the last recorded step.')],[
        (label,'#debug'+key,note) for label,key,note in [
            ('Find first match','All','Search from the beginning and check the result against the selected engine.'),
            ('Try at cursor','Here','Place the caret in Input Text first. Replay only the attempt starting there.'),
            ('First','First','Return to the beginning of the trace.'),
            ('Previous','Prev','Move back one step.'),
            ('Play','Play','Advance automatically. Choose Pause to stop.'),
            ('Next','Next','Advance one step.'),
            ('Last','Last','Jump to the final recorded step.'),
            ('Closest failure','Focus','Inspect the failure that reached furthest into the input.')]])
    page.evaluate('mode("visualizer")')
    page.fill('#pattern',r'(?<pet>cat|dog)+[A-Z]?')
    page.locator('#diagram').get_by_text('dog',exact=True).hover()
    guide(page,'Visualizer','Follow the paths from left to right. The fork accepts cat or dog, the loop repeats the group, and the bypass makes the final uppercase letter optional. Hover over a shape to highlight its source or hover over a token to locate its shape. Use [Railroad Diagram](Railroad-Diagram.md) for export.',[
        ('Regular Expression','#pattern','Enter a pattern of up to 65,536 characters. The diagram updates as you edit. Switch to Test Mode to change flags and check matches.')],[])
    page.mouse.move(0,0)
    page.evaluate('mode("test")')
    settle(page)
    page.evaluate('execute("Railroad Diagram")')
    settle(page)
    page.wait_for_selector('#railPNG:enabled')
    guide(page,'Railroad Diagram','Choose Tools > Railroad Diagram or use the toolbar. Resize the dialog to inspect a large diagram. For interactive highlighting use [Visualizer](Visualizer.md).',[],[
        ('Actual Size','#railZoom','Show the full-size diagram. Choose Fit to Window to scale it back down.'),
        ('Save Markdown','#railMarkdown','Save Mermaid source in a fenced Markdown block. Open it in a Mermaid-compatible viewer.'),
        ('Save PNG','#railPNG','Save the diagram as a PNG image.'),
        ('Save PDF','#railPDF','Save the diagram as a PDF document.'),
        ('Close','#railroad .ok','Return to the editor.')])
    page.click('#railroad .ok')
    page.fill('#sample','ORD-0042 pending\nord-0187 sent\nORD-42 invalid')
    page.fill('#pattern',r'/ORD-(?<id>[0-9]{4})/gi')
    page.evaluate('mode("substitution")')
    page.fill('#replacement','Order $<id>')
    page.evaluate('execute("Regex Converter")')
    page.check('#useLiteral')
    page.select_option('#convertTo','Python')
    settle(page)
    guide(page,'Regex Converter','Choose Tools > Regex Converter or press Alt+Shift+C. Compare the source on the left with the translation on the right. Review flags, warnings and highlighted matches. Open from Substitution or Extraction to compare output too. See the [Language Difference Tutorial](Language-Difference-Tutorial.md).',[
        ('Convert to','#convertTo','Choose a target other than the current language. The source and translated fields are read-only.'),
        ('Read /pattern/flags','#literalOption','Optional for slash-delimited JavaScript and PCRE patterns. Interpret the delimiters and trailing flags, including g for global output.')],[
        ('Compare all languages','#compareAll','Check each language on the same sample. Select a target to inspect changes, errors and warnings.'),
        ('Load into editor','#loadConversion','Apply the target language, flags, pattern and both templates. Both engines must return results first.'),
        ('Copy pattern','#copyConversion','Copy just the translated pattern. Set flags separately in your application.'),
        ('Cancel','#converter .ok','Close without applying the conversion.')])
    page.screenshot(path=IMAGES/'Language-Comparison.png')
    browser=page.context.browser
    page.close()
    page=browser.new_page(viewport={'width':1100,'height':790})
    page.set_content(Path('assets/Reference.html').read_text(encoding='utf8').replace('/*CSS*/',Path('ui/theme.css').read_text(encoding='utf8')))
    page.screenshot(path=IMAGES/'Regular-Expression-Quick-Reference.png')
    page.close()


if __name__=='__main__':
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'))
        page=open_view(browser)
        page.set_default_timeout(3500)
        workspace(page)
        dialogs(page)
        feature_guides(open_view(browser))
        browser.close()
