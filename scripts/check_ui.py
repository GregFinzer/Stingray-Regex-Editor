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
    logo = base64.b64encode(Path("assets/Icon.png").read_bytes()).decode()
    projects = [Path("examples",name+".json").read_text() for name in
                ["Sample","Tutorial","DateValidationExample","SplitExample","XML-Parser"]]
    js = "window.messages=[];window.ipc={postMessage:m=>messages.push(JSON.parse(m))};\n"
    js += (ui/"model.js").read_text() + "\n" + (ui/"app.js").read_text()
    js = js.replace("/*EXAMPLES*/",",".join(projects).replace("<","\\u003c"))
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
    result=json.loads(subprocess.check_output(["target/debug/stingray-regex-editor","--evaluate"],
                      input=json.dumps(request).encode()))
    page.evaluate("m=>receive(m)", {"matches":result["Ok"]} if "Ok" in result else {"invalid":result["Err"]})
    return result

def run(page,action):
    page.evaluate("action=>execute(action)",action)
    result=finish(page)
    while page.evaluate("messages.some(m=>m.action==='Run')"):
        result=finish(page)
    return result

def test_live(page):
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

def test(page):
    test_live(page)
    page.click('#toolbar button[title="Reference"]')
    assert page.evaluate("messages.at(-1).action") == "Reference"
    test_splitters(page)
    assert page.input_value("#language")=="DotNet"
    assert len(run(page,"Run Match")["Ok"]["rows"][0])>=4
    run(page,"Replace")
    assert "[25-12-02]" in page.input_value("#output")
    page.evaluate("execute('Validation Example')")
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
    page.evaluate("execute('Design Mode')")
    page.fill("#minimum","1000001")
    page.click("#repeat")
    assert page.is_visible("#validation")
    page.evaluate("execute('Expression Library');execute('Add Expression')")
    page.fill("#description","Test")
    page.click("#commit")
    assert page.locator("#entries option").last.text_content()=="Test"
    page.evaluate("receive({closing:true})")
    assert json.loads(page.evaluate("messages.at(-1).data"))["project"]["library"][-1]["name"]=="Test"
    page.evaluate("execute('Sample Project');theme('Dark')")
    run(page,"Run Match")
    assert page.evaluate("document.body.scrollWidth<=innerWidth")
    page.screenshot(path="target/preview.png")

if __name__=="__main__":
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.environ.get("CHROME","/usr/bin/google-chrome"))
        test(open_view(browser))
        browser.close()
