// Exercise the shipped recording path with no device speech engine or network.
const assert = require("node:assert/strict");
const vm = require("node:vm");
const html = require("node:fs").readFileSync(require("node:path").join(__dirname,"../index.html"),"utf8");
const bank = html.split('<script type="application/json" id="voiceBank">')[1].split("</script>")[0];
const script = html.split("<script>")[1].split("</script>")[0];
const section = (start,end) => script.slice(script.indexOf(start),script.indexOf(end,script.indexOf(start)));
const context = vm.createContext({
  window:{AudioContext:class{}}, document:{getElementById:id=>id==="voiceBank"?{textContent:bank}:null},
  atob, Vm:10, ft:false, _l:"menu", cabinStop:null, commentary:true, balanceMusic(){}, _m(){},
  Li:{
    currentTime:0, destination:{}, createGain:()=>({gain:{},connect(){}}),
    createBufferSource:()=>({connect(){},start(t){this.at=t},stop(){this.stopped=true}}),
    async decodeAudioData(bytes){assert(bytes.byteLength>1000);return {duration:1}}
  }
});
const run = source=>vm.runInContext(source,context);
run(section("let podiumIds=[]","try{\n  countdownVoice=canSpeak")+
    section("function stopCall(){","// Separate from sports commentary"));
(async()=>{
  assert(run("canSpeak&&!deviceSpeech"));
  for(const word of ["Three","Two","One","Go!"]){
    await run('announce('+JSON.stringify(word)+',true,false,false,true)');
    assert(run("spoken.gridCue && spoken.sources.length===1"));
    run("spoken.sources[0].onended()");
  }
  await run('announce("Boost.",true,true)');
  assert.equal(run("spoken"),null);
  await run('announce("Boost.",true,true,true)');
  assert.equal(run("spoken.sources.length"),1);
  const first=run("spoken.sources[0]");
  await run('announce("Falmouth Riviera. Grid position 16",true)');
  assert(first.stopped);
  first.onended();
  assert.equal(run("spoken.sources.length"),2);
  assert(run("spoken.sources[1].at>spoken.sources[0].at"));
  run("spoken.sources[1].onended()");
  assert.equal(run("spoken"),null);
  for(const next of [""," Lap 2."," Final lap."," Final lap. The lead is within reach."]){
    await run('announce('+JSON.stringify("New lap record."+next)+',true)');
    assert.equal(run("spoken.sources.length"),next?2:1);
    assert(run("!assistantSpeaking"));
    run("spoken.sources.at(-1).onended()");
  }
  const pending=run('announce("Three",true,false,false,true)');
  run("stopCall()");
  await pending;
  assert.equal(run("spoken"),null);
  for(const line of ["Fuji Speedway. Qualifying. One timed lap.","Series complete. Position 2","Final minute. Position 4."]){
    await run('announce('+JSON.stringify(line)+',true)');
    assert.equal(run("spoken.sources.length"),2);
  }
  for(const [key,value] of Object.entries(JSON.parse(bank))){
    assert.equal(Buffer.from(value,"base64").toString("ascii",0,3),"ID3",key);
  }
  console.log("Offline voice selection, previews, scheduling, interruption and recorded assets passed");
})().catch(error=>{console.error(error);process.exitCode=1});
