// Run the game client against a simulated board without enabling a remote endpoint.
const fs = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");
const html = fs.readFileSync(require("node:path").join(__dirname, "../index.html"), "utf8");
const source = html.slice(html.indexOf("const boardOrigin="), html.indexOf("function trialMenu()"));
assert(source.includes('const boardOrigin=""'));
let buttons, markup;
const fields = {panel:{hidden:false},pilotName:{value:"Racer17"}};
const saved = new Map(), requests = [];
const client = {
  Qi:8,Je:{8:["Plymouth City"]},de:{3:["Venom"]},crypto:require("node:crypto").webcrypto,AbortSignal,
  circuitBook:()=>({race:122.113,raceModel:3}),raceGhost:()=>null,
  pl:id=>fields[id],readRun:()=>({time:41.237,model:3,frames:[[1234]]}),
  clockText:t=>t,localStorage:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)},
  $n:(title,body,actions)=>{markup=body;buttons=actions},
  fetch:async(url,opts)=>{
    requests.push({url,...opts});
    return {ok:true,json:async()=>({scores:opts.method==="POST"?[JSON.parse(opts.body)]:[]})};
  }
};
vm.runInNewContext(source.replace('boardOrigin=""','boardOrigin="https://board.example"'),client);
const settle=()=>new Promise(resolve=>setImmediate(resolve));
(async()=>{
  client.leaderboard(false);
  await settle();
  assert.equal(requests[0].url,"https://board.example/v1/trials/8");
  assert.equal(requests[0].method,"GET");
  buttons["Publish best"]();
  await settle();
  assert.deepEqual(JSON.parse(requests[1].body),{nickname:"Racer17",model:3,ms:41237});
  assert.match(requests[1].headers.Authorization,/^Bearer [0-9a-f]{64}$/);
  assert.match(markup,/Racer17/);
  buttons["Remove my time"]();
  buttons.Remove();
  await settle();
  assert.equal(requests[2].method,"DELETE");
  assert.equal(requests[2].headers.Authorization,requests[1].headers.Authorization);
  assert(!markup.includes("Racer17"));
  client.leaderboard(false,true);
  await settle();
  assert.equal(requests[3].url,"https://board.example/v1/races/8");
  assert.match(markup,/Top 5/);
  buttons["Publish best"]();
  await settle();
  assert.deepEqual(JSON.parse(requests[4].body),{nickname:"Racer17",model:3,ms:122113});
  console.log("Leaderboard opt-in, payload, device identity and removal passed");
})().catch(error=>{console.error(error);process.exitCode=1});
