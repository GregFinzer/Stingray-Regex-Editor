// Convert analyzer tokens, keeping escaped literals, comments and class members
// separate from group syntax. The desktop engines validate the result.
function convertRegex(source,language){
  const result={...source,language,changes:new Set(),warnings:new Set(),errors:new Set()};
  const change=s=>result.changes.add(s),warn=s=>result.warnings.add(s),fail=s=>result.errors.add(s);
  const posix=["Bre","Ere"].includes(language),basic=language==="Bre";
  const fromBasic=source.language==="Bre",python=language==="Python",js=language==="JavaScript";
  const linear=["Go","Rust"].includes(language);
  const tokens=analyze(source.pattern,true,source.language,source.flags);
  let active=source.flags;
  for(const t of tokens){
    if(t.start===0&&t.kind==="option"&&/^\(\?[imsx]+\)$/.test(t.text)){
      active+=t.text.slice(2,-1);
      t.moved=true;
      change("Moved leading inline options to editor flags.");
    }
  }
  result.flags=[...languages[language][1]].filter(f=>active.includes(f)).join("");
  const strip=active.includes("x")&&!result.flags.includes("x");
  for(const f of new Set(active)){
    if(result.flags.includes(f))continue;
    if(f==="x")change("Removed ignored whitespace and comments.");
    else if(f==="n")change("Made implicit groups noncapturing.");
    else if(f==="c")change("Dropped the .NET compilation option.");
    else warn("No equivalent flag for "+options[f]+".");
  }

  // .NET numbers unnamed captures first. POSIX requires capturing parentheses
  // even for groups that were noncapturing in the original expression.
  const captures=[],named=new Map();
  let count=0;
  for(const t of tokens){
    if(!t.open)continue;
    const name=t.text.match(/^\(\?P?[<']([^>']+)[>']$/)?.[1];
    t.capture=name||((t.text==="("||t.text==="\\(")&&!active.includes("n"));
    if(t.capture||posix)count++;
    if(!t.capture)continue;
    const group={name,index:count};
    captures.push(group);
    if(name){
      if(named.has(name)||/^[0-9]|-/.test(name))fail("Duplicate, numbered or balancing group names require manual conversion.");
      named.set(name,group);
    }
  }
  const ordered=list=>[...list.filter(g=>!g.name),...list.filter(g=>g.name)];
  if(language==="DotNet")ordered(captures).forEach((g,i)=>g.index=i+1);
  const original=source.language==="DotNet"?ordered(captures):captures;
  function reference(key,template){
    const group=/^\d+$/.test(key)?original[Number(key)-1]:named.get(key);
    if(!group){
      if(template){
        warn("Kept unresolved template references. Check the templates before using them.");
        return template;
      }
      fail("Check the unresolved group reference "+key+".");return "";
    }
    const name=!posix&&group.name;
    if(template){
      if(python)return "\\g<"+(name||group.index)+">";
      if(name)return js?"$<"+name+">":"${"+name+"}";
      return "$"+group.index;
    }
    if(linear||language==="Ere")fail("The target does not support backreferences.");
    if(!name)return "\\"+group.index;
    return python?"(?P="+name+")":"\\k<"+name+">";
  }
  function groupToken(t){
    if(t.close)return basic?"\\)":")";
    if(t.capture){
      if(typeof t.capture!=="string"||posix)return basic?"\\(":"(";
      return (python||linear?"(?P<":"(?<")+t.capture+">";
    }
    if(["(","(?:","\\("].includes(t.text)){
      if(posix)warn("Noncapturing groups become numbered captures.");
      return posix?(basic?"\\(":"("):"(?:";
    }
    if((linear||posix)&&/^\(\?<?[=!]/.test(t.text))fail("The target does not support lookaround.");
    if(posix||t.text==="(?"||t.text==="(?|")fail("Review unsupported group syntax "+t.text);
    return t.text;
  }
  function rewrite(t){
    const s=t.text;
    if(t.moved||t.kind==="comment"||strip&&t.ignored)return "";
    if(t.open||t.close)return groupToken(t);
    if(t.kind==="reference"){
      const key=s.match(/^(?:\(\?P=|\\[kg][<'{])([^>'})]+)[>'})]$/)?.[1]||s.slice(1);
      if(/^\\g[<']/.test(s))fail("Check subroutine syntax manually.");
      return reference(key,false);
    }
    if(t.repeat){
      const q=fromBasic?s.replaceAll("\\",""):s;
      if(posix&&q.length>1&&/[?+]$/.test(q))fail("POSIX cannot represent lazy or possessive repetition.");
      if(!basic)return q;
      if(q==="+")return "\\{1,\\}";
      if(q==="?")return "\\{0,1\\}";
      return q.replace(/[\\{}]/g,"\\$&");
    }
    if(t.kind==="literal"&&fromBasic)return s.replace(/[\\(){}+?|]/g,"\\$&");
    if(basic&&s==="|")fail("POSIX BRE has no portable alternation.");
    if(basic&&/^\\[(){}+?|]$/.test(s))return s[1];
    if(t.kind==="set"||t.kind==="member"){
      if(!posix&&s.startsWith("[:")){
        const ranges={digit:"0-9",alnum:"A-Za-z0-9",alpha:"A-Za-z",lower:"a-z",upper:"A-Z",
          space:"\\s",blank:" \\t",xdigit:"A-Fa-f0-9",word:"A-Za-z0-9_"};
        const key=s.slice(2,-2);
        if(Object.hasOwn(ranges,key))return ranges[key];
        fail("Check POSIX character class "+s+".");
      }
      if(posix&&/^\\[dws]$/.test(s))return {d:"[:digit:]",w:"[:alnum:]_",s:"[:space:]"}[s[1]];
      if(posix&&s.startsWith("\\"))fail("Check escaped characters inside the POSIX class.");
      return s;
    }
    if(posix&&/^\\[dwsDWS]$/.test(s)){
      const body={d:"[:digit:]",w:"[:alnum:]_",s:"[:space:]"}[s[1].toLowerCase()];
      return "["+(s[1]===s[1].toUpperCase()?"^":"")+body+"]";
    }
    if(posix&&/^\\[a-zA-Z]/.test(s))fail("No portable POSIX equivalent for "+s+".");
    if(js&&s==="\\A"&&!result.flags.includes("m"))return "^";
    if(js&&["\\z","\\Z"].includes(s))return "(?![\\s\\S])";
    if(python&&s==="\\z")return "\\Z";
    if(source.language==="Python"&&s==="\\Z")return "\\z";
    if(s==="\\/"&&!posix)return "/";
    if(strip&&s==="\\#")return "#";
    if(strip&&s==="\\ ")return " ";
    return s;
  }
  result.pattern=tokens.map(rewrite).join("");
  if(result.pattern!==source.pattern)change("Adapted pattern syntax for "+languages[language][0]+".");
  if(posix&&named.size)change("Converted named groups to numbered captures.");
  if(/\\[dwsbDWSB]/.test(source.pattern))warn("Character classes and word boundaries can differ for Unicode text.");
  if(/\\Q/.test(source.pattern))fail("Expand quoted literal blocks before converting.");
  if(!result.pattern)fail("Conversion produced an empty expression.");

  // Match the editor's template grammar in expand(), including literal dollars.
  function templateToken(s){
    if(source.language==="Python"&&s.startsWith("$"))return s.replaceAll("$","$$$$");
    if(source.language==="JavaScript"&&/^(?:\\(?:g|\d)|\$\{|\$0$)/.test(s))
      return s.startsWith("\\")?"\\"+s:python?s:"$"+s;
    if(s==="$$")return python?"$":s;
    if(/^\\[nrt\\]$/.test(s))return s;
    if(["$&","$0","\\g<0>","\\0"].includes(s))return python?"\\g<0>":js||language==="DotNet"?"$&":"$0";
    if(s==="$'"||s==="$"+String.fromCharCode(96)){
      if(python)fail("Python templates cannot insert text before or after the match.");
      return s;
    }
    return reference(s.slice(1).replace(/^(g?<|\{)|[>}]$/g,""),s);
  }
  for(const field of ["replacement","extraction"]){
    result[field]=(source[field]||"").replace(/\$(?:[$&'\x60]|\d+|\{[^}]+\}|<[^>]+>)|\\(?:g<[^>]+>|\d+|[nrt\\])/g,templateToken);
    if(result[field]!==source[field])change("Translated "+field+" references.");
  }
  for(const field of ["pattern","replacement","extraction"])
    if(result[field].length>limits[field])fail("Converted "+field+" exceeds the editor limit.");
  return result;
}

let conversion=null;
function offerConversion(language,flags){
  const offer=byId("offerConversion");
  offer.textContent="Convert from "+languages[language][0]+"…";
  offer.hidden=false;
  offer.onclick=()=>{
    sync();
    openConverter({...vm.project,language,flags},vm.project.language);
  };
}
function openConverter(project,target){
  if(!project.pattern)return invalid("pattern","Enter a regular expression to convert.");
  const dialog=byId("converter"),select=byId("convertTo");
  select.replaceChildren();
  for(const [key,[label]] of Object.entries(languages))
    if(key!==project.language)select.add(new Option(label,key));
  if(target)select.value=target;
  const literal=["JavaScript","Pcre","Pcre2"].includes(project.language)&&project.pattern.match(/^\/(.+)\/([gimsx]*)$/s);
  const toggle=byId("useLiteral");
  byId("literalOption").hidden=!literal;
  toggle.checked=false;
  toggle.onchange=()=>{
    const source={...project};
    if(toggle.checked){
      source.pattern=literal[1];
      source.flags=[...languages[source.language][1]].filter(f=>literal[2].includes(f)).join("");
      source.globalMatches=literal[2].includes("g");
    }
    conversion={source,items:new Map([[source.language,source]]),queue:[source]};
    byId("comparison").replaceChildren();
    byId("compareAll").disabled=false;
    selectConversion(select.value);
  };
  select.onchange=()=>selectConversion(select.value);
  byId("compareAll").onclick=()=>{
    byId("compareAll").disabled=true;
    for(const key of Object.keys(languages)){
      const item=conversionItem(key);
      item.button=button(byId("comparison"),languages[key][0],()=>{
        if(item!==conversion.source)selectConversion(key);
      });
      item.button.disabled=item===conversion.source;
    }
    renderConversion();dispatch();
  };
  byId("copyConversion").onclick=()=>send("Copy",conversion.target.pattern);
  byId("loadConversion").onclick=()=>{
    const {language,flags,pattern,replacement,extraction}=conversion.target;
    Object.assign(vm.project,{language,flags,pattern,replacement,extraction});
    if(toggle.checked)vm.project.globalMatches=conversion.target.globalMatches;
    dialog.close();bind();
  };
  dialog.onclose=()=>{conversion=null;};
  dialog.showModal();
  toggle.onchange();
}
function conversionItem(key){
  const {items,queue,source}=conversion;
  if(!items.has(key)){
    const item=convertRegex(source,key);
    items.set(key,item);
    if(!item.errors.size)queue.push(item);
  }
  return items.get(key);
}
function selectConversion(key){
  byId("convertTo").value=key;
  conversion.target=conversionItem(key);
  renderConversion();dispatch();
}
function dispatchConversion(){
  if(!conversion?.queue.length||!byId("converter").open)return;
  const item=conversion.queue.shift();
  const {language,flags,pattern,sample}=item;
  const request={language,flags,pattern,sample,lines:false,first_only:!!templateField&&item.globalMatches===false};
  pending={conversion,item,request,start:performance.now()};
  send("Run",request);
}
function finishConversion(job,message){
  if(job.conversion!==conversion||!byId("converter").open)return;
  const item=job.item;
  if(message.invalid)item.invalid=message.invalid;
  else{
    const {rows,names}=message.matches;
    item.ms=(performance.now()-job.start).toFixed(1);
    item.ranges=rows[0].map(groups=>groups[0]);
    const source=conversion.source;
    if(item!==source&&source.ranges&&JSON.stringify(item.ranges)!==JSON.stringify(source.ranges))
      item.warnings.add("Match positions differ on this input.");
    if(templateField){
      try{
        const output=transform(templateField.id==="extraction"?"Extract":"Replace",item,rows[0],names);
        if(item===source)conversion.output=output;
        else if(output!==conversion.output)item.warnings.add("Template output differs on this input.");
        item.preview=output.slice(0,2000);
      }catch(error){item.invalid=error.message;}
    }
  }
  renderConversion();
}
function conversionStatus(item){
  if(item.errors?.size)return [...item.errors].join(" ");
  if(item.invalid)return item.invalid;
  if(!item.ranges)return "Checking…";
  return item.ranges.length+(item.ranges.length===1?" match":" matches")+" · "+item.ms+" ms";
}
function conversionColumn(side,item){
  byId(side+"Label").textContent=languages[item.language][0]+" · Flags "+(item.flags||"none");
  byId(side+"Pattern").value=item.pattern;
  const templates=byId(side+"Templates"),result=byId(side+"Result");
  templates.replaceChildren();result.replaceChildren();
  for(const [field,label] of [["replacement","Substitution"],["extraction","Extraction"]]){
    if(!item[field]&&!conversion.source[field])continue;
    const area=element("textarea",element("label",templates,label));
    area.readOnly=true;area.value=item[field];
  }
  element("div",result,conversionStatus(item)).className=item.invalid||item.errors?.size?"problem":"";
  if(!item.ranges)return;
  const pre=element("pre",result),limit=2000;
  let offset=0;
  for(const [start,end] of [...item.ranges].sort((a,b)=>a[0]-b[0])){
    if(start>=limit)break;
    pre.append(item.sample.slice(offset,start));
    element("mark",pre,item.sample.slice(start,Math.min(end,limit))||"│");
    offset=end;
  }
  pre.append(item.sample.slice(offset,limit)+(item.sample.length>limit?"…":""));
  if(item.preview!==undefined)element("pre",result,item.preview);
}
function renderConversion(){
  const {source,target,items}=conversion;
  conversionColumn("source",source);conversionColumn("target",target);
  const notes=byId("conversionNotes");
  notes.replaceChildren();
  for(const text of target.changes)element("div",notes,text);
  for(const text of target.warnings)element("div",notes,"Warning · "+text).className="problem";
  if(!notes.childNodes.length&&!target.errors.size)notes.textContent="No syntax changes needed. Check the matches before loading.";
  byId("loadConversion").disabled=!target.ranges||!!target.invalid||!source.ranges||!!source.invalid;
  byId("copyConversion").disabled=!target.pattern||!!target.errors.size;
  for(const item of items.values()){
    if(!item.button)continue;
    const details=item===source?"Source":item.changes.size+" changes · "+item.warnings.size+" warnings";
    item.button.textContent=languages[item.language][0]+" · "+details+" · "+conversionStatus(item);
  }
}
