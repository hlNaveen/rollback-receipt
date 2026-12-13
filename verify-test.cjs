
const assert=require("node:assert/strict");
const {spawnSync}=require("node:child_process");
const old="sha256:"+"a".repeat(64), next="sha256:"+"b".repeat(64);
const entry=(kind,digest,i,outcome)=>({kind,digest,at:new Date(Date.UTC(2026,0,1,0,0,i)).toISOString(),...(outcome?{probe:"GET /healthz",outcome}:{})});
const r={schemaVersion:1,events:[entry("baseline",old,0,"pass"),entry("deploy",next,1),entry("regression",next,2,"fail"),entry("rollback",old,3),entry("recovery",old,4,"pass")]};
function run(label,input,expected,ms) {
 const proc=spawnSync(process.execPath,[require("node:path").join(__dirname,"rollback-receipt.cjs")],{input,encoding:"utf8",timeout:3000});
 assert.ifError(proc.error);assert.equal(proc.signal,null);assert.equal(proc.stderr,"");assert.equal(proc.status,expected);const parsed=JSON.parse(proc.stdout);assert.equal(parsed.exit,expected);if(ms!==undefined)assert.equal(parsed.rollbackMs,ms);console.log(label+": exit "+proc.status+" "+parsed.result);
}
run("Valid recovery",JSON.stringify(r),0,2000);
const wrong=structuredClone(r);wrong.events[4].digest=next;
run("Wrong digest",JSON.stringify(wrong),1);
run("Malformed JSON","{",2);
const http=require("node:http");
const create=async()=>{
 let healthy=true;
 const server=http.createServer((req,res)=>{res.statusCode=healthy?200:503;res.end(healthy?"pass":"fail")});
 try{
  await new Promise((resolve,reject)=>{server.once("error",reject);server.listen(0,"127.0.0.1",resolve)});
  const addr=server.address(), codes=[];
  for(const mode of [true,false,true]) { healthy=mode; codes.push(await new Promise((resolve,reject)=>http.get({host:"127.0.0.1",port:addr.port,path:"/healthz"},res=>{res.resume();res.on("end",()=>resolve(res.statusCode))}).on("error",reject))) }
  assert.deepEqual(codes,[200,503,200]);const live=structuredClone(r);[0,2,4].forEach((v,i)=>live.events[v].outcome=codes[i]===200?"pass":"fail");run("Real localhost HTTP "+codes.join("/"),JSON.stringify(live),0,2000);
 } finally {server.close()}
};
create().catch(err=>{console.error(err);process.exitCode=1});
