// Build a sequence of alternatives, keeping a quantified group as one unit.
function railTree({pattern,language,flags},tokens=analyze(pattern,true,language,flags)){
  const root={branches:[[]]},stack=[root];
  let until=0;
  for(const t of tokens){
    if(t.start<until||t.ignored||t.kind==="comment")continue;
    const group=stack.at(-1),sequence=group.branches.at(-1);
    if(t.description==="Alternative"){
      (group.forks??=[]).push(t);
      group.branches.push([]);
    }else if(t.close&&stack.length>1){
      stack.pop();
    }else if(t.repeat&&sequence.length){
      const atom=sequence.at(-1);
      // The syntax highlighter coalesces literal runs. Only the last character repeats.
      if(atom.literal&&[...atom.text].length>1){
        const text=[...atom.text].pop();
        atom.text=atom.text.slice(0,-text.length);
        atom.end-=text.length;
        sequence.push({text,start:atom.end,end:atom.end+text.length,literal:true});
      }
      sequence.at(-1).repeat=t;
    }else if(t.until&&(t.kind==="set"||/^\(\?<?[!=]/.test(t.text))){
      // Assertions are zero-width tests, not paths that consume their contents.
      sequence.push({text:pattern.slice(t.start,t.until),start:t.start,end:t.until,kind:t.kind});
      until=t.until;
    }else if(t.open&&t.until){
      const child={branches:[[]],prefix:t.text,start:t.start,end:t.until};
      sequence.push(child);
      stack.push(child);
    }else sequence.push({text:t.text,start:t.start,end:t.end,kind:t.kind,literal:t.kind==="literal"});
  }
  return root;
}

function railLabel(text){
  // Mermaid numeric entities keep regex punctuation out of the graph grammar.
  if(/^ +$/.test(text))return "␣".repeat(text.length);
  return text.replace(/\n/g,"\\n").replace(/\r/g,"\\r").replace(/\t/g,"\\t")
    .replace(/["#&<>\x60%]/gu,c=>"#"+c.codePointAt(0)+";");
}

function railBounds(repeat){
  const q=repeat.text.replaceAll("\\","");
  const bounds=q.match(/^\{(\d+)(?:,(\d*))?\}/);
  const min=bounds?Number(bounds[1]):q[0]==="+"?1:0;
  const max=bounds?Number(bounds[2]===""?Infinity:bounds[2]??min):q[0]==="?"?1:Infinity;
  return {min,max};
}

function railMermaid(request){
  const lines=["flowchart LR","  start([Start])","  finish([End])"];
  let count=0;
  function node(label){
    const id="n"+(++count);
    lines.push("  "+id+(label?'["'+railLabel(label)+'"]':'(( ))'));
    return id;
  }
  function edge(a,b,label){
    lines.push("  "+a+" -->"+(label?'|"'+railLabel(label)+'"|':"")+" "+b);
  }
  function draw(group,entry,exit){
    for(const sequence of group.branches){
      let prev=entry;
      for(const atom of sequence){
        if(atom.repeat&&/^\{0+(?:,0+)?\}/.test(atom.repeat.text.replaceAll("\\","")))continue;
        if(!atom.branches&&!atom.repeat){
          const next=node(atom.text);
          edge(prev,next);
          prev=next;
          continue;
        }
        const begin=node(atom.prefix),end=node(atom.prefix?")":null);
        edge(prev,begin);
        if(atom.branches)draw(atom,begin,end);
        else{
          const item=node(atom.text);
          edge(begin,item);
          edge(item,end);
        }
        if(atom.repeat){
          const {min,max}=railBounds(atom.repeat);
          if(!min)edge(begin,end,"skip");
          if(max>1)edge(end,begin,atom.repeat.description);
        }
        prev=end;
      }
      edge(prev,exit);
    }
  }
  draw(railTree(request),"start","finish");
  return lines.join("\n");
}

async function showRailroad(request){
  const dialog=byId("railroad"),image=byId("railImage"),zoom=byId("railZoom");
  const png=byId("railPNG"),pdf=byId("railPDF"),md=byId("railMarkdown");
  const view=byId("railView");
  view.scrollTo(0,0);
  image.classList.remove("actual");
  image.hidden=true;
  zoom.textContent="Actual Size";
  zoom.onclick=()=>zoom.textContent=image.classList.toggle("actual")?"Fit to Window":"Actual Size";
  png.disabled=pdf.disabled=zoom.disabled=md.disabled=true;
  dialog.showModal();
  const notice=element("span",view,"Drawing diagram…");
  dialog.onclose=()=>notice.remove();
  try{
    const source=railMermaid(request);
    md.onclick=()=>send("Save",["Markdown","~~~mermaid\n"+source+"\n~~~\n"]);
    md.disabled=false;
    if(!window.mermaid)window.loadMermaid();
    mermaid.initialize({startOnLoad:false,htmlLabels:false,securityLevel:"strict",suppressErrorRendering:true,
      themeCSS:".edgeLabel rect.background{opacity:1;fill:#fff}",
      theme:"base",themeVariables:{primaryColor:"#e4efff",primaryBorderColor:"#3865a1",primaryTextColor:"#17365d",
        lineColor:"#345677",fontFamily:"Arial, sans-serif"},
      flowchart:{useMaxWidth:false,curve:"basis",diagramPadding:22,rankSpacing:26,padding:9}});
    const {svg}=await mermaid.render("railGraph",source);
    if(!notice.isConnected)return;
    // Mermaid's SVG text renderer escapes the ampersand of numeric entities.
    const drawing=svg.replace(/&amp;#(34|35|37|38|60|62|96);/g,"&#$1;");
    image.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(drawing);
    await image.decode();
    if(!notice.isConnected)return;
    notice.remove();
    image.hidden=png.disabled=pdf.disabled=zoom.disabled=false;
    png.onclick=()=>saveRailImage(image,"PNG");
    pdf.onclick=()=>saveRailImage(image,"PDF");
  }catch(error){
    notice.textContent="Unable to draw this diagram. "+error.message;
  }
}

function saveRailImage(image,format){
  clearErrors();
  try{
    const canvas=document.createElement("canvas");
    const w=image.naturalWidth,h=image.naturalHeight;
    const scale=Math.min(2,16000/w,16000/h,Math.sqrt(16000000/(w*h)));
    canvas.width=Math.ceil(w*scale);
    canvas.height=Math.ceil(h*scale);
    const context=canvas.getContext("2d");
    context.fillStyle="white";
    context.fillRect(0,0,canvas.width,canvas.height);
    context.drawImage(image,0,0,canvas.width,canvas.height);
    const data=canvas.toDataURL(format==="PNG"?"image/png":"image/jpeg",0.97).split(",")[1];
    if(!data)throw Error("Empty image");
    send("Save",[format,format==="PNG"?data:railPDF(data,canvas.width,canvas.height)]);
  }catch{
    invalid("railView","Unable to export the diagram as "+format+".");
  }
}

// A single PDF page sized to the diagram. Each binary string character is one
// byte, so offsets are valid even when the compressed image contains non-ASCII.
function railPDF(data,width,height){
  const jpeg=atob(data),scale=1080/Math.max(width,height);
  const w=Math.ceil(width*scale),h=Math.ceil(height*scale);
  let pdf="%PDF-1.4\n",offsets=[];
  function object(body){
    offsets.push(pdf.length);
    pdf+=offsets.length+" 0 obj\n"+body+"\nendobj\n";
  }
  object("<< /Type /Catalog /Pages 2 0 R >>");
  object("<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
  object("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 "+w+" "+h+"] /Resources << /XObject << /Image 4 0 R >> >> /Contents 5 0 R >>");
  object("<< /Type /XObject /Subtype /Image /Width "+width+" /Height "+height+
    " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length "+jpeg.length+" >>\nstream\n"+jpeg+"\nendstream");
  const draw="q\n"+w+" 0 0 "+h+" 0 0 cm\n/Image Do\nQ\n";
  object("<< /Length "+draw.length+" >>\nstream\n"+draw+"endstream");
  const xref=pdf.length;
  pdf+="xref\n0 6\n0000000000 65535 f \n";
  for(const offset of offsets)pdf+=String(offset).padStart(10,"0")+" 00000 n \n";
  return btoa(pdf+"trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n"+xref+"\n%%EOF\n");
}

function clearRailHighlight(){
  byId("diagram").querySelectorAll(".hot").forEach(node=>node.classList.remove("hot"));
  CSS.highlights?.delete("rail");
  syntax.querySelectorAll(".railMark").forEach(mark=>mark.remove());
}

// Match analyzer offsets in the syntax layer without changing textarea selection.
function highlightRail(node){
  clearRailHighlight();
  if(!node)return;
  node.classList.add("hot");
  const start=Number(node.dataset.start),end=Number(node.dataset.end);
  const walker=document.createTreeWalker(syntax,NodeFilter.SHOW_TEXT);
  const range=new Range();
  let offset=0;
  for(let text=walker.nextNode();text;text=walker.nextNode()){
    const next=offset+text.length;
    if(start>=offset&&start<next)range.setStart(text,start-offset);
    if(end<=next){
      range.setEnd(text,end-offset);
      break;
    }
    offset=next;
  }
  if(CSS.highlights)CSS.highlights.set("rail",new Highlight(range));
  const box=range.getBoundingClientRect(),view=pattern.getBoundingClientRect();
  if(!CSS.highlights){
    for(const rect of range.getClientRects()){
      const mark=element("span",syntax);
      mark.className="railMark";
      Object.assign(mark.style,{left:rect.left-view.left+syntax.scrollLeft+"px",
        top:rect.top-view.top+syntax.scrollTop+"px",width:rect.width+"px",height:rect.height+"px"});
    }
  }
  if(box.top<view.top||box.bottom>view.bottom)pattern.scrollTop+=box.top-view.top-10;
  if(box.left<view.left||box.right>view.right)pattern.scrollLeft+=box.left-view.left-10;
}

function drawVisualizer(tokens){
  const panel=byId("diagram");
  const nodes=new Array(pattern.value.length);
  clearRailHighlight();
  panel.replaceChildren();
  const problem=tokens.find(t=>t.error||t.issue);
  if(problem)element("span",panel,problem.error||problem.issue);
  if(problem||!tokens.length)return nodes;
  const tree=railTree({pattern:pattern.value},tokens);
  const measure=document.createElement("canvas").getContext("2d");
  measure.font="14px monospace";
  function svg(parent,tag,attrs={},text){
    const el=document.createElementNS("http://www.w3.org/2000/svg",tag);
    for(const [name,value] of Object.entries(attrs))el.setAttribute(name,value);
    if(text!==undefined)el.textContent=text;
    parent.append(el);
    return el;
  }
  function region(parent,{start,end}){
    const node=svg(parent,"g",{"data-start":start,"data-end":end});
    // Inner atoms overwrite their parent group at the same source offsets.
    nodes.fill(node,start,end);
    return node;
  }
  const track=(parent,d)=>svg(parent,"path",{d});
  const label=(parent,x,y,text,style="")=>svg(parent,"text",{x,y:y+5,"text-anchor":"middle",class:style},text);
  const rect=(parent,x,y,width,height,style)=>svg(parent,"rect",{x,y,width,height,rx:7,class:style});

  // Each box has ports halfway up its left and right edges.
  function sequence(items,depth){
    const boxes=items.map(item=>atom(item,depth));
    const w=boxes.reduce((sum,b)=>sum+b.w+18,18);
    const h=boxes.reduce((height,b)=>Math.max(height,b.h),32);
    return {w,h,draw(parent,x,y){
      track(parent,`M${x} ${y}h18`);
      x+=18;
      for(const box of boxes){
        box.draw(parent,x,y);
        x+=box.w;
        track(parent,`M${x} ${y}h18`);
        x+=18;
      }
    }};
  }
  function branches(group,depth){
    const rows=group.branches.map(items=>sequence(items,depth));
    if(rows.length===1)return rows[0];
    const w=rows.reduce((width,row)=>Math.max(width,row.w),0)+48;
    const h=rows.reduce((height,row)=>height+row.h+14,-14);
    return {w,h,draw(parent,x,y){
      let top=y-h/2;
      const forks=group.forks.map(t=>region(parent,t));
      rows.forEach((row,i)=>{
        const cy=top+row.h/2,dx=(w-row.w)/2;
        const fork=forks[Math.max(0,i-1)];
        track(fork,`M${x} ${y} C${x+18} ${y} ${x+6} ${cy} ${x+24} ${cy} H${x+dx}
          M${x+w} ${y} C${x+w-18} ${y} ${x+w-6} ${cy} ${x+w-24} ${cy} H${x+w-dx}`);
        row.draw(parent,x+dx,cy);
        top+=row.h+14;
      });
    }};
  }
  function atom(item,depth){
    const nested=item.branches&&depth<48;
    const raw=item.branches?pattern.value.slice(item.start,item.end):item.text;
    const text=nested?(item.prefix==="("?"Capture":item.prefix==="(?:"?"Group":item.prefix):
      raw.replaceAll(" ","␣").replaceAll("\n","\\n").replaceAll("\t","\\t");
    const inner=nested?branches(item,depth+1):null;
    const w=Math.max(inner?.w||0,Math.ceil(measure.measureText(text).width)+24);
    const h=inner?inner.h+48:34;
    const box={w,h,draw(parent,x,y){
      const g=region(parent,item);
      rect(g,x,y-h/2,w,h,inner?"frame":item.literal?"literal":item.kind);
      if(inner){
        label(g,x+w/2,y-h/2+11,text,"caption");
        const gap=(w-inner.w)/2;
        track(g,`M${x} ${y}h${gap} M${x+w} ${y}h-${gap}`);
        inner.draw(g,x+gap,y);
      }else label(g,x+w/2,y,text);
    }};
    if(!item.repeat)return box;
    const q=item.repeat,{min,max}=railBounds(q);
    const width=Math.max(w+48,Math.ceil(measure.measureText(q.text).width)+84);
    return {w:width,h:h+64,draw(parent,x,y){
      const g=region(parent,q),right=x+width,mid=x+width/2,gap=(width-w)/2;
      svg(g,"title",{},q.description);
      if(max)track(g,`M${x} ${y}h${gap} M${right} ${y}h-${gap}`);
      function loop(dy){
        track(g,`M${x} ${y}q12 0 12 ${dy/2}t12 ${dy/2}H${right-24}q12 0 12 ${-dy/2}t12 ${-dy/2}`);
      }
      const rise=h/2+17;
      if(!min)loop(-rise);
      if(max>1){
        loop(rise);
        track(g,`M${x+31} ${y+rise-4}l-6 4 6 4`);
      }
      const cy=y+(max>1?rise:-rise),badge=measure.measureText(q.text).width+12;
      rect(g,mid-badge/2,cy-11,badge,22,"repeat");
      label(g,mid,cy,q.text);
      box.draw(parent,x+gap,y);
    }};
  }
  const layout=branches(tree,0),width=layout.w+80,height=layout.h+48,y=height/2;
  const drawing=svg(panel,"svg",{width,height,role:"img","aria-label":"Railroad diagram"});
  layout.draw(drawing,40,y);
  track(drawing,`M22 ${y}h18 M${width-40} ${y}h18`);
  for(const cx of [22,width-22])svg(drawing,"circle",{cx,cy:y,r:5});
  drawing.onmouseover=e=>highlightRail(e.target.closest("[data-start]"));
  drawing.onmouseleave=clearRailHighlight;
  return nodes;
}

// Give a quantified final character its own hover target in the syntax layer.
function railSyntaxTokens(tokens,nodes){
  return tokens.flatMap(t=>{
    const split=Number(nodes[t.start]?.dataset.end);
    if(t.kind!=="literal"||!(split<t.end))return t;
    const offset=split-t.start;
    return [{...t,end:split,text:t.text.slice(0,offset)},
            {...t,start:split,text:t.text.slice(offset)}];
  });
}
