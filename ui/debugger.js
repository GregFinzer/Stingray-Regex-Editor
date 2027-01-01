/* A bounded, educational backtracking replay. The desktop engine remains
   authoritative. Only individual character tests run as native JS regexes. */
function debugProgram({pattern,language,flags}){
  const unsupported=text=>{throw Error("Replay unavailable for "+text+". Use Test Mode for the engine result.");};
  if(["Bre","Ere"].includes(language)||flags.includes("r"))unsupported("POSIX or right-to-left matching");
  if(pattern.length>8192)unsupported("patterns longer than 8,192 characters");
  const root={branches:[[]]},stack=[root],groups=[],tests=new Map();
  let skip=0;
  function atom(token){
    let source=token.text;
    if(source==="\\A")source="(?<![\\s\\S])";
    if(source==="\\z")source="(?![\\s\\S])";
    if(source==="\\Z")source="(?=\\n?(?![\\s\\S]))";
    if(source==="$"&&!flags.includes("m")&&["DotNet","Python","Pcre","Pcre2","Java"].includes(language))
      source="(?=\\n?(?![\\s\\S]))";
    if(!tests.has(source)){
      try{tests.set(source,new RegExp(source,"uy"+flags.replace(/[^ims]/g,"")));}
      catch{unsupported(token.text);}
    }
    token.test=tests.get(source);
    return token;
  }
  for(const t of analyze(pattern,true,language,flags)){
    if(t.start<skip||t.ignored||t.kind==="comment")continue;
    if(t.issue)throw Error(t.issue+" at pattern offset "+t.start+".");
    const branch=stack.at(-1).branches.at(-1);
    if(t.open){
      if(stack.length>64)unsupported("deeply nested groups");
      const name=t.text.match(/^\(\?P?[<'](\w+)[>']$/)?.[1];
      if(!name&&!["(","(?:","(?=","(?!"].includes(t.text))unsupported(t.text);
      if(name||t.text==="("&&!flags.includes("n")){
        if(groups.length>=64)unsupported("more than 64 captures");
        groups.push(t);t.name=name;
      }
      t.branches=[[]];branch.push(t);stack.push(t);
    }else if(t.close)stack.pop();
    else if(t.description==="Alternative")stack.at(-1).branches.push([]);
    else if(t.repeat){
      const a=branch.at(-1),q=t.text;
      if(!a||a.repeat||q.length>1&&q.endsWith("+"))unsupported(q);
      const [,low,high]=q.match(/^\{(\d+)(?:,(\d*))?\}/)||[];
      a.repeat=t;
      a.min=low===undefined?Number(q[0]==="+"):+low;
      a.max=low===undefined?(q[0]==="?"?1:Infinity):high===""?Infinity:Number(high??low);
      a.lazy=q.length>1&&q.endsWith("?");
    }else if(t.kind==="literal"){
      let start=t.start;
      for(const text of t.text){
        branch.push({text,start,end:start+text.length,literal:true});
        start+=text.length;
      }
    }else if(t.kind==="reference"){
      t.ref=t.text.match(/^\\(\d+)$/)?.[1]||t.text.match(/[<='{](\w+)[>'})]$/)?.[1];
      if(!t.ref)unsupported(t.text);
      branch.push(t);
    }else if(t.kind==="option")unsupported(t.text);
    else{
      if(t.until){skip=t.until;t.end=skip;t.text=pattern.slice(t.start,skip);}
      branch.push(atom(t));
    }
  }
  if(language==="DotNet")groups.sort((a,b)=>Number(!!a.name)-Number(!!b.name));
  groups.forEach((g,i)=>g.number=i+1);
  return root;
}

function debugQuote(value){
  return JSON.stringify(value.length>48?value.slice(0,48)+"…":value);
}
function debugExpectation(t){
  const meanings={"\\d":"a digit","\\w":"a word character","\\s":"whitespace",
    "\\b":"a word boundary","^":"the start of input or a permitted line start",
    "$":"the end of input or a permitted line end",".":"a character"};
  return meanings[t.text]||descriptions[t.text]||debugQuote(t.text);
}
function debugHint(t,character,flags){
  if(!character)return "";
  if(t.literal&&t.text.toLowerCase()===character.toLowerCase()&&!flags.includes("i"))
    return " Try Ignore Case.";
  if(t.text==="."&&character==="\n"&&!flags.includes("s"))return " Try Singleline to include newlines.";
  if(t.text==="$"&&character==="\n"&&!flags.includes("m"))return " Try Multiline to match line endings.";
  if(character===" ")return " Check for an extra space.";
  return "";
}
function debugTrace(project,from=0,onlyHere=false){
  const root=debugProgram(project),{pattern,sample,flags}=project;
  const anchored=root.branches.every(([t])=>t?.text==="\\A"||t?.text==="^"&&!flags.includes("m"));
  const events=[],limit={},ignoreCase=flags.includes("i");
  let start=from,best=-1,progress=-1,matched=null,truncated=false,work=0;
  function budget(){
    if(++work>60000||events.length>=12000)throw limit;
  }
  function record(kind,token,pos,end,detail,captures,priority=0){
    budget();
    const score=(pos-start)*3+priority;
    if(kind==="Fail"&&score>progress){best=events.length;progress=score;}
    events.push({kind,token,start,pos,end,detail,captures});
  }
  // Each saved choice points to an immutable continuation and capture snapshot.
  function search(group,offset,initial,assertion=false){
    const choices=[];
    function branches(node,pos,captures,next){
      for(let i=node.branches.length-1;i>=0;i--){
        budget();
        const seq=node.branches[i];
        choices.push({pos,captures,task:{seq,index:0,next},token:seq[0]||node});
      }
    }
    branches(group,offset,initial,null);
    let retry=false;
    while(choices.length){
      let {pos,captures,task,token}=choices.pop();
      if(retry)record("Backtrack",token,pos,pos,"Try another path at offset "+pos+".",captures);
      retry=true;
      let failed=false;
      while(task){
        budget();
        const {seq,index,next,close,begin,count=0,last}=task;
        if(close){
          if(close.number){
            const range=[begin,pos];
            captures={...captures,[close.number]:range};
            if(close.name)captures[close.name]=range;
            record("Capture",close,begin,pos,"Saved group "+(close.name||close.number)+" as "+debugQuote(sample.slice(begin,pos))+".",captures);
          }
          task=next;continue;
        }
        const t=seq[index];
        if(!t){task=next;continue;}
        const after={seq,index:index+1,next};
        const optional=t.repeat&&count>=t.min;
        if(t.repeat&&(count>=t.max||optional&&last===pos)){task=after;continue;}
        if(optional&&!task.force){
          if(t.lazy){
            choices.push({pos,captures,task:{...task,force:true},token:t});
            task=after;continue;
          }
          choices.push({pos,captures,task:after,token:t});
        }
        task=t.repeat?{seq,index,next,count:count+1,last:pos}:after;
        const span=t.repeat?{...t,end:t.repeat.end}:t;
        let end=pos,ok,expected;
        if(t.branches){
          record("Enter",t,pos,pos,t.description,captures);
          if(t.text!=="(?="&&t.text!=="(?!"){
            branches(t,pos,captures,{close:t,begin:pos,next:task});
            retry=false;failed=true;break;
          }
          const previousBest=best,previousProgress=progress;
          const result=search(t,pos,captures,true);
          ok=!!result===(t.text==="(?=");
          // Failures inside a successful assertion cannot explain a later mismatch.
          if(ok){best=previousBest;progress=previousProgress;}
          if(ok&&result)captures=result.captures;
          expected=t.description+" "+debugQuote(pattern.slice(t.start,t.until));
        }else if(t.test){
          t.test.lastIndex=pos;
          ok=t.test.test(sample);
          if(ok)end=t.test.lastIndex;
          expected=debugExpectation(t);
        }else{
          const range=Object.hasOwn(captures,t.ref)?captures[t.ref]:null;
          const value=t.literal?t.text:range?sample.slice(...range):undefined;
          const actual=value===undefined?"":sample.slice(pos,pos+value.length);
          ok=value!==undefined&&(ignoreCase?actual.toLowerCase()===value.toLowerCase():actual===value);
          if(ok)end+=value.length;
          expected=value===undefined?"a value for group "+t.ref:debugQuote(value);
        }
        const repetition=t.repeat?" (repetition "+(count+1)+(t.min===t.max?" of "+t.max:"")+")":"";
        if(!ok){
          const character=pos===sample.length?"":String.fromCodePoint(sample.codePointAt(pos));
          const found=character?debugQuote(character):"end of input";
          const hint=optional?" Repetition can stop here.":debugHint(t,character,flags);
          record("Fail",span,pos,pos,"Expected "+expected+repetition+", found "+found+"."+hint,captures,assertion?0:optional?1:2);
          failed=true;break;
        }
        record(end===pos?"Assert":"Pass",span,pos,end,expected+repetition+" matched.",captures);
        pos=end;
      }
      if(!failed)return {pos,captures};
    }
    return null;
  }
  try{
    for(;start<=sample.length;start+=sample.codePointAt(start)>65535?2:1){
      const result=search(root,start,{});
      if(result){
        matched=[start,result.pos];
        record("Match",{start:0,end:pattern.length},start,result.pos,"Matched "+(result.pos-start)+" input characters.",result.captures);
        break;
      }
      if(onlyHere||anchored)break;
    }
  }catch(e){if(e!==limit)throw e;truncated=true;}
  return {events,matched,truncated,focus:matched||best<0?events.length-1:best};
}

const debuggerView=(()=>{
  let project,nativeMatch,trace,index,timer;
  const active=()=>byId("workspace").classList.contains("debugger");
  const label=(id,text)=>byId("debug"+id).textContent=text;
  function stop(){
    clearInterval(timer);timer=null;label("Play","Play");
  }
  function reset(message){
    stop();
    project=trace=null;
    byId("debugBody").hidden=true;
    byId("debugSteps").replaceChildren();
    byId("debugHere").disabled=byId("debugAll").disabled=true;
    label("Result",message||(pattern.value?"Checking expression…":"Enter a regular expression and input text to begin."));
  }
  function context(id,text,start,end){
    const node=byId("debug"+id);
    const visible=s=>s.replaceAll("\n","↵").replaceAll("\t","⇥");
    const left=Math.max(0,start-100),right=Math.min(text.length,end+100);
    node.replaceChildren((left?"…":"")+visible(text.slice(left,start)));
    const mark=element("mark",node,visible(text.slice(start,end))||"│");
    node.append(visible(text.slice(end,right))+(right<text.length?"…":""));
    node.scrollLeft=mark.offsetLeft-Math.max(0,(node.clientWidth-mark.offsetWidth)/2);
  }
  function show(i){
    const {events}=trace,e=events[i];
    if(!e)return;
    index=i;
    const last=events.length-1;
    if(index===last)stop();
    byId("debugFirst").disabled=byId("debugPrev").disabled=!i;
    byId("debugNext").disabled=byId("debugLast").disabled=i===last;
    byId("debugPlay").disabled=!last;
    byId("debugRange").value=i+1;
    label("Count","Step "+(i+1)+" / "+events.length);
    context("Pattern",project.pattern,e.token.start,e.token.end);
    const width=project.sample.codePointAt(e.pos)>65535?2:1;
    context("Input",project.sample,e.pos,e.kind==="Fail"?e.pos+width:e.end);
    const detail=byId("debugDetail");
    detail.dataset.kind=e.kind;
    detail.replaceChildren();
    element("strong",detail,e.kind+" · Start "+e.start+" · Offset "+e.pos+"   ");
    detail.append(e.detail);
    label("Captures",Object.entries(e.captures).map(([key,[a,b]])=>key+" = "+debugQuote(project.sample.slice(a,b))).join("   "));
    const list=byId("debugSteps");
    list.replaceChildren();
    // Render a window around the selected event even on a capped trace.
    const first=Math.max(0,Math.min(i-50,events.length-101));
    for(let j=first;j<Math.min(events.length,first+101);j++){
      const row=events[j],b=element("button",list);
      b.dataset.kind=row.kind;
      b.onclick=()=>{stop();show(j);};
      element("span",b,j+1);
      element("strong",b,row.kind);
      element("span",b,"@"+row.pos);
      element("span",b,row.detail);
      if(i===j)b.className="selected";
    }
    const selected=list.children[i-first];
    list.scrollTop=selected.offsetTop-(list.clientHeight-selected.offsetHeight)/2;
  }
  function replay(here){
    stop();
    const from=here?sample.selectionStart:0;
    try{
      trace=debugTrace(project,from,here);
    }catch(error){
      byId("debugBody").hidden=true;label("Result",error.message);return;
    }
    const {matched,truncated,events,focus}=trace;
    const differs=!here&&!truncated&&String(matched)!==String(nativeMatch);
    let result=matched?"Match at "+matched[0]:truncated?"Incomplete trace":"No match";
    if(here)result+=" · Tried only offset "+from;
    if(truncated)result+=" · Limit reached. Try at cursor or shorten the input.";
    if(differs)result+=" · Replay differs from "+languages[project.language][0]+" ("+(nativeMatch?"match at "+nativeMatch[0]:"no match")+").";
    label("Result",result);
    byId("debugBody").hidden=!events.length;
    label("Focus",matched?"Go to match":"Closest failure");
    byId("debugFocus").disabled=!matched&&events[focus]?.kind!=="Fail";
    byId("debugRange").max=events.length;
    show(focus);
  }
  function init(){
    byId("debugAll").onclick=()=>replay(false);
    byId("debugHere").onclick=()=>replay(true);
    const go=i=>{stop();show(i);};
    byId("debugFirst").onclick=()=>go(0);
    byId("debugLast").onclick=()=>go(trace.events.length-1);
    byId("debugPrev").onclick=()=>go(index-1);
    byId("debugNext").onclick=()=>go(index+1);
    byId("debugFocus").onclick=()=>go(trace.focus);
    byId("debugRange").oninput=e=>go(+e.target.value-1);
    byId("debugPlay").onclick=()=>{
      if(timer)return stop();
      if(index===trace.events.length-1)show(0);
      label("Play","Pause");
      timer=setInterval(()=>show(index+1),450);
    };
  }
  function load(data,match){
    project=data;nativeMatch=match;
    byId("debugHere").disabled=byId("debugAll").disabled=false;
    replay(false);
  }
  return {active,reset,load,init};
})();
