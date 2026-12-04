// PQC triage engine. Pure functions, no network. Used by index.html and by tests.
const RULES = [
 // id, regex, label, family, usage, status
 {id:"rsa", re:/\brsa(?:[-_ ]?(\d{3,5}))?\b|rsaEncryption|sha\d*WithRSA|ssh-rsa/i, label:"RSA", usage:"signature-or-key-transport", vuln:true, param:m=>m[1]||""},
 {id:"ecdsa", re:/\becdsa\b|ecdsa-sha2-nistp\d+|ecdsa-with-sha\d+/i, label:"ECDSA", usage:"signature", vuln:true},
 {id:"eddsa", re:/\bed25519\b|\bed448\b|\beddsa\b/i, label:"EdDSA (Ed25519/Ed448)", usage:"signature", vuln:true},
 {id:"ecdh", re:/\becdhe?\b|ecdh-sha2|\bx25519\b(?!mlkem)|\bx448\b|curve25519-sha256/i, label:"ECDH / X25519 key exchange", usage:"key-exchange", vuln:true},
 {id:"curve", re:/\b(secp256r1|secp384r1|secp521r1|prime256v1|nistp256|nistp384|nistp521|P-256|P-384|P-521)\b/i, label:"NIST elliptic curve", usage:"key-exchange-or-signature", vuln:true},
 {id:"dh", re:/\bdhe?\b(?![a-z])|diffie[- ]hellman|\bffdhe\d+|dh-group\d+|diffie-hellman-group/i, label:"Diffie-Hellman (finite field)", usage:"key-exchange", vuln:true},
 {id:"dsa", re:/\bdsa\b|ssh-dss/i, label:"DSA", usage:"signature", vuln:true},
 {id:"legacy", re:/\b3des\b|triple[- ]?des|\brc4\b|\bmd5\b|\bsha-?1\b|\bdes-cbc\b/i, label:"Legacy primitive (classically weak, not a quantum issue)", usage:"hash-or-cipher", vuln:false, legacy:true},
 {id:"pqc", re:/\bml-?kem(?:-?\d+)?\b|\bx25519mlkem768\b|\bsecp256r1mlkem768\b|\bsecp384r1mlkem1024\b|\bml-?dsa(?:-?\d+)?\b|\bslh-?dsa\b|\bxmss\b|\blms\b/i, label:"Post-quantum algorithm (NIST-named or hash-based)", usage:"pqc", vuln:false, pqc:true},
 {id:"prestd", re:/\bkyber(?:\d+)?\b|\bdilithium\d?\b|\bsphincs\+?\b/i, label:"Pre-standard PQC name (Kyber/Dilithium/SPHINCS+): confirm it is the final NIST version", usage:"pqc", vuln:false, prestd:true},
];
const LIBS = [
 {re:/openssl\s*(?:version\s*)?(?:1\.\d+\.\d+[a-z]?|3\.[0-4]\.\d+)/i, note:"OpenSSL older than 3.5. Public notes say hybrid X25519MLKEM768 arrives with OpenSSL 3.5 (CenterMarq, Nov 2026); plan the upgrade."},
 {re:/\bTLSv?1\.2\b|\bTLS 1\.2\b|ssl_protocols[^\n]*TLSv1\.2/i, note:"TLS 1.2 in use. Post-quantum hybrid key exchange needs TLS 1.3 (RFC 10024 groups; Oh Dear checker page)."},
];
const LIFETIME = {1:1,5:5,10:10,25:25};
function scan(text){
  const lines = text.split(/\r?\n/); const out=[];
  lines.forEach((ln,i)=>{ if(!ln.trim()) return;
    for(const r of RULES){ const m = ln.match(r.re); if(m){ out.push({line:i+1, text:ln.trim().slice(0,160), ruleId:r.id, label:r.label, usage:r.usage, vuln:!!r.vuln, legacy:!!r.legacy, pqc:!!r.pqc, prestd:!!r.prestd, param:(r.param?r.param(m):"")}); } }
    for(const l of LIBS){ if(l.re.test(ln)) out.push({line:i+1,text:ln.trim().slice(0,160),ruleId:"lib",label:"Platform note",usage:"note",vuln:false,note:l.note}); }
  });
  return out;
}
// Our own transparent heuristic (not a standard): 0-100.
function score(f, ctx){
  if(!f.vuln) return f.legacy?40:0;
  let s=30;
  const sig = /signature/.test(f.usage) && !/key/.test(f.usage);
  if(/key-exchange|key-transport/.test(f.usage)) s += Math.min(ctx.lifetime,25)*1.2; // harvest-now-decrypt-later
  if(sig) s += 10;
  if(ctx.replace==="hardware") s += sig?35:20; // hard to update later (NSA advisory, 2 Dec 2026)
  else if(ctx.replace==="vendor") s += 10;
  if(ctx.exposure==="internet") s += 10;
  if(f.ruleId==="rsa" && f.param && +f.param<2048) s += 10;
  return Math.max(0,Math.min(100,Math.round(s)));
}
function band(s){ return s>=70?"Fix first":s>=50?"Plan next":s>0?"Track":"No action"; }
function triage(text, ctx){
  const c = Object.assign({lifetime:10, replace:"software", exposure:"internet"}, ctx||{});
  const raw = scan(text);
  const findings = raw.map(f=>Object.assign({}, f, {score:score(f,c)})).map(f=>Object.assign(f,{band:f.pqc?"Already post-quantum":f.prestd?"Confirm version":f.ruleId==="lib"?"Note":band(f.score)}));
  findings.sort((a,b)=>b.score-a.score);
  const sum = {total:findings.length, vulnerable:findings.filter(f=>f.vuln).length, pqc:findings.filter(f=>f.pqc).length, legacy:findings.filter(f=>f.legacy).length};
  return {ctx:c, findings, summary:sum};
}
const PRIMS = {rsa:"pke", ecdsa:"signature", eddsa:"signature", ecdh:"key-agree", curve:"key-agree", dh:"key-agree", dsa:"signature", legacy:"other", pqc:"kem", prestd:"kem"};
function cbom(result){
  const seen = new Map();
  result.findings.filter(f=>f.ruleId!=="lib").forEach(f=>{
    const key=f.label+"|"+f.param; if(seen.has(key)) { seen.get(key).evidence.push(f.line); return; }
    seen.set(key,{f, evidence:[f.line]});
  });
  const comps=[]; let n=0;
  for(const [k,v] of seen){ const f=v.f; n++;
    comps.push({type:"cryptographic-asset", "bom-ref":"crypto/algorithm/"+f.ruleId+"-"+n, name:f.label+(f.param?"-"+f.param:""),
      cryptoProperties:{assetType:"algorithm", algorithmProperties:{primitive:PRIMS[f.ruleId]||"other", cryptoFunctions:["unknown"], nistQuantumSecurityLevel: f.vuln?0:undefined}},
      properties:[{name:"pqc-triage:band", value:f.band},{name:"pqc-triage:score", value:String(f.score)},{name:"pqc-triage:evidence-lines", value:v.evidence.join(",")}]});
  }
  comps.forEach(c=>{ if(c.cryptoProperties.algorithmProperties.nistQuantumSecurityLevel===undefined) delete c.cryptoProperties.algorithmProperties.nistQuantumSecurityLevel; });
  return {bomFormat:"CycloneDX", specVersion:"1.6", version:1, metadata:{timestamp:new Date().toISOString(), tools:{components:[{type:"application", name:"pqc-triage", version:"1.0"}]}}, components:comps};
}
function csv(result){
  const q=s=>'"'+String(s).replace(/"/g,'""')+'"';
  return ["line,band,score,finding,evidence"].concat(result.findings.map(f=>[f.line,q(f.band),f.score,q(f.label+(f.param?" "+f.param:"")),q(f.text)].join(","))).join("\n");
}
if(typeof module!=="undefined") module.exports={scan,triage,cbom,csv,RULES};
