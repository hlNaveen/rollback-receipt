'use strict';
function verifyInput(input) {
 let r;
 const bad = reason => ({exit:2,result:"invalid",reasons:[reason]});
 try {r=JSON.parse(input)} catch {return bad("malformed JSON")}
 const kinds=["baseline","deploy","regression","rollback","recovery"];
 if (!r || r.schemaVersion!==1 || !Array.isArray(r.events) || r.events.length!==kinds.length)
   return bad("expected schemaVersion 1 and exactly five events");
 let last=-Infinity;
 for (const [i,e] of r.events.entries()) {
   if (!e || e.kind!==kinds[i] || typeof e.digest!=="string" || !/^sha256:[0-9a-f]{64}$/.test(e.digest)) return bad("invalid event "+kinds[i]);
   const t=typeof e.at==="string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(e.at) ? Date.parse(e.at) : NaN;
   if (!Number.isFinite(t) || new Date(t).toISOString()!==e.at || t<=last) return bad("timestamps must be canonical UTC and strictly increasing");
   last=t;
 }
 const [base,deploy,regression,rollback,recovery]=r.events;
 const checks=[base,regression,recovery], reasons=[];
 if(checks.some(e=>typeof e.probe!=="string" || !e.probe.trim() || !["pass","fail"].includes(e.outcome))) return bad("health events need a probe and pass/fail result");
 if(base.digest===deploy.digest) reasons.push("attempted deployment did not change the digest");
 if(regression.digest!==deploy.digest) reasons.push("regression was not observed on the attempted digest");
 if(rollback.digest!==base.digest || recovery.digest!==base.digest) reasons.push("rollback or recovery did not match the baseline digest");
 if(checks.some(e=>e.probe!==base.probe)) reasons.push("health results did not use the same probe");
 if(checks.map(e=>e.outcome).join(",")!=="pass,fail,pass") reasons.push("probe did not show pass, fail, then pass");
 if(reasons.length) return {exit:1,result:"not_verified",reasons};
 return {exit:0,result:"consistent",rollbackMs:Date.parse(recovery.at)-Date.parse(regression.at),reasons:[]};
}
const result = verifyInput(require("node:fs").readFileSync(0,"utf8"));
console.log(JSON.stringify(result));
process.exitCode=result.exit;
