// Run with node tests/race.cjs. Exercise the bundled game in a separate JS
// context with real Three.js scenes and stubbed DOM, GPU, storage and audio.
const fs=require("fs"),vm=require("vm"),assert=require("node:assert/strict")
let seed=31;const seededRandom=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const src=fs.readFileSync(require("node:path").join(__dirname,"../index.html"),"utf8").split('<script>')[1].split('</script>')[0]
const noop=()=>{},gradient=()=>({addColorStop:noop}),ctx=new Proxy({createLinearGradient:gradient,createRadialGradient:gradient,measureText:()=>({width:40})},{get:(o,k)=>o[k]||noop})
const el=()=>({style:{setProperty:noop},getContext:()=>ctx,append(b){this.children.push(b)},addEventListener(t,f){this[t]=f},setPointerCapture:noop,setAttribute(k,v){this[k]=v},querySelectorAll:()=>[],querySelector:()=>null,classList:{add:noop,remove:noop,toggle:noop},dataset:{},children:[],blur:noop})
const elements={}
const sandbox={console,seededRandom,document:{createElementNS:el,createElement:el,querySelectorAll:()=>[],getElementById:k=>elements[k]??=el()},ontouchstart:null,matchMedia:q=>({matches:q.includes("coarse")}),innerWidth:800,innerHeight:450,devicePixelRatio:1,onkeydown:null,onkeyup:null,onblur:null,onresize:null,requestAnimationFrame:noop,addEventListener:noop,removeEventListener:noop,localStorage:{getItem:()=>null,removeItem:noop,setItem:noop},assert,checkScene(sc,cam){assert(cam.position.toArray().every(Number.isFinite)&&cam.quaternion.toArray().every(Number.isFinite)&&Number.isFinite(cam.fov))}}
sandbox.window=sandbox
const tests='('+exercise.toString()+')();'
const entry='requestAnimationFrame(Cr);})();'
assert(src.includes(entry),"Frame loop entry changed")
const game=src.replace(/new qc\(\{canvas:\$,antialias:!0,alpha:!1,powerPreference:"high-performance"\}\)/,
  '({setPixelRatio(){},setSize(){},render:checkScene})')
assert.notEqual(game.length,src.length,"Renderer entry changed")
vm.runInNewContext('Math.random=seededRandom;'+game.replace(entry,()=>tests+'})();'),sandbox,{filename:'vecr.js'})

function exercise(){
{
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
 for(const id of schedule){
   Qi=id;an(false);
   assert(pl("loadCourse").textContent.includes("km"));
   assert(pl("plotMarks").innerHTML.match(/<circle/g).length===3);
   assert.equal(pl("hoeRoute").d.split(" ").length,qi.length);
   assert(!/undefined|Infinity|NaN/.test(pl("hoeRoute").d));
   for(const mode of [1,2,3,4,1]){
     wm=mode;Cm();
     for(const camera of [0,1,2,3,4,5]){
       xm(camera);Vm+=.016;f2(.016)
     }
   }
   tn();assert.equal(_l,"pause");tn();assert.equal(_l,"count");assert.equal(introRemaining,0);
   It();
 }
 console.log("All maps, six camera positions, four quality levels and pause passed")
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
 const a={x:0,dx:speed,v:20},b={x:.12,dx:0,v:20,contactUntil:0};
 sideContact(a,b,1);assert(Math.abs(b.x-a.x-n2)<.00001);assert(speed<1?a.v>19.94:a.v<19.8)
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
for(const id of schedule){
 Qi=id;wm=3;an(false);assert(pl('hoeRoute').d.endsWith("Z"));assert(!pl('hoeRoute').d.includes("NaN"));assert.equal(pl("loadName").textContent,Je[id][0]);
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
 console.log(Je[id][0],El.done.toFixed(1),"seconds, place",ca,"exits",calls,"contacts",hits)
}
}
