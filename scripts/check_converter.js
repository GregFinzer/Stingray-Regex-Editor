// Run with node scripts/check_converter.js after cargo build.
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const {execFileSync}=require("node:child_process");
const convert=vm.runInNewContext(["model","converter"].map(name=>
  fs.readFileSync("ui/"+name+".js","utf8")).join("\n")+"\nconvertRegex");
function evaluate({language,pattern,sample,flags}){
  const input=JSON.stringify({language,pattern,sample,flags,lines:false});
  const exe=process.env.EVAL_EXE||"target/debug/stingray-regex-editor"+(process.platform==="win32"?".exe":"");
  const result=JSON.parse(execFileSync(exe,["--evaluate"],{input}));
  assert.ok(result.Ok,language+" "+pattern+" "+result.Err);
  return result.Ok.rows[0].map(groups=>groups[0]);
}
function check(language,target,pattern,sample,replacement="",flags=""){
  const source={language,pattern,sample,replacement,flags,extraction:replacement};
  const result=convert(source,target);
  assert.equal(result.errors.size,0,[...result.errors].join(", "));
  const ranges=evaluate(source);
  assert.ok(ranges.length);
  assert.deepEqual(evaluate(result),ranges);
  assert.equal(result.extraction,result.replacement);
  return result;
}
const raw=String.raw;
const order=check("Pcre2","JavaScript",raw`ORD-(?P<id>[0-9]{4})`,"ORD-0042 ORD-0187",raw`Order \g<id>`);
assert.equal(order.pattern,"ORD-(?<id>[0-9]{4})");
assert.equal(order.replacement,"Order $<id>");
const repeated=check("Python","DotNet",raw`(?P<word>\w+) (?P=word)`,"yes yes",raw`\g<word>`);
assert.equal(repeated.replacement,"${word}");
assert.equal(repeated.pattern,raw`(?<word>\w+) \k<word>`);
const mixed=check("DotNet","Python",raw`(?<a>a)(b)\1\2`,"abba","$1 $2 $&");
assert.equal(mixed.replacement,raw`\g<2> \g<a> \g<0>`);
const basic=check("Python","Bre",raw`(?P<id>\d+)x?`,"42x 9",raw`\g<id>`);
assert.equal(basic.replacement,"$1");
check("Bre","JavaScript",basic.pattern,"42x 9");
const escaped=check("JavaScript","Bre",raw`\\a{2,3}\+`,"\\aaa+");
assert.equal(escaped.pattern,raw`\\a\{2,3\}+`);
assert.equal(check("Bre","JavaScript",escaped.pattern,"\\aaa+").pattern,raw`\\a{2,3}\+`);
check("JavaScript","Ere",raw`\w+\s\d+`,"abc 123");
check("DotNet","JavaScript","(?ix) a # comment\n [ ] b","A b");
check("Python","Pcre",raw`(?<=x)(?P<n>\d+)`,"x42");
check("JavaScript","Rust",raw`[(?<>)]\(\?<name>\)`,"?(?<name>)");
const project={language:"Python",pattern:"(?P<a>a)(?P=a)",flags:""};
for(const language of ["Go","Rust","Ere"])assert.ok(convert(project,language).errors.size);
const stale=convert({...project,replacement:raw`\g<unused>`},"JavaScript");
assert.ok(stale.warnings.size&&!stale.errors.size);
assert.equal(stale.replacement,raw`\g<unused>`);
console.log("Converter checks passed.");
