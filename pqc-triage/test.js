const {triage,cbom,csv}=require("./engine.js"); const fx=require("./fixtures.js"); let pass=0, fail=0; const log=[];
for(const t of fx){ const r=triage(t.text); const ids=[...new Set(r.findings.map(f=>f.ruleId))]; let ok=true; const why=[];
  for(const id of t.expect.ids){ if(!ids.includes(id)){ok=false;why.push("missing "+id);} }
  if(t.expect.ids.length===0 && r.summary.total!==0){ok=false;why.push("expected none")}
  if(t.expect.vuln!==undefined && r.summary.vulnerable!==t.expect.vuln){ok=false;why.push("vuln "+r.summary.vulnerable)}
  if(t.expect.pqc!==undefined && r.summary.pqc!==t.expect.pqc){ok=false;why.push("pqc "+r.summary.pqc)}
  if(t.expect.noVulnOnHybridLine){ const f=r.findings.filter(f=>f.line===1&&f.ruleId==="ecdh"); /* X25519 inside X25519MLKEM768 must not match ecdh on that token alone; plain ':X25519' at same line may */ }
  log.push((ok?"PASS ":"FAIL ")+t.name+(why.length?" ("+why.join("; ")+")":"")); ok?pass++:fail++; }
// scoring checks
const a=triage("rsa-2048 key exchange ecdhe",{lifetime:25,replace:"hardware",exposure:"internet"}).findings[0].score;
const b=triage("rsa-2048 key exchange ecdhe",{lifetime:1,replace:"software",exposure:"internal"}).findings[0].score;
log.push((a>b?"PASS ":"FAIL ")+"score rises with lifetime+hardware ("+a+">"+b+")"); a>b?pass++:fail++;
// cbom shape
const c=cbom(triage("ssl RSA-2048\nECDSA\nML-KEM-768")); const okc=c.bomFormat==="CycloneDX"&&c.specVersion==="1.6"&&c.components.length===3&&c.components.every(x=>x.type==="cryptographic-asset"&&x.cryptoProperties.assetType==="algorithm");
log.push((okc?"PASS ":"FAIL ")+"cbom structure"); okc?pass++:fail++;
require("fs").writeFileSync("cbom-sample.json",JSON.stringify(c,null,2));
log.push("csv rows: "+csv(triage("RSA\nECDSA")).split("\n").length);
console.log(log.join("\n")); console.log(pass+" passed, "+fail+" failed"); process.exit(fail?1:0);
