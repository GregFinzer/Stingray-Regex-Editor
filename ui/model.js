"use strict";
const examples = [/*EXAMPLES*/];
const defaultLibrary = /*LIBRARY*/[];
const nameOrder = new Intl.Collator("en",{sensitivity:"base"});
function sortLibrary(items){
  return items.sort((a,b)=>nameOrder.compare(a.name,b.name));
}
const languages = {
  DotNet:[".NET (C#)","cimnexsrv"], JavaScript:["JavaScript","ims"], Python:["Python","imsx"],
  Go:["Golang","ims"], Java:["Java","imsx"], Rust:["Rust","imsx"],
  Ere:["POSIX ERE","i"], Bre:["POSIX BRE (grep/sed)","i"], Pcre2:["PCRE2 (PHP)","imsx"], Pcre:["PCRE (Legacy)","imsx"]
};
const options = {c:"Compiled",i:"Ignore Case",m:"Multiline",n:"Explicit Capture",e:"ECMA Script",
  x:"Ignore White",s:"Singleline",r:"Right to Left",v:"Culture Invariant"};
const limits={pattern:65536,replacement:65536,extraction:65536,sample:10485760,name:256,description:65536,exampleMatches:65536,exampleNonMatches:65536};
function check(data,fields){
  if(!Object.hasOwn(languages,data.language)||typeof data.flags!=="string"||/[^cimnexsrv]/.test(data.flags))
    throw Error("Unknown language or flags.");
  for(const key of fields)if(typeof data[key]!=="string"||data[key].length>limits[key])throw Error("Check the "+key+" field and length.");
  return data;
}
function libraryItems(items){
  if(!Array.isArray(items))throw Error("A library must be a JSON array.");
  return items.map(item=>check({description:"",exampleMatches:"",exampleNonMatches:"",...item},
    ["name","pattern","description","exampleMatches","exampleNonMatches"]));
}
class EditorViewModel{
  constructor(){
    this.recent=[];
    this.library=sortLibrary(libraryItems(defaultLibrary));
    this.load({...examples[0],language:"JavaScript",flags:"",replacement:"$& [$<Day>-$<Month>-$<Year>]"});
  }
  load(data){
    const project=check({extraction:"",...data},["pattern","sample","replacement","extraction"]);
    // Older projects embedded their own library. Opening one must leave the shared list alone.
    delete project.library;
    this.project=project;
  }
  remember(){
    const {pattern,language,flags}=this.project;
    this.recent=[{name:pattern.slice(0,256),pattern,language,flags},...this.recent.filter(item=>item.pattern!==pattern||item.language!==language)].slice(0,30);
  }
  request(action,start,end){
    const {language,flags,sample}=this.project;
    let pattern=this.project.pattern;
    if(action==="Partial Match")pattern=pattern.slice(start,end);
    if(action==="Exclude Match")pattern=pattern.slice(0,start)+pattern.slice(end);
    return {language,flags,sample,pattern,lines:action==="Validate"};
  }
}
function expand(template,text,groups,names,language){
  const value=i=>groups[i]?text.slice(...groups[i]):"";
  const special={"$$":"$","$&":value(0),"$'":text.slice(groups[0][1]),"$\x60":text.slice(0,groups[0][0]),"\\n":"\n","\\r":"\r","\\t":"\t","\\\\":"\\"};
  let size=0;
  return template.replace(/\$(?:[$&'\x60]|\d+|\{[^}]+\}|<[^>]+>)|\\(?:g<[^>]+>|\d+|[nrt\\])/g,token=>{
    if(language==="Python"&&token.startsWith("$"))return token;
    if(language==="JavaScript"&&/^(?:\\(?:g|\d)|\$\{|\$0$)/.test(token))return token;
    const key=token.slice(1).replace(/^(g?<|\{)|[>}]$/g,"");
    const i=/^\d+$/.test(key)?Number(key):names.indexOf(key);
    const part=special[token]??(i>=0&&i<groups.length?value(i):token);
    if((size+=part.length)>2*limits.sample)throw Error("Replacement too large.");
    return part;
  });
}
function transform(action,project,rows,names){
  const {sample,replacement,extraction}=project;
  const extract=action==="Extract";
  const pieces=[];
  let offset=0,size=0;
  function append(text){
    if((size+=text.length)>2*limits.sample)throw Error("Result too large. Narrow the search.");
    pieces.push(text);
  }
  for(const groups of extract?rows:[...rows].sort((a,b)=>a[0][0]-b[0][0])){
    const [start,end]=groups[0];
    if(action==="Split"||action==="Replace")append(sample.slice(offset,start));
    if(extract||action==="Replace")append(expand(extract?extraction:replacement,sample,groups,names,project.language));
    else if(action==="Split"){
      for(const g of groups.slice(1))if(g)append(sample.slice(...g));
    }else append(sample.slice(start,end));
    offset=end;
  }
  if(action==="Split"||action==="Replace")append(sample.slice(offset));
  return pieces.join(extract||action==="Replace"?"":"\n");
}
const descriptions={"\\w":"Word character","\\d":"Digit","\\s":"Whitespace","\\W":"Non-word character",
 "\\D":"Non-digit","\\S":"Non-whitespace","\\b":"Word boundary","\\B":"Non-word boundary",
 "\\n":"Newline","\\t":"Tab","\\r":"Carriage return","\\f":"Form feed","\\v":"Vertical tab",
 "\\A":"Start of input","\\z":"End of input","\\Z":"End of input or before a final newline",
 "^":"Start anchor","$":"End anchor",".":"Any character","*":"Zero or more","+":"One or more","?":"Optional",
 "|":"Alternative",")":"End group","(":"Capture group","(?:":"Non-capturing group","(?=":"Positive lookahead",
 "(?!":"Negative lookahead","(?<=":"Positive lookbehind","(?<!":"Negative lookbehind","(?>":"Atomic group"};
// Each source span uses textarea (UTF-16) offsets. Keep whitespace in the
// editor even when the analyzer hides it. Only a failed engine run turns
// suspected syntax issues into errors, since dialects disagree on validity.
function analyze(pattern,spaces=true,language="DotNet",flags=""){
  const tokens=[],groups=[];
  const escape=/\\(?:[pPux]\{[^}]*\}|[kg](?:<[^>]*>|'[^']*'|\{[^}]*\})|u[\da-fA-F]{4}|x[\da-fA-F]{2}|\d+|.)?/suy;
  const group=/\(\?(?:#[^)]*\)?|<?[!=]|P?<[^>]+>|'[^']+'|P=[^)]+\)|[:>|]|[a-zA-Z-]+[:)]|\(\w+\))|\(\?|\(/uy;
  const basic=language==="Bre";
  const repeat=basic?/(?:\*|\\[+?]|\\\{(\d+)(?:,(\d*))?\\\})/uy:/(?:[*+?]|\{(\d+)(?:,(\d*))?\})\??/uy;
  const possessive=["Pcre","Pcre2","Python","Java"].includes(language);
  const literal=/[^\s\\()[{}^$.*+?|#]+|\s+|./suy;
  const comment=/#[^\n]*/y;
  let i=0,inClass=null,previous=null,extended=flags.includes("x");
  function read(re){re.lastIndex=i;return re.exec(pattern);}
  function add(text,kind,description,issue){
    const t={text,kind,description,start:i,end:i+text.length,issue};
    tokens.push(t);i=t.end;
    return t;
  }
  while(i<pattern.length){
    const c=pattern[i];
    if(inClass){
      const first=i===inClass.end;
      const posixClass=c==="["&&["Ere","Bre","Pcre","Pcre2","Go","Rust"].includes(language)&&read(/\[:\^?[a-z]+:\]/y);
      if(posixClass){
        add(posixClass[0],"set","POSIX character class");
      }else if(c==="]"&&(!first||language==="JavaScript")){
        const close=add(c,"set","End character class");
        inClass.until=close.end;close.from=inClass.start;
        previous=close;inClass=null;
      }else if(c==="\\"){
        const text=read(escape)[0];
        add(text,"set",descriptions[text]||"Escaped character",text.length===1?"Incomplete escape":null);
      }else if(c==="-"&&!first&&pattern[i+1]&&pattern[i+1]!=="]"){
        const left=tokens.at(-1);
        const reversed=left.kind==="member"&&pattern[i+1]!=="\\"&&left.text.codePointAt(0)>pattern.codePointAt(i+1);
        add(c,"set","Character range",reversed?"Range is out of order":null);
      }else add(String.fromCodePoint(pattern.codePointAt(i)),"member","Character in set");
      continue;
    }
    if(c==="["){
      inClass=add(pattern[i+1]==="^"?"[^":"[","set",pattern[i+1]==="^"?"Negated character class":"Character class");
      continue;
    }
    if(extended&&c==="#"){add(read(comment)[0],"comment","Comment");continue;}
    const operator=basic?(c==="\\"?pattern[i+1]:null):c;
    const repetition=read(repeat);
    if(operator==="("){
      const text=basic?"\\(":read(group)[0];
      if(text.startsWith("(?P=")){previous=add(text,"reference","Named backreference");continue;}
      if(text.startsWith("(?#")){add(text,"comment","Comment",text.endsWith(")")?null:"Unclosed comment");continue;}
      const option=/^\(\?[a-zA-Z-]+[:)]$/.test(text);
      const outer=extended;
      if(option&&text.includes("x"))extended=!/-\w*x/.test(text);
      if(option&&text.endsWith(")")){add(text,"option","Inline options");continue;}
      const name=text.match(/^\(\?P?[<']([^>']+)[>']/)?.[1];
      previous=add(text,"group",basic?"Capture group":descriptions[text]||(name?"Named capturing group · "+name:option?"Scoped options":"Group"),
        text==="(?"?"Unrecognized group":null);
      previous.open=true;
      groups.push({token:previous,outer});
    }else if(operator===")"){
      const entry=groups.pop();
      previous=add(basic?"\\)":c,"group","End group",entry?null:"Closing parenthesis is unmatched");
      previous.close=true;
      if(entry){
        entry.token.until=previous.end;previous.from=entry.token.start;
        extended=entry.outer;
      }
    }else if(operator==="|"){
      previous=add(basic?"\\|":c,groups.length?"group":"special","Alternative");
    }else if(repetition){
      let [text,min,max]=repetition;
      if(possessive&&pattern[i+text.length]==="+"&&!(text.length>1&&text.endsWith("?")))text+="+";
      const missing=!previous||previous.open||previous.repeat||previous.text==="|";
      const invalid=max&&Number(max)<Number(min);
      const base=min?("Repeat "+min+(max===undefined?"":max?" to "+max:" or more")+" times"):descriptions[operator||c];
      const modifier=basic||text.length===1?"":text.endsWith("?")?" (lazy)":text.endsWith("+")?" (possessive)":"";
      previous=add(text,previous?.close?"group":"special",base+modifier,
        missing?"Quantifier has no token to repeat":invalid?"Minimum exceeds maximum":null);
      previous.repeat=true;
    }else if(c==="\\"){
      const text=read(escape)[0];
      const ref=/^\\(?:[1-9]|[kg][<'{])/.test(text);
      const kind=ref?"reference":/^\\[^a-zA-Z0-9]/.test(text)?"escape":"special";
      previous=add(text,kind,descriptions[text]||(ref?"Backreference":kind==="escape"?"Escaped literal":"Character escape"),
        text.length===1?"Incomplete escape":null);
    }else{
      const text=read(literal)[0];
      const special="^$.".includes(text);
      const t=add(text,special?"special":"literal",special?descriptions[text]:text.trim()?"Literal text":"Whitespace");
      if(text.trim()||!extended)previous=t;
      else t.ignored=true;
    }
  }
  if(inClass)inClass.issue="Unclosed character class";
  for(const {token} of groups)token.issue ||= "Unclosed group";
  return spaces?tokens:tokens.filter(t=>t.text.trim());
}

function markErrors(tokens,message,source){
  if(!message||!tokens.length||/timed? out|timeout|10,000|engine returned|unavailable|exceeded|too large|cannot start|required runtime|too many captures/i.test(message))return;
  for(const t of tokens)if(t.issue)t.error=t.issue;
  if(tokens.some(t=>t.error))return;
  const location=message.match(/(?:at |near )?(offset|index|position|byte)\s+(\d+)/i);
  let target;
  if(location){
    const unit=location[1].toLowerCase();
    let pos=Number(location[2]);
    if(unit==="offset")pos--; // .NET points just beyond the offending construct.
    if(unit==="position")pos=Array.from(source).slice(0,pos).join("").length;
    if(unit==="byte")pos=new TextDecoder().decode(new TextEncoder().encode(source).slice(0,pos)).length;
    target=tokens.find(t=>t.end>pos)||tokens.at(-1);
  }
  if(!target&&/reference/i.test(message))target=tokens.find(t=>t.kind==="reference");
  if(!target&&/escape/i.test(message))target=tokens.find(t=>t.text.startsWith("\\")&&!descriptions[t.text]);
  if(!target&&/look.?around|look.?behind|look.?ahead|group/i.test(message))target=tokens.find(t=>t.open&&t.text.startsWith("(?"));
  if(target)target.error=message;
}
function snippet({pattern,language,flags}){
  const literal=JSON.stringify(pattern);
  const modes=flags.replace(/[^imsx]/g,"");
  const inline=JSON.stringify((modes?"(?"+modes+")":"")+pattern);
  const dotnet={c:"Compiled",i:"IgnoreCase",m:"Multiline",n:"ExplicitCapture",e:"ECMAScript",x:"IgnorePatternWhitespace",s:"Singleline",r:"RightToLeft",v:"CultureInvariant"};
  const opts=[...flags].map(c=>"RegexOptions."+dotnet[c]).join(" | ")||"RegexOptions.None";
  const snippets={
    DotNet:"using System.Text.RegularExpressions;\nvar regex = new Regex("+literal+", "+opts+");\nvar matches = regex.Matches(text);",
    JavaScript:"const matches = [...text.matchAll(new RegExp("+literal+', "gu'+modes+'"))];',
    Python:"import re\nmatches = list(re.finditer("+inline+", text))",
    Java:"java.util.regex.Matcher matcher = java.util.regex.Pattern.compile("+inline+").matcher(text);",
    Rust:"let regex = regex::Regex::new("+inline+")?;\nlet matches = regex.captures_iter(text);",
    Go:"re := regexp.MustCompile("+inline+")\nmatches := re.FindAllStringSubmatch(text, -1)",
    Pcre2:"preg_match_all('~"+pattern.replaceAll("\\","\\\\").replaceAll("'","\\'").replaceAll("~","\\~")+"~u"+modes+"', $text, $matches);",
    Pcre:"pcre *re = pcre_compile("+inline+", 0, &error, &offset, NULL);"
  };
  return snippets[language]||"regex_t re;\nregcomp(&re, "+literal+", "+(language==="Ere"?"REG_EXTENDED":"0")+(flags.includes("i")?" | REG_ICASE":"")+");";
}
