const byId=id=>document.getElementById(id);
const send=(action,data)=>window.ipc.postMessage(JSON.stringify({action,data}));
const log=label=>send("Log",label);
const vm=new EditorViewModel();
const pattern=byId("pattern"), sample=byId("sample"), output=byId("output");
const statusLine=byId("status");
const actions=["Run Match","Partial Match","Exclude Match","Replace","Validate","Split"];
const modes={"Test Mode":"test","Design Mode":"design",Substitution:"substitution",Extraction:"extraction",Debugger:"debugger",Visualizer:"visualizer","Expression Library":"library"};
const projects=["Sample Project","Tutorial","Validation Example","Split Example","Parse Nested HTML"];
const menus={
 File:["New Project","Open Project","Save Project","Save Project As","Examples","Read Input Data","Save Input Data","Exit"],
 Edit:["Undo","Redo","Cut","Copy","Paste","Select All","Find and Replace","Insert Unicode"],
 Settings:["Word Wrap","Larger Text","Smaller Text","Reset Settings"],
 Library:["Expression Library","Add Expression","Edit Expression","Read Library","Append Library","Save Library","Restore Library"],
 Tools:["Regex Converter","View Code","Railroad Diagram","Copy Results","Export Results","Export CSV","Export TSV","Export XML","Timing Test"],
 Help:["About","Help","View Log Files"]
};
// Rows of the 8 x 8 IconEX V Collection sprite in assets/Commands.png.
const commandIcons=[
  "New Project","Open Project","Save Project","Save Project As","Sample Project","Tutorial","Validation Example","Split Example",
  "Parse Nested HTML","Read Input Data","Save Input Data","Exit","Undo","Redo","Cut","Copy",
  "Paste","Select All","Find and Replace","Insert Unicode","Word Wrap","Larger Text","Smaller Text","Reset Settings",
  "Expression Library","Add Expression","Edit Expression","Read Library","Append Library","Save Library","Restore Library","Test Mode",
  "Run Match","Partial Match","Exclude Match","Replace","Validate","Split","Design Mode","Regex Converter",
  "View Code","Railroad Diagram","Copy Results","Export Results","Export CSV","Export TSV","Export XML","Timing Test",
  "About","Help","View Log Files","Reference","Substitution","Extraction","Debugger","Visualizer",
  "Find","Select","Add","Edit","Delete","Up","Down","Delete All",
];
function addCommandIcon(b,label){
  const index=commandIcons.indexOf(label);
  if(index<0)return;
  const icon=element("span",b);
  icon.className="commandIcon";
  icon.setAttribute("aria-hidden","true");
  icon.style.backgroundPosition=(index%8*100/7)+"% "+(Math.floor(index/8)*100/7)+"%";
}
function element(tag,parent,text){
  const node=document.createElement(tag);
  if(text!==undefined)node.textContent=text;
  parent.append(node);
  return node;
}
function button(parent,label,handler,compact=false){
  const b=element("button",parent);
  b.title=label;
  if(compact)b.setAttribute("aria-label",label);
  if(!parent.closest(".scroll")){
    const aliases={"Copy template":"Copy","Copy result":"Copy","Add to Library":"Add Expression"};
    addCommandIcon(b,Object.hasOwn(aliases,label)?aliases[label]:label);
  }
  if(!compact)b.append(label);
  b.onclick=()=>handler(label);
  return b;
}
function initializeMenus(){
  for(const [name,items] of Object.entries(menus)){
    const menu=element("details",byId("menus"));
    element("summary",menu,name).accessKey=name[0].toLowerCase();
    const list=element("div",menu);
    for(const item of items){
      if(item==="Examples"){
        const submenu=element("details",list);
        element("summary",submenu,item);
        for(const project of projects)button(submenu,project,execute);
      }else button(list,item,execute);
    }
    if(name==="Help"&&byId("testError"))list.append(byId("testError"));
  }
  for(const name of [...menus.File.slice(0,3),...menus.Edit.slice(0,7),"View Code","Railroad Diagram","Timing Test","Reference","Help"])
    button(byId("toolbar"),name,execute,true);
  for(const name of Object.keys(modes))button(byId("tabs"),name,execute).className="modeTab";
  document.addEventListener("click",e=>{
    const b=e.target.closest("button,summary");
    if(b)log(b.closest(".scroll")?"Select result or token":b.title||b.id||b.textContent);
    for(const menu of document.querySelectorAll("nav details"))if(!menu.contains(e.target.closest("summary")))menu.open=false;
  },true);
  document.addEventListener("input",e=>{
    log("Edit "+(e.target.id||"option"));
    if(e.target.hasAttribute("aria-invalid"))clearErrors();
  });
}
function clearErrors(){
  document.querySelectorAll("[aria-invalid]").forEach(n=>n.removeAttribute("aria-invalid"));
  document.querySelectorAll("ul").forEach(list=>{list.hidden=true;list.replaceChildren();});
}
function invalid(id,message){
  const field=byId(id);
  field.setAttribute("aria-invalid","true");
  const dialog=field.closest("dialog");
  const list=dialog?dialog.querySelector("ul"):byId("validation");
  element("li",list,message);
  list.hidden=false;list.scrollIntoView({block:"nearest"});
  log("Validation failed "+id);
}
let templateField=null,previewMatches=null;
function mode(name,refresh=true){
  const previous=templateField;
  templateField=name==="substitution"?byId("replacement"):name==="extraction"?byId("extraction"):null;
  const workspace=byId("workspace");
  const wasVisualizer=workspace.classList.contains("visualizer");
  workspace.className=name;
  debuggerView.reset();
  workspace.classList.toggle("transform",!!templateField);
  (name==="design"?byId("workspace"):byId("expression")).append(byId("flags"));
  for(const b of byId("tabs").querySelectorAll(".modeTab")){
    const selected=modes[b.title]===name;
    b.classList.toggle("active",selected);
    b.setAttribute("aria-pressed",selected);
    if(selected)b.scrollIntoView({inline:"nearest",block:"nearest"});
  }
  clearRailHighlight();
  if(name==="visualizer")focused=pattern;
  if(name==="visualizer"||wasVisualizer)renderTree();
  if(name==="library")refreshLists();
  if(templateField){
    const title=name==="extraction"?"Extraction":"Substitution";
    byId("templateTitle").textContent=title;
    output.setAttribute("aria-label",title+" result");
    byId("preview").prepend(output);
    focused=templateField;
    liveMatch(false);
  }else if(previous){
    byId("search").append(output);
    output.setAttribute("aria-label","Output");
    focused=pattern;
    resetResults();
    if(refresh&&name!=="debugger")liveMatch(false);
  }
  if(name==="debugger")liveMatch(false);
}
function flags(target,language,active){
  const box=byId(target);box.replaceChildren();
  for(const flag of languages[language][1]){
    const label=element("label",box);
    const input=element("input",label);
    input.type="checkbox";input.value=flag;input.checked=active.includes(flag);
    label.append(options[flag]);
  }
}
function checked(id){return [...byId(id).querySelectorAll(":checked")].map(c=>c.value).join("");}
function sync(){
  for(const field of ["pattern","replacement","extraction","sample","language"])vm.project[field]=byId(field).value;
  vm.project.flags=checked("flags");
  vm.project.globalMatches=byId("globalMatches").checked;
}
function bind(){
  for(const field of ["pattern","replacement","extraction","sample","language"])byId(field).value=vm.project[field];
  byId("globalMatches").checked=vm.project.globalMatches!==false;
  flags("flags",vm.project.language,vm.project.flags);
  refreshLists();liveMatch(true);
}
function resetResults(){
  previewMatches=null;
  byId("matchLayer").replaceChildren();
  output.value="";byId("results").replaceChildren();statusLine.textContent="Ready";
  if(templateField)updatePreview();
}
// The desktop adapter accepts only one Run at a time. Coalesce edits while
// it is busy and discard both successes and failures for superseded input.
let pending=null,benchmark=null,queued=null;
function liveMatch(patternChanged){
  if(debuggerView.active())debuggerView.reset();
  byId("offerConversion").hidden=true;
  if(patternChanged){patternError="";renderTree();}
  if(pattern.value)return run("Run Match",true);
  clearErrors();resetResults();
  queued=null;
  if(pending)pending.stale=true;
}
function dispatch(){
  if(pending||benchmark)return;
  if(!queued)return dispatchConversion();
  pending=queued;queued=null;
  pending.start=performance.now();
  statusLine.textContent="Evaluating…";
  send("Run",pending.request);
}
function timing(){
  clearErrors();sync();
  const count=byId("iterations").value;
  if(!count||+count>1000000)return invalid("iterations","Iterations must be between 0 and 1,000,000.");
  if(!pattern.value)return invalid("iterations","Enter an expression before testing.");
  if(pending||benchmark)return;
  if(+count===0){byId("metrics").textContent="No runs requested.";return;}
  benchmark={count:+count,runs:0,start:performance.now(),request:vm.request("Run Match")};
  byId("benchmark").disabled=true;
  send("Run",benchmark.request);
}
function timingResult(message){
  if(!benchmark)return false;
  if(!byId("timing").open||message.invalid){
    if(message.invalid)invalid("iterations",message.invalid);
    benchmark=null;byId("benchmark").disabled=false;return true;
  }
  const elapsed=performance.now()-benchmark.start;
  const runs=++benchmark.runs;
  byId("metrics").textContent=runs+" runs · "+elapsed.toFixed(1)+" ms total · "+(elapsed/runs).toFixed(2)+" ms per run";
  if(runs<benchmark.count)send("Run",benchmark.request);
  else{benchmark=null;byId("benchmark").disabled=false;}
  return true;
}
function run(action,automatic=false){
  clearErrors();sync();
  const {selectionStart:start,selectionEnd:end}=pattern;
  if(actions.slice(1,3).includes(action)&&start===end)return invalid("pattern","Select part of the regular expression.");
  const request=vm.request(action,start,end);
  request.first_only=automatic&&!!templateField&&!byId("globalMatches").checked;
  if(action==="Railroad Diagram"){
    if(!request.pattern)return invalid("pattern","Please enter a regular expression.");
    request.sample="";
  }else{
    if(!request.pattern)return invalid("pattern","Regular Expression is required.");
    if(!automatic)mode("test",false);
    resetResults();
  }
  if(pending)pending.stale=true;
  queued={action,automatic,request,project:{...vm.project}};
  dispatch();
}
function highlight(field,start,end){
  field.focus();field.setSelectionRange(start,end);
  const lines=field.value.slice(0,start).split("\n").length-1;
  field.scrollTop=Math.max(0,lines*parseFloat(getComputedStyle(field).lineHeight)-field.clientHeight/2);
}
function finishRun(message){
  if(timingResult(message)){dispatch();return;}
  const job=pending;pending=null;
  if(!job||job.stale){dispatch();return;}
  if(job.conversion){finishConversion(job,message);dispatch();return;}
  if(job.request.pattern===pattern.value&&patternError!==(message.invalid||"")){
    patternError=message.invalid||"";renderTree();
  }
  if(job.action==="Railroad Diagram"){
    statusLine.textContent="Ready";
    if(message.invalid)return invalid("pattern","Please correct the regular expression.");
    return showRailroad(job.request);
  }
  if(message.invalid){
    if(debuggerView.active())debuggerView.reset(message.invalid);
    statusLine.textContent="";
    invalid("pattern",message.invalid);
  }else showMatches(message.matches,job);
  dispatch();
}
function showMatches({rows,names},{action,start,project,automatic}){
  const elapsed=Math.round(performance.now()-start);
  if(!automatic){vm.remember();refreshLists();}
  const container=byId("results");
  if(action==="Validate"){
    const lines=project.sample.split("\n"),matches=[];let offset=0;
    output.value=lines.map((line,i)=>{
      const label=(rows[i].length?"Valid":"Invalid")+" · "+(i+1)+"  "+line;
      const pos=offset;offset+=line.length+1;
      // Validation runs each line separately. The editor uses document offsets.
      for(const groups of rows[i])matches.push(groups.map(range=>range&&[pos+range[0],pos+range[1]]));
      button(container,label,()=>highlight(sample,pos,pos+line.length));
      return label;
    }).join("\n");
    markMatches(matches);
    statusLine.textContent=rows.filter(r=>r.length).length+" of "+lines.length+" lines matched";
    return;
  }
  const matches=rows[0];
  if(debuggerView.active())debuggerView.load(project,matches[0]?.[0]||null);
  markMatches(matches);
  if(!names.length)names=inferNames(project.pattern);
  if(templateField){
    previewMatches={matches,names};
    updatePreview();
  }else output.value=transform(action,project,matches,names);
  let count=0;
  for(const groups of matches){
    if(++count>1000)break;
    const details=element("details",container);
    const [a,b]=groups[0];
    const summary=element("summary",details,"Match "+count+"   ["+a+", "+b+")   "+sample.value.slice(a,Math.min(b,a+160)));
    summary.onclick=()=>highlight(sample,a,b);
    groups.forEach((range,i)=>{
      if(range)button(details,(names[i]||i)+"   "+sample.value.slice(range[0],Math.min(range[1],range[0]+160)),()=>highlight(sample,...range));
    });
  }
  if(!matches.length)element("p",container,"No matches");
  const label=templateField?byId("templateTitle").textContent:action;
  statusLine.textContent=label+"   ·   "+matches.length+(matches.length===1?" match":" matches")+(matches.length>1000?" (first 1,000 shown)":"")+"   ·   "+elapsed+" ms";
}
function alignMatches(){
  const layer=byId("matchLayer");
  layer.style.width=sample.clientWidth+"px";
  layer.style.height=sample.clientHeight+"px";
  layer.scrollTop=sample.scrollTop;
  layer.scrollLeft=sample.scrollLeft;
}
function markMatches(matches){
  if(!matches.length)return;
  const fragment=document.createDocumentFragment(),text=sample.value;
  let offset=0;
  for(const groups of [...matches].sort((a,b)=>a[0][0]-b[0][0])){
    const [start,end]=groups[0];
    fragment.append(text.slice(offset,start));
    const mark=element("mark",fragment);
    // Captures in lookarounds can fall outside the full match. Keep the
    // mirror text identical to the input even with nested or absent groups.
    const captures=[];
    groups.forEach((range,index)=>{
      if(index&&range&&range[0]>=start&&range[1]<=end&&range[0]<range[1])
        captures.push({start:range[0],end:range[1],index});
    });
    let cursor=start;
    for(const capture of captures.sort((a,b)=>a.start-b.start||b.end-a.end)){
      if(capture.start<cursor)continue;
      mark.append(text.slice(cursor,capture.start));
      element("span",mark,text.slice(capture.start,capture.end)).className="capture"+(capture.index%4);
      cursor=capture.end;
    }
    mark.append(text.slice(cursor,end));
    if(start===end||text[start]==="\n")mark.className="boundary";
    offset=end;
  }
  fragment.append(text.slice(offset)+"\n");
  byId("matchLayer").replaceChildren(fragment);
  alignMatches();
}
function updatePosition(){
  if(!templateField)return;
  const before=output.value.slice(0,output.selectionStart);
  byId("position").textContent="Line "+before.split("\n").length+", column "+(before.length-before.lastIndexOf("\n"))+"  ·  LF";
}
function updatePreview(){
  byId("copyTemplate").disabled=!templateField.value;
  templateField.title=byId("language").value==="Python"
    ?"\\1 first capture · \\g<name> named capture · \\n newline"
    :byId("language").value==="JavaScript"
      ?"$& whole match · $1 first capture · $<name> named capture · \\n newline"
      :"$& whole match · $1 first capture · ${name} named capture · \\n newline";
  if(previewMatches){
    const {matches,names}=previewMatches;
    vm.project[templateField.id]=templateField.value;
    try{
      output.value=transform(templateField.id==="extraction"?"Extract":"Replace",vm.project,matches,names);
      output.setSelectionRange(0,0);
    }catch(error){
      output.value="";
      invalid(templateField.id,error.message);
    }
  }
  byId("copyOutput").disabled=!output.value;
  updatePosition();
}
function setupPreview(){
  button(byId("templateTools"),"Copy template",()=>send("Copy",templateField.value),true).id="copyTemplate";
  const tools=byId("resultTools");
  tools.prepend(button(tools,"Find",()=>{focused=output;execute("Find and Replace");},true));
  button(tools,"Copy result",()=>execute("Copy Results"),true).id="copyOutput";
  output.addEventListener("selectionchange",updatePosition);
  byId("globalMatches").onchange=()=>liveMatch(false);
}
function inferNames(source){
  return ["0",...[...source.matchAll(/(?<!\\)\((?:\?<(\w+)>|(?!\?))/g)].map(m=>m[1]||"")];
}
const syntax=byId("syntax"),tip=byId("tokenTip");
let token=null,hovered=null,patternError="";
function hideHover(){
  hovered?.railNode?.classList.remove("hot");
  hovered?.classList.remove("hovered");
  hovered=null;tip.hidden=true;
}
function showRegion(t){
  hideHover();
  hovered=t.region;
  hovered.classList.add("hovered");
  if(hovered.railNode){
    hovered.railNode.classList.add("hot");
    hovered.railNode.scrollIntoView({block:"nearest",inline:"nearest"});
  }
}
function alignSyntax(){
  hideHover();
  syntax.style.width=pattern.clientWidth+"px";
  syntax.style.height=pattern.clientHeight+"px";
  syntax.scrollTop=pattern.scrollTop;syntax.scrollLeft=pattern.scrollLeft;
}
new ResizeObserver(alignSyntax).observe(pattern);
pattern.onscroll=alignSyntax;
pattern.onmouseleave=pattern.onpointerdown=pattern.onblur=hideHover;
pattern.onmousemove=e=>{
  if(e.buttons)return;
  const hit=document.elementsFromPoint(e.clientX,e.clientY).find(n=>n.token);
  if(!hit)return hideHover();
  const t=hit.token;
  if(hovered===t.region&&!tip.hidden)return;
  showRegion(t);
  tip.replaceChildren();
  element("strong",tip,t.error?"Pattern Error":t.description);
  tip.append(" · "+(t.error||t.text.slice(0,100)));
  tip.hidden=false;
  const left=Math.max(4,Math.min(e.clientX-tip.offsetWidth/2,innerWidth-tip.offsetWidth-4));
  tip.style.left=left+"px";
  const line=[...hit.getClientRects()].find(r=>r.bottom>=e.clientY&&r.top<=e.clientY);
  tip.style.top=Math.max(4,(line?.top||e.clientY)-tip.offsetHeight-8)+"px";
  tip.style.setProperty("--arrow",e.clientX-left-6+"px");
};
function paint(parent,t,text=t.text){
  const span=element("span",parent,text);
  span.className="rx-"+(t.error?"error":t.kind);
  return span;
}
function renderTree(){
  hideHover();
  const root=byId("tree");root.replaceChildren();token=null;
  const source=pattern.value;
  const tokens=analyze(source,true,byId("language").value,checked("flags"));
  markErrors(tokens,patternError,source);
  const railNodes=byId("workspace").classList.contains("visualizer")?drawVisualizer(tokens):null;
  const syntaxTokens=railNodes?railSyntaxTokens(tokens,railNodes):tokens;
  const layer=document.createDocumentFragment();
  let container=layer,depth=0;
  for(const [index,t] of syntaxTokens.entries()){
    t.index=index;
    if(t.until&&!t.error&&depth<64){
      container=element("span",container);container.until=t.until;depth++;
    }
    const span=paint(container,t);
    span.token=t;
    t.region=!t.error&&(t.until||t.from!==undefined)&&container!==layer?container:span;
    if(railNodes&&!t.ignored&&t.kind!=="comment")t.region.railNode=railNodes[t.start];
    if(container.until===t.end){container=container.parentNode;depth--;}
  }
  if(source.endsWith("\n"))layer.append("\n");
  syntax.replaceChildren(layer);alignSyntax();
  if(railNodes)return;
  let current=root,count=0;
  const errors=tokens.filter(t=>t.error);
  const spaces=byId("spaces").checked;
  for(const t of errors.length?errors:tokens){
    if(!spaces&&!t.text.trim()&&!t.error)continue;
    if(++count>1500)break;
    if(current!==root&&current.until===t.end)current=current.parentElement;
    if(t.until&&!t.error&&(current.depth||0)<30){
      current=element("details",current);current.depth=(current.parentElement.depth||0)+1;current.open=true;current.until=t.until;
      const summary=element("summary",current,t.description+"  ");
      summary.onmouseenter=()=>showRegion(t);
      summary.onmouseleave=hideHover;
      const preview=element("code",summary);
      for(let j=t.index;j<tokens.length&&tokens[j].start<t.until;j++){
        if(tokens[j].start-t.start>100){preview.append("…");break;}
        paint(preview,tokens[j],tokens[j].text.slice(0,100));
      }
    }
    const label=t.error||t.description;
    const b=element("button",current);
    paint(element("code",b),t,t.text.trim()?t.text:JSON.stringify(t.text));
    b.append("  "+label);
    b.onmouseenter=()=>showRegion(t);
    b.onmouseleave=hideHover;
    b.onclick=()=>{
      root.querySelector(".selected")?.classList.remove("selected");
      b.classList.add("selected");token=t;highlight(pattern,t.start,t.end);
    };
    b.oncontextmenu=e=>{e.preventDefault();log("Edit analyzer token");token=t;editToken();};
  }
}
function editToken(){
  if(!token)return invalid("pattern","Select a token in Regex Analyzer first.");
  const {text,start,end}=token;
  byId("tokenText").value=text;byId("token").showModal();
  byId("applyToken").onclick=()=>{byId("token").close();insert(pattern,byId("tokenText").value,start,end);};
}
function insert(field,text,start=field.selectionStart,end=field.selectionEnd){
  if(field.value.length+text.length-(end-start)>field.maxLength)return invalid(field.id,"Text exceeds the field limit.");
  field.setRangeText(text,start,end,"end");field.focus();field.dispatchEvent(new Event("input",{bubbles:true}));
}
function build(){
  for(const name of ["Collapse","Expand"])button(byId("analysisBar"),name,()=>{
    document.querySelectorAll("#tree details").forEach(d=>d.open=name==="Expand");
  });
  byId("spaces").onchange=renderTree;
  setupBuilder();
}
const entries=byId("entries"),libraryFilter=byId("libraryFilter");
function storeLibrary(){
  send("StoreLibrary",JSON.stringify(vm.library,null,2));
}
function selectedEntry(){
  return vm.library[entries.value];
}
function previewEntry(){
  const item=selectedEntry();
  byId("entryHeading").textContent=item?.name??(vm.library.length?"No matching expressions":"Library is empty");
  byId("entryDetails").hidden=!item;
  for(const [id,key] of [["entryDescription","description"],["entryPattern","pattern"],
      ["entryMatches","exampleMatches"],["entryNonMatches","exampleNonMatches"]])
    byId(id).textContent=item?.[key]||"—";
  for(const b of byId("libraryBar").children)b.disabled=!item&&b.title!=="Add";
  byId("libraryPreview").scrollTop=0;
}
function matchesFilter(item,query){
  return item.name.toLowerCase().includes(query)||item.description.toLowerCase().includes(query);
}
function refreshLibrary(preferred){
  const query=libraryFilter.value.trim().toLowerCase();
  const options=[];
  vm.library.forEach((item,i)=>{
    if(matchesFilter(item,query))options.push(new Option(item.name,String(i),false,item===preferred));
  });
  entries.replaceChildren(...options);
  if(entries.selectedIndex<0&&options.length)entries.selectedIndex=0;
  entries.selectedOptions[0]?.scrollIntoView({block:"nearest"});
  byId("libraryCount").textContent="("+options.length+")";
  previewEntry();
}
function refreshLists(){
  if(byId("workspace").classList.contains("library"))refreshLibrary();
  const history=byId("history"),index=history.selectedIndex;
  history.replaceChildren(...vm.recent.map(item=>new Option(item.name,item.pattern)));
  history.selectedIndex=Math.max(0,Math.min(index,vm.recent.length-1));
}
function editEntry(original,source=vm.project){
  sync();clearErrors();
  const item=original??source;
  byId("editorTitle").textContent=original?"Edit Expression":"Add Expression";
  byId("entryName").value=original?.name??"";
  for(const key of ["description","exampleMatches","exampleNonMatches"])byId(key).value=original?.[key]??"";
  byId("editPattern").value=item.pattern;
  byId("editLanguage").value=item.language;
  flags("editFlags",item.language,item.flags);
  byId("editor").showModal();
  byId("commit").onclick=()=>{
    clearErrors();
    const name=byId("entryName").value.trim(),expression=byId("editPattern").value;
    if(!name)invalid("entryName","Name is required.");
    if(!expression)invalid("editPattern","Regular Expression is required.");
    if(!name||!expression)return;
    const entry={name,pattern:expression,language:byId("editLanguage").value,flags:checked("editFlags"),
      description:byId("description").value,exampleMatches:byId("exampleMatches").value,
      exampleNonMatches:byId("exampleNonMatches").value};
    const list=vm.library;
    if(original)list[list.indexOf(original)]=entry;
    else list.push(entry);
    sortLibrary(list);
    storeLibrary();
    if(!matchesFilter(entry,libraryFilter.value.trim().toLowerCase()))libraryFilter.value="";
    byId("editor").close();
    refreshLibrary(entry);
  };
}
function setupLibrary(){
  libraryFilter.oninput=()=>refreshLibrary();
  entries.onchange=previewEntry;
  for(const [bar,id,commands] of [["libraryBar","entries",["Select","Add","Edit","Delete"]],
      ["recentBar","history",["Select","Add to Library","Delete","Delete All"]]]){
    const select=byId(id);
    function change(action){
      sync();
      const recent=id==="history";
      const item=recent?vm.recent[select.selectedIndex]:selectedEntry();
      if(action==="Add")return editEntry();
      if(action==="Delete All"){vm.recent=[];refreshLists();return;}
      if(!item)return;
      if(action==="Add to Library")return editEntry(null,item);
      if(action==="Edit")return editEntry(item);
      if(action==="Select"){
        const {pattern,flags,language}=item;
        Object.assign(vm.project,{pattern,flags,language});mode("test");bind();
      }
      if(action==="Delete"){
        const list=recent?vm.recent:vm.library;
        list.splice(list.indexOf(item),1);
        if(!recent)storeLibrary();
        refreshLists();
      }
    }
    for(const action of commands)button(byId(bar),action,change);
    select.ondblclick=()=>{log("Select expression");change("Select");};
    select.onkeydown=e=>{if(e.key==="Enter")change("Select");};
  }
}
function loadFile(kind,data){
  sync();
  if(kind==="Sample"){
    if(data.length>limits.sample)return invalid("sample","Input Text exceeds 10,485,760 characters.");
    sample.value=data;liveMatch(false);return;
  }
  const parsed=JSON.parse(data);
  libraryFilter.value="";
  if(kind==="Project"){vm.load(parsed);send("AcceptProject");}
  else if(kind==="Session"){
    vm.load(parsed.project);vm.recent=libraryItems(parsed.recent);
    applyDisplay(parsed.display);
  }else{
    vm.library=sortLibrary((kind==="Append"?vm.library:[]).concat(libraryItems(parsed)));
    storeLibrary();
    mode("library");
  }
  bind();
  if(kind==="Session")return parsed.project.library;
}
function exportResult(type){
  const lines=output.value.split("\n");
  let text=output.value;
  if(type==="CSV"||type==="TSV"){
    const sep=type==="CSV"?",":"\t";
    text="Row"+sep+"Value\n"+lines.map((s,i)=>(i+1)+sep+'"'+s.replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"').join("\n");
  }
  if(type==="XML")text="<results>\n"+lines.map(s=>"<item>"+s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;")+"</item>").join("\n")+"\n</results>";
  send("Save",[type,text]);
}
let focused=pattern;
let display={wrap:true,size:15};
function setupSplitter(id,initial,coordinate,dimension,back,forward){
  const handle=byId(id),workspace=byId("workspace");
  handle.setAttribute("aria-valuemin",20);
  handle.setAttribute("aria-valuemax",80);
  function setPosition(value){
    const percent=Number.isFinite(value)?Math.max(20,Math.min(80,value)):initial;
    display[id]=percent;
    workspace.style.setProperty("--"+id,percent+"%");
    handle.setAttribute("aria-valuenow",percent);
  }
  let start,position;
  handle.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    handle.setPointerCapture(e.pointerId);
    start=e[coordinate];
    position=display[id];
  };
  handle.onpointermove=e=>{
    if(!e.isPrimary||!handle.hasPointerCapture(e.pointerId))return;
    const delta=(e[coordinate]-start)*100/workspace[dimension];
    setPosition(Math.round((position+delta)*100)/100);
  };
  handle.onkeydown=e=>{
    if(e.key!==back&&e.key!==forward)return;
    e.preventDefault();
    setPosition(display[id]+(e.key===back?-1:1));
  };
  return setPosition;
}
const setColumns=setupSplitter("columnSplit",49,"clientX","clientWidth","ArrowLeft","ArrowRight");
const setRows=setupSplitter("rowSplit",42,"clientY","clientHeight","ArrowUp","ArrowDown");
function applyDisplay(data){
  display={wrap:!!data?.wrap,size:Math.min(32,Math.max(10,Number(data?.size)||15))};
  setColumns(data?.columnSplit);
  setRows(data?.rowSplit);
  for(const field of document.querySelectorAll("main textarea")){
    field.wrap=display.wrap?"soft":"off";field.style.fontSize=display.size+"px";field.style.lineHeight="1.35";
  }
  syntax.style.fontSize=pattern.style.fontSize;
  syntax.style.whiteSpace=display.wrap?"pre-wrap":"pre";
  byId("matchLayer").style.fontSize=sample.style.fontSize;
  byId("matchLayer").style.whiteSpace=syntax.style.whiteSpace;
  alignMatches();
  alignSyntax();
}
function execute(action){
  sync();clearErrors();
  if(Object.hasOwn(modes,action))return mode(modes[action]);
  if(actions.includes(action)||action==="Railroad Diagram")return run(action);
  if(action==="Timing Test")return byId("timing").showModal();
  if(projects.includes(action)){libraryFilter.value="";send("NewProject");vm.load(examples[projects.indexOf(action)]);bind();mode("test");return;}
  if(action.startsWith("Export "))return exportResult(action.slice(7));
  switch(action){
    case "Add Expression":editEntry();break;
    case "Edit Expression":if(!byId("workspace").classList.contains("library"))mode("library");
      if(selectedEntry())editEntry(selectedEntry());
      break;
    case "Restore Library":vm.library=sortLibrary(libraryItems(defaultLibrary));storeLibrary();libraryFilter.value="";refreshLists();break;
    case "New Project":send("NewProject");vm.load({language:vm.project.language,flags:"",pattern:"",sample:"",replacement:""});mode("test");bind();break;
    case "Open Project":send("Read","Project");break;
    case "Save Project":case "Save Project As":send("Save",[action==="Save Project"?"Project":"Project As",JSON.stringify(vm.project,null,2)]);break;
    case "Read Input Data":send("Read","Sample");break;
    case "Save Input Data":send("Save",["Sample",sample.value]);break;
    case "Save Library":send("Save",["Library",JSON.stringify(vm.library,null,2)]);break;
    case "Read Library":case "Append Library":send("Read",action==="Read Library"?"Library":"Append");break;
    case "Exit":send("Exit");break;
    case "About":byId("about").showModal();break;
    case "Reference":send("Reference");break;
    case "Help":send("Open","Help");break;
    case "View Log Files":send("Open","Logs");break;
    case "Copy Results":send("Copy",output.value);break;
    case "Regex Converter":openConverter(vm.project);break;
    case "View Code":byId("snippet").value=snippet(vm.project);byId("code").showModal();break;
    case "Word Wrap":applyDisplay({...display,wrap:!display.wrap});break;
    case "Larger Text":case "Smaller Text":applyDisplay({...display,size:display.size+(action==="Larger Text"?1:-1)});break;
    case "Reset Settings":applyDisplay({wrap:true,size:15});theme("Blue");send("Theme","Blue");break;
    case "Find and Replace":
      byId("change").hidden=byId("sub").parentElement.hidden=focused.readOnly;
      byId("find").querySelector("h1").textContent=focused.readOnly?"Find":"Find and Replace";
      byId("find").showModal();break;
    case "Insert Unicode":mode("design");openUnicodeBuilder();break;
    case "Select All":focused.select();break;
    case "Paste":
      if(!focused.readOnly){focused.focus();send("Paste");}
      break;
    case "Copy":send("Copy",focused.value.slice(focused.selectionStart,focused.selectionEnd));break;
    default:focused.focus();if(!document.execCommand(action.toLowerCase()))statusLine.textContent="Use the keyboard shortcut for "+action+".";
  }
}
function findText(all){
  clearErrors();
  const needle=byId("needle").value;
  if(!needle)return invalid("needle","Find is required.");
  if(all&&!focused.readOnly){
    const text=focused.value;
    const replacement=byId("sub").value;
    if(replacement.length>needle.length && text.length+(text.split(needle).length-1)*(replacement.length-needle.length)>focused.maxLength)
      return invalid("sub","Replacement exceeds the field limit.");
    byId("find").close();insert(focused,text.replaceAll(needle,()=>replacement),0,text.length);return;
  }
  let i=focused.value.indexOf(needle,focused.selectionEnd);
  if(i<0)i=focused.value.indexOf(needle);
  if(i<0)return invalid("needle","Text was not found.");
  byId("find").close();highlight(focused,i,i+needle.length);
}
function theme(name){
  document.documentElement.className=name.toLowerCase();
  byId("theme").value=name;
}
function restoreWorkspace({session,library}){
  let legacy;
  if(session){
    try{legacy=loadFile("Session",session);}
    catch(error){invalid("pattern","Could not restore session. "+error.message);}
  }
  if(library===null){
    // Only migrate a customized session when the shared file does not yet exist.
    if(legacy&&JSON.stringify(legacy)!==JSON.stringify(examples[0].library))
      vm.library=sortLibrary(libraryItems(legacy));
    storeLibrary();
  }else if(library!==undefined){
    vm.library=sortLibrary(libraryItems(JSON.parse(library)));
  }
  refreshLists();
}
function receive(message){
  try{
    if(message.preferences){theme(message.preferences.theme);byId("version").textContent="Version "+message.version;}
    if("session" in message||"library" in message)restoreWorkspace(message);
    if(message.closing){sync();send("Session",JSON.stringify({project:vm.project,recent:vm.recent,display}));}
    if(message.matches||message.invalid)finishRun(message);
    if(message.file)loadFile(message.file,message.data);
    if(message.paste&&document.activeElement===focused&&!focused.readOnly){
      const text=message.paste.replace(/\r\n?/g,"\n");
      if(focused.value.length+text.length-(focused.selectionEnd-focused.selectionStart)>focused.maxLength)
        return invalid(focused.id,"Text exceeds the field limit.");
      if(!document.execCommand("insertText",false,text))insert(focused,text);
    }
    if(message.report){
      if(message.operation==="Matching"){
        if(pending?.conversion)finishConversion(pending,{invalid:"Matching failed."});
        pending=null;benchmark=null;byId("benchmark").disabled=false;dispatch();
      }
      showReport(message);
    }
    if(message.notice)byId("notice").textContent=message.notice;
    if(message.status)statusLine.textContent=message.status;
  }catch(error){pending=null;invalid("pattern","Unable to complete operation. "+error.message);}
}
function initialize(){
  debuggerView.init();
  new ResizeObserver(alignMatches).observe(sample);
  sample.onscroll=alignMatches;
  initializeMenus();build();setupLibrary();setupPreview();
  byId("benchmark").onclick=timing;
  byId("iterations").oninput=e=>e.target.value=e.target.value.replace(/\D/g,"");
  for(const [id,container] of [["language","flags"],["editLanguage","editFlags"]]){
    for(const [key,[name]] of Object.entries(languages))byId(id).add(new Option(name,key));
    byId(id).onchange=e=>{
      const active=checked(container),previous=vm.project.language;
      flags(container,e.target.value,active);
      if(id==="language"){
        liveMatch(true);
        if(pattern.value&&previous!==e.target.value)offerConversion(previous,active);
      }
    };
  }
  byId("flags").onchange=()=>liveMatch(true);
  byId("theme").onchange=e=>{theme(e.target.value);send("Theme",e.target.value);};
  byId("next").onclick=()=>findText(false);byId("change").onclick=()=>findText(true);
  byId("copyCode").onclick=()=>send("Copy",byId("snippet").value);
  byId("saveCode").onclick=()=>send("Save",["Code",byId("snippet").value]);
  for(const field of document.querySelectorAll("main textarea")){
    field.onfocus=()=>focused=field;
    field.oninput=()=>{
      if(field===pattern||field===sample)liveMatch(field===pattern);
      else if(field===templateField)updatePreview();
    };
  }
  for(const b of document.querySelectorAll("[data-open]"))b.onclick=()=>send("Open",b.dataset.open);
  for(const b of document.querySelectorAll("[data-action]"))b.onclick=()=>send(b.dataset.action);
  for(const b of document.querySelectorAll(".ok"))b.onclick=()=>b.closest("dialog").close();
  document.onkeydown=e=>{
    if(e.key==="Escape")document.querySelectorAll("nav details").forEach(m=>m.open=false);
    if(document.querySelector("dialog[open]"))return;
    if(e.altKey&&e.shiftKey&&e.code==="KeyC"){e.preventDefault();execute("Regex Converter");return;}
    const shortcuts={q:"Exit",n:"New Project",o:"Open Project",s:"Save Project",p:"Partial Match",u:"Exclude Match",d:"Design Mode",f:"Find and Replace"};
    const action=e.ctrlKey&&e.shiftKey&&e.key.toLowerCase()==="c"?"Copy Results":e.key==="F5"?"Run Match":e.key==="F1"?"Help":(e.ctrlKey||e.metaKey)?shortcuts[e.key]:null;
    if(action){e.preventDefault();log(action);execute(action);}
  };
  applyDisplay(display);mode("test");send("Ready");bind();
}
function redact(text) {
  const sensitive = /\b(password|passwd|pwd|secret|token|api[ _-]?key|access[ _-]?token|refresh[ _-]?token|client[ _-]?secret|connection[ _-]?string|authorization|bearer|user[ _-]?(name|id)|server|data source)\b\s*(?:["']?\s*[:=]|\bis\b|\bbearer\b).*|\bbearer\s+.*|(?:[a-z]:\\|\/|\\\\|https?:\/\/).*|\S+@\S+|\b(?:gh[pousr]_|github_pat_|sk-)\S+/gi;
  return text.replace(/~~~/g, "---").replace(sensitive, "[redacted]");
}

function timeZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "Unknown";
  } catch {
    return "Unknown";
  }
}

function showReport(message) {
  const dialog = byId("error");
  if (dialog.open) {
    byId("notice").textContent = message.operation + " failed.";
    return;
  }
  byId("operation").textContent = message.operation;
  byId("doing").value = byId("expected").value = byId("notice").textContent = "";
  byId("frequency").selectedIndex = 0;
  byId("report").hidden = true;
  byId("toggle").textContent = "Show Details";
  const details = [
    message.report, "", "## Display and Locale", "~~~text",
    "Active Window: " + (byId("about").open ? "About" : "Main"),
    "Screen resolution: " + screen.width + "x" + screen.height,
    "Display scaling: " + Math.round(devicePixelRatio * 100) + "%",
    "Culture: " + navigator.language,
    "Time Zone: " + timeZone(), "~~~"
  ].join("\n");
  dialog.oninput = () => {
    byId("report").value = [
      "# Application Error Report", "", "## User Description", "~~~text",
      "What were you doing: " + redact(byId("doing").value),
      "What did you expect: " + redact(byId("expected").value),
      "Reproducibility: " + byId("frequency").value, "~~~", "", details
    ].join("\n");
  };
  dialog.oninput();
  dialog.showModal();
}

byId("toggle").onclick = () => {
  const report = byId("report");
  report.hidden = !report.hidden;
  byId("toggle").textContent = report.hidden ? "Show Details" : "Hide Details";
};
byId("error").onclose = () => send("Dismiss");
byId("copyReport").onclick = () => send("CopyReport", byId("report").value);
byId("saveReport").onclick = () => send("SaveReport", byId("report").value);
initialize();
