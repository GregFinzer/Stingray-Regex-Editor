"""Exercise the embedded view with a real Rust evaluator and simulated native dialogs."""
import base64
import json
import os
from pathlib import Path
import subprocess
from playwright.sync_api import sync_playwright

def open_view(browser):
    page = browser.new_page(viewport={"width": 1220, "height": 820})
    page.on("pageerror",lambda err:print("SCRIPT ERROR",err))
    ui = Path("ui")
    html = (ui/"index.html").read_text().replace("/*CSS*/",(ui/"theme.css").read_text())
    html = html.replace("{{COMMANDS}}",base64.b64encode(Path("assets/Commands.png").read_bytes()).decode())
    logo = base64.b64encode(Path("assets/Icon.png").read_bytes()).decode()
    projects = [Path("examples",name+".json").read_text() for name in
                ["Sample","Tutorial","DateValidationExample","SplitExample","XML-Parser"]]
    js = "window.messages=[];window.ipc={postMessage:m=>messages.push(JSON.parse(m))};\n"
    js += "\n".join((ui/name).read_text() for name in ["model.js","builder.js","railroad.js","converter.js","debugger.js","app.js"])
    page.add_script_tag(path="ui/vendor/mermaid.min.js")
    js = js.replace("/*EXAMPLES*/",",".join(projects).replace("<","\\u003c"))
    js = js.replace("/*LIBRARY*/[]",Path("assets/CommonRegexVersion3.json").read_text(encoding="utf8").replace("<","\\u003c"))
    html = html.replace("{{LOGO}}",logo).replace("/*JS*/",js)
    page.set_content(html.replace("<!--RUSTROVER-->",'<button id="testError" data-action="TestErrorDialog">Test Error Dialog</button>'))
    page.evaluate("receive({preferences:{theme:'Blue'},version:'1.0.0'})")
    return page

def finish(page):
    # Consume the single in-flight request. A newer edit may be dispatched
    # synchronously by receive, just as it is in the desktop adapter.
    request=page.evaluate("""() => {
        const i=messages.findIndex(m=>m.action==='Run');
        return i<0?null:messages.splice(i,1)[0].data;
    }""")
    assert request is not None
    result=json.loads(subprocess.check_output([os.environ.get("EVAL_EXE","target/debug/stingray-regex-editor"),"--evaluate"],
                      input=json.dumps(request).encode()))
    page.evaluate("m=>receive(m)", {"matches":result["Ok"]} if "Ok" in result else {"invalid":result["Err"]})
    return result

def run(page,action):
    page.evaluate("action=>execute(action)",action)
    result=finish(page)
    while page.evaluate("messages.some(m=>m.action==='Run')"):
        result=finish(page)
    return result

def test_converter(page):
    page.keyboard.press("Alt+Shift+c")
    page.select_option("#convertTo","Python")
    while page.evaluate("messages.some(m=>m.action==='Run')"):
        finish(page)
    assert page.input_value("#targetPattern").startswith(r"(?P<Month>")
    assert page.locator("#targetResult mark").count()==4
    page.click("#loadConversion")
    finish(page)
    assert page.input_value("#language")=="Python"
    assert r"\g<Day>" in page.input_value("#replacement")
    page.select_option("#language","JavaScript")
    page.click("#offerConversion")
    while page.evaluate("messages.some(m=>m.action==='Run')"):
        finish(page)
    assert page.is_enabled("#loadConversion")
    page.click("#converter .ok")
    assert page.input_value("#pattern").startswith("(?P<Month>")
    page.fill("#pattern",r"/(?<id>\d+)/gi")
    page.evaluate("execute('Regex Converter')")
    page.check("#useLiteral")
    page.select_option("#convertTo","Python")
    while page.evaluate("messages.some(m=>m.action==='Run')"):
        finish(page)
    assert page.input_value("#targetPattern")==r"(?P<id>\d+)"
    assert "Flags i" in page.inner_text("#targetLabel")
    page.close()

def test_live(page):
    assert page.input_value("#language")=="JavaScript"
    finish(page)
    page.fill("#pattern","(")
    page.fill("#pattern",r"^(?<name>[A-Z]+)\d{2}$")
    page.fill("#sample","ABC12")
    assert "Err" in finish(page)
    assert not page.is_visible("#validation")
    finish(page)
    assert page.input_value("#output")=="ABC12"
    assert page.evaluate("vm.recent.length")==0
    for selector in ["#syntax","#tree"]:
        assert page.locator(selector+" .rx-special").first.evaluate(
            "e=>getComputedStyle(e).backgroundColor")=="rgb(227, 237, 251)"
    page.locator("#pattern").press("End")
    digit=page.locator("#syntax .rx-special").filter(has_text=r"\d").bounding_box()
    page.mouse.move(digit["x"]+3,digit["y"]+5)
    assert "Digit" in page.inner_text("#tokenTip")
    page.locator("#tree summary").first.hover()
    assert page.inner_text("#syntax .hovered")=="(?<name>[A-Z]+)"
    assert page.evaluate("pattern.selectionStart===pattern.value.length")
    page.locator("#sample").press("End")
    page.keyboard.type("3")
    finish(page)
    assert page.input_value("#output")==""
    for field,value,expected in [("pattern",r"\d+","123"),("sample","AB45","45")]:
        page.evaluate("s=>{output.value=s;output.select()}",value)
        page.keyboard.press("Control+c")
        page.locator("#"+field).press("Control+a")
        page.keyboard.press("Control+v")
        assert page.input_value("#"+field)==value
        finish(page)
        assert page.input_value("#output")==expected
    page.fill("#pattern","*abc)")
    finish(page)
    assert page.locator("#syntax .rx-error").all_text_contents()==["*",")"]
    for expr,bad in [("(abc","("),("[abc","["),("[z-a]","-"),("a**","*"),
                     ("a{4,2}","{4,2}"),("abc)",")"),("abc\\","\\")]:
        page.fill("#pattern",expr)
        assert "Err" in finish(page)
        assert page.locator("#syntax .rx-error").all_text_contents()==[bad]
        assert page.locator("#tree .rx-error").all_text_contents()==[bad]
    page.fill("#pattern", "😀"*100+r"\d+")
    page.evaluate("execute('Word Wrap');pattern.scrollLeft=pattern.scrollWidth")
    page.evaluate("new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())))")
    assert page.evaluate("syntax.scrollLeft>0 && syntax.scrollLeft===pattern.scrollLeft")
    page.evaluate("execute('Word Wrap')")
    finish(page)
    page.fill("#pattern","")
    assert not page.locator(".rx-error").count()
    assert not page.is_visible("#validation")
    page.evaluate("execute('Sample Project')")
    finish(page)

def test_visualizer(page):
    assert not page.locator("header img").count()
    assert page.is_visible('#tabs [title="Test Mode"] .commandIcon')
    assert not page.locator("#toolbar button, #tabs button, nav button:not(#testError)").evaluate_all(
        "buttons=>buttons.filter(b=>!b.querySelector('.commandIcon')).map(b=>b.title)")
    page.click('#tabs [title="Debugger"] + [title="Visualizer"]')
    assert page.locator("main > section:visible").evaluate_all("els=>els.map(e=>e.id)")==["expression","visualPanel"]
    assert not page.is_visible("#flags")
    page.fill("#pattern",r"(?<pet>cat|dog)+[A-Z]?ab{2,4}")
    page.evaluate("pattern.setSelectionRange(1,3)")
    for label,source in [("(?<pet>","(?<pet>cat|dog)"),("dog","dog"),("+","+"),
                         ("[A-Z]","[A-Z]"),("a","a"),("b","b"),("{2,4}","{2,4}")]:
        page.locator("#diagram").get_by_text(label,exact=True).hover()
        assert page.evaluate("String([...CSS.highlights.get('rail')][0])")==source
        assert page.evaluate("[pattern.selectionStart,pattern.selectionEnd]")==[1,3]
    page.hover("#pattern")
    assert not page.evaluate("CSS.highlights.has('rail')")
    def hover_source(text,occurrence=0):
        box=page.locator("#syntax").get_by_text(text,exact=True).nth(occurrence).bounding_box()
        page.mouse.move(box["x"]+box["width"]/2,box["y"]+box["height"]/2)
        return page.locator("#diagram .hot").evaluate_all(
            "els=>els.map(e=>pattern.value.slice(e.dataset.start,e.dataset.end))")
    for text,source in [("dog","dog"),(")", "(?<pet>cat|dog)"),("|","|"),("+","+"),
                        ("Z","[A-Z]"),("a","a"),("b","b"),("{2,4}","{2,4}")]:
        assert hover_source(text)==[source],text
        assert page.evaluate("[pattern.selectionStart,pattern.selectionEnd]")==[1,3]
    page.fill("#pattern",r"\d-\d")
    assert hover_source(r"\d",1)==[r"\d"]
    assert page.locator("#diagram .hot").get_attribute("data-start")=="3"
    page.hover("#pattern")
    assert not page.locator("#diagram .hot").count()
    page.fill("#pattern","(")
    assert not page.is_visible("#diagram svg")
    page.fill("#pattern","abc")
    assert page.is_visible("#diagram svg")
    page.click('#tabs [title="Test Mode"]')
    assert page.input_value("#pattern")=="abc" and page.is_visible("#tree button")
    page.close()

def test_railroad(page):
    button = page.locator('#toolbar button[title="Railroad Diagram"]')
    page.fill("#pattern","")
    button.click()
    assert page.inner_text("#validation")=="Please enter a regular expression."
    page.fill("#pattern","(")
    assert "Err" in run(page,"Railroad Diagram")
    assert page.inner_text("#validation")=="Please correct the regular expression."
    assert not page.is_visible("#railroad")
    page.fill("#pattern",r"^(?<pet>cat|dog)+[A-Z]?\d{2,4}$")
    button.click()
    finish(page)
    finish(page)
    page.wait_for_selector("#railPNG:enabled")
    assert page.evaluate("getComputedStyle(railroad).resize")=="both"
    assert page.evaluate("""() => new DOMParser().parseFromString(
        decodeURIComponent(railImage.src.split(',')[1]), 'image/svg+xml'
    ).documentElement.textContent.includes('(?<pet>')""")
    page.click("#railZoom")
    page.click("#railMarkdown")
    kind, source = page.evaluate("messages.at(-1).data")
    assert kind=="Markdown" and source.startswith("~~~mermaid\nflowchart LR")
    assert all(label in source for label in ["cat","dog","One or more","skip",r"\d","Repeat 2 to 4 times"])
    for kind, signature in [("PNG",b"\x89PNG\r\n\x1a\n"),("PDF",b"%PDF-")]:
        page.click("#rail"+kind)
        name, data = page.evaluate("messages.at(-1).data")
        assert name==kind and base64.b64decode(data).startswith(signature)
    page.click("#railroad .ok")
    page.evaluate("execute('Sample Project')")
    finish(page)

def test_splitters(page):
    pane = page.locator("#expression")
    original = pane.bounding_box()
    for selector, dx, dy in [("#columnSplit", 120, 0), ("#rowSplit", 0, 75)]:
        bar = page.locator(selector).bounding_box()
        x, y = bar["x"] + 2, bar["y"] + 2
        page.mouse.move(x, y)
        page.mouse.down()
        page.mouse.move(x + dx, y + dy, steps=5)
        page.mouse.up()
    resized = pane.bounding_box()
    assert abs(resized["width"] - original["width"] - 120) < 1
    assert abs(resized["height"] - original["height"] - 75) < 1
    session = page.evaluate("() => { receive({closing:true}); return messages.at(-1).data }")
    page.evaluate("execute('Reset Settings')")
    assert pane.bounding_box() == original
    page.evaluate("session => receive({session})", session)
    assert pane.bounding_box() == resized
    page.locator("#columnSplit").press("ArrowLeft")
    assert pane.bounding_box()["width"] < resized["width"]
    page.evaluate("execute('Reset Settings')")

def test_builder(page):
    page.evaluate("execute('Design Mode')")
    panel=page.locator(".builderPage:visible")
    def tab(name):
        page.get_by_role("tab",name=name,exact=True).click()
    def choose(label):
        panel.get_by_text(label,exact=True).click()
    def preview(value):
        assert page.input_value("#fragment")==value, page.input_value("#fragment")
    def fill(label,value):
        panel.locator("input[aria-label]").and_(panel.get_by_label(label,exact=True)).fill(value)

    preview(r"\w")
    choose("Match only if absent")
    choose(r"Named Class \p{Class}")
    panel.locator("select").select_option("Lu")
    preview(r"\P{Lu}")
    choose("Class Subtraction [a-z-[aeiou]]")
    choose("Between n and m {n,m}")
    choose("As few as possible ?")
    preview("[^a-z-[aeiou]]{1,3}?")
    fill("n","4")
    preview("[^a-z-[aeiou]]{4,4}")
    tab("Groups")
    fill("Subexpression in Group","ab")
    fill("Name","letters")
    choose("One or more +")
    preview("(?<letters>ab)+")
    choose("Comment (?#)")
    preview("(?#ab)")
    tab("Special")
    fill(r"Unicode \u0041","A")
    preview(r"\u000A")
    fill(r"Control Char \cA","[")
    preview(r"\c")
    fill(r"Control Char \cA","z")
    preview(r"\cz")
    tab("Position")
    choose(r"End of string \z")
    preview(r"\z")
    tab("Misc")
    choose("No:")
    preview("(?(Expression)Yes)")
    fill("Group name","test")
    preview(r"\k<test>")
    choose("Comment group (?#)")
    preview("(?#Comment)")
    tab("Repetitions")
    fill("Item to repeat","xy")
    choose("Use non-capturing group")
    choose("Any number *")
    preview("(?:xy)*")
    tab("Options")
    preview("(?-imsnx:)")
    choose("Ignore Case i")
    preview("(?i-msnx:)")
    choose("Ignore Case i")
    preview("(?-msnx:)")
    tab("Alternatives")
    fill("New alternative","Three")
    choose("Add")
    choose("Move Up")
    preview("(?:One|Three|Two)")
    choose("Delete")
    preview("(?:One|Two)")
    tab("ASCII")
    assert panel.locator(".asciiGrid button").count()==128
    choose("A")
    choose("Octal")
    preview(r"\101")
    choose("Repetitions ...")
    preview(r"\101*")
    tab("Substitutions")
    assert not page.is_visible("#replacement")
    page.evaluate("byId('replacement').select()")
    choose("Entire match $&")
    page.click("#insert")
    assert page.input_value("#replacement")=="$&"
    assert page.is_visible("#replacement")
    page.click('#tabs button[title="Design Mode"]')
    tab("Characters")
    preview("[^a-z-[aeiou]]{4,4}")
    page.fill("#fragment","abc")
    page.click("#dock")
    page.click("#dock")
    preview("abc")
    page.evaluate("pattern.select()")
    page.click("#insert")
    assert page.input_value("#pattern")=="abc"
    page.evaluate("execute('Insert Unicode')")
    preview(r"\u0020")
    page.set_viewport_size({"width":910,"height":620})
    for button in page.locator("#categories button").all():
        button.click()
        assert page.evaluate("choices.scrollWidth<=choices.clientWidth && document.body.scrollWidth<=innerWidth")
    page.set_viewport_size({"width":1220,"height":820})


def test_input_highlights(page):
    finish(page)
    marks=page.locator("#matchLayer mark")
    assert marks.count()==4
    assert marks.first.locator("span").all_text_contents()==["12","25","02"]
    assert page.locator("#sample").evaluate("e=>getComputedStyle(e).backgroundColor")=="rgba(0, 0, 0, 0)"
    page.fill("#pattern",r"ID-((\d+))")
    assert marks.count()==0
    page.fill("#sample","😀 ID-12 ID-13\nnone\n  ID-34")
    finish(page)
    finish(page)
    assert marks.all_text_contents()==["ID-12","ID-13","ID-34"]
    assert page.evaluate("matchLayer.textContent===sample.value+'\\n'")
    run(page,"Validate")
    assert marks.all_text_contents()==["ID-12","ID-34"]
    assert page.evaluate("matchLayer.textContent===sample.value+'\\n'")
    page.fill("#pattern",r"(?=ID-)")
    finish(page)
    assert page.locator("#matchLayer .boundary").count()==3
    page.fill("#sample",("x"*120+"ID-77\n")*60)
    run(page,"Run Match")
    assert marks.count()==60
    page.evaluate("execute('Word Wrap');execute('Larger Text');sample.scrollTo(300,500)")
    page.evaluate("new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())))")
    assert page.evaluate("matchLayer.scrollTop===sample.scrollTop && sample.scrollTop>0")
    assert page.evaluate("matchLayer.scrollLeft===sample.scrollLeft && sample.scrollLeft>0")
    page.fill("#pattern","(")
    finish(page)
    assert marks.count()==0
    page.close()

def test_templates(page):
    finish(page)
    assert page.locator("#tabs button").all_text_contents()[1:4]==["Design Mode","Substitution","Extraction"]
    page.select_option("#language","JavaScript")
    page.fill("#pattern",r"\bORD-([0-9]{4})\b")
    page.fill("#sample","ORD-0042 pending\nORD-0187 sent\nORD-42 invalid")
    page.click('#tabs button[title="Substitution"]')
    page.fill("#replacement","Order $1")
    finish(page)
    finish(page)
    assert page.input_value("#output")=="Order 0042 pending\nOrder 0187 sent\nORD-42 invalid"
    assert page.locator("#matchLayer mark").all_text_contents()==["ORD-0042","ORD-0187"]
    page.uncheck("#globalMatches")
    finish(page)
    assert page.input_value("#output")=="Order 0042 pending\nORD-0187 sent\nORD-42 invalid"
    page.click('#tabs button[title="Extraction"]')
    finish(page)
    page.fill("#extraction",r"$1\n")
    assert page.input_value("#output")=="0042\n"
    assert page.locator("#matchLayer mark").all_text_contents()==["ORD-0042"]
    page.check("#globalMatches")
    finish(page)
    assert page.input_value("#output")=="0042\n0187\n"
    assert page.locator("#matchLayer mark").count()==2
    page.fill("#extraction","$1,")
    assert page.input_value("#output")=="0042,0187,"
    page.click("#copyOutput")
    assert page.evaluate("messages.at(-1).data")=="0042,0187,"
    page.evaluate("receive({closing:true})")
    project=json.loads(page.evaluate("messages.at(-1).data"))["project"]
    assert project["extraction"]=="$1," and project["replacement"]=="Order $1"
    page.fill("#sample","no orders here")
    finish(page)
    assert page.locator("#matchLayer mark").count()==0
    assert page.input_value("#output")==""
    page.click('#tabs button[title="Substitution"]')
    finish(page)
    assert page.input_value("#output")=="no orders here"
    page.set_viewport_size({"width":910,"height":620})
    assert page.evaluate("document.body.scrollWidth<=innerWidth && pattern.clientHeight>=40")
    page.close()

def test_edit_toolbar(page):
    # Exercise wider font metrics even on systems with Segoe UI installed.
    wider = page.add_style_tag(content="header label { letter-spacing: 1px }")
    for width in [910,961,1001,1051,1220]:
        page.set_viewport_size({"width":width,"height":700})
        assert page.evaluate("document.body.scrollWidth<=innerWidth"), width
        assert page.evaluate("byId('theme').getBoundingClientRect().right<=innerWidth")
    wider.evaluate("style=>style.remove()")
    def click(name):
        page.click(f'#toolbar button[title="{name}"]')
    page.fill("#sample","original")
    click("Select All")
    click("Copy")
    assert page.evaluate("messages.at(-1)")=={"action":"Copy","data":"original"}
    click("Paste")
    assert page.evaluate("messages.at(-1).action")=="Paste"
    page.evaluate("receive({paste:'changed'})")
    assert page.input_value("#sample")=="changed"
    click("Undo")
    assert page.input_value("#sample")=="original"
    click("Redo")
    assert page.input_value("#sample")=="changed"
    click("Find and Replace")
    assert page.is_visible("#find")
    page.close()

def test(page):
    test_live(page)
    test_railroad(page)
    page.click('#toolbar button[title="Reference"]')
    assert page.evaluate("messages.at(-1).action") == "Reference"
    test_splitters(page)
    assert page.input_value("#language")=="DotNet"
    assert len(run(page,"Run Match")["Ok"]["rows"][0])>=4
    run(page,"Replace")
    assert "[25-12-02]" in page.input_value("#output")
    page.click('nav summary:text-is("File")')
    page.click('nav summary:text-is("Examples")')
    assert page.locator("nav details details button").all_text_contents()==[
        "Sample Project","Tutorial","Validation Example","Split Example","Parse Nested HTML"]
    page.click('nav button[title="Validation Example"]')
    assert not page.locator("nav details[open]").count()
    assert page.locator("#tabs button").count()==7
    assert page.locator("#toolbar button").evaluate_all("bs=>bs.map(b=>b.title)")==[
        "New Project","Open Project","Save Project","Undo","Redo","Cut","Copy","Paste","Select All",
        "Find and Replace","View Code","Railroad Diagram","Timing Test","Reference","Help"]
    assert page.locator("#analysisBar button").all_text_contents()==["Collapse","Expand"]
    assert not set(page.locator('nav details:has(> summary:text-is("Tools")) button').all_text_contents()).intersection(
        {"Run Match","Partial Match","Exclude Match","Replace","Validate","Split","Design Mode"})
    run(page,"Validate")
    assert "Invalid" in page.input_value("#output")
    page.evaluate("execute('Split Example')")
    run(page,"Split")
    assert "Dog\n|\nCat" in page.input_value("#output")
    page.fill("#pattern","[")
    assert "Err" in run(page,"Run Match")
    assert page.is_visible("#validation")
    page.fill("#pattern","DogCat")
    for action in ["Partial Match","Exclude Match"]:
        page.evaluate("pattern.setSelectionRange(0,3)")
        assert run(page,action)["Ok"]["rows"][0]
    test_builder(page)
    test_library(page)
    page.evaluate("execute('Sample Project');theme('Dark')")
    run(page,"Run Match")
    assert page.evaluate("document.body.scrollWidth<=innerWidth")
    page.screenshot(path="target/preview.png")

def test_library(page):
    page.evaluate("execute('Expression Library')")
    names=page.locator("#entries option")
    assert names.count()==500
    assert page.inner_text("#entryHeading")==names.first.text_content()
    assert page.evaluate("vm.library.every((e,i,a)=>!i||nameOrder.compare(a[i-1].name,e.name)<=0)")
    page.fill("#libraryFilter","DOTTED DOMAIN")
    assert page.inner_text("#entryHeading")=="Email Address"
    assert page.inner_text("#entryMatches")=="a@example.com\ndev+tag@sub.example.org"
    page.fill("#libraryFilter","unmatched search string")
    assert names.count()==0 and page.is_hidden("#entryDetails")
    assert page.is_disabled('#libraryBar [title="Edit"]')
    page.click('#libraryBar [title="Add"]')
    page.fill("#entryName","Test")
    page.fill("#description","Custom test entry")
    page.fill("#editPattern","^abc$")
    page.fill("#exampleMatches","abc")
    page.fill("#exampleNonMatches","def\nghi")
    page.click("#commit")
    assert names.count()==501 and page.inner_text("#entryHeading")=="Test"
    page.evaluate("receive({closing:true})")
    session=page.evaluate("messages.at(-1).data")
    assert "library" not in json.loads(session)["project"]
    library=page.evaluate("messages.filter(m=>m.action==='StoreLibrary').at(-1).data")
    assert len(json.loads(library))==501
    old_session=json.loads(session)
    old_session["project"]["library"]=[dict(name="Migrated",pattern="abc",language="DotNet",flags="")]
    page.evaluate("session=>receive({session,library:null})",json.dumps(old_session))
    assert page.inner_text("#entryHeading")=="Migrated"
    assert page.evaluate("JSON.parse(messages.filter(m=>m.action==='StoreLibrary').at(-1).data)[0].name")=="Migrated"
    page.evaluate("library=>receive({library})",library)
    page.evaluate("execute('Tutorial')")
    page.select_option("#language","Python")
    page.click('#toolbar button[title="New Project"]')
    assert page.input_value("#language")=="Python"
    assert page.evaluate("vm.project.flags")==""
    assert page.evaluate("vm.library.length")==501
    page.evaluate("execute('Restore Library');execute('Expression Library')")
    page.evaluate("([session,library])=>receive({session,library})",[session,library])
    page.fill("#libraryFilter","custom test entry")
    assert names.count()==1 and page.inner_text("#entryNonMatches")=="def\nghi"
    page.click('#libraryBar [title="Edit"]')
    page.fill("#entryName","AAA Test")
    page.click("#commit")
    assert page.inner_text("#entryHeading")=="AAA Test"
    page.click('#libraryBar [title="Select"]')
    assert page.input_value("#pattern")=="^abc$"
    page.evaluate("execute('Expression Library')")
    page.fill("#libraryFilter","AAA Test")
    page.click('#libraryBar [title="Delete"]')
    assert names.count()==0
    page.fill("#libraryFilter","")
    assert names.count()==500
    page.evaluate("loadFile('Library',JSON.stringify([{name:'Legacy',pattern:'abc',language:'DotNet',flags:''}]))")
    assert names.count()==1 and page.inner_text("#entryHeading")=="Legacy"
    page.evaluate("execute('Restore Library')")
    assert names.count()==500 and page.inner_text("#entryHeading")==names.first.text_content()

def test_debugger(page):
    finish(page)
    page.select_option("#language","JavaScript")
    page.fill("#pattern",r"^ID-\d{3}$")
    page.fill("#sample","ID-12x")
    page.click('#tabs button[title="Extraction"] + button[title="Debugger"]')
    finish(page)
    finish(page)
    assert page.is_visible("#sample") and page.is_visible("#pattern")
    assert page.inner_text("#debugPattern mark")==r"\d{3}"
    assert page.inner_text("#debugInput mark")=="x"
    assert "Offset 5" in page.inner_text("#debugDetail")
    page.screenshot(path="target/debugger.png")
    page.click("#debugFirst")
    assert page.input_value("#debugRange")=="1"
    page.click("#debugNext")
    assert page.input_value("#debugRange")=="2"
    page.click("#debugFocus")
    assert 'found "x"' in page.inner_text("#debugDetail")
    page.fill("#pattern",r"(a+)ab")
    page.fill("#sample","aaab aax")
    finish(page)
    finish(page)
    assert page.inner_text("#debugResult")=="Match at 0"
    assert '1 = "aa"' in page.inner_text("#debugCaptures")
    assert "Backtrack" in page.inner_text("#debugSteps")
    page.evaluate("sample.setSelectionRange(5,5)")
    page.click("#debugHere")
    assert "Tried only offset 5" in page.inner_text("#debugResult")
    assert page.inner_text("#debugInput mark")=="x"
    page.fill("#pattern","(")
    finish(page)
    assert not page.is_visible("#debugBody") and page.is_visible("#validation")
    page.fill("#pattern","")
    assert "Enter a regular expression" in page.inner_text("#debugResult")
    for pattern,sample,expected in [
        (r"(?<part>ab|a)\k<part>","zaa",[1,3]),
        (r"(?=a)(?!b)a+?b","aaab",[0,4]),
        (r"^(?:ab?)*$","aba",[0,3]),
        (r"^a{0}b$","b",[0,1]),
        (r"(?:a?)*","",[0,0]),
        (r"[a-z]{2,4}\d","🙂abc9",[2,6]),
    ]:
        result=page.evaluate("""([pattern,sample])=>debugTrace({
            pattern,sample,language:"JavaScript",flags:""
        }).matched""",[pattern,sample])
        assert result==expected,pattern
    assert page.evaluate("""debugTrace({pattern:"(a+)+b",sample:"a".repeat(30),
        language:"JavaScript",flags:""}).truncated""")
    page.close()

if __name__=="__main__":
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.environ.get("CHROME","/usr/bin/google-chrome"))
        test_edit_toolbar(open_view(browser))
        test_visualizer(open_view(browser))
        test_debugger(open_view(browser))
        test_converter(open_view(browser))
        test_input_highlights(open_view(browser))
        test_templates(open_view(browser))
        test(open_view(browser))
        browser.close()
