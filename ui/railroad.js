// Build a sequence of alternatives, keeping a quantified group as one unit.
function railTree({pattern,language,flags}){
  const root={branches:[[]]},stack=[root];
  let until=0;
  for(const t of analyze(pattern,true,language,flags)){
    if(t.start<until||t.ignored||t.kind==="comment")continue;
    const group=stack.at(-1),sequence=group.branches.at(-1);
    if(t.description==="Alternative"){
      group.branches.push([]);
    }else if(t.close&&stack.length>1){
      stack.pop();
    }else if(t.repeat&&sequence.length){
      const atom=sequence.at(-1);
      // The syntax highlighter coalesces literal runs. Only the last character repeats.
      if(atom.literal&&[...atom.text].length>1){
        const text=[...atom.text].pop();
        atom.text=atom.text.slice(0,-text.length);
        sequence.push({text});
      }
      sequence.at(-1).repeat=t;
    }else if(t.until&&(t.kind==="set"||/^\(\?<?[!=]/.test(t.text))){
      // Assertions are zero-width tests, not paths that consume their contents.
      sequence.push({text:pattern.slice(t.start,t.until)});
      until=t.until;
    }else if(t.open&&t.until){
      const child={branches:[[]],prefix:t.text};
      sequence.push(child);
      stack.push(child);
    }else sequence.push({text:t.text,literal:t.kind==="literal"});
  }
  return root;
}

function railLabel(text){
  // Mermaid numeric entities keep regex punctuation out of the graph grammar.
  if(/^ +$/.test(text))return "␣".repeat(text.length);
  return text.replace(/\n/g,"\\n").replace(/\r/g,"\\r").replace(/\t/g,"\\t")
    .replace(/["#&<>\x60%]/gu,c=>"#"+c.codePointAt(0)+";");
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
          const q=atom.repeat.text.replaceAll("\\","");
          const bounds=q.match(/^\{(\d+)(?:,(\d*))?\}/);
          const min=bounds?Number(bounds[1]):q[0]==="+"?1:0;
          const max=bounds?Number(bounds[2]===""?Infinity:bounds[2]??min):q[0]==="?"?1:Infinity;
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
