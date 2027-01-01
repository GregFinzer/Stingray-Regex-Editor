// Display names and .NET category codes in the order used by Expresso.
const characterCategories=[
  ["All Control Characters","C"],
  ["All Letters","L"],
  ["All Diacritical Marks","M"],
  ["All Numbers","N"],
  ["All Punctuation","P"],
  ["All Symbols","S"],
  ["All Separators","Z"],
  ["Closing Punctuation","Pe"],
  ["Connector Punctuation","Pc"],
  ["Control Code","Cc"],
  ["Currency Symbol","Sc"],
  ["Dash Punctuation","Pd"],
  ["Decimal Digit Number","Nd"],
  ["Enclosing Mark","Me"],
  ["Final Quote Punctuation","Pf"],
  ["Format","Cf"],
  ["Initial Quote Punctuation","Pi"],
  ["Letter Number","Nl"],
  ["Line Separator","Zl"],
  ["Lowercase Letter","Ll"],
  ["Math Symbol","Sm"],
  ["Modifier Letter","Lm"],
  ["Modifier Symbol","Sk"],
  ["Nonspacing Mark","Mn"],
  ["Open Punctuation","Ps"],
  ["Other Letter","Lo"],
  ["Other Not Assigned","Cn"],
  ["Other Number","No"],
  ["Other Punctuation","Po"],
  ["Other Symbol","So"],
  ["Paragraph Separator","Zp"],
  ["Private Use","Co"],
  ["Space Separator","Zs"],
  ["Space Combining Mark","Mc"],
  ["Surrogate","Cs"],
  ["Titlecase Letter","Lt"],
  ["Uppercase Letter","Lu"],
  ["Alphabetic Presentation Forms","IsAlphabeticPresentationForms"],
  ["Arabic","IsArabic"],
  ["Arabic Presentation Forms-A","IsArabicPresentationForms-A"],
  ["Arabic Presentation Forms-B","IsArabicPresentationForms-B"],
  ["Armenian","IsArmenian"],
  ["Arrows","IsArrows"],
  ["Basic Latin","IsBasicLatin"],
  ["Bengali","IsBengali"],
  ["Block Elements","IsBlockElements"],
  ["Bopomofo","IsBopomofo"],
  ["Bopomofo Extended","IsBopomofoExtended"],
  ["Box Drawing","IsBoxDrawing"],
  ["Braille Patterns","IsBraillePatterns"],
  ["Buhid","IsBuhid"],
  ["CJK Compatibility","IsCJKCompatibility"],
  ["CJK Compatibility Forms","IsCJKCompatibilityForms"],
  ["CJK Compatibility Ideographs","IsCJKCompatibilityIdeographs"],
  ["CJK Radicals Supplement","IsCJKRadicalsSupplement"],
  ["CJK Symbolsand Punctuation","IsCJKSymbolsandPunctuation"],
  ["CJK Unified Ideographs","IsCJKUnifiedIdeographs"],
  ["CJK Unified Ideographs Extension A","IsCJKUnifiedIdeographsExtensionA"],
  ["Cherokee","IsCherokee"],
  ["Combining Diacritical Marks","IsCombiningDiacriticalMarks"],
  ["Combining Diacritical Marks for Symbols","IsCombiningDiacriticalMarksforSymbols"],
  ["Combining Half Marks","IsCombiningHalfMarks"],
  ["Combining Marks for Symbols","IsCombiningMarksforSymbols"],
  ["Control Pictures","IsControlPictures"],
  ["Currency Symbols","IsCurrencySymbols"],
  ["Cyrillic","IsCyrillic"],
  ["Cyrillic Supplement","IsCyrillicSupplement"],
  ["Devanagari","IsDevanagari"],
  ["Dingbats","IsDingbats"],
  ["Enclosed Alphanumerics","IsEnclosedAlphanumerics"],
  ["Enclosed CJK Letters and Months","IsEnclosedCJKLettersandMonths"],
  ["Ethiopic","IsEthiopic"],
  ["General Punctuation","IsGeneralPunctuation"],
  ["Geometric Shapes","IsGeometricShapes"],
  ["Georgian","IsGeorgian"],
  ["Greek","IsGreek"],
  ["Greek Extended","IsGreekExtended"],
  ["Greek and Coptic","IsGreekandCoptic"],
  ["Gujarati","IsGujarati"],
  ["Gurmukhi","IsGurmukhi"],
  ["Halfwidth and Fullwidth Forms","IsHalfwidthandFullwidthForms"],
  ["Hangul Compatibility Jamo","IsHangulCompatibilityJamo"],
  ["Hangul Jamo","IsHangulJamo"],
  ["Hangul Syllables","IsHangulSyllables"],
  ["Hanunoo","IsHanunoo"],
  ["Hebrew","IsHebrew"],
  ["High Private Use Surrogates","IsHighPrivateUseSurrogates"],
  ["High Surrogates","IsHighSurrogates"],
  ["Hiragana","IsHiragana"],
  ["IPA Extensions","IsIPAExtensions"],
  ["Ideographic Description Characters","IsIdeographicDescriptionCharacters"],
  ["Kanbun","IsKanbun"],
  ["Kangxi Radicals","IsKangxiRadicals"],
  ["Kannada","IsKannada"],
  ["Katakana","IsKatakana"],
  ["Katakana Phonetic Extensions","IsKatakanaPhoneticExtensions"],
  ["Khmer","IsKhmer"],
  ["Khmer Symbols","IsKhmerSymbols"],
  ["Lao","IsLao"],
  ["Latin-1 Supplement","IsLatin-1Supplement"],
  ["Latin Extended-A","IsLatinExtended-A"],
  ["Latin Extended-B","IsLatinExtended-B"],
  ["Latin Extended Additional","IsLatinExtendedAdditional"],
  ["Letterlike Symbols","IsLetterlikeSymbols"],
  ["Limbu","IsLimbu"],
  ["Low Surrogates","IsLowSurrogates"],
  ["Malayalam","IsMalayalam"],
  ["Mathematical Operators","IsMathematicalOperators"],
  ["Miscellaneous Mathematical Symbols-A","IsMiscellaneousMathematicalSymbols-A"],
  ["Miscellaneous Mathematical Symbols-B","IsMiscellaneousMathematicalSymbols-B"],
  ["Miscellaneous Symbols","IsMiscellaneousSymbols"],
  ["Miscellaneous Symbols and Arrows","IsMiscellaneousSymbolsandArrows"],
  ["Miscellaneous Technical","IsMiscellaneousTechnical"],
  ["Mongolian","IsMongolian"],
  ["Myanmar","IsMyanmar"],
  ["Number Forms","IsNumberForms"],
  ["Ogham","IsOgham"],
  ["Optical Character Recognition","IsOpticalCharacterRecognition"],
  ["Oriya","IsOriya"],
  ["Phonetic Extensions","IsPhoneticExtensions"],
  ["Private Use","IsPrivateUse"],
  ["Private Use Area","IsPrivateUseArea"],
  ["Runic","IsRunic"],
  ["Sinhala","IsSinhala"],
  ["Small Form Variants","IsSmallFormVariants"],
  ["Spacing Modifier Letters","IsSpacingModifierLetters"],
  ["Specials","IsSpecials"],
  ["Superscripts and Subscripts","IsSuperscriptsandSubscripts"],
  ["Supplemental Arrows-A","IsSupplementalArrows-A"],
  ["Supplemental Arrows-B","IsSupplementalArrows-B"],
  ["Supplemental Mathematical Operators","IsSupplementalMathematicalOperators"],
  ["Syriac","IsSyriac"],
  ["Tagalog","IsTagalog"],
  ["Tagbanwa","IsTagbanwa"],
  ["Tai Le","IsTaiLe"],
  ["Tamil","IsTamil"],
  ["Telugu","IsTelugu"],
  ["Thaana","IsThaana"],
  ["Thai","IsThai"],
  ["Tibetan","IsTibetan"],
  ["Unified Canadian Aboriginal Syllabics","IsUnifiedCanadianAboriginalSyllabics"],
  ["Variation Selectors","IsVariationSelectors"],
  ["Yi Radicals","IsYiRadicals"],
  ["Yi Syllables","IsYiSyllables"],
  ["Yijing Hexagram Symbols","IsYijingHexagramSymbols"]
];

let openUnicodeBuilder;
function setupBuilder(){
  const builder=byId("builder"), tabs=byId("categories"), fragment=byId("fragment");
  let active;
  function select(page){
    if(active){
      active.value=fragment.value;
      active.panel.hidden=true;
      active.tab.classList.remove("active");
      active.tab.setAttribute("aria-selected","false");
      active.tab.tabIndex=-1;
    }
    active=page;
    page.panel.hidden=false;
    page.tab.classList.add("active");
    page.tab.setAttribute("aria-selected","true");
    page.tab.tabIndex=0;
    fragment.value=page.value;
    fragment.labels[0].textContent=page.replace?"Replacement":"Regex";
    byId("choices").scrollTop=0;
  }
  function page(name,replace=false){
    const panel=element("div",byId("choices"));
    panel.className="builderPage";
    panel.hidden=true;
    panel.id="build"+name;
    panel.setAttribute("role","tabpanel");
    const tab=button(tabs,name,()=>select(p));
    tab.setAttribute("role","tab");
    tab.setAttribute("aria-controls",panel.id);
    tab.setAttribute("aria-selected","false");
    tab.tabIndex=-1;
    panel.setAttribute("aria-label",name);
    const p={tab,panel,replace,offset:0};
    p.update=()=>{
      p.value=p.format();
      if(active===p)fragment.value=p.value;
    };
    panel.oninput=p.update;
    return p;
  }
  tabs.onkeydown=e=>{
    const next={ArrowLeft:active.tab.previousElementSibling||tabs.lastElementChild,
      ArrowRight:active.tab.nextElementSibling||tabs.firstElementChild,
      Home:tabs.firstElementChild,End:tabs.lastElementChild}[e.key];
    if(next){e.preventDefault();next.focus();next.click();}
  };
  byId("insert").onclick=()=>{
    if(active.replace)mode("substitution");
    const target=active.replace?byId("replacement"):pattern;
    const start=target.selectionStart;
    insert(target,fragment.value);
    if(document.activeElement===target && active.offset && fragment.value){
      const caret=start+fragment.value.length-active.offset;
      target.setSelectionRange(caret,caret);
    }
  };
  setupDock(builder);

  function block(parent,cls){
    const box=element("div",parent);
    box.className=cls;
    return box;
  }
  function group(parent,title){
    const box=element("fieldset",parent);
    element("legend",box,title);
    return box;
  }
  function field(parent,label,value="",size=12){
    const input=element("input",parent);
    input.setAttribute("aria-label",label);
    input.title=label;
    input.size=size;
    input.value=value;
    return input;
  }
  function count(parent,label,value,min,max=100){
    const input=field(parent,label,value);
    input.type="number";
    input.min=min;
    input.max=max;
    input.onchange=()=>{
      input.value=readCount(input);
      input.dispatchEvent(new Event("input",{bubbles:true}));
    };
    return input;
  }
  function readCount(input){
    return Math.max(+input.min,Math.min(+input.max,Math.trunc(+input.value)));
  }
  function check(parent,label,checked=false){
    const row=element("label",parent);
    const input=element("input",row);
    input.type="checkbox";
    input.checked=checked;
    row.append(label);
    return input;
  }
  function radios(name,initial){
    let value=initial;
    const inputs=new Map();
    return {
      get value(){return value;},
      add(parent,key,label,help=""){
        const row=block(parent,"builderRow");
        if(help)row.title=help;
        const input=check(row,label,key===initial);
        input.type="radio";
        input.name=name;
        input.value=key;
        inputs.set(key,input);
        input.oninput=()=>value=key;
        return row;
      },
      choose(key){
        value=key;
        inputs.get(key).checked=true;
      }
    };
  }
  function repetitions(parent){
    const box=group(parent,"Repetitions");
    const lazy=check(box,"As few as possible ?");
    lazy.parentElement.title="Prefer the shortest match that satisfies the expression.";
    const choice=radios(parent.closest(".builderPage").id+"Repeat","");
    choice.add(box,"","Just once");
    choice.add(box,"*","Any number *","Match zero or more occurrences.");
    choice.add(box,"+","One or more +");
    choice.add(box,"?","Zero or one ?");
    const range=block(box,"repeatRange");
    const n=count(choice.add(range,"exact","Exactly n {n}"),"n",1,0);
    const m=count(choice.add(range,"least","At least n {n,}"),"m",3,1);
    for(const input of [n,m]){
      input.before(input.getAttribute("aria-label"));
      input.addEventListener("input",()=>{
        if(readCount(n)>readCount(m)){
          if(input===n)m.value=readCount(n);
          else n.value=readCount(m);
        }
      });
    }
    choice.add(range,"between","Between n and m {n,m}","Both limits are inclusive.");
    return (disabled=false)=>{
      box.disabled=disabled;
      const key=choice.value,a=readCount(n),b=readCount(m);
      n.disabled=m.disabled=!["exact","least","between"].includes(key);
      lazy.disabled=!key||key==="exact"||(key==="between"&&a===b);
      const suffix={exact:"{"+a+"}",least:"{"+a+",}",between:"{"+a+","+b+"}"}[key]??key;
      return disabled?"":suffix+(lazy.checked&&!lazy.disabled?"?":"");
    };
  }

  const characters=page("Characters");
  {
    const box=group(characters.panel,"Character class");
    const absent=check(box,"Match only if absent");
    absent.parentElement.title="Match a character outside the selected class.";
    const type=radios("characters","w");
    type.add(box,".","Any character .");
    type.add(box,"w","Alphanumeric \\w","Match a word character, including underscore.");
    type.add(box,"d","Digit \\d");
    type.add(box,"s","Whitespace \\s","Includes spaces, tabs, and line breaks.");
    const specific=field(type.add(box,"single","Specific character"),"Character","X",1);
    specific.maxLength=1;
    specific.oninput=()=>type.choose("single");
    const named=element("select",type.add(box,"named","Named Class \\p{Class}"));
    named.setAttribute("aria-label","Named class");
    named.title="Choose a Unicode category or block.";
    for(const [label,code] of characterCategories)named.add(new Option(label,code));
    const set=field(type.add(box,"set","Specified Set [a-zA-Z]"),"Specified set","a-zA-Z");
    const list=element("datalist",box);
    list.id="characterSets";
    for(const s of ["a-zA-Z","a-z","A-Z","0-9","aeiou"])element("option",list).value=s;
    set.setAttribute("list",list.id);
    type.add(box,"subtract","Class Subtraction [a-z-[aeiou]]");
    const row=block(box,"builderRow subtraction");
    const plus=field(row,"Base set","a-z",6);
    row.append("minus");
    const minus=field(row,"Subtracted set","aeiou",6);
    minus.title="Exclude these characters from the base set.";
    plus.oninput=minus.oninput=()=>type.choose("subtract");
    const repeat=repetitions(characters.panel);
    characters.format=()=>{
      const key=type.value;
      named.disabled=key!=="named";
      set.disabled=key!=="set";
      absent.disabled=key===".";
      if(absent.disabled)absent.checked=false;
      const neg=absent.checked;
      const wrap=s=>"["+(neg?"^":"")+s+"]";
      const result={".":".",single:neg?wrap(specific.value):specific.value,
        named:(neg?"\\P":"\\p")+"{"+named.value+"}",set:wrap(set.value),
        subtract:wrap(plus.value+"-["+minus.value+"]")}[key]??"\\"+(neg?key.toUpperCase():key);
      return result+repeat();
    };
    characters.update();
    select(characters);
  }
  {
    const p=page("Groups");
    const box=group(p.panel,"Define a match group");
    const type=radios("groups","?:");
    type.add(box,"","Numbered Capture ()","Save the matched text in a numbered capture.");
    type.add(box,"?:","Noncapturing Group (?:)","Group the expression without creating a capture.");
    const first=field(type.add(box,"named","Named Capture (?<Name>)"),"Name","Name",8);
    const second=field(type.add(box,"balance","Balancing Grp (?<N1-N2>)"),"Name2","Name2",8);
    first.oninput=()=>{if(type.value!=="balance")type.choose("named");};
    second.oninput=()=>type.choose("balance");
    type.add(box,"?=","Match suffix but exclude it (?=)");
    type.add(box,"?<=","Match prefix but exclude it (?<=)");
    type.add(box,"?!","Match if suffix is not present (?!)");
    type.add(box,"?<!","Match if prefix is not present (?<!)");
    type.add(box,"?>","Greedy subexpression (?>)","Prevent backtracking into this group.");
    type.add(box,"?#","Comment (?#)");
    const right=block(p.panel,"builderStack");
    const content=field(element("label",right,"Subexpression in Group"),"Subexpression in Group","",12);
    const repeat=repetitions(right);
    p.format=()=>{
      const prefix={named:"?<"+first.value+">",balance:"?<"+first.value+"-"+second.value+">"}[type.value]??type.value;
      const suffix=repeat(prefix==="?#");
      p.offset=1+suffix.length;
      return "("+prefix+content.value+")"+suffix;
    };
    p.update();
  }

  {
    const p=page("Special");
    const box=group(p.panel,"Special Characters");
    const columns=block(box,"builderColumns");
    const left=block(columns,""),right=block(columns,"");
    const type=radios("special","r");
    for(const [key,label] of Object.entries({a:"Bell",b:"Backspace",t:"Tab",r:"Carriage return",
      v:"Vertical tab",f:"Form feed",n:"New line",e:"Escape"})){
      type.add("ne".includes(key)?right:left,key,label+" \\"+key);
    }
    const codes={};
    function code(key,label,value,invalid){
      const input=field(type.add(right,key,label),label,value,4);
      input.maxLength=value.length;
      input.oninput=()=>{
        input.value=input.value.replace(invalid,"");
        type.choose(key);
      };
      codes[key]=input;
    }
    code("oct","ASCII Octal \\101","101",/[^0-7]/g);
    code("x","ASCII Hex \\x41","41",/[^0-9a-f]/gi);
    code("u","Unicode \\u0041","0041",/[^0-9a-f]/gi);
    code("c","Control Char \\cA","A",/[^A-Za-z]/g);
    const meta=element("select",type.add(box,"meta","Metacharacter"));
    meta.setAttribute("aria-label","Metacharacter");
    const labels=["Period","Dollar Sign","Caret","Left Curly Bracket","Right Curly Bracket",
      "Left Square Bracket","Right Square Bracket","Left Parenthesis","Right Parenthesis",
      "Pipe Symbol","Asterisk","Plus Sign","Question Mark","Backslash"];
    [...".$^{}[]()|*+?\\"].forEach((s,i)=>meta.add(new Option(labels[i]+" \\"+s,s)));
    meta.oninput=()=>type.choose("meta");
    const repeat=repetitions(p.panel);
    p.format=()=>{
      const key=type.value,input=codes[key];
      let value=key==="meta"?meta.value:key;
      if(input)value=(key==="oct"?"":key)+input.value.padStart(key==="c"?0:input.maxLength,"0");
      return "\\"+value+repeat();
    };
    p.update();
    openUnicodeBuilder=()=>{
      select(p);
      codes.u.value="0020";
      codes.u.dispatchEvent(new Event("input",{bubbles:true}));
      codes.u.select();
    };
  }
  {
    const p=page("Position");
    const box=group(p.panel,"Match a Position");
    const type=radios("position","^");
    element("div",box,"Depends on multiline option:");
    type.add(box,"^","Beginning of string or line ^");
    type.add(box,"$","End of string or line $");
    element("div",box,"Ignores the multiline option:");
    type.add(box,"\\A","Beginning of string \\A");
    type.add(box,"\\Z","End of string or before newline at end \\Z");
    type.add(box,"\\z","End of string \\z");
    type.add(box,"\\G","Beginning of current search \\G");
    type.add(box,"\\b","First or last character in word \\b");
    type.add(box,"\\B","Not first or last character in word \\B");
    p.format=()=>type.value;
    p.update();
  }
  function reference(box,type,replacement){
    const num=count(type.add(box,"number",replacement?"Numbered group $1":"Numbered \\1"),"Group number",1,1,replacement?100:1000);
    const name=field(type.add(box,"name",replacement?"Named group ${Name}":"Named \\k<Name>"),"Group name","Name",10);
    num.addEventListener("input",()=>type.choose("number"));
    name.oninput=()=>type.choose("name");
    return ()=>{
      if(type.value==="number")return (replacement?"$":"\\")+readCount(num);
      if(type.value==="name")return replacement?"${"+name.value+"}":"\\k<"+name.value+">";
      return type.value;
    };
  }
  {
    const p=page("Misc");
    const type=radios("misc","expr");
    const box=group(p.panel,"Conditional Expressions");
    type.add(box,"expr","Match an expression");
    const expr=field(element("label",box,"Expression:"),"Expression","Expression");
    type.add(box,"group","Match a group (name or number)");
    const groupName=field(element("label",box,"Group:"),"Group","Name");
    expr.oninput=()=>type.choose("expr");
    groupName.oninput=()=>type.choose("group");
    element("p",box,'Select an expression based on success of the match. The "No" clause is optional.');
    const yes=field(element("label",box,"Yes:"),"Yes","Yes");
    const row=block(box,"builderRow");
    const useNo=check(row,"No:",true);
    const no=field(row,"No","No");
    function conditional(){
      if(!["expr","group"].includes(type.value))type.choose("expr");
    }
    yes.oninput=no.oninput=useNo.oninput=conditional;
    const right=block(p.panel,"builderStack");
    const back=reference(group(right,"Backreference a group"),type,false);
    const comments=group(right,"Comments");
    element("p",comments,"If Ignore Whitespace is on, a # starts a comment that runs to the end of the line (X-mode). A comment group can appear anywhere.");
    const comment=field(comments,"Comment","Comment",28);
    comment.oninput=()=>{if(type.value!=="comment")type.choose("x");};
    type.add(comments,"x","X-mode comment #");
    type.add(comments,"comment","Comment group (?#)");
    p.format=()=>{
      no.disabled=!useNo.checked;
      switch(type.value){
        case "expr":case "group":
          return "(?("+(type.value==="expr"?expr:groupName).value+")"+yes.value+(useNo.checked?"|"+no.value:"")+")";
        case "x":return " #"+comment.value+"\n";
        case "comment":return "(?#"+comment.value+")";
        default:return back();
      }
    };
    p.update();
  }
  const repeatPage=page("Repetitions");
  const repeat=repetitions(repeatPage.panel);
  const details=block(repeatPage.panel,"builderStack");
  element("p",details,"To repeat a single character, character class, or group, place it in the box below. To repeat a subexpression with multiple elements, enclose it in a non-capturing group.");
  const item=field(element("label",details,"Item to repeat"),"Item to repeat","",20);
  const enclose=check(details,"Use non-capturing group");
  repeatPage.format=()=> (enclose.checked?"(?:"+item.value+")":item.value)+repeat();
  repeatPage.update();
  {
    const p=page("Options");
    element("p",p.panel,"Use this tab to insert options within the regex itself.\n\nGlobal options can be set at the bottom of the Design tab.");
    const box=group(p.panel,"Inline Options");
    const type=radios("scope","within");
    type.add(box,"within","Within a new noncapturing group (?imsnx:)");
    const content=field(element("label",box,"Contents"),"Contents","",24);
    type.add(box,"until","Until end of enclosing group (?imsnx)");
    const flags=group(box,"Set Options On, Off, or Leave Unchanged");
    const options=[];
    for(const [key,label] of Object.entries({i:"Ignore Case",m:"Multiline",s:"Single Line",n:"Explicit Capture",x:"Ignore Pattern Whitespace"})){
      const row=block(flags,"builderRow");
      const state=element("span",row,"Off");
      const input=check(row,label+" "+key);
      input.parentElement.title="Click to cycle through Off, On, and No Change.";
      let next=0;
      input.onclick=()=>{
        next=(next+1)%3;
        state.textContent=["Off","On","No Change"][next];
        input.indeterminate=next===2;
        input.checked=next===1;
      };
      options.push([key,input]);
    }
    p.format=()=>{
      let on="",off="";
      for(const [key,input] of options){
        if(input.checked)on+=key;
        else if(!input.indeterminate)off+=key;
      }
      content.disabled=type.value==="until";
      p.offset=content.disabled?0:1;
      return "(?"+on+"-"+off+(content.disabled?"":":"+content.value)+")";
    };
    p.update();
  }

  {
    const p=page("Alternatives");
    const box=group(p.panel,"Edit Alternatives");
    const wrap=check(box,"Enclose alternatives in a non-capturing group",true);
    const row=block(box,"builderRow");
    const add=element("button",row,"Add");
    const input=field(row,"New alternative","",30);
    const columns=block(box,"builderColumns");
    const list=element("select",columns);
    list.setAttribute("aria-label","Alternatives");
    list.size=7;
    for(const s of ["One","Two"])list.add(new Option(s,s));
    const controls=block(columns,"builderStack");
    add.onclick=()=>{
      list.add(new Option(input.value,input.value));
      list.selectedIndex=list.length-1;
      input.select();
      p.update();
    };
    input.onkeydown=e=>{if(e.key==="Enter")add.click();};
    function move(step){
      const i=list.selectedIndex;
      if(i<0||i+step<0||i+step>=list.length)return;
      if(!step)list.remove(i);
      else {
        const entry=list.options[i];
        list.remove(i);
        list.add(entry,i+step);
      }
      list.selectedIndex=Math.min(i+step,list.length-1);
      p.update();
    }
    for(const [label,step] of [["Delete",0],["Move Up",-1],["Move Down",1]]){
      element("button",controls,label).onclick=()=>move(step);
    }
    list.onkeydown=e=>{if(e.key==="Delete")move(0);};
    p.format=()=>{
      const text=Array.from(list.options,o=>o.value).join("|");
      return wrap.checked?"(?:"+text+")":text;
    };
    p.update();
  }
  {
    const p=page("ASCII");
    const table=block(p.panel,"asciiGrid");
    const right=block(p.panel,"builderStack");
    const type=radios("ascii","hex");
    type.add(right,"oct","Octal");
    type.add(right,"hex","Hexadecimal");
    type.add(right,"unicode","Unicode");
    const readings=element("output",right);
    const names="NUL SOH STX ETX EOT ENQ ACK BEL BS HT LF VT FF CR SO SI DLE DC1 DC2 DC3 DC4 NAK SYN ETB CAN EM SUB ESC FS GS RS US SP".split(" ");
    const hex=i=>i.toString(16).toUpperCase().padStart(2,"0");
    const oct=i=>i.toString(8).padStart(3,"0");
    let selected=13;
    p.format=()=>({hex:"\\x"+hex(selected),unicode:"\\u00"+hex(selected),oct:"\\"+oct(selected)})[type.value];
    for(let i=0;i<128;i++){
      const key=element("button",table,names[i]??(i===127?"DEL":String.fromCharCode(i)));
      key.title="\\x"+hex(i);
      key.setAttribute("aria-pressed",i===selected);
      key.onmouseenter=key.onfocus=()=>{
        readings.textContent="Octal: "+oct(i)+"\nDecimal: "+i+"\nHex: "+hex(i);
      };
      key.onclick=()=>{
        table.children[selected].setAttribute("aria-pressed","false");
        selected=i;
        key.setAttribute("aria-pressed","true");
        key.onfocus();
        p.update();
      };
    }
    table.children[selected].onfocus();
    element("button",right,"Repetitions ...").onclick=()=>{
      item.value=fragment.value;
      enclose.checked=false;
      repeatPage.update();
      select(repeatPage);
    };
    p.update();
  }
  {
    const p=page("Substitutions",true);
    const box=group(p.panel,"Substitutions");
    const type=radios("replacementType","name");
    p.format=reference(box,type,true);
    type.add(box,"$&","Entire match $&");
    type.add(box,"$\x60","Text prior to the match $\x60");
    type.add(box,"$'","Text following the match $'");
    type.add(box,"$+","Last group captured $+");
    type.add(box,"$_","Entire input string $_");
    element("p",p.panel,"Substitutions are used to build a replacement string, which is used for the Replace operation.");
    p.update();
  }
}

// Keep the same controls and selections when moving the builder over the workspace.
function setupDock(builder){
  const dock=byId("dock"), bar=builder.querySelector(".builderBar");
  dock.onclick=()=>{
    const floating=builder.classList.toggle("floating");
    dock.textContent=floating?"Dock":"Undock";
    builder.style.left=builder.style.top="";
  };
  bar.onpointerdown=e=>{
    if(!builder.classList.contains("floating")||e.target!==bar||e.button!==0)return;
    const rect=builder.getBoundingClientRect();
    const dx=e.clientX-rect.left,dy=e.clientY-rect.top;
    bar.setPointerCapture(e.pointerId);
    bar.onpointermove=event=>{
      builder.style.left=Math.max(0,Math.min(innerWidth-rect.width,event.clientX-dx))+"px";
      builder.style.top=Math.max(0,Math.min(innerHeight-rect.height,event.clientY-dy))+"px";
    };
    bar.onlostpointercapture=()=>bar.onpointermove=null;
  };
}
