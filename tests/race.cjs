// Run with node tests/race.cjs. Exercise the bundled game in a separate JS
// context with real Three.js scenes and stubbed DOM, GPU, storage and audio.
const fs=require("fs"),vm=require("vm"),assert=require("node:assert/strict")
let seed=31;const seededRandom=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const src=fs.readFileSync(require("node:path").join(__dirname,"../index.html"),"utf8").split('<script>')[1].split('</script>')[0]
const noop=()=>{},gradient=()=>({addColorStop:noop}),ctx=new Proxy({createLinearGradient:gradient,createRadialGradient:gradient,measureText:()=>({width:40})},{get:(o,k)=>o[k]||noop})
const el=()=>({style:{setProperty:noop},getContext:()=>ctx,append(b){this.children.push(b)},addEventListener(t,f){this[t]=f},setPointerCapture:noop,setAttribute(k,v){this[k]=v},querySelectorAll:()=>[],querySelector:()=>null,classList:{add:noop,remove:noop,toggle:noop},dataset:{},children:[],blur:noop})
const elements={}
const sandbox={console,seededRandom,document:{createElementNS:el,createElement:el,querySelectorAll:()=>[],getElementById:k=>elements[k]??=el()},ontouchstart:null,matchMedia:q=>({matches:q.includes("coarse")}),innerWidth:800,innerHeight:450,devicePixelRatio:1,onkeydown:null,onkeyup:null,onblur:null,onresize:null,requestAnimationFrame:noop,addEventListener:noop,removeEventListener:noop,localStorage:{getItem:()=>null,removeItem:noop,setItem:noop},assert,checkScene(sc,cam){sandbox.lastCamera=cam;const stage=sc.getObjectByName("Finish podium")
if(stage?.visible){
  assert(stage.children.length===6)
  sc.updateMatrixWorld()
  cam.updateMatrixWorld()
  const projected=[0,2,4].map(k=>stage.children[k].position.clone().applyMatrix4(stage.matrixWorld).project(cam))
  assert(projected[1].x<projected[0].x&&projected[0].x<projected[2].x)
  assert(projected.every(p=>Math.abs(p.x)<.93&&Math.abs(p.y)<.8&&Math.abs(p.z)<1))
  for(const obj of stage.children)assert(obj.matrixWorld.elements.every(Number.isFinite))
}
assert(cam.position.toArray().every(Number.isFinite)&&cam.quaternion.toArray().every(Number.isFinite)&&(cam.isOrthographicCamera?cam.projectionMatrix.elements.every(Number.isFinite):Number.isFinite(cam.fov)))}}
sandbox.window=sandbox
sandbox.speechSynthesis={lines:[],getVoices:()=>[],speak(call){this.lines.push(call.text)},cancel(){}}
sandbox.SpeechSynthesisUtterance=class{constructor(text){this.text=text}}
const tests='('+exercise.toString()+')();'
const entry='requestAnimationFrame(Cr);})();'
assert(src.includes(entry),"Frame loop entry changed")
const game=src.replace(/new qc\(\{canvas:\$,antialias:!0,alpha:!1,powerPreference:"high-performance"\}\)/,
  '({setPixelRatio(){},setSize(){},render:checkScene})')
assert.notEqual(game.length,src.length,"Renderer entry changed")
vm.runInNewContext('Math.random=seededRandom;'+game.replace(entry,()=>tests+'})();'),sandbox,{filename:'vecr.js'})

function exercise(){
{
 assert.equal(Oc[en],"Far");assert.equal(cameraCycle[en],3);
 const storage=localStorage;
 const prefs=new Map();
 localStorage={getItem:key=>prefs.get(key)??null,setItem:(key,value)=>prefs.set(key,value)};
 for(let n=0;n<Oc.length;n++){
   wr();assert.equal(preferredView(),en);
   assert.equal(prefs.get("vecr.camera"),Oc[en]);
 }
 prefs.set("vecr.camera","unknown");assert.equal(Oc[preferredView()],"Far");
 localStorage={getItem(){throw Error()},setItem(){throw Error()}};
 xm(0);assert.equal(Oc[preferredView()],"Far");
 localStorage=storage;
 console.log("Far camera, saved views and unavailable storage passed");
 ft=true;Ym=true;Cr(1);Cr(20);
 assert(pl("touch").children.includes(pl("camera")));
 setThrottle(true);assert(pl("thrust").hidden);setThrottle(false);assert(!pl("thrust").hidden);
 const left=pl('testleft');left.dataset.k='ArrowLeft';br(left,false);
 const turbo=pl("turbo");turbo.dataset.k="ShiftLeft";br(turbo,false);
 _l="race";
 const ev={type:"touchstart",cancelable:true,preventDefault(){},changedTouches:[{identifier:3}]};
 left.touchstart(ev);assert(aa.has("ArrowLeft"));let start=turboAuto;
 turbo.touchstart({...ev,changedTouches:[{identifier:4}]});pl("camera").touchstart(ev);
 assert(aa.has("ArrowLeft"));assert.equal(turboAuto,!start);assert.equal(cameraCycle[en],5);
 pl("camera").touchstart(ev);assert.equal(cameraCycle[en],4);
 toggleTurbo();s2();setThrottle(true);xm(0);_l="menu";
 console.log("Mobile camera, throttle, steering and turbo passed");
 assert.equal(schedule.length,12);
 assert.equal(new Set(schedule).size,12);
 assert.equal(schedule[0],8);assert.equal(schedule.at(-1),9);
 for(const id of schedule){
   Qi=id;an(false);
   assert(pl("loadCourse").textContent.includes("km"));
   assert(pl("plotMarks").innerHTML.match(/<circle/g).length===3);
   assert.equal(pl("hoeRoute").d.split(" ").length,qi.length);
   assert(!/undefined|Infinity|NaN/.test(pl("hoeRoute").d));
   const sites=qi.pickupSites;
   assert(sites.length>=7);
   sites.forEach((j,k)=>{
     const next=sites[k+1]??(sites[0]+qi.length);
     assert(next-j>=108);
     assert.equal(qi[j].pickup.index,k);assert.equal(qi[j+1].pickup.index,k);
     assert(!qi[j].lane&&qi[j].pad===null&&!qi[j].air);
     assert(!qi[j+2].pickup);
     if(k)assert.notEqual(qi[sites[k-1]].pickup.lane,qi[j].pickup.lane);
   });
   const previewScene=new it,dome=or(previewScene,id,qi,true);
   if(id===1){
     assert(qi.polar&&qi.length===1920);
     assert(qi.step*qi.length>17500&&qi.step*qi.length<18500);
     assert.equal(qi.zones.length,4);
     assert(timeKey(id).endsWith(".summit"));
     const at=k=>qi[(k+11)%qi.length];
     assert.equal(at(0).pos.y,0);assert.equal(at(960).pos.y,1120);
     assert(gradeSpeed(at(480))<0&&gradeSpeed(at(1440))>0);
     const mountain=previewScene.getObjectByName("Polar massif");
     assert(mountain&&previewScene.getObjectByName("Snow line"));
     const surface=mountain.geometry.attributes.position;
     const cells=Math.sqrt(surface.count/6),step=surface.getZ(1)-surface.getZ(0);
     for(let k=0;k<qi.length;k++){
       const tile=at(k),dy=at(k+1).pos.y-tile.pos.y;
       assert(k<960?dy>=0:dy<=0);
       assert(tile.f.angleTo(at(k+1).f)<.18);
       // Every corner of the terrain cell under each lane must clear the deck.
       for(const side of [-1,0,1]){
         const p=tile.pos.clone().addScaledVector(tile.right,side*De*tile.width);
         const col=Math.floor((p.x-surface.getX(0))/step);
         const row=Math.floor((p.z-surface.getZ(0))/step);
         for(const offset of [0,1,2,5])
           assert(surface.getY((row*cells+col)*6+offset)<p.y,"Polar terrain clips road at "+k);
       }
     }
   }
   if([2,10,11].includes(id)){
     assert(qi.gp&&pl("loadCourse").textContent.includes("/ 12"));
     const landmark={2:"Eifel forest",10:"Monte Carlo marina",11:"São Paulo skyline"};
     assert(previewScene.getObjectByName(landmark[id]));
     assert.equal(qi.some(t=>t.tunnel),id===10);
     if(id===2){
       assert.equal(qi.length*qi.step,20832);
       assert(timeKey(id).endsWith(".nordschleife"));
       assert(qi.some(t=>t.sector==="Karussell"));
     }
     qi.forEach((a,j)=>{
       assert(a.width>=1.38);
       const b=qi[(j+1)%qi.length];
       for(const side of [-1,1]){
         const edge=b.pos.clone().addScaledVector(b.right,side*De*b.width)
           .sub(a.pos).addScaledVector(a.right,-side*De*a.width);
         assert(edge.dot(a.f)>0,"Folded inside kerb at "+id+"/"+j);
       }
     });
   }
   const runway=previewScene.getObjectByName("Boost runway lights");
   assert.equal(runway.geometry.attributes.position.count,12*qi.filter(t=>t.pad!==null).length);
   const ribbon=previewScene.getObjectByName("Sponsor ribbon");assert(ribbon);
   dome.userData.trackFX(.14);
   const startOffset=runway.material.map.offset.y;
   dome.userData.trackFX(.26);assert.notEqual(runway.material.map.offset.y,startOffset);
   const prior=ribbon.material.map.version;
   dome.userData.eventFX(1,ribbon.userData.anchor,El,"race");
   assert(ribbon.material.map.version>prior);
   const sky=previewScene.getObjectByName("Null cyan curtain");
   assert.equal(!!sky,id===4);
   if(id===4){
     const violet=previewScene.getObjectByName("Null violet curtain");
     const skyline=previewScene.getObjectByName("Null skyline");
     const lights=previewScene.getObjectByName("Null tower lights");
     const camera=qi[20].pos.clone(),sample=time=>dome.userData.eventFX(time,camera,El,"race");
     sample(.6);assert(sky.material.opacity>.4&&violet.material.opacity<.04);
     const peak=lights.material.opacity;
     sample(3.4);assert(lights.material.opacity<peak*.4);
     sample(6.2);assert(violet.material.opacity>.4&&sky.material.opacity<.04);
     assert(sky.position.equals(camera));
     assert(skyline.geometry.attributes.position.array.every(Number.isFinite));
     assert(skyline.position.length()===0);
   }
   Mm(previewScene);
   for(const mode of [1,2,3,4,1]){
     wm=mode;Cm();
     for(const camera of [0,1,2,3,4,5]){
       xm(camera);Vm+=.016;f2(.016)
     }
   }
   // Sample all views at 60 Hz over the lap seam, timing line and approach jumps.
   _l="race";El.x=.42;El.v=34;
   for(let camera=0;camera<6;camera++){
     xm(camera);
     let before,delta;
     for(let frame=-45;frame<=72;frame++){
       El.s=Gc+frame*34/60;
       f2(1/60);
       const cam=window.lastCamera;
       if(before){
         const move=cam.position.clone().sub(before.p);
         assert(cam.quaternion.angleTo(before.q)<.05,"Camera rotation spike on "+Je[id][0]);
         if(delta)assert(delta.distanceTo(move)<.55,"Camera position spike on "+Je[id][0]);
         delta=move;
       }
       before={q:cam.quaternion.clone(),p:cam.position.clone()};
     }
   }
   Wm();_l="count";
   if(id===9){
     _l="menu";
     for(const [w,h] of [[390,844],[844,390],[1440,900]]){
       innerWidth=w;innerHeight=h;Cm();
       const start=sa(na).s;
       const base=qi[Math.floor(start)];
       for(let phase=0;phase<12;phase++){
         Vm=phase*Math.PI/6/.32;d$=false;f2(.016);
         const cam=window.lastCamera;
         const local=cam.position.clone().sub(spaPoint(qi,start)).applyQuaternion(base.q.clone().invert());
         assert(Math.abs(local.x)<De*base.width,"Spa pit wall obstructs preview");
         d$=true;f2(.016);
         assert(window.lastCamera.isOrthographicCamera);
         assert(window.lastCamera.position.y>8000);
       }
     }
     d$=false;_l="count";innerWidth=800;innerHeight=450;Cm();
   }
   tn();assert.equal(_l,"pause");tn();assert.equal(_l,"count");assert.equal(introRemaining,0);
   It();
 }
 console.log("All maps, six camera positions, four quality levels and pause passed")
}

 assert(fa(100)>fa(75)&&fa(75)>fa(0)&&powerFactor(100)>powerFactor(0));
 assert.equal(schedule.length,12);
 assert.equal(new Set(schedule).size,12);
 assert.equal(schedule[0],8);assert.equal(schedule.at(-1),9);
 for(const id of schedule){
   Qi=id;an(false);_l="race";
   for(let k=0;k<3000&&!El.wallSide;k++)ym(.012);
   assert(El.wallSide,"Unsteered craft must meet a barrier on "+Je[id][0]);
   for(let k=0;k<100;k++)ym(.012);
   assert.equal(El.v,0);
   const stopped=El.s,energy=El.energy;
   for(let k=0;k<150;k++)ym(.012);
   assert.equal(El.s,stopped);assert.equal(El.energy,energy);
   const key=El.wallSide>0?"ArrowLeft":"ArrowRight";
   N6[key]=true;
   for(let k=0;k<35;k++)ym(.012);
   assert(!El.wallSide&&El.s>stopped&&Math.abs(El.x)<Cc);
   It();
 }
 console.log("No-steering stop, energy and recovery passed on all tracks");
 {
   Qi=8;an(false);_l="race";wm=3;
   const [a,b]=qi.pickupSites;
   El.s=a;El.x=.86;H2(.01);assert.equal(El.item,-1);
   El.x=qi[a].pickup.lane;H2(.01);assert(El.item>=0);assert.equal(El.pulseKind,"pickup");
   xm(0);f2(.016);
   const model=new oe,animate=padArcs(model),effect=model.getObjectByName("Pad arcs");
   animate(El,padIntensity(El));assert(effect.visible);
   assert(effect.geometry.attributes.position.array.every(Number.isFinite));
   animate(El,0);assert(!effect.visible);
   exchangeItem(El);assert.equal(El.item,-1);
   El.s=b;El.x=qi[b].pickup.lane;Fe=2.99;H2(.01);
   assert.equal(El.item,-1);c2();assert(pl("kit").innerHTML.includes("Ready in"));
   Fe=3;H2(.01);assert(El.item>=0);El.item=-1;
   const bot=re[1];bot.item=-1;bot.s=a;bot.x=qi[a].pickup.lane;
   H2(.01);assert(bot.item>=0);bot.item=-1;bot.s=b;bot.x=qi[b].pickup.lane;
   Fe=5.99;H2(.01);assert.equal(bot.item,-1);Fe=6;H2(.01);assert(bot.item>=0);
   El.s=b+1;Fe=7;H2(.01);assert.equal(El.item,-1);
   for(const kind of ["boost","combo","charge"]){
     Wm();_l="race";
     const j=qi.findIndex(t=>kind==="charge"?t.lane:t.pad!==null&&t.chargedPad===(kind==="combo"));
     El.s=j;El.x=kind==="charge"?qi[j].lane.x:qi[j].pad;El.v=19;
     ym(.01);assert.equal(El.pulseKind,kind);assert(padIntensity(El)>.9);f2(.016);
     Fe+=1;assert.equal(padIntensity(El),kind==="charge"?.65:0);
   }
   It();console.log("Pad animation, interaction, lane targeting and three-second cooldown passed");
 }
{
 const testShip={group:new oe},rival={group:new oe,livery:new ol(0xff0000)};
 const light=()=>nearbyPaint(new ol(),testShip,[testShip,rival]);
 rival.group.position.x=4;const strong=light().r;
 rival.group.position.x=9;assert(light().r<strong&&light().r>0);
 rival.group.position.x=12;assert.equal(light().r,0);
 rival.group.position.x=3;rival.group.visible=false;assert.equal(light().r,0);
 console.log("Null lighting phases and nearby paint falloff passed");
}
assert.equal(Bt,.78)
for(const side of [-1,1])for(const mode of ["clean","carve","outside","wall"]){
 const car={energy:40,v:22,x:(mode==="outside"?-.35:.35)*side,dx:0,slide:0,cut:0,apex:0,blockExit:0};
 me=xe=0;Fe=1;
 for(let n=0;n<25;n++)cornerControl(car,{turn:.85*side},.01,side,mode==="carve",true);
 if(mode==="wall")barrierContact(car,false);
 car.x=0;cornerControl(car,{turn:.1},.01,0,false,true);
 assert.equal(car.energy,mode==="clean"?43:mode==="carve"?46:mode==="wall"?39:40);
}
for(const speed of [.01,2]){
 const a={x:0,dx:speed,v:20,energy:60},b={energy:60,x:.12,dx:0,v:20,contactUntil:0};
 sideContact(a,b,1);assert(a.energy<60&&b.energy===a.energy);assert(Math.abs(b.x-a.x-n2)<.00001);assert(speed<1?a.v>19.94:a.v<19.8)
}
console.log("Contact and exit tests passed")
// Isolate the traffic around a pickup from the rest of the field.
{
  const reset=id=>{
    Wm();Ne=true;_l="race";El.item=id;El.s=50;El.x=0;El.energy=50;
    for(const r of re.slice(1)){r.s=15;r.x=.6}
    const next=re[1];next.s=52;next.x=0;
    return next;
  };
  for(let id=0;id<12;id++){
    const next=reset(id);
    c2();assert(pl("kit").innerHTML.includes(Gm[id]));
    zm(El);assert.equal(El.item,-1);assert.equal(El.uses,1);
    H2(.01);f2(.016);
    switch(id){
      case 0:case 1:case 2:
        if(id===2)next.s=49.42;
        for(let t=0;t<5;t++)H2(.01);
        assert.equal(next.taken,1);break;
      case 3:assert(El.shield>5);break;
      case 4:assert.equal(me,2);assert.equal(El.energy,65);break;
      case 5:next.s=59;H2(.01);assert(next.drag>0);break;
      case 6:assert(El.phase>2);break;
      case 7:assert.equal(El.energy,70);assert.equal(next.energy,55);break;
      case 8:assert(next.dx!==0);break;
      case 9:
        next.s=48;next.item=0;zm(next);H2(.02);
        assert.equal(El.echo,0);assert.equal(El.taken,0);break;
      case 10:assert.equal(me,2.5);break;
      case 11:{
        const k=qi.findIndex(t=>t.pad!=null);
        El.s=k+.05;El.x=qi[k].pad;El.v=20;ym(.01);
        assert(me>1.5);break;
      }
    }
    for(let n=0;n<1100;n++)H2(.01);
    assert.equal(G$.length,0);
    assert(pickupTimers.every(k=>El[k]===0));
  }
  let next=reset(0);next.shield=2;zm(El);H2(.04);assert.equal(next.taken,0);
  next=reset(7);next.shield=2;zm(El);assert.equal(El.item,7);
  pl("kit").onclick();assert.equal(El.energy,65);assert.equal(El.item,-1);
  reset(6);El.energy=100;exchangeItem(El);assert.equal(El.item,6);
  Ne=false;zm(El);exchangeItem(El);c2();assert(pl("kit").hidden);assert.equal(El.item,6);
  Ne=true;
  next=reset(10);next.s=14;zm(El);assert.equal(El.item,10);
  onkeydown({code:"KeyX",target:{tagName:"BODY"}});assert.equal(El.item,-1);
  onkeyup({code:"KeyX"});
  next=reset(6);next.s=El.s;next.x=El.x;zm(El);ym(.01);
  assert.equal(next.contactUntil,0);
  next=reset(0);next.s=48;next.item=0;zm(next);c2();assert(El.warning);
  next=reset(2);next.s=49;next.item=10;rivalItem(next);assert.equal(next.jet,2.5);
  reset(4);
  const available=new Set();
  for(let k=0;k<12;k++){collectItem(El,k);available.add(El.item)}
  assert.equal(available.size,12);
  It();console.log("All 12 pickups, defence, expiry, conversion and pure race passed");
}
// Record AudioParam targets without requiring an audio device or playing music.
{
  const levels=[];
  function param(){
    return {value:0,setTargetAtTime(v,t,k){
      assert(Number.isFinite(v+t+k)&&k>0);this.value=v;
    }};
  }
  const node=()=>({connect(n){return n},frequency:param(),Q:param(),pan:param(),delayTime:param(),start(){}});
  const ctx={currentTime:0,sampleRate:44100,destination:node(),createDelay:node,
    createOscillator:node,createBufferSource:node,createBiquadFilter:node,createStereoPanner:node,
    createBuffer:(c,n)=>({getChannelData:()=>new Float32Array(n)}),
    createGain(){const gain=param();levels.push(gain);return {...node(),gain}}};
  const graph=makeDriveSound(ctx);
  ft=false;_l="race";El.v=28;El.power=1;El.driving=true;me=1;
  graph.update();assert(levels[1].value>0);
  _l="pause";graph.update();assert.equal(levels[1].value,0);
  _l="race";graph.update();ft=true;graph.update();assert.equal(levels[1].value,0);
  It();console.log("Drive sound levels, pause and master mute passed");
}
{
 ft=false;commentary=true;_l="race";El.crossings=3;raceCalls();raceCalls();
 assert.equal(speechSynthesis.lines.length,1);assert.equal(speechSynthesis.lines[0],"Final lap.");
 ft=true;announce("Muted",true);assert.equal(speechSynthesis.lines.length,1);
 stopCall();commentary=false;It();
}
wm=3;an(true);
const lineup=Ha.join();
for(const id of schedule){
 assert.equal(Qi,id);assert.equal(Ha.join(),lineup);assert.equal(_l,"count");
 assert(pl("ceremony").hidden);assert(pl('hoeRoute').d.endsWith("Z"));assert(!pl('hoeRoute').d.includes("NaN"));assert.equal(pl("loadName").textContent,Je[id][0]);
 f2(.016);assert.equal(_e,3.4);for(let i=0;i<100;i++)ym(.01);assert.equal(_e,3.4);
 let calls=0,last=0,hits=0;
 for(let i=0;i<40000&&_l!=="end";i++){
  let road=qi[Pe(Math.floor(El.s))],desired=road.turn*.39;
  let steer=road.turn*1.46*(El.v/24)**2+(desired-El.x)*5-El.dx*.35;
  N6.ArrowRight=steer>.3;N6.ArrowLeft=steer<-.3;
  if(!El.blockExit||El.blockExit<=Fe)last=0;
  ym(.012);
  if(!last&&El.blockExit>Fe){if(El.cleanUntil>Fe)calls++;else hits++;last=1}
  if(i%300===0){xm((i/300)%6);Vm+=.14;f2(.016);d2()}
  assert(Number.isFinite(El.x+El.v+El.dx+El.s))
 }
 assert.equal(_l,"end");assert.equal(El.laps.length,3);
 assert.equal(u6.reduce((a,b)=>a+b),58*(dt+1));
 assert.equal(new Set(podiumIds).size,3);
 assert(!pl("ceremony").hidden);
 assert.equal(pl("podiumDetail").textContent,id===9?"Series podium":"Race podium");
 for(const width of [390,920]){
   innerWidth=width;innerHeight=width===390?844:400;Cm();f2(.016)
 }
 pl("viewBoard").onclick();assert(pl("panel").innerHTML.includes("Series standings"));
 pl("panel").children.findLast(b=>b.textContent==="Race results").onclick();
 assert(pl("panel").innerHTML.includes("Field fastest"));
 pl("panel").children.findLast(b=>b.textContent==="Podium").onclick();
 assert(!pl("ceremony").hidden);
 console.log(Je[id][0],El.done.toFixed(1),"seconds, place",ca,"exits",calls,"contacts",hits)
 pl("advance").onclick()
}
assert.equal(Qi,8);assert.equal(dt,0);assert(u6.every(score=>!score));It()
console.log("Championship points, podium, team continuity, standings and restart passed")
{
  an(true);dt=1;u6[1]=3;
  for(const r of re){r.done=100+r.i;r.laps=[32,33,34]}
  Fe=El.done;I2();assert.equal(u6[0],u6[1]);assert.equal(seriesOrder[0],0);
  pl("returnMenu").onclick();assert.equal(_l,"menu");
  an(false);
  for(const r of re){r.done=100+r.i;r.laps=[32,33,34]}
  Fe=El.done;I2();assert.equal(pl("advance").textContent,"Race again")
  assert(u6.every(score=>!score));pl("viewBoard").onclick();
  assert(pl("panel").innerHTML.includes("Race results"));
  console.log("Standings tie-break and single race passed")
}
}
