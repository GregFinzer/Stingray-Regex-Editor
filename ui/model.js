"use strict";
const examples = [/*EXAMPLES*/];
const languages = {
  DotNet:[".NET (C#)","cimnexsrv"], JavaScript:["JavaScript","ims"], Python:["Python","imsx"],
  Go:["Golang","ims"], Java:["Java","imsx"], Rust:["Rust","imsx"],
  Ere:["POSIX ERE","i"], Bre:["POSIX BRE (grep/sed)","i"], Pcre2:["PCRE2 (PHP)","imsx"], Pcre:["PCRE (Legacy)","imsx"]
};
const options = {c:"Compiled",i:"Ignore Case",m:"Multiline",n:"Explicit Capture",e:"ECMA Script",
  x:"Ignore White",s:"Singleline",r:"Right to Left",v:"Culture Invariant"};
const limits={pattern:65536,replacement:65536,sample:10485760,name:256};
function check(data,fields){
  if(!Object.hasOwn(languages,data.language)||typeof data.flags!=="string"||/[^cimnexsrv]/.test(data.flags))
    throw Error("Unknown language or flags.");
  for(const key of fields)if(typeof data[key]!=="string"||data[key].length>limits[key])throw Error("Check the "+key+" field and length.");
  return data;
}
function libraryItems(items){
  if(!Array.isArray(items))throw Error("A library must be a JSON array.");
  return items.map(item=>check(item,["name","pattern"]));
}
class EditorViewModel{
  constructor(){this.recent=[];this.load(examples[0]);}
  load(data){
    const project=check(data,["pattern","sample","replacement"]);
    this.project={...project,library:libraryItems(project.library)};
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
function expand(template,text,groups,names){
  const value=i=>groups[i]?text.slice(...groups[i]):"";
  const special={"$$":"$","$&":value(0),"$'":text.slice(groups[0][1]),"$\x60":text.slice(0,groups[0][0]),"\\n":"\n","\\r":"\r","\\t":"\t","\\\\":"\\"};
  let size=0;
  return template.replace(/\$(?:[$&'\x60]|\d+|\{[^}]+\}|<[^>]+>)|\\(?:g<[^>]+>|\d+|[nrt\\])/g,token=>{
    const key=token.slice(1).replace(/^(g?<|\{)|[>}]$/g,"");
    const i=/^\d+$/.test(key)?Number(key):names.indexOf(key);
    const part=special[token]??(i>=0&&i<groups.length?value(i):token);
    if((size+=part.length)>2*limits.sample)throw Error("Replacement too large.");
    return part;
  });
}
function transform(action,project,rows,names){
  const {sample,replacement}=project;
  const pieces=[];
  let offset=0,size=0;
  function append(text){
    if((size+=text.length)>2*limits.sample)throw Error("Result too large. Narrow the search.");
    pieces.push(text);
  }
  for(const groups of [...rows].sort((a,b)=>a[0][0]-b[0][0])){
    const [start,end]=groups[0];
    if(action==="Split"||action==="Replace")append(sample.slice(offset,start));
    if(action==="Replace")append(expand(replacement,sample,groups,names));
    else if(action==="Split"){
      for(const g of groups.slice(1))if(g)append(sample.slice(...g));
    }else append(sample.slice(start,end));
    offset=end;
  }
  if(action==="Split"||action==="Replace")append(sample.slice(offset));
  return pieces.join(action==="Replace"?"":"\n");
}
const builder={
  Characters:[".","\\w","\\d","\\s","\\W","\\D","\\S","[a-zA-Z]","[^0-9]","\\p{L}","[a-z-[aeiou]]"],
  Groups:["(…)","(?:…)","(?<name>…)","(?P<name>…)","(?>…)","\\1","\\k<name>"],
  Special:["\\n","\\r","\\t","\\b","\\f","\\v","\\\\","\\.","\\$","\\*","\\+"],
  Position:["^","$","\\A","\\Z","\\z","\\G","\\b","\\B","(?=…)","(?!…)","(?<=…)","(?<!…)"],
  Misc:["(?#comment)","(?(name)yes|no)","\\x20","\\u0020","\\p{Lu}","\\P{N}"],
  Repetitions:["*","+","?","*?","+?","??","{2}","{2,}","{2,5}"],
  Options:["(?i)","(?-i)","(?m)","(?s)","(?x)","(?n)","(?im:…)"],
  Alternatives:["a|b","(?:a|b)","(a|b|c)"],
  ASCII:Array.from({length:128},(_,i)=>"\\x"+i.toString(16).padStart(2,"0")),
  Substitutions:["$&","$1","$"+"{name}","$$","$'","$\x60","\\1","\\g<name>","$<name>"]
};
const descriptions={"\\w":"Word character","\\d":"Digit","\\s":"Whitespace","\\W":"Non-word character",
 "\\D":"Non-digit","\\S":"Non-whitespace","\\b":"Word boundary","\\n":"Newline","\\t":"Tab",
 "^":"Start anchor","$":"End anchor",".":"Any character","*":"Zero or more","+":"One or more","?":"Optional",
 "|":"Alternative",")":"End group","(":"Capture group","(?:":"Non-capturing group","(?=":"Positive lookahead",
 "(?!":"Negative lookahead","(?<=":"Positive lookbehind","(?<!":"Negative lookbehind"};
function analyze(pattern,spaces){
  const tokens=[];
  const lexer=/\\(?:[pP]\{[^}]*\}|k<[^>]*>|u[\da-fA-F]{4}|x[\da-fA-F]{2}|.)|\[(?:\\.|[^\]\\])*\]|\(\?(?:P?<\w+>|<?[!=]|[:>]|[imsnx-]+[:)])|\{\d+(?:,\d*)?\}|[^\s\\()[\]{}^$.*+?|]+|\s+|./gu;
  for(const match of pattern.matchAll(lexer)){
    const text=match[0];
    if(!spaces&&!text.trim())continue;
    const description=descriptions[text] || (text.startsWith("[")?"Character class":text.startsWith("{")?"Repetition":
      text.startsWith("(?")?"Group or options":text.startsWith("\\")?"Escape":text.trim()?"Literal":"Whitespace");
    tokens.push({text,description,start:match.index,end:match.index+text.length});
    if(tokens.length===1500)break;
  }
  return tokens;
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
