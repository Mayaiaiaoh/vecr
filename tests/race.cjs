// Run with node tests/race.cjs. Exercise the bundled game in a separate JS
// context with real Three.js scenes and stubbed DOM, GPU, storage and audio.
const fs=require("fs"),vm=require("vm"),assert=require("node:assert/strict")
let seed=31;const seededRandom=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const html=fs.readFileSync(require("node:path").join(__dirname,"../index.html"),"utf8")
const mainActions=html.split('<div id="menuActions">')[1].split('<button id="mapPanel"')[0];
assert.deepEqual(Array.from(mainActions.matchAll(/<button [^>]*id="([^"]+)"/g),m=>m[1]),
  ["single","showRecords","trial","start","setup","garage"]);
assert(!html.includes('id="tip"')&&!html.includes("Pinch to zoom · Tap to close"));
assert(!html.includes("towWake("));
assert(html.includes("#timingTower .own>span,#timingTower .own b,#timingTower .own>em:not(.purple){color:#061325"));
assert(html.includes("#timingTower{position:fixed;top:41.5%;left:"));
assert(!html.includes("screenGesture")&&!html.includes("Double-tap"));
assert(html.includes('<div id="readout"><div id="kit" aria-label="Pickup status">'));
assert.match(html,/#kit\{[^}]*pointer-events:none/);
const touchRow=html.split('<div id="touch" hidden>')[1].split('</div>')[0];
assert(!/data-k="Arrow(Left|Right)"/.test(touchRow));
assert(touchRow.includes('data-k="KeyB">Boost')&&touchRow.includes('data-k="KeyV">View'));
assert.deepEqual([...touchRow.matchAll(/data-k="([^"]+)"/g)].map(m=>m[1]),["KeyF","ArrowDown","Shield","KeyE","KeyV","Space","KeyB"]);
assert(!/#touch button\{[^}]*max-width:18%/.test(html));
const src=html.split('<script>')[1].split('</script>')[0]
const noop=()=>{},gradient=()=>({addColorStop:noop}),ctx=new Proxy({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData:image=>ctx.lastImage=image,createLinearGradient:gradient,createRadialGradient:gradient,measureText:()=>({width:40})},{get:(o,k)=>o[k]||noop})
const el=()=>({style:{setProperty(k,v){this[k]=v}},getContext:()=>ctx,append(b){this.children.push(b)},insertBefore(b,ref){this.before=ref;this.children.push(b)},insertAdjacentHTML(_,html){this.innerHTML+=html},addEventListener(t,f){this[t]=f},setPointerCapture:noop,setAttribute(k,v){this[k]=v},getAttribute(k){return this[k]},querySelectorAll:()=>[],querySelector:()=>null,classList:{add(k){this[k]=true},remove(k){this[k]=false},contains(k){return !!this[k]},toggle(k,on){this[k]=!!on}},dataset:{},children:[],blur:noop})
const elements={}
elements.timingTower={...el(),querySelector:()=>elements.hideBoard??=el()}
const sandbox={console,setTimeout:noop,clearTimeout:noop,seededRandom,document:{createElementNS:el,createElement:el,querySelectorAll:()=>[],getElementById:k=>elements[k]??=el()},ontouchstart:null,matchMedia:q=>({matches:q.includes("coarse")}),innerWidth:800,innerHeight:450,devicePixelRatio:1,onkeydown:null,onkeyup:null,onblur:null,onresize:null,requestAnimationFrame:noop,addEventListener:noop,removeEventListener:noop,localStorage:{getItem:()=>null,removeItem:noop,setItem:noop},assert,checkScene(sc,cam){sandbox.lastCamera=cam;sandbox.lastScene=sc;if(sc.userData.preview)sandbox.lastPlot=cam;const stage=sc.getObjectByName("Finish podium")
if(stage?.visible){
  assert(stage.children.length===6)
  assert(!sc.getObjectByName("Victory terrace"))
  assert(sc.getObjectByName("Podium lighting").visible)
  const crowd=sc.getObjectsByProperty("name","Spectators")
  if(crowd.length)assert(crowd.some(o=>o.visible),"All grandstands empty at the podium")
  for(const [i,color] of [0xffd257,0xb3dbff,0xff9066].entries()){
    const active=i===0||!!elements.winners?.innerHTML&&i<3-(elements.winners.innerHTML.match(/Awaiting finish/g)||[]).length
    assert.equal(stage.children[2*i+1].material.color.getHex(),active?color:0x253851)
  }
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
assert(!html.includes('id="startDial"'));
assert.match(html,/<div id="time"><span id="elapsedTime"><\/span><small id="raceCircuit"><\/small><div id="raceCues"><div id="call"><\/div><div id="lane"><\/div><\/div><div id="bulbs">(?:<i><\/i>){3}<\/div><div id="countDigit"[^>]*><\/div><\/div>/);
assert(html.includes("#time:has(#countDigit:not([hidden])) #bulbs{display:flex}"));
{
 const digit=el(),state={pl:()=>digit,calmFX:false,_l:"count",gridWaiting:false,_e:3};
 vm.runInNewContext(src.slice(src.indexOf("function drawCountdown()"),src.indexOf("function beginCountdown()")),state);
 for(const value of [3,2,1]){
   const pose=t=>{state._e=value-t;state.drawCountdown();assert.equal(digit.textContent,String(value));return digit.style.transform};
   const start=pose(0),mid=pose(.3);assert.notEqual(start,mid);assert.equal(mid,pose(.8));
   assert.notEqual(mid,pose(.98));assert(digit.style.opacity<.6);
 }
 state._l="race";state.drawCountdown();assert(digit.hidden);
 state._l="count";state.calmFX=true;digit.style={};state.drawCountdown();assert.deepEqual(digit.style,{});
}
// Timed yellow messages get extra reading time without extending the green start.
{
 const state={};
 vm.runInNewContext(src.slice(src.indexOf("function K$("),src.indexOf("function cornerLoss(")),state);
 state.K$("BOOST");assert.equal(state.E6,1.25);
 state.K$("CHARGING",.45);assert(Math.abs(state.E6-.85)<1e-9);
 state.K$("GO!");assert.equal(state.E6,.85);
}
// A fresh call must take precedence over any outgoing fragments.
{
 const node=el(),state={pl:()=>node,calmFX:false,_l:"race",document:{createElement:el}};
 node.cloneNode=()=>({...el(),removeAttribute:noop,remove(){this.removed=true}});
 node.before=dust=>state.dust=dust;
 vm.runInNewContext(src.slice(src.indexOf("let callDust="),src.indexOf("function d2(){")),state);
 const message=value=>state.hudText("call",value);
 message("BOOST");message("");
 const first=state.dust;assert.equal(first.children.length,24);
 assert(first.children.every(p=>p.textContent==="BOOST"&&p.style.clipPath.startsWith("inset(")));
 assert(first.children.every(p=>p.style.transformOrigin==="50% 50%"));
 const drift=first.children.map(p=>parseFloat(p.style["--dx"]));
 assert(Math.min(...drift)<0&&Math.max(...drift)>0);
 message("CHARGING");assert(first.removed);
 message("");const second=state.dust;
 for(const piece of second.children)second.onanimationend({target:piece});
 assert(second.removed);
 state.dust=null;message("GO!");message("");assert(!state.dust);
 state.calmFX=true;message("BOOST");message("");assert(!state.dust);
 console.log("Notification fragments, interruption, cleanup and reduced motion passed");
}
function exerciseMorph(){
  finishLoad();Qi=0;le=0;an(false);beginCountdown();_l="race";Fe=3;Ne=true;
  const keyE={code:"KeyE",target:{tagName:"BODY"}};
  El.energy=0;onkeydown(keyE);onkeydown({...keyE,repeat:true});
  Fe+=120;stepMorph(El,.25);assert(El.morph);assert.equal(El.energy,0);assert.equal(El.sizeFactor,.8);
  onkeydown(keyE);assert(!El.morph);morphReadout();assert.equal(pl("protectTime").textContent,"Off");
  const guard=pl("protect");guard.dataset.k="KeyE";br(guard,false);
  guard.touchstart({type:"touchstart",cancelable:true,preventDefault(){},changedTouches:[{identifier:8}]});
  assert.equal(El.morph.type,"compact");
  H2(.25);assert.equal(El.sizeFactor,.8);
  toggleMorph();H2(.25);assert.equal(El.sizeFactor,1);
  Ne=false;H2(3.01);
  Ne=true;t2();morphMode=1;
  assert.equal(morphSpecs.length,de.length);
  assert.equal(new Set(morphSpecs.map(s=>s[0])).size,30);
  const scene=new it(),ship=Qr(0,garagePaint[0],1),paint=pr(scene,qi,[ship]);
  for(let id=0;id<16;id++){
    El.item=id;paint([],[El],Fe,false);
    const mesh=ship.body.getObjectByName("Projection · "+Gm[id]);
    assert(mesh?.visible&&mesh.children.length);
    const angle=mesh.rotation.y;paint([],[El],Fe+.1,false);assert.notEqual(angle,mesh.rotation.y);
  }
  for(let model=0;model<de.length;model++){
    t2();El.model=model;El.energy=100;El.s=15;re[1].s=22;
    toggleMorph();assert.equal(El.morph.type,morphSpecs[model][1]);
    Fe+=.4;stepMorph(El,.02);paint([],[El],Fe,false);
    assert.equal(El.energy,100);
    if(El.morph.type==="guns")assert(G$.some(f=>f.owner===El));
    if(El.morph.type==="guard")assert(blocked(El));
    if(El.morph.type==="grip")assert(traction(El)>1);
    El.energy=0;El.bank=12;Fe+=60;stepMorph(El,.02);assert(El.morph);assert.equal(El.bank,12);
    toggleMorph();assert.equal(El.morph,null);
  }
  t2();El.energy=95;bankCharge(El,50);assert.equal(El.bank,30);
  me=0;energyBoost(El,.5,true);assert.equal(El.energy,100);assert(Math.abs(El.bank-19.2)<.001);
  morphMode=3;Ne=false;t2();El.energy=0;El.noseYaw=0;El.hullYaw=0;
  prepareHull(El);const full=Array.from(El.corners);
  guard.touchstart({type:"touchstart",cancelable:true,preventDefault(){},changedTouches:[{identifier:9}]});
  H2(.125);assert.equal(El.sizeFactor,.9);
  H2(.125);assert.equal(El.sizeFactor,.8);prepareHull(El);
  assert(full.every((x,i)=>Math.abs(El.corners[i]-.8*x)<1e-6));
  assert.equal(hullSpan(El),.8*chassisHulls[El.model].span);
  assert.equal(raceScale(El),Bt*.8);
  assert.equal(re[1].sizeFactor,1);
  morphReadout();assert.equal(guard["aria-pressed"],"true");
  _l="count";morphReadout();assert.equal(guard["aria-pressed"],"false");
  assert.equal(pl("protectTime").textContent,"");_l="race";
  toggleMorph();H2(.25);assert.equal(El.sizeFactor,1);
  Ne=true;t2();El.energy=90;
  morphMode=2;toggleMorph();assert.equal(El.morph.type,"speed");
  t2();Ne=false;toggleMorph();assert(!El.morph);bankCharge(El,12);assert.equal(El.bank,0);
  Ne=true;morphMode=0;toggleMorph();assert(!El.morph);morphMode=1;
  for(let count=1;count<=3;count++){
    t2();Fe=2+(count-1)*16;El.s=40;El.x=0;
    for(const r of re.slice(1))r.s=8;
    collectItem(El,0);assert.equal(El.mines,count);zm(El);
    assert.equal(G$.length,1);
    for(let j=1;j<count;j++){
      Fe+=.2;El.s+=4;El.x+=.1;H2(.01);
      assert.equal(G$.length,j+1);assert.equal(G$[j].x,El.x);assert(G$[j].s>G$[j-1].s);
    }
    assert.equal(El.pendingMines,0);
  }
  const rain=surfaceTrails(scene,qi,8);
  Object.assign(El,{s:10,v:25,dx:0,x:0});
  rain([El],0,false,1);rain([El],.04,false,1);
  for(const name of ["Rain spray","Rain droplets"]){
    const layer=scene.getObjectByName(name);
    assert(layer.visible&&layer.geometry.drawRange.count>0);
    assert(layer.geometry.attributes.position.array.every(Number.isFinite));
  }
  rain([El],.08,false,0);assert(!scene.getObjectByName("Rain spray").visible);
  console.log("30 EVO profiles, Compact size and collision hull, reserve, race-only, 16 projections, sequential mines and wet wake passed");
}
function exerciseGrid(){
  ft=true;Ym=true;Ne=false;apex.autoBoost=true;
  let starts=0;
  for(const id of schedule){
    Qi=id;qi=yc(id);Gc=qi.length;
    const wide=[5,7,26,1,6,2,3,0];
    for(const [slot,offset] of [[16,0],[16,3],[8,1],[1,2],[16,2],[9,3],[3,0]]){
      Ha=Array.from({length:16},(_,i)=>wide[(i+offset)%wide.length]);
      qualifiedGrid=Array.from({length:15},(_,i)=>i+1);
      qualifiedGrid.splice(slot-1,0,0);
      le=Ha[0];Wm();_l="race";gridWaiting=false;
      assert.equal(El.slot,slot);
      const order=re.slice().sort((a,b)=>a.slot-b.slot);
      for(const [i,r] of order.entries()){
        assert(r.s>0&&r.s<(i?order[i-1].s:11));
        assert(Math.abs(r.x)+(chassisHulls[r.model].span/(De*qi[11].width))<1);
      }
      if(id===9){
        assert(re.every(r=>r.sizeFactor===.8));
        toggleMorph();stepMorph(El,.25);
        assert(Math.abs(El.sizeFactor-.64)<1e-6);
        toggleMorph();stepMorph(El,.25);
        assert.equal(El.sizeFactor,.8);
      }
      N6.KeyB=slot===9||slot===3||slot===16&&offset===2;
      N6.Space=slot===9;
      const lane=El.x;
      for(let k=0;k<167;k++){
        // Hands off through launch, then steer through the first bend on
        // courses where the fastest cars have already left the straight.
        if(El.s>18){
          const bend=qi[Pe(Math.floor(El.s))].turn;
          padState.x=h$(bend*1.46*(El.v/24)**2/de[le][3]+(lane-El.x)*3-El.dx*.24,-1,1);
        }
        ym(.012);
        if(!k&&N6.KeyB)assert(El.burst);
        if(!k&&slot===9)assert(El.launched);
        for(const r of re)assert(r.carStrike==null&&r.strike<0,"Contact on "+id+" at "+Fe+" from P"+slot+" in bay "+r.slot);
      }
      padState.x=0;N6.KeyB=N6.Space=false;assert(re.every(r=>r.v>0));
      starts++;
    }
  }
  console.log(starts,"clean launches with 16 racers across",schedule.length,"courses");
}
function exerciseCameraButtons(){
  an(false);beginCountdown();_l="race";gridWaiting=false;
  const camera=pl("camera"),rear=pl("rearView");
  touchBar.matches=false;placeCamera();assert(camera.hidden);
  touchBar.matches=true;placeCamera();assert(!camera.hidden);
  assert.equal(pl("touch").before,pl("rearView"));
  rear.dataset.k="KeyV";br(rear,false);
  const tap=(button,type)=>button[type]({type,cancelable:true,preventDefault(){},changedTouches:[{identifier:4,target:button}]});
  const shield=pl("shield");shield.dataset.k="Shield";br(shield,false);
  El.energy=39;El.item=2;tap(shield,"touchstart");assert.equal(El.shield,0);
  El.energy=40;tap(shield,"touchstart");
  assert.equal(El.energy,20);assert.equal(El.shield,3);assert.equal(El.shieldReady,Fe+8);
  assert.equal(El.item,2);assert(!El.morph);assert.equal(pl("shieldTime").textContent,"3.0s");
  El.energy=80;tap(shield,"touchstart");assert.equal(El.energy,80);
  El.shield=0;Fe+=3;tap(shield,"touchstart");assert.equal(El.energy,80);
  Fe+=5;tap(shield,"touchstart");assert.equal(El.energy,60);assert.equal(El.shield,3);
  t2();assert.equal(El.shieldReady,0);assert.equal(El.shield,0);
  for(const auto of [true,false]){
    setThrottle(auto);xm(Oc.indexOf("Far"),false);
    for(let i=0;i<Oc.length;i++){tap(camera,"touchstart");assert.equal(en,i)}
    cameraMove=null;f2(.016);
    const forward=window.lastCamera.getWorldDirection(new hi()),saved=en;
    tap(rear,"touchstart");f2(.016);
    assert(lookingBack()&&forward.dot(window.lastCamera.getWorldDirection(new hi()))<-.65);
    tap(camera,"touchstart");assert.equal(en,saved);
    tap(rear,auto?"touchend":"touchcancel");f2(.016);
    assert(!lookingBack()&&forward.dot(window.lastCamera.getWorldDirection(new hi()))>.9999);
  }
  console.log("Mobile Camera cycles seven views and rear View restores the previous camera on release and cancellation");
}
function exerciseKeyboard(){
 keyMenu();
 const panel=pl("panel");
 for(const [action,label] of [["FullScreen","F"],["KeyF","Shift"],["KeyE","E"]])
   assert(panel.innerHTML.includes('data-bind="'+action+'">'+label+'</button>'));
 assert(bindKey("FullScreen","KeyF")&&bindKey("KeyF","KeyQ"));
 assert.equal(mappedKey("KeyQ"),"KeyF");
 keyMenu();panel.children.findLast(b=>b.textContent==="Reset keys").onclick();
 It();an(false);Ne=true;
 assert.equal(mappedKey("ShiftLeft"),"KeyF");assert.equal(mappedKey("ShiftRight"),"KeyF");
 assert(!Object.values(bindings).includes("KeyQ"));assert.equal(mappedKey("KeyF"),"FullScreen");
 const legacy=Object.fromEntries(Object.keys(actions).filter(k=>k!=="FullScreen").map(k=>[k,k]));
 const custom={...legacy,KeyC:"KeyQ",KeyF:"KeyL",ShiftLeft:"ShiftLeft"};
 addFullscreenBinding(legacy);assert.deepEqual(legacy,defaultBindings);
 addFullscreenBinding(custom);assert.equal(custom.KeyC,"KeyQ");assert.equal(custom.KeyF,"KeyL");
 assert.equal(new Set(Object.values(custom)).size,Object.keys(actions).length);
 let toggles=0;
 document.documentElement={};document.documentElement.requestFullscreen=()=>{toggles++;document.fullscreenElement=document.documentElement};
 document.exitFullscreen=()=>{toggles++;document.fullscreenElement=null};
 const fullKey={code:"KeyF",target:{tagName:"BODY"},preventDefault(){}};
 El.item=3;onkeydown(fullKey);assert.equal(El.item,3);assert.equal(toggles,1);
 for(const extra of [{repeat:true},{ctrlKey:true},{metaKey:true},{target:{tagName:"INPUT"}}])onkeydown({...fullKey,...extra});
 assert.equal(toggles,1);onkeydown(fullKey);assert.equal(toggles,2);
 beginCountdown();_l="race";El.item=3;
 onkeydown({code:"ShiftRight",shiftKey:true,target:fullKey.target});assert.equal(El.item,-1);

 onkeyup({code:"ShiftRight"});
 El.item=3;El.shield=0;
 onkeydown({code:"ShiftLeft",shiftKey:true,target:fullKey.target});assert.equal(El.shield,6);
 assert(!N6.ShiftLeft);
 onkeydown({code:"KeyQ",target:fullKey.target});assert(!N6.ShiftLeft);
 onkeyup({code:"KeyQ"});assert(!N6.ShiftLeft);
 console.log("Keyboard settings, defaults, migration, both Shift keys, unassigned Q and full-screen passed");
}
function exerciseSensitivity(){
  const prefs=new Map();
  localStorage={getItem:k=>prefs.get(k)??null,setItem:(k,v)=>prefs.set(k,v)};
  window.isSecureContext=true;window.DeviceOrientationEvent={};window.screen={};window.performance={now:()=>100};
  controlsMenu();
  const bar=pl("tiltTrack"),held=(a,b)=>!!(aa.has(a)||N6[a]||N6[b]);
  assert.equal(bar.value,"100");assert(!bar.disabled);
  bar.value="60";bar.oninput();assert.equal(readTouchSensitivity(),60);
  for(const side of [-1,1]){
    const arrow=side<0?"ArrowLeft":"ArrowRight";
    aa.add(arrow);assert.equal(steeringInput(held),side*.6);
    N6[arrow]=true;assert.equal(steeringInput(held),side);
    aa.clear();assert.equal(steeringInput(held),side);N6[arrow]=false;
  }
  pl("enableTilt").onclick();assert(tiltPending&&bar.disabled);
  readTilt({beta:0,gamma:0});assert.equal(bar.value,"0");
  readTilt({beta:0,gamma:30});assert.equal(bar.value,"32");
  assert.equal(steeringInput(held),.32);
  assert.equal(pl("steerTitle").textContent,"Tilt input");
  pl("useTouch").onclick();assert(!bar.disabled&&bar.value==="60");
  assert.equal(pl("steerTitle").textContent,"Touch sensitivity");
  window.isSecureContext=false;pl("enableTilt").onclick();assert(!bar.disabled&&bar.value==="60");
  controlsMenu();assert.equal(bar.value,"60");
  assert.equal(readTouchSensitivity(),60);
  an(false);_l="race";tn();
  const panel=pl("panel");
  for(const label of ["Controls","Driver settings"]){
    panel.children.findLast(b=>b.textContent===label).onclick();
    pl("setupDone").onclick();assert.equal(panel["aria-label"],"Paused");
  }
  console.log("Touch sensitivity persistence, keyboard isolation, live tilt and fallback passed");
}
const tests='('+(process.argv.includes('--tunnel')?exerciseTunnel:process.argv.includes('--camera-buttons')?exerciseCameraButtons:process.argv.includes('--keyboard')?exerciseKeyboard:process.argv.includes('--sensitivity')?exerciseSensitivity:process.argv.includes('--lap-call')?exerciseRecordCalls:process.argv.includes('--ny')?exerciseNewYork:process.argv.includes('--cups')?exerciseCups:process.argv.includes('--trophies')?exerciseTrophies:process.argv.includes('--grid')?exerciseGrid:process.argv.includes('--morph')?exerciseMorph:process.argv.includes('--areas')?exerciseAreas:process.argv.includes('--contact')?exerciseContact:process.argv.includes('--pilot')?exercisePilot:process.argv.includes('--design')?exerciseDesign:process.argv.includes('--teams')?exerciseTeams:process.argv.includes('--engines')?exerciseEngines:process.argv.includes('--upgrade')?exerciseUpgrade:process.argv.includes('--riviera')?exerciseRiviera:process.argv.includes('--roads')?exerciseRoads:process.argv.includes('--momentum')?exerciseMomentum:process.argv.includes('--battle-sample')?sampleDuelRaces:process.argv.includes('--duels')?exerciseDuels:process.argv.includes('--vehicles')?exerciseVehicles:process.argv.includes('--apex')?exerciseApex:process.argv.includes('--offline')?exerciseOffline:process.argv.includes('--events')?exerciseEvents:process.argv.includes('--menu')?exerciseMenu:exercise).toString()+')();'
const entry='requestAnimationFrame(Cr);})();'
assert(src.includes(entry),"Frame loop entry changed")
const game=src.replace("const blend=Math.min(1,mapZoom-1);","window.leadMarker=I[0];const blend=Math.min(1,mapZoom-1);").replace("let P=h.group,q=","window.testShip=h;let P=h.group,q=").replace(/new qc\(\{canvas:\$,antialias:!0,alpha:!1,powerPreference:"high-performance"\}\)/,
  `({ratio:1,domElement:$,render:checkScene,
    setPixelRatio(r){this.ratio=r},
    setSize(w,h){$.width=w;$.height=h},
    setDrawingBufferSize(w,h,r){
      this.ratio=r;
      this.setSize(Math.floor(w*r),Math.floor(h*r));
      this.setViewport(0,0,w,h);
    },
    getPixelRatio(){return this.ratio},
    setViewport(...box){window.viewport=box.map(x=>Math.round(x*this.ratio))}
  })`)
assert.notEqual(game.length,src.length,"Renderer entry changed")
// Exercise the browser startup path with a streaming parser and a stub GPU.
{
 const queue=[],nodes={coursePlot:{...el(),width:1000,height:1000,clientWidth:880,clientHeight:760}};
 const page={...sandbox,document:{...sandbox.document,currentScript:{},getElementById:k=>nodes[k]??=el()},
   requestAnimationFrame:fn=>queue.push(fn)};
 page.window=page;
 page.localStorage={...sandbox.localStorage,getItem:key=>key==="vecr.engine"?"2":null};
 // Use a non-Plymouth draw so falling back to the first circuit always fails.
 const boot=game.replace("const index=Math.floor(Math.random()*schedule.length);","const index=1;");
 assert.notEqual(boot,game);
 const images=html.split('<script type="text/javascript">window.vecrSky(').slice(1);
 assert.equal(images.length,5);
 vm.runInNewContext(boot.replace(entry,"assert.equal(engineLevel,2);"+entry),page);
 assert.equal(nodes.coursePlot.width,1520);assert.equal(nodes.coursePlot.height,1520);
 assert.equal(nodes.tracks.children.length,16);
 assert(nodes.loadName.textContent&&sandbox.lastCamera.isOrthographicCamera);
 assert(!nodes.veLoad.classList.contains("ready"));
 assert.equal(nodes.loadPercent.textContent,"13%");
 for(const [idx,part] of images.entries()){
   vm.runInNewContext("window.vecrSky("+part.split("</script>")[0],page);
   assert.equal(nodes.loadPercent.textContent,Math.round((idx+2)*100/8)+"%");
   assert(!nodes.veLoad.classList.contains("ready"));
 }
 for(let i=0;i<5&&!nodes.veLoad.classList.contains("ready");i++)queue.shift()(i*17);
 assert(nodes.veLoad.classList.contains("ready"));
 assert.equal(typeof page.vecrSky,"undefined");
 assert.equal(nodes.loadPercent.textContent,"100%");
 assert.equal(nodes.veLoad.style["--loaded"],"100%");
 assert.equal(+nodes.veLoad.dataset.track,7);
 assert.equal(nodes.raceCaption.textContent,"Race · "+nodes.loadName.textContent);
 assert(page.document.title.endsWith(nodes.loadName.textContent));
 console.log("Embedded skies and 3D loading screen handoff passed");
}
vm.runInNewContext('Math.random=seededRandom;'+game.replace(entry,()=>tests+'})();'),sandbox,{filename:'vecr.js'})

function exercise(){
 assert.equal(engineLevel,1);
 for(const ratio of [1.35,1.6,1.35*.86]){
   ln.resize(844,393,ratio);
   assert.deepEqual(window.viewport,[0,0,Math.floor(844*ratio),Math.floor(393*ratio)]);
 }
 Cm();
 function checkCarnival(track,scene){
   const prev=i=>track[(i+track.length-1)%track.length];
   const crossings=track.filter((t,i)=>t.hub&&!prev(i).hub);
   assert.equal(crossings.length,4);
   assert.deepEqual(crossings.map(t=>t.sector),[1,2,3,4].map(n=>"Star Plaza · L"+n));
   const loops=track.filter((t,i)=>t.loop&&!prev(i).loop);
   assert.deepEqual(loops.map(t=>t.loop),[1,2,3]);
   for(const loop of loops)assert(track.some(t=>t.loop===loop.loop&&t.u.y<-.96));
   assert.equal(track.zones.length,3);
   assert(track.every((t,i)=>prev(i).u.dot(t.u)>.95));
   for(let i=0;i<track.length;i++){
     for(let j=i+9;j<Math.min(i+track.length-8,track.length);j++){
       assert(track[i].pos.distanceToSquared(track[j].pos)>52**2,"Sky Carnival deck clearance");
     }
   }
   for(const name of [...carnivalDistricts,"Flume boat","Splash Falls log flume","Sunburst Ferris wheel","Star Plaza swings","Coaster car"])
     assert(scene.getObjectByName(name),name);
   assert.equal(scene.getObjectsByProperty("name","Thunder Rail coaster").length,4);
   assert(timeKey(7).endsWith(".star-plaza"));
   console.log("Sky Carnival four decks, three inversions, park rides and route clearance passed");
 }
 {
   const sample=(sign,hz,speed=22)=>{
     const car={noseYaw:0,lean:0,leanRate:0,v:speed,x:.2,dx:0,slide:0};
     const tick=(input,n)=>{for(let i=0;i<n;i++)turnPose(car,input,input*.8,1/hz)};
     tick(sign,hz/20);
     assert(sign*car.noseYaw>sign*car.lean&&sign*car.lean>0);
     assert(Math.abs(car.noseYaw)<.07&&Math.abs(car.hullYaw)>.08);
     tick(sign,hz/4);
     const peak=sign*car.lean;
     tick(-sign,hz/20);
     assert(car.noseYaw*sign>0&&car.hullYaw*sign<0);
     tick(-sign,hz/20);
     assert(car.noseYaw*sign<0&&car.lean*sign>0);
     tick(0,hz*.7);
     assert(Math.abs(car.lean)<.001&&Math.abs(car.noseYaw)<.001);
     assert(car.x===.2&&car.dx===0&&car.v===speed&&car.slide===0);
     return peak;
   };
   const peak=sample(1,100);
   // After 300 ms the critically damped roll is still approaching its .356 target.
   const expected=.356*(1-(1+13.7*.3)*Math.exp(-13.7*.3));
   assert(Math.abs(peak-expected)<1e-6&&sample(1,100,8)<peak);
   assert(Math.abs(sample(-1,120)-peak)<1e-6);
   console.log("Nose lead, progressive bank, countersteering and recovery passed");
 }
{
 assert.equal(Oc[en],"Far");assert.equal(cameraCycle[en],3);
 const storage=localStorage;
 const prefs=new Map();
 localStorage={getItem:key=>prefs.get(key)??null,setItem:(key,value)=>prefs.set(key,value)};
 for(const [label,id] of [["High Nose",5],["Nose",4],["Cockpit",6],["Close",1],["Chase",0],["Wide",2],["Far",3]]){
   wr();assert.equal(preferredView(),en);
   assert.equal(Oc[en],label);assert.equal(cameraCycle[en],id);
   assert.equal(prefs.get("vecr.camera"),Oc[en]);
 }
 prefs.set("vecr.camera","unknown");assert.equal(Oc[preferredView()],"Far");
 localStorage={getItem(){throw Error()},setItem(){throw Error()}};
 xm(Oc.indexOf("Far"));assert.equal(Oc[preferredView()],"Far");
 localStorage=storage;
 console.log("Far camera, saved views and unavailable storage passed");
 assert.equal(raceTracks.length,28);
 for(let cycle=0;cycle<4;cycle++){
   const songs=new Set();
   for(let i=0;i<raceTracks.length;i++){
     const last=currentSong;syncRaceMusic(true);
     assert.notEqual(currentSong,last);songs.add(currentSong);
   }
   assert.equal(songs.size,raceTracks.length);
 }
 for(let i=1;i<=raceTracks.length;i++){musicChoice=i;syncRaceMusic(true);assert.equal(currentSong,i-1)}
 musicChoice=0;
 console.log("Soundtrack shuffle and manual selection passed");
 ft=true;Ym=true;Cr(1);Cr(20);
 assert(pl("touch").children.includes(pl("camera")));
 assert.equal(pl("touch").before,pl("rearView"));
 {
   let enters=0,exits=0;
   document.documentElement={requestFullscreen(){enters++;document.fullscreenElement=this}};
   document.exitFullscreen=()=>{exits++;document.fullscreenElement=null};
   pl("full").onclick();assert.equal(enters,1);
   pl("full").onclick();assert.equal(exits,1);
 }
 setThrottle(true);assert(pl("thrust").hidden);setThrottle(false);assert(!pl("thrust").hidden);
 const left=pl('screen');

 _l="race";
 const ev={type:"touchstart",cancelable:true,preventDefault(){},changedTouches:[{identifier:3,clientX:15}]};
 left.touchstart(ev);assert(aa.has("ArrowLeft"));let start=apex.autoBoost;
 pl("camera").touchstart(ev);
 assert(aa.has("ArrowLeft"));assert.equal(apex.autoBoost,start);assert.equal(cameraCycle[en],5);
 pl("camera").touchstart(ev);assert.equal(cameraCycle[en],4);
 pl("camera").touchstart(ev);assert.equal(cameraCycle[en],6);
 s2();setThrottle(true);xm(Oc.indexOf("Far"));_l="menu";
 console.log("Mobile camera, throttle, steering and turbo passed");
 assert.equal(schedule.length,30);
 assert.equal(new Set(schedule).size,30);
 assert.equal(schedule[0],8);assert.equal(schedule.at(-1),30);
 for(const id of schedule){
   Qi=id;an(false);if(flyover)endTour();assert.equal(El.slot,16);
   for(const [w,h,controls] of [[844,390,60],[390,844,80],[568,320,54],[1440,900,0]]){
     const {x,y,scale,bounds}=hudMapFrame(qi,w,h,controls);
     assert(x>=6&&x+scale*bounds.width<w*.23);
     assert(y<h-controls&&y-scale*bounds.height>h*.5);
   }
   for(const zone of qi.zones){
     const probe={model:El.model,x:zone.x,v:20,energy:10};
     for(let j=zone.start;j<zone.end;j++){
       const tile=qi[j],before=probe.energy;
       sB(probe,tile,.05,false);
       assert(probe.charging&&probe.coverage===1&&probe.energy>before);
       probe.x=zone.x+nn;
       assert(Math.abs(chargeCoverage(probe,tile)-.5)<1e-6);
       probe.x=zone.x;
     }
     assert.equal(chargeCoverage(probe,qi[zone.end]),0);
   }
   if(id===0){
     assert(qi.every(a=>!a.air&&!a.launch));
     const deck=qi.filter(a=>a.bridge);
     let clearance=Infinity;
     for(let i=0;i<deck.length;i++)for(let j=i+14;j<deck.length;j++){
       const a=deck[i].pos,b=deck[j].pos;
       if(Math.hypot(a.x-b.x,a.z-b.z)<55)clearance=Math.min(clearance,a.y-b.y);
     }
     assert(Number.isFinite(clearance)&&clearance>42);
   }
   assert(gridWaiting&&pl("veLoad").classList.contains("ready"));
   const button=pl("tracks").children.find(b=>+b.dataset.n===id);
   assert(/^#[a-f0-9]{6}$/i.test(button.style["--track"]));
   if(id===31)assert.equal(button.style["--track"],"#ffd34d");
   assert(button.innerHTML.includes("<polygon")&&!/undefined|NaN/.test(button.innerHTML));
   if(qi.gp||qi.spa){
     const state=_l,clock=Vm,w=innerWidth,h=innerHeight;
     _l="menu";
     const target=spaPoint(qi,El.s).addScaledVector(qi[0].u,1.7);
     for(const [width,height] of [[1440,900],[844,390],[390,844],[1024,768]]){
       innerWidth=width;innerHeight=height;Cm();
       for(let frame=0;frame<16;frame++){
         Vm=frame*Math.PI/(8*.32);f2(.016);
         const camera=window.lastCamera;
         camera.updateMatrixWorld();
         const focus=target.clone().project(camera);
         assert(camera.isPerspectiveCamera&&Math.abs(focus.x)<.55&&Math.abs(focus.y)<.55&&Math.abs(focus.z)<1,"Menu framing "+id+"/"+frame);
         assert(camera.position.clone().sub(target).dot(qi[0].f)>8,"Menu camera passed the nose on "+id);
       }
     }
     _l=state;Vm=clock;innerWidth=w;innerHeight=h;Cm();
   }
   const preview=Ar(qi,Je[id][3]);
   preview.show({render(scene,cam){
     assert(cam.isOrthographicCamera);
     for(const [name,course] of [["Thames",21],["Seine",20],["East River",22]])assert.equal(!!scene.getObjectByName(name+" preview"),id===course);
     const deck=scene.children.find(o=>o.geometry?.attributes.position.count>qi.length*24);
     assert(deck&&deck.geometry.attributes.position.array.every(Number.isFinite));
   }},1440,900,0,0);
   loader=pl("veLoad");
   const boot=loadingMap(schedule.indexOf(id));
   assert.equal(loader.dataset.track,String(id));
   assert.equal(pl("loadName").textContent,Je[id][0]);
   const location=({13:"Japan · Suzuka, Mie",14:"USA · Salinas, California",15:"Japan · Oyama, Shizuoka"})[id]??Je[id][1];
   assert.equal(pl("loadPilot").textContent,location);
   const [label,km]=pl("description").textContent.split("   /   ");
   assert.equal(label,location.replace("Mount Panorama","MNT Panorama").replace("Tidal islands","Tidal ISL"));
   assert(pl("loadCourse").textContent.includes(km));
   assert(button.innerHTML.includes(trackButtonNames[id]??Je[id][0]));
   assert(!pl("loadCourse").textContent.includes("NaN"));
   const road=scene=>scene.children.find(o=>o.geometry?.attributes.position.count>qi.length*24).geometry.attributes;
   for(const attr of ["position","color"])assert.deepEqual(road(boot.scene)[attr].array,road(preview.scene)[attr].array);
   Mm(boot.scene);loader=null;
   Mm(preview.scene);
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
   previewScene.traverse(obj=>{
     const materials=Array.isArray(obj.material)?obj.material:[obj.material];
     for(const material of materials){
       if(material?.map!=null)assert(material.map.isTexture&&material.map.matrix?.elements.length===9,
         "Invalid texture on "+Je[id][0]+" / "+obj.name);
     }
   });
   if(id===7)checkCarnival(qi,previewScene);
   if(id===3){
     const palace=previewScene.getObjectByName("Solara palace colosseum");
     const pyramids=previewScene.getObjectsByProperty("name","Solara pyramid");
     assert(palace);assert.equal(pyramids.length,3);
     const eye=qi[685],angles=[],v=new hi();
     for(const mesh of [palace,...pyramids]){
       mesh.geometry.computeBoundingSphere();
       const {center,radius}=mesh.geometry.boundingSphere;
       const nearby=qi.filter(a=>a.pos.distanceTo(center)<radius+60);
       const attr=mesh.geometry.attributes.position,peak=new hi(0,-Infinity,0);
       for(let k=0;k<attr.count;k++){
         v.fromBufferAttribute(attr,k);
         if(v.y>peak.y)peak.copy(v);
         for(const a of nearby){
           const x=v.x-a.pos.x,z=v.z-a.pos.z;
           assert(x*x+z*z>(De*a.width+12)**2,"Solara landmark clearance");
         }
       }
       if(mesh===palace)assert(center.distanceTo(qi[11].pos)<110);
       else{
         peak.sub(eye.pos);
         assert(peak.dot(eye.f)>800);
         const angle=Math.atan2(peak.dot(eye.right),peak.dot(eye.f));
         assert(Math.abs(angle)<.55&&angles.every(a=>Math.abs(angle-a)>.22));
         angles.push(angle);
       }
     }
     console.log("Solara palace clearance and three distinct pyramid bearings passed");
     const patches=previewScene.children.filter(o=>o.name==="Solara sandstone"||o.name==="Solara wind ripples");
     const spans=[282,1154,1710].map(i=>qi[i]);
     const covered=new Set();
     let vertices=0;
     for(const mesh of patches){
       mesh.geometry.computeBoundingSphere();
       const {center,radius}=mesh.geometry.boundingSphere;
       assert(Number.isFinite(radius)&&radius<1350);
       const nearby=qi.filter(a=>a.pos.distanceTo(center)<radius+55);
       const pos=mesh.geometry.attributes.position;
       vertices+=pos.count;
       if(mesh.name!=="Solara sandstone")continue;
       const p=new hi();
       for(let k=0;k<pos.count;k++){
         p.fromBufferAttribute(pos,k);
         for(const a of nearby){
           if(Math.abs(p.x-a.pos.x)>40||Math.abs(p.z-a.pos.z)>40)continue;
           const dx=Math.hypot(p.x-a.pos.x,p.z-a.pos.z);
           if(dx<De*a.width+4){
             assert(p.y>a.pos.y+20,"Solara rock on racing line");
             if(spans.includes(a))covered.add(a);
           }
         }
       }
     }
     assert.equal(covered.size,3);
     assert(vertices>200000&&vertices<480000);
     const dust=previewScene.getObjectByName("Solara blowing sand");
     previewScene.userData.sandWind(2);
     assert(dust.position.x>0&&!dust.material.depthWrite);
   }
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
   if(id>=16||[2,6,10,11,12,13,14,15].includes(id)){
     assert(qi.gp);
     if(id===20||id===21||id===22){
       const paris=id===20;
       const bridges=id===22?["Brooklyn Bridge","Manhattan Bridge"]:paris?["Pont d’Iéna","Pont Alexandre III"]:["Tower Bridge","London Bridge"];
       const sights=id===22?["East River","East River embankments","Empire State Building","Statue of Liberty","Times Square","Times Square ticker"]:paris?["River Seine","Seine embankments","Eiffel Tower","Arc de Triomphe","Louvre Pyramid","Luxor Obelisk"]:
         ["River Thames","Thames embankments","Big Ben and Westminster","The Shard","London Eye"];
       for(const name of [...sights,...bridges])assert(previewScene.getObjectByName(name),name);
       if(id===22){
         const strip=previewScene.getObjectByName("Times Square ticker").material.map;
         previewScene.userData.timesSquare(2,false);assert(strip.offset.x>0);
         previewScene.userData.timesSquare(2,true);assert.equal(strip.offset.x,0);
         const points=previewScene.getObjectByName("Times Square").geometry.attributes.position;
         for(let i=0;i<points.count;i++){
           const v=new hi().fromBufferAttribute(points,i);
           assert(qi.every(({pos})=>Math.hypot(v.x-pos.x,v.z-pos.z)>35),"Billboard clearance");
         }
       }
       if(paris){
         const arch=previewScene.getObjectByName("Arc de Triomphe").geometry.attributes.position;
         const centre=qi[380],v=new hi();
         for(let j=0;j<arch.count;j+=3){
           const box=new t$();
           for(let k=j;k<j+3;k++){
             v.fromBufferAttribute(arch,k).sub(centre.pos);
             box.expandByPoint(new hi(v.dot(centre.right),v.y,v.dot(centre.f)));
           }
           assert(box.min.y>=20||box.min.x>26||box.max.x< -26,"Étoile arch clearance");
         }
       }
       const wet=({pos:{x,z}})=>Math.abs(id===22?x-qi.river.centre(z):z-qi.river.centre(x))<qi.river.halfWidth;
       const entries=qi.filter((t,j)=>wet(t)&&!wet(qi[(j+qi.length-1)%qi.length]));
       assert.deepEqual(entries.map(t=>t.crossing),bridges);
       for(const t of qi.filter(wet))assert(t.crossing&&t.sector===t.crossing&&t.pos.y>15);
     }
     if(id===28){
       qi.forEach((t,j)=>{
         const next=qi[(j+1)%qi.length];
         assert(Math.abs(t.right.y-next.right.y)<.08,"Abrupt Zandvoort roll at "+j);
         for(const side of [-1,1]){
           const edge=a=>a.pos.clone().addScaledVector(a.right,side*15*wc*a.width);
           assert(edge(next).sub(edge(t)).dot(t.f)>0,"Folded Zandvoort edge at "+j);
         }
       });
     }
     if(id===23){
       for(const name of ["Las Vegas Strip","Strip resort lights","Strip marquees","High Roller","Paris Las Vegas","Caesars Palace","Venetian Campanile","Luxor pyramid","Welcome to Las Vegas"])
         assert(previewScene.getObjectByName(name),name);
       const screen=previewScene.getObjectByName("Las Vegas Sphere").material.map;
       const jets=previewScene.getObjectByName("Bellagio fountains").geometry.attributes.position;
       const old=jets.getY(2);
       previewScene.userData.vegas(1,false);
       assert(screen.offset.x>0&&jets.getY(2)!==old);
       previewScene.userData.vegas(2,true);
       assert.equal(screen.offset.x,0);assert.equal(jets.getY(2),old);
     }
     if(id===27){
       for(let j=0;j<qi.length;j+=4)for(let k=j+14;k<qi.length&&k-j<qi.length-14;k+=4)
         assert(qi[j].pos.distanceTo(qi[k].pos)>80,"Baku streets overlap");
     }
     const landmark={31:"Falmouth • VASTA",2:"Eifel forest",10:"Monte Carlo marina",11:"São Paulo skyline"};
     assert(previewScene.getObjectByName(landmark[id]??Je[id][1]));
     assert.equal(qi.some(t=>t.tunnel),id===10||id===31);
     if(id===10){
       const wall=previewScene.getObjectByName("Monte Carlo façades");
       const trim=previewScene.getObjectByName("Monaco terraces");
       assert(trim.userData.casino&&wall.material.map.image.width===1536);
       assert(trim.geometry.attributes.position.count<180000);
       const grid=new Map();
       for(const {pos} of qi){
         const key=Math.floor(pos.x/64)+1000*Math.floor(pos.z/64);
         if(!grid.has(key))grid.set(key,[]);
         grid.get(key).push(pos);
       }
       for(const mesh of [wall,trim]){
         const p=mesh.geometry.attributes.position;
         assert(p.array.every(Number.isFinite));
         for(let k=0;k<p.count;k+=2){
           const x=p.getX(k),z=p.getZ(k),key=Math.floor(x/64)+1000*Math.floor(z/64);
           for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)
             for(const v of grid.get(key+a+b*1000)||[])
               assert((v.x-x)**2+(v.z-z)**2>36**2,"Monaco building inside road clearance");
         }
       }
     }
     if(id===15){
       const mountain=previewScene.getObjectByName("Mount Fuji");
       assert(mountain.material.vertexColors&&!mountain.material.fog);
       assert.equal(mountain.material.map,null);
     }
     if(id===12||id===13)assert(previewScene.userData.wheel);
     if(id===12){
       const glass=previewScene.getObjectByName("Marina Bay glass façades");
       assert(glass.material.map.image.width===1024);
       assert(glass.geometry.attributes.position.array.every(Number.isFinite));
       assert(glass.geometry.boundingBox||glass.geometry.attributes.position.count>500);
       glass.geometry.computeBoundingBox();assert(glass.geometry.boundingBox.max.y>=194);
     }
     if(id===13){
       const lower=qi[586].pos,upper=qi[1175].pos;
       assert(Math.hypot(upper.x-lower.x,upper.z-lower.z)<10&&upper.y-lower.y>65);
     }
     if(id===2){
       assert.equal(qi.length*qi.step,20832);
       assert(timeKey(id).endsWith(".nordschleife"));
       assert(qi.some(t=>t.sector==="Karussell"));
     }
     const edges=qi.ribbon||qi;
     edges.forEach((a,j)=>{
       assert(a.width>=(qi.ribbon?1.35*falScale/De:1.38));
       const b=edges[(j+1)%edges.length];
       for(const side of [-1,1]){
         const edge=b.pos.clone().addScaledVector(b.right,side*De*b.width)
           .sub(a.pos).addScaledVector(a.right,-side*De*a.width);
         assert(edge.dot(a.f||new hi(a.right.z,0,-a.right.x))>0,"Folded inside kerb at "+id+"/"+j);
       }
     });
   }
   const lane=previewScene.getObjectByName("Charging strip");
   const rails=previewScene.getObjectByName("Charging pulses");
   const reflection=previewScene.getObjectByName("Charging strip reflection");
   assert(reflection.material.opacity<.2&&!reflection.material.depthWrite);
   const rgb=reflection.geometry.attributes.color;
   assert(rgb.getY(0)>rgb.getX(0)&&rgb.getY(0)>rgb.getZ(0)&&rgb.getY(1)===0);
   const field=previewScene.getObjectByName("Charge field");
   assert(field.material.transparent&&!field.material.depthWrite);
   assert(field.geometry.attributes.position.array.every(Number.isFinite));
   assert.equal(rails.geometry.attributes.position.count,qi.zones.reduce((sum,z)=>sum+(z.end-z.start)*12,0));
   const signs=previewScene.children.filter(o=>o.name==="Rival hologram");
   assert.equal(signs.length,qi.pickupSites.length);
   const fx=dome.userData.trackFX;
   fx(.15);
   const y=lane.material.map.offset.y,z=rails.material.map.offset.y;
   const first=signs[0].userData.item;
   fx(.99);
   assert.notEqual(lane.material.map.offset.y,y);
   assert.notEqual(rails.material.map.offset.y,z);
   assert.equal(first,signs[0].userData.item);
   assert(signs[0].children[0].scale.x<.02);
   fx(1);
   assert.notEqual(first,signs[0].userData.item);
   assert.equal(signs[0].children[0].scale.x,1);
   const offered=new Set();
   for(let second=0;second<Gm.length;second++){
     fx(second+4,null,null,second);
     offered.add(signs[0].userData.item);
     signs.forEach((sign,j)=>assert.equal(sign.userData.item,rivalOffer(id,j,second)));
   }
   assert.equal(offered.size,16);
   const runway=previewScene.getObjectByName("Boost runway lights");
   assert.equal(runway.geometry.attributes.position.count,12*qi.filter(t=>t.pad!==null).length);
   const ribbon=previewScene.getObjectByName("Sponsor ribbon");assert(ribbon);
   dome.userData.trackFX(.14);
   const startOffset=runway.material.map.offset.y;
   dome.userData.trackFX(.26);assert.notEqual(runway.material.map.offset.y,startOffset);
   const prior=ribbon.material.map.version;
   dome.userData.eventFX(1,ribbon.userData.anchor,El,"race");
   assert(ribbon.material.map.version>prior);
   const trees=previewScene.getObjectByName("Interlagos groves");
   assert.equal(!!trees,id===11);
   if(trees){
     assert(trees.geometry.attributes.position.count>1200);
     assert(trees.geometry.attributes.position.array.every(Number.isFinite));
     assert(trees.material.alphaTest>0);
     assert(trees.geometry.attributes.uv.array.every(x=>x>=0&&x<=1));
   }
   const streets=previewScene.getObjectByName("Plymouth façades");
   assert.equal(!!streets,id===8);
   if(streets){
     assert.equal(streets.material.map.image.width,2048);
     assert.equal(streets.material.map.image.height,1536);
     const {uv,position,normal}=streets.geometry.attributes;
     assert(position.array.every(Number.isFinite)&&normal.array.every(Number.isFinite));
     assert(uv.array.every(v=>v>0&&v<1));
     const panels=new Set();
     for(let j=0;j<uv.count;j++)panels.add(Math.floor(uv.getX(j)*4)+4*Math.floor((1-uv.getY(j))*6));
     assert.equal(panels.size,24);
   }
   assert(previewScene.getObjectByName("Press cameras"));
   if(qi.some(a=>a.tunnel||a.glass||a.cave||a.dive)){
     const lamps=previewScene.getObjectByName("Tunnel response lights");
     assert(lamps&&lamps.geometry.attributes.position.array.every(Number.isFinite));
   }
   const bolt=previewScene.getObjectByName("Null lightning");
   assert.equal(!!bolt,id===4);
   if(id===4){
     assert(qi.board&&qi.length===1440&&timeKey(4).endsWith(".bus"));
     for(const sign of [-1,1])assert(qi.filter(a=>a.f.y*sign>.995).length>45);
     assert.equal(qi.filter((a,i)=>a.tunnel&&!qi[i-1].tunnel).length,3);
     for(const [k,a] of qi.entries()){
       const next=qi[(k+1)%qi.length];
       assert(a.f.angleTo(next.f)<.085&&a.u.angleTo(next.u)<.18);
       assert(Math.abs(a.pos.distanceTo(next.pos)-qi.step)<.05);
       assert(!a.air&&!a.launch);
     }
     for(const name of ["Null relay towers","Null backplane","Null conduits","Broadcast camera"])
       assert(previewScene.getObjectByName(name));
     const heli=previewScene.getObjectByName("Race helicopter");
     for(const k of [166,715,896,1329]){
       const fly=(j,time)=>dome.userData.eventFX(time,qi[j].pos,{...El,s:j},"race",new te());
       fly(k,1);assert(heli.visible);
       const start=heli.position.clone();fly(k+12,1.4);
       assert(heli.position.distanceTo(start)>20);
     }
     const skyline=previewScene.getObjectByName("Null skyline");
     const lights=previewScene.getObjectByName("Null tower lights");
     const view=new te(65,1,.18,4200);
     const camera=qi[20].pos.clone(),sample=time=>dome.userData.eventFX(time,camera,El,"race",view);
     const sky=previewScene.background.clone(),ambient=lights.material.opacity;
     sample(.2);assert(!bolt.visible);
     sample(.75);assert(bolt.visible&&bolt.children[0].material.opacity>0);
     assert(bolt.children[0].geometry.attributes.position.count>44*6);
     assert(bolt.children[0].geometry.attributes.position.array.every(Number.isFinite));
     const start=bolt.position.clone();camera.x+=18;sample(.93);
     assert(bolt.position.equals(start)&&start.z<camera.z-2000);
     assert.equal(lights.material.opacity,ambient);assert(sky.equals(previewScene.background));
     sample(3.4);assert(!bolt.visible);
     assert(skyline.geometry.attributes.position.array.every(Number.isFinite));
     assert(skyline.position.length()===0);
   }
   Mm(previewScene);
   for(const mode of [1,2,3,4,1]){
     wm=mode;Cm();
     for(const camera of [0,1,2,3,4,5,6]){
       xm(camera);Vm+=.016;f2(.016)
     }
   }
   if(id===4){
     _l="race";El.s=80;xm(Oc.indexOf("Far"));f2(.016);
     const cam=window.lastCamera;
     const poseSave={lean:El.lean,noseYaw:El.noseYaw};
     setPresentation("vehicleCamera",false);
     El.lean=.14;El.noseYaw=.18;
     for(let k=0;k<cameraCycle.length;k++){
       xm(k);f2(.016);const trackRotation=cam.quaternion.clone();
       setPresentation("vehicleCamera",true);f2(.016);
       const entryRotation=cam.quaternion.clone();
       f2(.016);assert(cam.quaternion.angleTo(entryRotation)<.03,"Smooth follow movement "+Oc[k]);
       for(let frame=0;frame<30;frame++)f2(.016);
       assert(cam.quaternion.angleTo(trackRotation)>.05,"Vehicle orientation in "+Oc[k]);
       setPresentation("vehicleCamera",false);
     }
     Object.assign(El,poseSave);xm(Oc.indexOf("Far"));f2(.016);
     const far=cam.position.clone();
     wr();f2(.016);
     assert(cam.position.distanceTo(far)<.5&&cameraMove);
     for(let j=0;j<11;j++)f2(.016);
     const half=cam.position.clone();
     assert(half.distanceTo(far)>10);
     wr();f2(.016);assert(cam.position.distanceTo(half)<.5);
     for(let j=0;j<25;j++)f2(.016);
     assert(!cameraMove&&Oc[en]==="Nose");
     const nose=cam.position.clone();xm(Oc.indexOf("Nose"));f2(.016);
     assert(nose.distanceTo(cam.position)<.001);
     wr();assert.equal(Oc[en],"Cockpit");f2(.016);N6.KeyV=true;f2(.016);
     assert(!cameraMove);N6.KeyV=false;
   }
   // Sample all views at 60 Hz over the lap seam, timing line and approach jumps.
   _l="race";El.x=.42;El.v=34;
   for(let camera=0;camera<cameraCycle.length;camera++){
     xm(camera);
     const backKey={code:"KeyV",target:{tagName:"BODY"}};
     El.s=Gc+5;f2(.016);
     const forward=window.lastCamera.getWorldDirection(new hi()),saved=en;
     assert.equal(visorMix,cameraCycle[camera]===6?1:0);
     onkeydown(backKey);f2(.016);
     assert.equal(visorMix,0);
     assert(forward.dot(window.lastCamera.getWorldDirection(new hi()))<-.65);
     onkeydown({...backKey,repeat:true});f2(.016);
     assert(forward.dot(window.lastCamera.getWorldDirection(new hi()))<-.65);
     onkeyup(backKey);f2(.016);assert.equal(en,saved);
     assert(forward.dot(window.lastCamera.getWorldDirection(new hi()))>.9999);
     if(id===4){
       let last;
         for(let k=0;k<qi.length;k++){
           El.s=k;f2(1/60);
           const cam=window.lastCamera;
           if(last)assert(cam.quaternion.angleTo(last)<.13,"Null camera spike "+El.s+" view "+camera);
           last=cam.quaternion.clone();
         }
     }
     let before,delta;
     // The mapped waterfront bends within this window. Run the whole
     // approach at its maximum boosted pace and keep the seam checks strict.
     let offset=-45*34/60;
     while(offset<=72*34/60){
       El.s=Gc+offset;
       const corner=qi.riviera&&Math.min(Math.abs(offset),Math.abs(offset-11))>1.6;
       offset+=(qi.riviera?roadLimit(qi,El.s,true):34)/60;
       f2(1/60);
       const cam=window.lastCamera;
       if(before){
         const move=cam.position.clone().sub(before.p);
         assert(cam.quaternion.angleTo(before.q)<(corner?.13:.05),"Camera rotation spike on "+Je[id][0]);
         if(delta)assert(delta.distanceTo(move)<(corner?1:.55),"Camera position spike on "+Je[id][0]);
         delta=move;
       }
       before={q:cam.quaternion.clone(),p:cam.position.clone()};
     }
   }
   onkeydown({code:"KeyV",target:{tagName:"BODY"}});onblur();assert(!N6.KeyV);
   Wm();_l="count";
   if(id===9){
     _l="menu";
     for(const [w,h] of [[390,844],[844,390],[1440,900]]){
       innerWidth=w;innerHeight=h;Cm();
       const start=sa(Pr.length).s;
       const base=qi[Math.floor(start)];
       for(let phase=0;phase<12;phase++){
         Vm=phase*Math.PI/6/.32;d$=false;f2(.016);
         const cam=window.lastCamera;
         const local=cam.position.clone().sub(spaPoint(qi,start)).applyQuaternion(base.q.clone().invert());
         assert(Math.abs(local.x)<De*base.width,"Spa pit wall obstructs preview");
         const plot=pl("menuPlot");
         plot.clientWidth=320;plot.clientHeight=h<400?82:140;
         const viewport=window.viewport;window.lastPlot=null;d$=true;f2(.016);
         assert(window.lastPlot.isOrthographicCamera&&window.lastPlot.position.y>8000);
         assert(window.lastCamera.isPerspectiveCamera);
         assert.equal(window.viewport,viewport);assert.equal(plot.width,640);
       }
     }
     d$=false;_l="count";innerWidth=800;innerHeight=450;Cm();
   }
   tn();assert.equal(_l,"pause");
   for(const key of ["hud","touch","camera"])assert(!pl(key).hidden&&pl(key).inert);
   assert(!pl("pause").hidden&&!pl("pause").inert);
   onkeydown({code:"Space",repeat:true,target:{tagName:"BODY"}});assert.equal(_l,"pause");
   onkeydown({code:"Space",target:{tagName:"BODY"}});assert.equal(_l,"count");assert(gridWaiting&&!pl("touch").inert);
   It();
 }
 console.log("All maps, seven camera positions, four quality levels and pause passed")
}

 assert(fa(100)>fa(75)&&fa(75)>fa(0)&&powerFactor(100)>powerFactor(0));
 assert.equal(schedule.length,30);
 assert.equal(new Set(schedule).size,30);
 assert.equal(schedule[0],8);assert.equal(schedule.at(-1),30);
 for(const id of schedule){
   Qi=id;an(false);_l="race";
   for(let k=0;k<3000&&!El.wallSide;k++)ym(.012);
   assert(El.wallSide,"Unsteered craft must meet a barrier on "+Je[id][0]);
   const contact=El.s,side=El.wallSide;
   assert(El.v>0&&El.strikeSide===side&&El.energy<100);
   for(let k=0;k<100;k++){
     const prev=El.s;ym(.012);
     assert(El.v>0&&El.s>prev,"Forward motion after contact on "+Je[id][0]);
   }
   assert(El.s>contact);
   It();
 }
 console.log("Rolling barrier impacts, energy and recovery passed on all tracks");
 {
   It();onkeydown({code:"Space",target:{tagName:"BODY"},preventDefault(){}});
   assert.equal(_l,"count");assert(!gridWaiting);
   ym(.55);tn();ym(.5);assert.equal(_e,2.45);tn();
   onkeyup({code:"Space"});
   // Isolate the two wall hits from the stationary grid.
   for(const r of re.slice(1))r.s+=100;
   _l="race";El.v=20;El.x=Cc;El.dx=2.3;barrierContact(El,false);
   assert(El.v>10&&El.v<13);
   N6.ArrowLeft=true;ym(.012);N6.ArrowLeft=false;
   assert(!El.wallSide&&El.x<Cc&&El.dx<0);
   const energy=El.energy;
   Fe+=.17;El.x=-Cc;barrierContact(El,false);
   assert.equal(El.energy,energy);assert.equal(El.strike,Fe);assert.equal(El.strikeSide,-1);
   for(let j=0;j<50;j++)ym(.012);
   assert(!El.wallSide&&El.v>0);
   It();
 }
 {
   Qi=8;an(false);_l="race";wm=3;
   const [a,b]=qi.pickupSites;
   El.s=a;El.x=.86;H2(.01);assert.equal(El.item,-1);
   El.x=qi[a].pickup.lane;H2(.01);assert.equal(El.item,rivalOffer(Qi,0,0));assert.equal(chargeStrength(El),0);
   xm(Oc.indexOf("Far"));f2(.016);
   const model=new oe,animate=padArcs(model),effect=model.getObjectByName("Pad arcs");
   animate(El,true);assert(!effect.visible);
   const lane=qi.zones[0];
   animate({...El,s:lane.start,x:lane.x,charging:true,coverage:1},true);assert(effect.visible);
   assert(effect.geometry.attributes.position.array.every(Number.isFinite));
   animate(El,0);assert(!effect.visible);
   const battery=El.energy;
   onkeydown({code:"KeyG",target:{tagName:"BODY"}});onkeyup({code:"KeyG"});
   assert.equal(El.item,-1);assert.equal(El.energy,battery);
   assert.equal(El.converted,0);assert.equal(El.uses,0);
   El.s=b;El.x=qi[b].pickup.lane;Fe=2.99;H2(.01);
   assert.equal(El.item,-1);c2();assert(pl("kit").innerHTML.includes("Ready in"));
   Fe=3;H2(.01);assert.equal(El.item,rivalOffer(Qi,1,3));El.item=-1;
   const bot=re[1];bot.item=-1;bot.s=a;bot.x=qi[a].pickup.lane;
   H2(.01);assert(bot.item>=0);bot.item=-1;bot.s=b;bot.x=qi[b].pickup.lane;
   Fe=5.99;H2(.01);assert.equal(bot.item,-1);Fe=6;H2(.01);assert.equal(bot.item,rivalOffer(Qi,1,6));
   El.s=b+1;Fe=7;H2(.01);assert.equal(El.item,-1);
   for(const kind of ["boost","combo","charge"]){
     Wm();_l="race";
     const j=qi.findIndex(t=>kind==="charge"?t.lane:t.pad!==null&&t.chargedPad===(kind==="combo"));
     El.s=j;El.x=kind==="charge"?qi[j].lane.x:qi[j].pad;El.v=19;
     ym(.01);f2(.016);
     if(kind==="charge")assert(chargeStrength(El)>.9);
     else{assert(El.jet>0);assert.equal(chargeStrength(El),0)}
     animate(El,true);assert.equal(effect.visible,kind==="charge");
     animate({...El,charging:false},true);assert(!effect.visible);
     Fe+=1;assert.equal(chargeStrength(El),kind==="charge"?.65:0);
   }
   const density=devicePixelRatio;
   for(const [width,height,dpr] of [[390,844,3],[844,390,3],[667,375,2],[932,430,2.625]]){
     innerWidth=width;innerHeight=height;devicePixelRatio=dpr;Cm();
     f2(.016);
     const group=window.lastScene.getObjectByName("Pad arcs").parent;
     let paints=0;
     group.traverse(part=>{
       if(part.material?.name!=="Team lacquer")return;
       paints++;assert.equal(part.material.emissiveIntensity,.23);
     });
     assert(paints>0);
   }
   innerWidth=800;innerHeight=450;devicePixelRatio=density;Cm();
   f2(.016);tn();assert.equal(_l,"pause");tn();
   It();console.log("Pad lighting, rotation, lane targeting and three-second cooldown passed");
 }
 {
   const originalAuto=apex.autoBoost,originalThrottle=Ym;
   Qi=8;an(false);_l="race";gridWaiting=false;setThrottle(false);
   const button=pl("boost"),left=pl("screen"),rear=pl("rearView");
   button.dataset.k="KeyB";br(button,false);rear.dataset.k="KeyV";br(rear,false);
   const fire=(el,type,id,clientX=10)=>el[type]({type,cancelable:true,preventDefault(){},changedTouches:[{identifier:id,clientX}]});
   for(const auto of [false,true]){
     apex.autoBoost=auto;
     Object.assign(El,{s:11,x:0,v:0,energy:75});me=xe=0;
     const simultaneous={type:"touchstart",changedTouches:[
       {identifier:2,target:left,clientX:10},{identifier:5,target:button,clientX:innerWidth-10}]};
     left.touchstart(simultaneous);button.touchstart(simultaneous);
     assert.equal(rt.get("touch:2"),"ArrowLeft");assert.equal(rt.get("touch:5"),"KeyB");
     ym(.01);assert(El.burst&&El.v>0&&El.energy<75&&aa.has("ArrowLeft"));
     boostReadout();assert.equal(pl("boostStatus").textContent,"Active");
     f2(.016);const forward=window.lastCamera.getWorldDirection(new hi()),saved=en;
     fire(rear,"touchstart",6);f2(.016);
     assert(lookingBack()&&forward.dot(window.lastCamera.getWorldDirection(new hi()))<-.65);
     fire(left,"touchmove",2,innerWidth-10);
     assert(aa.has("ArrowRight")&&aa.has("KeyB")&&lookingBack());
     pl("camera").onclick();assert.equal(en,saved);
     fire(rear,auto?"touchcancel":"touchend",6);f2(.016);
     assert(!lookingBack()&&forward.dot(window.lastCamera.getWorldDirection(new hi()))>.9999);
     for(let j=0;j<12;j++)ym(.01);
     fire(button,"touchend",5);ym(.01);assert(!El.burst&&aa.has("ArrowRight"));
     fire(left,"touchend",2);fire(button,"touchstart",7);
     me=.5;El.v=0;ym(.01);assert(!El.burst);
     me=0;El.energy=20.05;ym(.01);assert.equal(El.energy,20);
     fire(button,"touchcancel",7);
     El.burst=false;boostReadout();assert.equal(pl("boostStatus").textContent,"20%");
     assert(!aa.has("KeyB"));
     Object.assign(El,{energy:75,v:0,wallSide:0});xe=.4;me=0;
     fire(button,"touchstart",10);fire(button,"touchend",10);
     ym(.01);assert(El.burst&&El.v>0&&xe>0);
     for(let j=0;j<9;j++){ym(.01);assert(El.burst)}
     ym(.01);assert(!El.burst);
     fire(button,"touchstart",11);fire(button,"touchcancel",11);
     ym(.01);assert(!El.burst);
     El.wallSide=1;El.wallUntil=Fe+.1;
     fire(button,"touchstart",12);ym(.01);assert(!El.burst);
     El.wallSide=0;ym(.01);assert(El.burst);
     fire(button,"touchend",12);ym(.01);
     fire(button,"touchstart",9);tn();assert(!aa.has("KeyB"));tn();
   }
   // Exercise real frame subdivisions with a second pointer and with a
   // steering release immediately before a tap that ends between frames.
   const originalPointer=window.PointerEvent;
   window.PointerEvent=class{};
   const pedal=pl("testBoostPointer");pedal.dataset.k="KeyB";br(pedal,false);
   const down={pointerType:"touch",pointerId:14,isPrimary:false,preventDefault(){}};
   const release=()=>{pedal.onpointerup({...down,type:"pointerup"});pedal.onlostpointercapture({...down,type:"lostpointercapture"})};
   apex.autoBoost=false;
   for(const hz of [10,30,60,120])for(const overlap of [false,true]){
     Object.assign(El,{energy:75,v:5,x:0,s:11,wallSide:0});me=0;
     fire(left,"touchstart",14);
     if(!overlap)fire(left,"touchend",14);
     pedal.onpointerdown({...down,isPrimary:!overlap});assert(aa.has("KeyB"));
     release();assert(!aa.has("KeyB"));assert.equal(aa.has("ArrowLeft"),overlap);
     for(let dt=1/hz;dt>1e-9;dt-=.012)ym(Math.min(dt,.012));
     boostReadout();assert.equal(pl("boostStatus").textContent,"Active");assert(El.energy<75);
     if(overlap)fire(left,"touchend",14);
     for(let j=0;j<12;j++)ym(.01);
     assert(!El.burst);
   }
   pedal.onpointerdown(down);pedal.onpointercancel({...down,type:"pointercancel"});ym(.01);assert(!El.burst);
   pedal.onpointerdown(down);for(let j=0;j<25;j++)ym(.01);
   assert(El.burst);release();ym(.01);assert(!El.burst);
   pedal.onpointerdown(down);release();N6.KeyS=true;ym(.01);N6.KeyS=false;ym(.01);assert(!El.burst);
   pedal.onpointerdown(down);release();tn();tn();ym(.01);assert(!El.burst);
   El.energy=20;pedal.onpointerdown(down);release();ym(.01);assert(!El.burst);
   window.PointerEvent=originalPointer;
   apex.autoBoost=originalAuto;setThrottle(originalThrottle);It();
   console.log("Touch boost, screen steering, rear view, turbo priority, reserve and cancellation passed");
 }
{
 const auto=apex.autoBoost;apex.autoBoost=true;
 Qi=8;an(false);_l="race";gridWaiting=false;setThrottle(false);
 const b={code:"KeyB",target:{tagName:"BODY"}};
 El.s=11;El.x=0;El.energy=75;
 onkeydown(b);
 ym(.01);assert(El.burst&&El.v>0&&El.energy<75&&El.energy>74);
 onkeyup(b);ym(.01);assert(!El.burst);
 El.energy=20.05;onkeydown(b);ym(.01);
 assert.equal(El.energy,20);
 ym(.01);assert(!El.burst);
 El.energy=75;energyBoost(El,.1,true);
 assert(Math.abs(El.energy-72.84)<1e-8);
 El.energy=12;energyBoost(El,.01,true);assert.equal(El.energy,12);
 El.energy=55;me=.5;energyBoost(El,.01,true);assert(!El.burst&&El.energy===55);
 me=0;xe=0;El.v=17;El.energy=75;
 for(const zone of qi.zones){
   for(let j=zone.start;j<zone.end;j++){
     El.s=j;El.x=zone.x;
     assert(!readyForTurbo());
   }
 }
 El.energy=55;El.v=25;El.s=qi.findIndex(t=>t.lane);El.x=qi[El.s].lane.x;
 ym(.01);assert(El.charging&&El.energy>55);
 N6.KeyS=true;ym(.01);assert(!El.burst);N6.KeyS=false;
 tn();assert(!N6.KeyB);tn();
 setThrottle(true);apex.autoBoost=auto;It();
 console.log("B acceleration, release, reserve, free boost, recharge, brake and pause passed");
}
{
 const auto=apex.autoBoost;apex.autoBoost=false;
 for(const id of [8,2,9,10,13]){
   Qi=id;an(false);_l="race";gridWaiting=false;
   const apex=qi.reduce((a,b)=>a.limit<b.limit?a:b);
   const j=qi.indexOf(apex),key=apex.turn>0?"ArrowRight":"ArrowLeft";
   const boost={code:"KeyB",target:{tagName:"BODY"}};
   El.s=j;El.x=0;El.energy=92;El.v=apex.limit;
   N6[key]=true;onkeydown(boost);
   ym(.01);
   assert(El.burst&&El.v>apex.limit,"Boost cut out at the apex on "+Je[id][0]);
   assert(El.v<=roadLimit(qi,j,true)+1e-6);
   const cap=roadLimit(qi,j,true);
   El.v=cap+1;
   const before=El.energy;
   energyBoost(El,.01,true,cap);assert(El.burst&&El.energy===before);
   El.v=cap;El.s=j;
   for(let k=0;k<16;k++){
     ym(.01);assert(thrustBoost()>0,"Lost boost while steering");
     if(qi.spa)assert(El.v*qi.step*3.6<=580.0001);
   }
   N6[key]=false;onkeyup(boost);ym(.01);assert(!El.burst);
   It();
 }
 apex.autoBoost=auto;
 console.log("Held boost through tight bends, corner limits and release passed");
}
{
 const testShip={group:new oe},rival={group:new oe,livery:new ol(0xff0000)};
 const light=()=>nearbyPaint(new ol(),testShip,[testShip,rival]);
 rival.group.position.x=4;const strong=light().r;
 rival.group.position.x=9;assert(light().r<strong&&light().r>0);
 rival.group.position.x=12;assert.equal(light().r,0);
 rival.group.position.x=3;rival.group.visible=false;assert.equal(light().r,0);
 console.log("Null lightning, stable sky, Plymouth façades and nearby paint falloff passed");
}
assert.equal(Bt,.78)
for(const side of [-1,1])for(const mode of ["clean","carve","outside","wall"]){
 const car={model:0,s:0,energy:40,v:22,x:(mode==="outside"?-.35:.35)*side,dx:0,slide:0,cut:0,apex:0,blockExit:0};
 me=xe=0;Fe=1;
 for(let n=0;n<25;n++)cornerControl(car,{turn:.85*side},.01,side,mode==="carve",true);
 if(mode==="wall")barrierContact(car,false);
 car.x=0;cornerControl(car,{turn:.1},.01,0,false,true);
 assert.equal(car.energy,mode==="clean"?43:mode==="carve"?46:mode==="wall"?39:40);
}
{
 const saved=re,clock=Fe;Fe=1;
 function pair(model,gap,offset,closing=0){
   const road=qi[0],span=road.width*De;
   re=[0,1].map(i=>({i,model,s:i*gap/qi.step,oldS:i*gap/qi.step,x:i*offset/span,oldX:i*offset/span,
      dx:0,v:i?16:16+closing,energy:100,slide:0,noseYaw:0,rubUntil:new Float64Array(16)}));
   return re;
 }
 for(let model=0;model<de.length;model++){
   const [a,b]=pair(model,9,0,19);
   a.s=5/qi.step;
   resolveTraffic(.012);
   assert(a.s<b.s&&a.v<b.v&&a.energy<100&&b.v>16,"Rear impact "+model);
   assert(a.strike===Fe&&b.strike===Fe);
 }
 for(const model of [0,8]){
   const [a,b]=pair(model,0,4);
   a.dx=1.8;
   resolveTraffic(.012);
   if(model===8){assert.equal(a.energy,100);assert.equal(a.dx,1.8)}
   else{
     assert(a.dx<b.dx&&a.v<16&&a.energy<100);
     assert((b.x-a.x)*a.roadSpan>=2*chassisHulls[model].span-.001);
   }
 }
 {
   const [a,b]=pair(4,0,4);a.dx=1;b.x=b.oldX=Cc;a.x=a.oldX=Cc-.1;
   b.shield=1;resolveTraffic(.012);
   assert(b.x<=Cc&&a.x<Cc-.1);
   assert(Math.abs((100-a.energy)/4-(100-b.energy))<1e-6);
 }
 {
   const [a,b]=pair(1,6,0,12);b.s+=Gc;b.oldS+=Gc;
   a.phase=1;resolveTraffic(.012);assert.equal(a.v,28);
   a.phase=0;resolveTraffic(.012);assert(a.v<20);
 }
 {
   const [a,b]=pair(4,6,0,8);a.i=2;b.i=3;
   resolveTraffic(.012);assert(a.v<b.v&&a.energy<100);
 }
 re=saved;Fe=clock;
}
console.log("Contact and exit tests passed")
// Isolate the traffic around a pickup from the rest of the field.
{
  const reset=id=>{
    Wm();Ne=true;_l="race";El.item=id;El.s=50;El.x=0;El.energy=50;
    for(const r of re.slice(1)){r.s=15;r.x=.6}
    const next=re[1];next.s=52;next.x=0;next.energy=75;
    return next;
  };
  for(let id=0;id<Gm.length;id++){
    const next=reset(id);
    if(id===13)next.s=48;
    if(id===14)next.jet=2;
    if(id===15)El.damage=.8;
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
      case 12:
        for(let i=0;i<35;i++)H2(.01);
        assert.equal(next.taken,1);assert.equal(El.hits,1);break;
      case 13:assert(next.drag>1&&!blocked(next));break;
      case 14:assert(next.jammed>1&&next.jet===0);break;
      case 15:assert.equal(El.damage,0);assert.equal(El.energy,74);break;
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
  for(const life of [5,2.5,.1]){
    const next=reset(1);next.v=20;next.jet=1;
    zm(El);const wave=G$[0];wave.life=life;
    next.s=wave.s+.5;
    H2(.01);
    const power=surgeStrength(wave);
    assert(power>0);
    assert.equal(next.taken,power?1:0);
    assert.equal(next.energy,75-4*power);
    assert.equal(next.v,20*(1-.23*power));
    assert.equal(next.jet,1-power);
    H2(.01);assert.equal(next.taken,power?1:0);
  }
  {
    const late=reset(1);late.s=309.8;
    zm(El);const wave=G$[0];
    assert.equal(wave.life,5);
    for(let i=0;i<499;i++)H2(.01);
    assert(G$.includes(wave)&&late.taken===1);
    H2(.01);assert(!G$.includes(wave));
  }
  for(const guard of ["shield","echo","none"]){
    const front=reset(12),rear=re[2];
    rear.s=49;rear.x=0;
    if(guard!=="none")rear[guard]=.1;
    zm(El);assert(G$.length===3&&G$.every(f=>f.target===rear));
    for(let n=0;n<45;n++)H2(.01);
    assert.equal(front.taken,0);assert.equal(rear.taken,guard==="none"?1:0);
  }
  const rival=reset(12);
  rival.s=Gc+49;assert.equal(closeLock(El,12),rival);
  rival.phase=1;zm(El);assert.equal(El.item,12);
  rival.phase=0;rival.item=12;rivalItem(rival);assert.equal(rival.item,-1);
  H2(.03);assert.equal(El.taken,1);
  let next=reset(0);next.shield=2;zm(El);H2(.04);assert.equal(next.taken,0);
  next=reset(7);next.shield=2;zm(El);assert.equal(El.item,7);
  const status=pl("kit"),trigger=pl("fire");
  c2();assert(!status.onclick&&!status.onpointerdown&&!status.touchstart);
  assert(!status.innerHTML.includes("Tap here"));
  trigger.dataset.k="KeyF";br(trigger,false);
  const tap=(el,type,id,x)=>el[type]({type,cancelable:true,preventDefault(){},changedTouches:[{identifier:id,clientX:x}]});
  const screenTouch=(type,identifier,clientX)=>pl("screen")[type]({type,changedTouches:[{identifier,clientX,clientY:innerHeight-95}]});
  // Start inside the pickup label, cross to the other side, and slide back over the label.
  screenTouch("touchstart",91,45);
  assert(aa.has("ArrowLeft")&&!aa.has("ArrowRight")&&El.item===7);
  screenTouch("touchstart",94,innerWidth-50);
  assert(El.convertUntil>Fe);
  assert(aa.has("ArrowRight")&&!aa.has("ArrowLeft"));
  screenTouch("touchmove",91,48);
  assert(aa.has("ArrowRight")&&!aa.has("ArrowLeft"));
  screenTouch("touchend",94,innerWidth-50);
  assert(aa.has("ArrowLeft")&&!aa.has("ArrowRight"));
  screenTouch("touchmove",91,innerWidth-35);
  assert(aa.has("ArrowRight")&&!aa.has("ArrowLeft"));
  screenTouch("touchmove",91,50);
  assert(aa.has("ArrowLeft")&&!aa.has("ArrowRight")&&El.item===7);
  El.convertUntil=0;
  tap(trigger,"touchstart",92,innerWidth-8);
  assert(aa.has("ArrowLeft")&&!aa.has("ArrowRight"));
  assert.equal(El.item,7);assert(El.convertUntil>Fe);
  tap(trigger,"touchend",92,innerWidth-8);
  tap(trigger,"touchstart",93,innerWidth-8);
  assert.equal(El.energy,65);assert.equal(El.item,-1);
  tap(trigger,"touchend",93,innerWidth-8);
  assert(aa.has("ArrowLeft")&&!aa.has("ArrowRight"));
  tap(pl("screen"),"touchend",91,4);
  reset(3);tap(trigger,"touchstart",94,innerWidth-10);
  assert(El.shield>0&&El.item===-1&&!aa.has("ArrowRight"));
  tap(trigger,"touchend",94,innerWidth-10);
  reset(6);El.energy=100;exchangeItem(El);assert.equal(El.item,6);
  const discard={code:"KeyG",target:{tagName:"BODY"}};
  onkeydown({...discard,repeat:true});assert.equal(El.item,6);
  _l="pause";onkeydown(discard);assert.equal(El.item,6);
  _l="race";onkeydown(discard);onkeyup(discard);assert.equal(El.item,-1);assert.equal(El.energy,100);
  El.item=6;
  Ne=false;zm(El);exchangeItem(El);c2();assert(pl("kit").hidden);assert.equal(El.item,6);
  Ne=true;
  next=reset(10);next.s=14;zm(El);assert.equal(El.item,10);
  const fireKey={code:"ShiftLeft",target:{tagName:"BODY"}};
  onkeydown(fireKey);assert.equal(El.item,10);assert(pl("kit").innerHTML.includes("again"));
  onkeydown({...fireKey,repeat:true});assert.equal(El.item,10);onkeyup(fireKey);
  onkeydown(fireKey);onkeyup(fireKey);assert.equal(El.item,-1);assert.equal(El.energy,65);
  next=reset(10);next.s=14;onkeydown(fireKey);onkeyup(fireKey);Fe+=1.51;
  next.s=52;onkeydown(fireKey);onkeyup(fireKey);assert.equal(El.uses,1);assert.equal(El.converted,0);
  reset(3);onkeydown(fireKey);onkeyup(fireKey);assert.equal(El.shield,6);
  next=reset(6);next.s=El.s;next.x=El.x;zm(El);ym(.01);
  assert.equal(El.rubUntil[next.i],0);
  next=reset(0);next.s=48;next.item=0;zm(next);c2();assert(El.warning);
  next=reset(2);next.s=49;next.item=10;rivalItem(next);assert.equal(next.jet,2.5);
  reset(4);
  const available=new Set();
  for(let k=0;k<Gm.length;k++){collectItem(El,k);available.add(El.item)}
  assert.equal(available.size,16);
  It();console.log("All 16 pickups, defence, expiry, conversion and pure race passed");
}
{
 const saved={ft,lastCall,radioVoice,getVoices:speechSynthesis.getVoices};
 const voices=[{name:"Daniel",lang:"en-GB",localService:true},{name:"Serena",lang:"en-GB",localService:true}];
 speechSynthesis.getVoices=()=>voices;radioVoice="Daniel";ft=false;
 assert(countdownVoice);an(false);beginCountdown();assert.equal(spoken.voice,voices[1]);
 for(let j=0;j<300;j++)ym(.01);
 assert.deepEqual([...speechSynthesis.lines.slice(-4)],["Three","Two","One","Go!"]);
 pl("sound").onclick();assert(ft&&!spoken);gridCue(2);
 pl("sound").onclick();setPresentation("countdownVoice",false);gridCue(1);
 assert.equal(speechSynthesis.lines.at(-1),"Go!");
 setPresentation("countdownVoice",true);It();
 speechSynthesis.lines.length=0;speechSynthesis.getVoices=saved.getVoices;
 ft=saved.ft;lastCall=saved.lastCall;radioVoice=saved.radioVoice;
 console.log("Grid voice timing, selection, mute and independent switch passed");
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
  El.burst=true;ctx.currentTime=.05;graph.update();
  const boostLevel=levels.at(-2).value;assert(boostLevel>0);
  El.burst=false;me=1;ctx.currentTime=.10;graph.update();
  assert(levels.at(-2).value>boostLevel);
  me=0;ctx.currentTime=.15;graph.update();
  assert.equal(levels.at(-2).value,0);assert(levels.at(-1).value>0);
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
{
 const saved={El,G$,Vm,Ne,me,ft,lastCall,localStorage};
 const prefs=new Map();
 localStorage={getItem:key=>prefs.get(key)??null,setItem:(key,value)=>prefs.set(key,value)};
 ft=false;Ne=true;me=0;Vm=100;lastCall=-100;_l="race";
 const original=speechSynthesis.getVoices;
 speechSynthesis.getVoices=()=>[{name:"Daniel",lang:"en-GB",localService:true},{name:"Samantha",lang:"en-US",localService:true}];
 assert(!assistant&&!commentary);setPresentation("assistant",true);assert.equal(localStorage.getItem("vecr.assistant"),"1");
 const n=speechSynthesis.lines.length;
 El={s:50,energy:100,driving:true};G$=[];
 onboardAlerts();assert.equal(speechSynthesis.lines.length,n);
 El.burst=true;onboardAlerts();assert.equal(spoken.voice.name,"Samantha");
 Vm++;G$=[{type:0,target:El,s:32,life:1}];onboardAlerts();
 El.energy=21;Vm+=4;onboardAlerts();
 G$=[];onboardAlerts();
 Vm+=22;onboardAlerts();
 El.energy=32;onboardAlerts();El.energy=24;onboardAlerts();
 assert.deepEqual([...speechSynthesis.lines.slice(n)],["Boost.","Lock on.","Energy low."]);
 El.energy=55;onboardAlerts();El.energy=22;onboardAlerts();
 assert.equal(speechSynthesis.lines.length,n+4);
 setPresentation("assistant",false);assert(!spoken);
 assert.equal(localStorage.getItem("vecr.assistant"),"0");
 G$=[{type:12,target:El,burst:{resolved:false},life:1}];Vm+=30;onboardAlerts();
 setPresentation("assistant",true);onboardAlerts();
 El.shield=1;onboardAlerts();ft=true;El.shield=0;onboardAlerts();
 assert.equal(speechSynthesis.lines.length,n+4);
 speechSynthesis.getVoices=original;
 ft=false;G$=[];El.energy=90;El.burst=false;onboardAlerts();
 El.burst=true;onboardAlerts();stopCall();
 Vm+=8;El.burst=false;onboardAlerts();El.burst=true;onboardAlerts();
 assert.equal(speechSynthesis.lines.length,n+5);
 ({El,G$,Vm,Ne,me,ft,lastCall,localStorage}=saved);
 console.log("Onboard AI priority, voice selection, cooldowns, rearming, preferences and mute passed");
}

{
 const scene=new it(),track=yc(10);
 for(let id=0;id<de.length;id++){
   const ship=Qr(id,garagePaint[id%garagePaint.length],1);
   if(id===14){
     assert(ship.jets.every(j=>Math.abs(j.plume.position.x)===1.16&&j.plume.position.y===1.06&&j.orb.position.y===1.06));
     assert.equal(ship.hoverFans.length,4);assert.equal(ship.wheels.length,0);
     const shell=ship.body.getObjectByName("CS-3 brushed steel");
     assert(shell.material.map&&ship.body.getObjectByName("CS-3 Team lacquer").material.map);
     const bounds=new t$().setFromObject(shell);
     assert(bounds.min.z<=-4.45&&bounds.max.z>=3.42&&bounds.min.y>-.45);
     for(const part of ship.body.children.filter(m=>m.name.startsWith("CS-3 "))){
       for(const attr of Object.values(part.geometry.attributes))assert(attr.array.every(Number.isFinite));
     }
     const hubs=ship.hoverFans.map(f=>f.fan.parent);
     assert.equal(new Set(hubs.map(h=>[h.position.x,h.position.z].join())).size,4);
     for(const hub of hubs){
       const size=new t$().setFromObject(hub).getSize(new hi());
       assert(size.y<size.x*.4&&Math.abs(size.x-size.z)<.01);
       assert(Math.abs(hub.position.x)>=1.82&&Math.abs(hub.position.x)+size.x/2<=2.59&&hub.position.y+size.y/2<-.45);
       assert(hub.getObjectByName("Corsa tread"));
       assert(hub.children.some(m=>m.material===ship.hoverFans[0].rotor&&m.position.y<-.2));
       for(const tilt of [-.16,.16]){
         const bottom=new hi(Math.abs(hub.position.x)+size.x/2,hub.position.y-size.y/2,0);
         bottom.applyAxisAngle(new hi(0,0,1),tilt);
         assert(1.54-.095+bottom.y>0);
       }
     }
     driveGlow(ship,1,20,0,true,1,false,true);
     assert(ship.hoverFans.every(h=>h.fan.rotation.y===5*h.side));
   }else if(id===6){
     assert.equal(ship.wheels.length,2);
     assert(ship.wheels.every(w=>!w.rear&&w.hub.position.z<0));
   }else if([4,10,13].includes(id))assert.equal(ship.wheels.length,4);
   if(id===13){
     assert.equal(ship.wing.name,"C-16 active flap");
     assert.equal(ship.wheels.filter(w=>w.rear).length,2);
     const shell=new t$();
     ship.body.updateMatrixWorld(true);
     ship.body.traverse(part=>{
       if(part.material?.isMeshStandardMaterial)shell.expandByObject(part,true);
     });
     assert(Math.abs(shell.min.z+6.18)<.04&&Math.abs(shell.max.z-4.04)<.06);
     assert(Math.abs(shell.max.x*Bt-chassisHulls[id].span)<.012);
     for(const wheel of ship.wheels){
       const tread=wheel.roll.getObjectByName("C-16 slick");
       assert(tread&&wheel.roll.parent===wheel.hub);
       const size=new t$().setFromObject(tread,true).getSize(new hi());
       assert(Math.abs(size.y-2*wheel.radius)<.001&&Math.abs(size.y-size.z)<.001);
       assert(Math.abs(size.x-(wheel.rear?.96:.78))<.001);
     }
     const proxy=distantBody(ship,id,garagePaint[0]);
     assert(proxy.geometry.attributes.position.array.every(Number.isFinite));
   }
   let painted=0;
   ship.body.traverse(mesh=>{
     if(!mesh.material?.isMeshStandardMaterial||!mesh.material.map)return;
     const {uv,position}=mesh.geometry.attributes;
     assert.equal(uv.count,position.count);
     assert(uv.array.every(Number.isFinite));
     if(mesh.material.name!=="Team lacquer")return;
     assert(uv.array.every(v=>v>=0&&v<=1));
     assert(mesh.material.map.name.includes(de[id][0].toUpperCase()));
     assert.equal(mesh.material.map.image.width,512);
     painted++;
   });
   assert(painted>0);
   scene.add(ship.group);
   const centre=new t$().setFromObject(ship.body).getCenter(new hi());
   const paint=pr(scene,track,[ship]);
   const racer={i:0,s:386,x:.69,shield:3},impact={type:5,life:.24,follow:racer};
   const point=track[386];
   ship.group.position.copy(point.pos).addScaledVector(point.right,racer.x*De*point.width);
   ship.group.quaternion.copy(point.q);ship.group.scale.setScalar(Bt);
   for(const direction of [-1,1]){
     ship.group.translateX(direction*12);
     ship.body.rotation.set(.1,direction*.2,direction*.37);
     ship.body.position.y=direction<0?2:17;
     paint([impact],[racer],.8,false);
     const expected=ship.body.localToWorld(centre.clone());
     assert(ship.bubble.visible&&ship.bubble.getWorldPosition(new hi()).distanceTo(expected)<1e-6);
     assert(scene.children[1].position.distanceTo(expected)<1e-6);
   }
   Mm(scene);
 }
 assert.equal(paintNames.length,49);assert.equal(garagePaint.length,49);
 assert.equal(new Set(garagePaint).size,49);assert.equal(new Set(paintNames).size,49);
 assert.equal(garagePaint[20],"#c50c18");
 assert.equal(_c.length,8);assert.equal(re.length,16);
 const prior=Uc;Uc=11;Tr();f2(.016);
 assert(pl("garageBox").innerHTML.includes("Graphite"));
 Uc=prior;It();
 console.log("Team paint, texture coordinates, shields and hits on all chassis passed");
}
{
  an(true);_l="race";
  El.done=Fe=100;El.laps=[32,33,34];
  for(const r of re.slice(1)){
    r.crossings=3;r.laps=[32,33];r.lastLine=66;
    r.s=11+3*Gc-r.i*10;r.v=18;
  }
  const bar=pl("timingTower");
  liveFinish();assert.equal(_l,"finishing");assert.equal(podiumIds.join(),"0");
  assert(bar.classList.contains("show"));
  const playerTime=Fe;Fe+=12;timingTower();assert(bar.classList.contains("show"));Fe=playerTime;
  assert.equal(pl("winners").innerHTML.match(/Awaiting finish/g).length,2);
  f2(.016);assert(u6.every(x=>!x));assert(!pl("viewBoard").hidden&&pl("seriesBoard").hidden);
  for(let i=0;i<200&&!re[1].done;i++)ym(.01);
  assert.equal(podiumIds.join(),"0,1");assert(!re[2].done);f2(.016);
  pl("advance").onclick();
  for(let i=0;i<200&&_l!=="end";i++)ym(.01);
  assert.equal(_l,"end");assert.equal(podiumIds.join(),"0,1,2");
  assert.equal(Fe,100);assert(!pl("viewBoard").hidden);
  assert(bar.classList.contains("show")&&bar.innerHTML.includes("Hide board"));
  assert(bar.innerHTML.includes("Finish")&&bar.innerHTML.includes("+"+(re[1].done-El.done).toFixed(3)));
  for(let j=0;j<100;j++)ym(.1);
  assert(bar.classList.contains("show"));
  bar.querySelector("button").onclick();d2();assert(!bar.classList.contains("show"));
  pl("viewBoard").onclick();assert(pl("panel").hidden);
  pl("fullResults").onclick();assert(pl("panel").hidden&&pl("timingTower").innerHTML.includes("Race results"));
  pl("compactResults").onclick();
  assert(bar.classList.contains("show"));
  pl("viewBoard").onclick();assert(!bar.classList.contains("show"));
  assert(re.every(r=>r.done));assert.equal(u6[0],26);It();
  console.log("Live podium, partial field, fast forward and preserved finish time passed");
}
{
 assert.equal(circuitWeather(8,0).wet,0);
 assert(circuitWeather(8,50).wet>circuitWeather(8,100).wet);
 assert(circuitWeather(9,125).rain===1&&circuitWeather(11,65).wet===1);
 const testCar={model:12};surfaceWet=1;
 const grip=traction(testCar);assert(grip<1);
 recordImpact(testCar,-1,.3);assert(traction(testCar)<grip);
 assert.equal(new Set(pilotStyle.slice(1).map(p=>p.name)).size,7);
}
{
 const colours=new Set();
 for(let id=0;id<de.length;id++){
   const model=showroom(id,garagePaint[id%12]);
   const ship=model.scene.children[0];
   let expectedX;
   const check={render(scene,cam){
     assert.equal(scene.name,"Garage studio");
     scene.updateMatrixWorld();cam.updateMatrixWorld();
     const portrait=cam.left===-cam.right;
     const point=new hi(),box=new t$();
     ship.children[0].traverseVisible(mesh=>{
       if(mesh.isMesh&&mesh.material.depthWrite!==false){
         const vertices=mesh.geometry.attributes.position;
         for(let i=0;i<vertices.count;i++)box.expandByPoint(point.fromBufferAttribute(vertices,i).applyMatrix4(mesh.matrixWorld));
       }
     });
     const centre=box.getCenter(point);
     assert(Math.hypot(centre.x,centre.z)<.01,"vehicle centred "+id);
     const pivot=centre.clone().project(cam);
     assert(Math.abs(pivot.x-expectedX)<.001&&Math.abs(pivot.y-(portrait?.52:0))<.001,"vehicle framing "+id+" "+pivot.y);
     if(id===9)assert(box.max.x-box.min.x<3&&box.max.z-box.min.z>8.9);
     ship.children[0].traverse(mesh=>{
       if(!mesh.isMesh||!mesh.visible)return;
       const position=mesh.geometry.attributes.position;
       for(let i=0;i<position.count;i+=3){
         point.fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld).project(cam);
         assert(Math.abs(point.z)<1&&Math.abs(point.y)<1&&Math.abs(point.x)<1,"chassis clipped "+id);
         if(cam.left===-cam.right)assert(point.y>.04,"garage covers portrait preview");
         else assert(point.x>-.16,"garage covers wide preview");
       }
     });
   }};
   for(const [width,height] of [[390,844],[844,390],[1024,768],[390,400]]){
     expectedX=width<=height?0:Math.min(390/width,.42);
     for(const yaw of [0,1,2,3])model.draw(check,width,height,3,yaw);
   }
   Mm(model.scene);
   const racer=Qr(id,garagePaint[0],1);
   colours.add(racer.exhaust.getHex());
   driveGlow(racer,0,0,0,false,0,false,true);
   assert(racer.jets.every(j=>!j.plume.visible&&!j.orb.visible));
   driveGlow(racer,1,20,0,false,1,false,true);
   const normal=racer.jets[0].plume.scale.clone(),footprint=racer.pool.scale.clone(),brightness=racer.pool.material.opacity;
   driveGlow(racer,1,20,0,true,1,false,true);
   assert(racer.jets.every(j=>j.plume.visible&&j.plume.scale.z>normal.z&&j.plume.scale.x<normal.x&&j.orb.material.color.equals(racer.exhaust)));
   assert(racer.pool.scale.y===footprint.y&&footprint.y<.4&&racer.pool.material.opacity>brightness);
   const nozzle=racer.flaps,opening=nozzle.morphTargetInfluences;
   assert.equal(opening[0],0);
   const rest=nozzle.geometry.attributes.position.array,open=nozzle.geometry.morphAttributes.position[0].array;
   assert(open.every(Number.isFinite)&&open.some((v,i)=>i%3===2&&v>rest[i]+.1));
   driveGlow(racer,1,20,0,true,1.05,false,true);
   assert(opening[0]>.5&&opening[0]<.75);
   const part=opening[0];
   for(let i=1;i<=6;i++)driveGlow(racer,1,20,0,true,1.05+i/20,false,true);
   assert(opening[0]>.99);
   for(const {plume} of racer.jets){
     assert(plume.scale.x<normal.x*.85&&plume.scale.y===plume.scale.x);
     assert(plume.scale.z>normal.z*1.9);
   }
   driveGlow(racer,1,20,0,false,1.4,false,true);assert(opening[0]<.7);
   for(let i=1;i<=8;i++)driveGlow(racer,0,0,0,false,1.4+i/10,false,true);
   assert.equal(opening[0],0);assert(!racer.pool.visible);
   driveGlow(racer,1,20,0,true,2.225,false,true);
   driveGlow(racer,1,20,0,true,2.25,false,true);
   assert(Math.abs(opening[0]-part)<1e-6);
   assert(racer.pool.material.color.equals(racer.exhaust));Mm(racer.group);
 }
 assert.equal(colours.size,de.length);
 const box=pl("garageBox"),query=box.querySelectorAll;
 const swatches=de.length+paintParts.length+1;
 const savedStorage=localStorage,settings=new Map();
 localStorage={getItem:key=>settings.get(key)??null,setItem:(key,value)=>settings.set(key,value)};
 const buttons=Array.from({length:swatches+garagePaint.length+2},()=>({}));
 box.querySelectorAll=()=>buttons;
 // Start on a shared-paint chassis even when the menu randomised a concept bike.
 const initialModel=le;pickChassis(0);
 settings.set("vecr.paint",String(Uc));
 const paint=Uc,previousModel=le,originalPaint=paintKey();Tr();
 assert.deepEqual(garageOrder.slice(4,6).map(id=>de[id][0]),["Manta","Tatsumaki"]);
 assert.equal(new Set(garageOrder).size,de.length);
 assert.deepEqual(garageOrder.slice(8,12).map(id=>de[id][0]),["Raleigh","Osprey","Vesper","Sundog"]);
 for(const [slot,model] of garageOrder.entries()){
   buttons[slot].onclick();
   const description=box.innerHTML.match(/<p class="vehicleDescription">([^<]+)<br>/)[1];
   assert.equal(description,garageDescriptions[model]);
   assert(description.length<=30);
 }
 for(const [slot,model] of [[4,5],[5,4],[8,10],[10,11],[11,8]]){
   buttons[slot].onclick();f2(.016);
   assert.equal(le,model);
   if(model===8||model===11)assert.equal(garagePaint[Uc],"#202226");
   else assert.equal(paintKey(),originalPaint);
   assert(box.innerHTML.includes('class="active">'+de[model][0]+"</button>"));
   assert(box.innerHTML.includes((slot+1)+" of "+de.length));
 }
 buttons[garageOrder.indexOf(previousModel)].onclick();
 bm=1.2;f2(.016);
 const angle=window.lastCamera.position.clone();
 pl("showPaint").onclick();
 assert(!pl("garagePaint").hidden&&pl("garageVehicle").hidden);
 for(let i=21;i<garagePaint.length;i++){
   buttons[swatches+i].onclick();
   assert.equal(Uc,i);assert.equal(settings.get("vecr.paint"),garagePaint[i]);
   assert.equal(garagePage,"Paint");assert(!pl("garagePaint").hidden);
   assert.equal(JSON.parse(settings.get("vecr.entry.1")).paint,i);
 }
 buttons[swatches+(paint+1)%12].onclick();f2(.016);
 assert.equal(Uc,(paint+1)%12);assert(box.innerHTML.includes(paintNames[Uc]));
 assert(window.lastCamera.position.equals(angle));
 assert(box.innerHTML.includes("Test Centre")&&!box.innerHTML.includes("Test boost"));
 const screen=pl("screen"),cam=window.lastCamera;
 cam.updateMatrixWorld();
 const centre=new bc(0,1,0).project(cam);
 const press=(x,y)=>screen.onpointerdown({button:0,isPrimary:true,pointerId:88,clientX:x,clientY:y,currentTarget:screen});
 press(1,1);assert.equal(jetPointer,null);
 press((centre.x+1)*Ve/2,(1-centre.y)*l$/2);assert.equal(jetPointer,88);
 Vm+=3;f2(.016);assert(previewBoostEnd>Vm);assert(window.lastCamera.position.equals(angle));
 releaseJets({pointerId:88});
 Vm+=2.1;f2(.016);assert(window.lastCamera.position.equals(angle));
 for(let k=1;k<=3;k++){
   buttons[de.length+k].onclick();buttons[swatches+12+k].onclick();f2(.016);
   assert.equal(details[k],garagePaint[12+k]);assert(window.lastCamera.position.equals(angle));
 }
 const signature=paintKey();details.fill(null);loadDetails();assert.equal(paintKey(),signature);
 assert.equal(exhaustColour(le),parseInt(garagePaint[15].slice(1),16));
 assert.equal(exhaustColour(le,2),exhaustColour(le));assert.equal(exhaustColour(le,3),driveColours[le]);
 for(let k=1;k<=3;k++){buttons[de.length+k].onclick();buttons[swatches-1].onclick();assert.equal(details[k],null)}
 buttons[de.length].onclick();buttons[swatches+paint].onclick();localStorage=savedStorage;buttons.at(-1).onclick();assert.equal(_l,"menu");
 Tr();buttons[5].onclick();
 const track=Qi;buttons.at(-2).onclick();
 assert.equal(_l,"garage");assert(testRig);assert.equal(Qi,track);pl("rigDone").onclick();
 It();pickChassis(initialModel);
 box.querySelectorAll=query;
 console.log("Garage framing, paint changes and distinct thrust on every chassis passed");
}
wm=3;an(true);
const lineup=Ha.slice(),drivers=Pr.slice();
assert.equal(new Set(Ha).size,8);
const savedPaint=Uc;
for(Uc=0;Uc<garagePaint.length;Uc++)assert.equal(new Set(re.map(r=>teamColour(r.i))).size,8);
Uc=savedPaint;
for(const r of re){
 assert.equal(Ha[r.i],Ha[r.i^1]);assert.equal(teamColour(r.i),teamColour(r.i^1));
}
let expectedPoints=0,previousGrid=null,priorModels=null;
for(const id of championshipOrder){
 assert(re.every(r=>r.energy===100),"All 16 racers start with full energy");
 assert.equal(El.slot,16);assert.equal(new Set(re.map(r=>r.slot)).size,16);
 assert(re.every(r=>r.s>0&&r.s<11));
 if(previousGrid)assert.equal(re.slice().sort((a,b)=>a.slot-b.slot).map(r=>r.i).join(),previousGrid);
 assert.equal(Qi,id);assert.equal(Ha[0],lineup[0]);assert.deepEqual(Pr,drivers);
 assert.equal(new Set(Ha).size,8);assert(Ha.every((m,i)=>Ha[i^1]===m));
 if(priorModels)assert(Ha.slice(2).every((id,i)=>id!==priorModels[i+2]));
 priorModels=Ha.slice();
 assert.equal(_l,"count");
 assert(pl("ceremony").hidden&&gridWaiting&&pl("veLoad").classList.contains("ready"));
 const gridS=El.s;
 xm(dt%cameraCycle.length);cinematics=true;
 f2(.016);for(let i=0;i<360;i++)ym(.01);
 assert.equal(_e,3);assert.equal(El.s,gridS);assert(pl("countDigit").hidden&&!pl("launch").hidden);
 const gridEye=window.lastCamera.position.clone();
 Vm+=3;f2(.016);assert(window.lastCamera.position.distanceTo(gridEye)<.001);
 if(dt%2)pl("gridStart").onclick();
 else onkeydown({code:"Space",target:{tagName:"BODY"},preventDefault(){}});
 f2(.016);
 const driverEye=window.lastCamera.position.clone();
 assert(driverEye.distanceTo(gridEye)<.001);
 beginCountdown();
 for(const digit of [3,2,1]){
   f2(.016);assert(window.lastCamera.position.distanceTo(driverEye)<.001);
   assert.equal(pl("countDigit").textContent,String(digit));
   assert(!pl("countDigit").hidden&&pl("launch").hidden);
   assert.equal(El.s,gridS);assert.equal(Fe,0);
   for(let j=0;j<50;j++)ym(.01);
   d2();assert.equal(pl("countDigit").textContent,String(digit));
   if(dt===0&&digit===2){
     const stamp=_e;tn();ym(.1);tn();assert.equal(_e,stamp);
   }
   for(let j=0;j<50;j++)ym(.01);
   d2();
 }
 f2(.016);assert(window.lastCamera.position.distanceTo(driverEye)<.001);
 assert(pl("countDigit").hidden);assert.equal(pl("call").textContent,"GO!");
 ym(.001);assert.equal(_l,"race");onkeyup({code:"Space"});
 let calls=0,last=0,hits=0;
 for(let i=0;i<(qi.riviera?85000:40000)&&_l!=="end";i++){
  let road=qi[Pe(Math.floor(El.s))],desired=road.turn*.39;
  let steer=road.turn*1.46*(El.v/24)**2+(desired-El.x)*5-El.dx*.35;
  N6.ArrowRight=steer>.3;N6.ArrowLeft=steer<-.3;
  if(!El.blockExit||El.blockExit<=Fe)last=0;
  ym(.012);
  if(!last&&El.blockExit>Fe){if(El.cleanUntil>Fe)calls++;else hits++;last=1}
  if(i%300===0){xm((i/300)%cameraCycle.length);Vm+=.14;f2(.016);d2()}
  assert(Number.isFinite(El.x+El.v+El.dx+El.s))
 }
 assert.equal(_l,"end");assert.equal(El.laps.length,3);
 previousGrid=finishOrder().map(r=>r.i).filter(Boolean).concat(0).join();
 const quickest=finishOrder().sort((a,b)=>Math.min(...a.laps)-Math.min(...b.laps))[0];
 expectedPoints+=101+Number(finishOrder().indexOf(quickest)<10);
 assert.equal(u6.reduce((a,b)=>a+b),expectedPoints);
 assert.equal(teamTable(finishOrder()).reduce((a,b)=>a+b.total,0),expectedPoints);
 assert.equal(new Set(podiumIds).size,3);
 assert(!pl("ceremony").hidden);
 assert(pl("podiumDetail").textContent.includes(id===30?"Constructors":"Race podium"));
 for(const width of [390,920]){
   innerWidth=width;innerHeight=width===390?844:400;Cm();f2(.016)
 }
 assert(!pl("watchReplay").hidden&&highlights.length<=3000);
 const scores=u6.join(),results=re.map(r=>r.done).join();
 pl("watchReplay").onclick();assert.equal(_l,"replay");f2(.016);
 pl("replayToggle").onclick();const stamp=reel.t;ym(.012);f2(.08);assert.equal(reel.t,stamp);
 pl("replayToggle").onclick();reel.t=reel.end-4;f2(.02);
 pl("finishPhoto").onclick();f2(.016);assert.equal(reel.t,El.done);
 assert(pl("replayTime").textContent.includes(clockText(El.done)));
 pl("replayToggle").onclick();f2(.016);assert(reel.t<reel.end);
 pl("leaveReplay").onclick();f2(.016);assert.equal(_l,"end");
 assert.equal(u6.join(),scores);assert.equal(re.map(r=>r.done).join(),results);
 pl("seriesBoard").onclick();assert(pl("panel").innerHTML.includes("Series standings"));
 pl("panel").children.findLast(b=>b.textContent==="Constructors").onclick();
 assert.equal(pl("panel").innerHTML.match(/class="raceRow/g).length,8);
 pl("panel").children.findLast(b=>b.textContent==="Race results").onclick();
 assert(pl("panel").hidden&&pl("timingTower").innerHTML.includes("Field fastest"));
 pl("compactResults").onclick();
 assert(!pl("ceremony").hidden);
 console.log(Je[id][0],El.done.toFixed(1),"seconds, place",ca,"exits",calls,"contacts",hits)
 pl("advance").onclick()
}
assert.equal(Qi,championshipOrder[0]);assert.equal(dt,0);assert(u6.every(score=>!score));It()
console.log("Championship points, podium, team continuity, standings and restart passed")
{
  an(true);dt=1;u6[1]=8;
  for(const r of re){r.done=100+r.i;r.laps=[32,33,34]}
  Fe=El.done;I2();assert.equal(u6[0],u6[1]);assert.equal(seriesOrder[0],0);
  const cover=pl("circuitWipe");let animation;
  cover.animate=()=>animation={cancel(){}};
  pl("returnMenu").onclick();assert.equal(_l,"end");assert(!cover.hidden);
  animation.onfinish();assert.equal(_l,"menu");
  animation.onfinish();assert(cover.hidden&&!wipe);delete cover.animate;
  an(false);
  for(const r of re){r.done=100+r.i;r.laps=[32,33,34]}
  Fe=El.done;I2();assert.equal(pl("advance").textContent,"Race again")
  assert(u6.every(score=>!score));pl("fullResults").onclick();
  assert(pl("panel").hidden&&pl("timingTower").innerHTML.includes("Race results"));
  console.log("Standings tie-break and single race passed")
}
{
  const w=innerWidth,h=innerHeight;
  innerWidth=1440;innerHeight=900;an(true);_l="race";Fe=41;
  for(const r of re){
    r.crossings=2;r.lines=[1+r.i*.05,35+r.i*.25];r.lastLine=r.lines[1];r.laps=[r.i===5?28:34+r.i];
    r.s=Gc+56-r.i;
  }
  timingTower();
  const bar=pl("timingTower");
  assert(bar.classList.contains("show"));
  assert.equal(bar.innerHTML.match(/--team:/g).length,16);
  assert(bar.innerHTML.includes("+0.250")&&bar.innerHTML.includes("purple")&&bar.innerHTML.includes("SABLE ◆"));
  innerWidth=390;innerHeight=844;Fe+=.2;timingTower();
  assert.equal(bar.innerHTML.match(/--team:/g).length,5);
  assert(bar.innerHTML.includes("YOU"));

  innerWidth=844;innerHeight=390;Cm();Fe+=.2;timingTower();
  const markers=[],arc=Bi.arc;
  Bi.arc=(x,y)=>markers.push([x,y]);
  m2();const shown=markers.splice(0);
  assert(shown.length&&shown.every(([x,y])=>x>6&&x<Ve*.23&&y>l$*.34+51&&y<l$-100));
  Vm+=5;timingTower();assert(!bar.classList.contains("show"));
  m2();assert.deepEqual(markers,shown);Bi.arc=arc;
  for(const r of re){r.done=100+r.i;r.laps=[36,37,r.i===12?31:35]}
  Fe=El.done;I2();
  assert.equal(u6.reduce((x,y)=>x+y),101);assert.equal(u6[12],0);
  assert.equal(teamTable(finishOrder())[0].total,43);
  innerWidth=w;innerHeight=h;Cm();It();
  console.log("Timing tower, compact view, team totals and fastest lap eligibility passed");
}

{
 const storage=localStorage,prefs=new Map();
 localStorage={getItem:k=>prefs.get(k)??null,setItem:(k,v)=>prefs.set(k,v),removeItem:k=>prefs.delete(k)};
 an(true);const original=nextModels(Ha,championshipOrder[1]).join(),appearance=paintKey();
 for(const r of re){r.done=100+r.i;r.laps=[32,34,33]}
 Fe=El.done;I2();const scores=u6.join();It();
 memorySeason=undefined;randomEntry();
 const save=readSeason();assert.equal(save.round,1);assert.equal(save.points.join(),scores);
 championshipMenu();pl("panel").children.findLast(b=>b.textContent==="Resume championship").onclick();
 assert.equal(dt,1);assert.equal(Qi,championshipOrder[1]);assert.equal(Ha.join(),original);
 assert.equal(paintKey(),appearance);assert.equal(El.slot,16);assert.equal(u6.join(),scores);
 It();an(false);It();assert.equal(readSeason().round,1);
 const backup=prefs.get(seasonKey);
 assert.equal(championshipOrder.slice(11,13).map(id=>Je[id][0]).join(),"Fuji Speedway,Laguna Seca");
 assert.equal(new Set(championshipOrder).size,30);
 assert.equal(championshipOrder.join(),menuPages.flat().join());
 for(let round=0;round<30;round++){
   const order=savedCalendar({round});
   assert.equal(order.length,30);assert.equal(new Set(order).size,30);
   assert.equal(order.slice(0,round).join(),schedule.slice(0,round).join());
 }
 const legacy={...save,round:12};delete legacy.circuit;delete legacy.order;
 restoreSeason(legacy);assert.equal(Je[Qi][0],"Fuji Speedway");It();
 assert.equal(resumeCircuit(readSeason()),15);
 restoreSeason({...legacy,round:11,qualifying:save.grid});
 assert.equal(Je[Qi][0],"Fuji Speedway");assert.equal(qualifiedGrid,null);
 for(const r of re){r.done=100+r.i;r.laps=[32,34,33]}
 Fe=El.done;I2();It();memorySeason=undefined;
 const nextRound=readSeason();assert.equal(nextRound.round,12);
 restoreSeason(nextRound);assert.equal(Je[Qi][0],"Laguna Seca");It();
 for(const [round,next] of [[4,4],[5,5],[6,5],[15,14]]){
   prefs.set(seasonKey,JSON.stringify({...save,calendar:16,round,qualifying:save.grid}));
   memorySeason=undefined;
   const updated=readSeason();
   assert.equal(updated.round,next);assert.equal(updated.calendar,30);
   assert.equal(updated.points.join(),scores);assert.equal(!!updated.qualifying,round!==5);
 }
 for(const [round,next] of [[8,7],[10,13],[11,14]]){
   const old={...save,round};delete old.calendar;
   prefs.set(seasonKey,JSON.stringify(old));memorySeason=undefined;
   assert.equal(readSeason().round,next);assert.equal(readSeason().points.join(),scores);
 }
 prefs.set(seasonKey,backup);memorySeason=undefined;
 an(true);_l="race";El.done=Fe=100;El.laps=[32,33,34];
 for(const r of re.slice(1)){r.crossings=3;r.laps=[32,33];r.lastLine=66;r.s=11+3*Gc-r.i*10;r.v=18}
 liveFinish();pl("returnMenu").onclick();
 for(let i=0;i<300&&_l==="finishing";i++)ym(.01);
 assert.equal(_l,"menu");assert.equal(readSeason().round,1);
 prefs.set(seasonKey,"{");memorySeason=undefined;assert.equal(readSeason(),null);
 prefs.set(seasonKey,backup);restoreSeason(readSeason());dt=schedule.length-1;
 for(const r of re){r.done=100+r.i;r.laps=[32,34,33]}
 Fe=El.done;I2();It();assert(!prefs.has(seasonKey));
 console.log("Championship reload, restoration, corrupt data and completion passed");
 const entries=new Set(),colours=new Set();
 for(let n=0;n<50;n++){randomEntry();entries.add(le);colours.add(Uc);assert(de[le]&&garagePaint[Uc])}
 assert(entries.size>5&&colours.size>5);
 const items=Ne;Ym=true;
 for(const id of schedule){
   Qi=id;beginTrial();assert.equal(re.length,1);assert(!Ne);assert.equal(El.slot,1);
   beginCountdown();for(let j=0;j<301;j++)ym(.01);
   for(let i=0;i<(qi.riviera?35000:20000)&&_l==="race";i++){
     const road=qi[Pe(Math.floor(El.s))],desired=road.turn*.39,steer=road.turn*1.46*(El.v/24)**2+(desired-El.x)*5-El.dx*.35;
     N6.ArrowRight=steer>.3;N6.ArrowLeft=steer<-.3;
     ym(.012);if(i%360===0){f2(.016);d2()}
   }
   assert.equal(_l,"trialResult");assert.equal(El.laps.length,1);
   leaderboard(true);assert(pl("panel").innerHTML.includes("Personal bests on this device"));
   pl("panel").children.findLast(b=>b.textContent==="Back").onclick();assert(pl("panel").innerHTML.includes("Personal best"));
   trialCache.clear();beginTrial();assert(trial.best);assert.equal(trial.best.frames.at(-1)[1],(11+Gc)*1000);
   const ghost=ghostPose(trial.best.frames,2000);assert(ghost.s>9&&Number.isFinite(ghost.x));
   beginCountdown();_l="race";Fe=2;f2(.016);It();assert.equal(re.length,16);assert.equal(Ne,items);
 }
 console.log("Random launches, solo trials and ghost reload on all 30 circuits passed");
 localStorage=storage;
}
{
 const originals={storage:localStorage,auto:Ym,items:Ne,season:memorySeason};
 const prefs=new Map();
 localStorage={getItem:k=>prefs.get(k)??null,setItem:(k,v)=>prefs.set(k,v),removeItem:k=>prefs.delete(k)};
 Ne=true;Ym=true;an(true);
 assert.equal(El.slot,16);assert(!pl("qualify").hidden);
 const lineup=Ha.join();
 pl("qualify").onclick();
 assert(trial.qualifying&&!Ne&&Oe&&re.length===1&&pl("qualify").hidden);
 assert(trial.times.slice(1).every(t=>t>20&&t<80));
 assert.equal(trial.pole,Math.min(...trial.times.slice(1)));
 const oldBest=circuitBook(Qi).lap;
 beginCountdown();for(let j=0;j<301;j++)ym(.01);
 for(let i=0;i<15000&&_l==="race";i++){
   const road=qi[Pe(Math.floor(El.s))],steer=road.turn*1.46*(El.v/24)**2+(road.turn*.39-El.x)*5-El.dx*.35;
   N6.ArrowRight=steer>.3;N6.ArrowLeft=steer<-.3;
   ym(.012);if(i%300===0){f2(.016);d2()}
 }
 assert.equal(_l,"trialResult");assert.equal(El.laps.length,1);
 assert.equal(circuitBook(Qi).lap,oldBest);
 const place=1+trial.times.filter(t=>t<Fe).length;
 assert.equal(pl("panel").innerHTML.match(/raceRow/g).length,16);
 pl("panel").children.findLast(b=>b.textContent==="Race from P"+place).onclick();
 assert(!trial&&Ne&&Oe&&gridWaiting&&pl("qualify").hidden);
 assert.equal(re.length,16);assert.equal(El.slot,place);assert.equal(Ha.join(),lineup);
 assert.equal(new Set(re.map(r=>r.slot)).size,16);
 assert.equal(u6.reduce((a,b)=>a+b),0);
 const grid=re.map(r=>r.slot).join();
 It();memorySeason=undefined;restoreSeason(readSeason());
 assert.equal(re.map(r=>r.slot).join(),grid);
 for(const r of re){r.done=100+r.i;r.laps=[32,34,33]}
 Fe=El.done;I2();pl("advance").onclick();assert.equal(El.slot,16);assert(!qualifiedGrid);
 It();Qi=8;an(false);assert.equal(El.slot,16);
 pl("qualify").onclick();_l="race";El.done=Fe=trial.pole-.1;finishTrial();
 pl("panel").children.findLast(b=>b.textContent==="Race from P1").onclick();
 assert.equal(El.slot,1);assert.equal(re.length,16);
 console.log("Optional single and championship qualifying, full lap, pole, save and next grid passed");
 _l="race";gridWaiting=false;
 Ne=false;
 const car=shield=>({v:21,x:.9,dx:2,shield,energy:100});
 const hit=car(0),protectedCar=car(3);
 barrierContact(hit,true);barrierContact(protectedCar,true);
 assert(Math.abs(100-protectedCar.energy-(100-hit.energy)*.25)<1e-6);
 assert.equal(hit.v,protectedCar.v);
 const front={s:22,v:18,x:0,dx:0},right={s:20,x:.38,dx:0,v:23},left={...right,x:-.38};
 const racer={s:20,v:22,x:0,nearby:[front,right]};
 assert(passingLine(racer,front,{width:1},.35,1)<0);
 racer.nearby.push(left);assert.equal(passingLine(racer,front,{width:1},.35,1),null);
 const guardCar=re[4],chaser=re[7];
 Object.assign(guardCar,{s:25,nearby:[chaser],x:0,v:19});
 Object.assign(chaser,{s:21,x:.29,v:21});
 const straight=qi.findIndex((t,k)=>k>18&&!t.lane&&Math.abs(t.turn)<.2&&Math.abs(qi[Pe(k+4)].turn)<.2&&Math.abs(qi[Pe(k+7)].turn)<.2&&
    !qi[Pe(k+14)].lane&&qi.slice(k,k+36).every(o=>o.pad===null&&!o.pickup));
 assert(straight>0);
 raceRival(guardCar,qi[straight],straight,.01);assert(guardCar.guardUntil>25);
 const line=guardCar.guardLine;chaser.x=-.4;raceRival(guardCar,qi[straight],straight,.01);
 assert.equal(guardCar.guardLine,line);
 chaser.s=24;raceRival(guardCar,qi[straight],straight,.01);assert.equal(guardCar.guardUntil,0);
 console.log("Shield damage and AI space checks passed");
 const roadMesh={material:{}},shadow=shadowField([roadMesh],8);
 const shader={uniforms:{},vertexShader:"#include <begin_vertex>",fragmentShader:"#include <color_fragment>"};
 roadMesh.material.onBeforeCompile(shader);
 assert(shader.vertexShader.includes("veLight=")&&shader.fragmentShader.includes("veLight"));
 const quality=wm;wm=3;shadow(new hi(),1,0,false);assert(shader.uniforms.veShade.value>0);
 shadow(new hi(),1,0,true);assert.equal(shader.uniforms.veShade.value,0);
 const scene=new it,craft=Qr(le,"#88ccff",1),fx=damageFX(scene,[craft]);
 El.v=20;El.x=Cc;El.dx=1;barrierContact(El,false);fx([El],Fe+.12,true);
 const streak=scene.getObjectByName("Impact streaks");
 assert(streak.visible&&streak.geometry.drawRange.count===144);
 assert(streak.geometry.attributes.position.array.every(Number.isFinite));
 fx([El],Fe+1,true);assert(!streak.visible);Mm(scene);wm=quality;
 console.log("Moving shade, tunnel exclusion and impact trail geometry passed");
 It();localStorage=originals.storage;Ym=originals.auto;Ne=originals.items;memorySeason=originals.season;
}
}

// Run independently so track changes do not alter seeded championship outcomes.
function exerciseMenu(){
  const action=name=>pl("panel").children.findLast(b=>b.textContent===name).onclick();
  pl("setup").onclick();action("Controls");
  assert(pl("panel").innerHTML.includes("pedalMode"));
  const done=title=>{
    assert(pl("panel").innerHTML.includes('<h2>'+title+'</h2><button type="button" id="setupDone">Done</button>'));
    pl("setupDone").onclick();
  };
  action("Pilot guide");done("Pilot controls");
  done("Pilot controls");assert(pl("panel").innerHTML.includes("setupDone"));
  action("Driver settings");action("Controls");
  assert(pl("panel").innerHTML.includes("pedalMode"));
  done("Pilot controls");assert(pl("panel").innerHTML.includes("Standard gamepad"));
  done("Driver settings");done("Race setup");
  const toggle=pl("showRecords"),board=pl("menuRecords"),initial=Qi;
  toggle.onclick();assert(!board.hidden&&board["aria-label"]===Je[initial][0]+" records");
  assert(!/recordCircuit|This device|This tab|Close records/.test(board.innerHTML));
  assert(recordTables(initial).includes("recordCircuit"));
  assert.equal(toggle["aria-expanded"],"true");
  pl("menu-raceTab").onclick();
  const alternate=trackButtons.find(b=>+b.dataset.n!==initial);
  alternate.onclick();assert(!d$&&Qi===+alternate.dataset.n);
  assert.equal(board["aria-label"],Je[Qi][0]+" records");
  assert.equal(pl("menu-recordRanks").innerHTML,recordRanks(Qi,"race","menu-"));
  assert.equal(pl("menu-raceTab")["aria-selected"],"true");
  trackButtons.find(b=>+b.dataset.n===initial).onclick();
  toggle.onclick();assert(board.hidden&&toggle["aria-expanded"]==="false");
  toggle.onclick();onkeydown({code:"Escape",target:{tagName:"DIV"},preventDefault(){}});
  assert(board.hidden&&_l==="menu");
  toggle.onclick();
  for(const inside of ["#menuRecords","#tracks button","#showRecords","#musicShelf","#musicPicker"])
    outsideMenuRecords({type:"click",target:{closest:selectors=>selectors.split(",").includes(inside)}});
  assert(!board.hidden);
  let stopped=0,prevented=false;
  const outside={target:pl("single"),stopPropagation(){stopped++},preventDefault(){prevented=true}};
  outsideMenuRecords({...outside,type:"pointerdown"});assert(!board.hidden);
  outsideMenuRecords({...outside,type:"click"});
  assert(board.hidden&&_l==="menu"&&stopped===2&&prevented&&toggle["aria-expanded"]==="false");
  toggle.onclick();pl("setup").onclick();assert(board.hidden);pl("setupDone").onclick();
  console.log("Records toggle, live circuit switch, race tab and both settings routes passed");
  assert.equal(pl("tracks").children.length,16);
  assert(!schedule.includes(4));
  assert.equal(trackButtons.map(b=>+b.dataset.n).join(),"7,3,0,5,31,8,6,10,11,12,13,15,14,2,9");
  for(const [id,name] of [[8,"Plymouth"],[15,"Fuji"],[31,"Falmouth"]]){
    const button=trackButtons.find(b=>+b.dataset.n===id);
    assert(button.innerHTML.includes("<b>"+name+"</b>"),name);
    assert(Je[id][0].startsWith(name+" "));
  }
  const selected=Qi;
  assert(pageButton.innerHTML.includes("MORE"));pageButton.onclick();
  assert.equal(trackButtons.map(b=>+b.dataset.n).join(),schedule.slice(15).join());
  assert(pageButton.innerHTML.includes("BACK"));pageButton.onclick();assert.equal(Qi,selected);
  const map=pl("mapPanel"),plot=pl("menuPlot");
  finishLoad();pl("panel").hidden=true;
  f2(.016);
  const ship=window.testShip,jet=ship.jets[0],start=El.s,energy=El.energy;
  const press=(x,y)=>pl("screen").onpointerdown({clientX:x,clientY:y,button:0,isPrimary:true,pointerId:77});
  press(2,2);f2(.016);assert(jet.plume.visible);const idleLength=jet.plume.scale.z;
  const camera=window.lastCamera;
  camera.updateMatrixWorld();
  const point=ship.body.localToWorld(new bc(0,.4,0)).project(camera);
  const tap=()=>press((1+point.x)*innerWidth/2,(1-point.y)*innerHeight/2);
  tap();f2(.016);assert(ship.jets.every(j=>j.plume.visible&&j.orb.visible));
  Vm+=3;f2(.016);assert(jet.plume.scale.z>idleLength*2);
  releaseJets({pointerId:78});assert.equal(jetPointer,77);
  releaseJets({pointerId:77});assert.equal(jetPointer,null);
  Vm+=.7;f2(.016);assert(jet.plume.visible&&jet.plume.scale.z<idleLength*1.5);
  assert.equal(El.s,start);assert.equal(El.energy,energy);assert.equal(_l,"menu");
  console.log("Menu vehicle hit, miss, hold, release and exhaust decay passed");
  const oldRatio=devicePixelRatio;
  devicePixelRatio=3;
  assert.equal(mapResolution(315,100).join(","),"945,300");
  assert(mapResolution(2000,1000).reduce((w,h)=>w*h)<1502000);
  devicePixelRatio=oldRatio;
  plot.clientWidth=315;plot.clientHeight=100;
  let n=0;
  for(const page of [0,1]){
  if(page)pageButton.onclick();
  for(const button of trackButtons){
   button.onclick();assert(d$);assert.equal(Qi,+button.dataset.n);
   assert(pl("menu").classList.contains("previewing"));
   assert(pl("raceCaption").textContent.endsWith(Je[Qi][0]));
   f2(.016);
   assert(window.lastPlot.isOrthographicCamera&&window.lastCamera.isPerspectiveCamera);
   assert.equal(plot.width,630);assert.equal(plot.height,200);
   const ev={pointerId:1,isPrimary:true,button:0,clientX:50,clientY:15,detail:1};
   map.onpointerdown(ev);map.onpointermove({...ev,clientX:90});map.onlostpointercapture(ev);map.onclick(ev);
   assert(d$&&bm>0);
   if(n===0){
     const second={...ev,pointerId:2,clientX:100,isPrimary:false};
     map.onpointerdown(ev);map.onpointerdown(second);
     map.onpointermove({...second,clientX:200});assert.equal(mapZoom,3);
     f2(.016);
     const cam=window.lastPlot;cam.updateMatrixWorld();
     const marker=window.leadMarker.position.clone().project(cam);
     assert(Math.hypot(marker.x,marker.y)<1e-5,"Pinch follows the lead marker");
     assert(Number.isFinite(cam.left)&&mapTouches.size===2);
     map.onpointerup(second);map.onpointermove({...ev,clientX:66});
     map.onpointerup(ev);map.onclick(ev);assert(d$&&mapTouches.size===0);
   }
   if(n++%2)button.onclick();else{map.onpointerdown(ev);map.onlostpointercapture(ev);map.onclick(ev)}
   assert(!d$&&!pl("menu").classList.contains("previewing"));
  }}
  pl("garage").onclick();
  assert.equal(_l,"garage");assert(pl("setupLogo").classList.contains("homeLogo"));
  pl("setupLogo").onclick();assert.equal(_l,"menu");
  pl("setupLogo").onclick();
  assert.match(pl("panel").innerHTML,/Race setup<\/h2><button[^>]*id="setupDone">Done<\/button>/);
  assert(pl("setupLogo").classList.contains("doneLogo"));
  pl("setupLogo").onclick();assert(pl("panel").hidden&&!pl("menu").inert);
  assert(!pl("setupLogo").classList.contains("doneLogo"));
  pl("setupLogo").onclick();
  let closed=false;window.close=()=>{closed=true};
  pl("setupQuit").onclick();assert(closed&&pl("panel").innerHTML.includes("Close this"));
  pl("setupLogo").onclick();pl("setupDone").onclick();
  assert(pl("panel").hidden&&!pl("menu").inert);
  for(const key of ["trial","setup"]){
    pl(key).onclick();
    assert(pl("menu").inert&&!pl("panel").hidden);
    if(key==="setup"){
      const markup=pl("panel").innerHTML;
      assert.equal(markup.split("<select ").length-1,20+Object.keys(presentationLabels).length);
      for(const name of Object.values(presentationLabels))assert(markup.includes('aria-label="'+name+'"'));
      assert(markup.includes('aria-label="Music tempo"><option >Original</option><option selected>Dynamic</option>'));
      assert(markup.includes('aria-label="EVO"')&&markup.includes("Speed only"));
      assert(markup.includes('aria-label="Camera follows"><option >Track</option><option selected>Vehicle</option>'));
      assert(markup.includes('aria-label="Time of day"')&&markup.includes('aria-label="Weather"'));
      assert(markup.includes('aria-label="Countdown voice"><option >Off</option><option selected>On</option>'));
      assert(markup.includes('aria-label="AI voice"'));
      assert(markup.includes('aria-label="Onboard AI"><option selected>Off</option><option >On</option>'));
      assert(markup.includes('aria-label="Announcer"><option selected>Off</option>'));
      assert(markup.indexOf("</select>")<markup.indexOf("<details>"));
      assert(markup.includes("OpenStreetMap contributors"));
    }
    onkeydown({code:"Escape",target:{tagName:"DIV"},preventDefault(){}});
    assert(!pl("menu").inert&&pl("panel").hidden&&_l==="menu");
  }
  console.log("Time trial, setup and controls isolate the menu and close on Escape");
  console.log(n,"selections, preview draws, drag gestures and both dismissal methods passed");
  assert.equal(n,30);
  an(false);_l="race";tn();
  assert(!pl("pause").inert&&pl("pause").title==="Resume");
  pl("pause").onclick();assert.equal(_l,"race");assert.equal(pl("pause").title,"Pause");
  pl("pause").onclick();assert.equal(_l,"pause");
  const panel=pl("panel"),original=panel.querySelectorAll,racer=El,distance=El.s;
  const selectors={};
  panel.querySelectorAll=key=>key==="select"?Array.from(panel.innerHTML.matchAll(/<select aria-label="([^"]+)"/g),m=>selectors[m[1]]={}):[];
  panel.children.findLast(b=>b.textContent==="Race setup").onclick();
  assert.equal(_l,"pause");assert(pl("pause").inert);
  for(const key of ["Class","Pickups","EVO","Weather","Time of day","Soundtrack"])assert(!selectors[key]);
  const tempo=selectors["Music tempo"];
  assert(tempo&&dynamicTempo);
  tempo.selectedIndex=0;tempo.onchange();assert(!dynamicTempo);
  tempo.selectedIndex=1;tempo.onchange();assert(dynamicTempo);
  const focus=selectors["Depth of field"];
  assert(focus&&!depthOfField);
  focus.selectedIndex=1;focus.onchange();assert(depthOfField);
  focus.selectedIndex=0;focus.onchange();assert(!depthOfField);
  const nextView=(en+1)%Oc.length;
  selectors.Camera.selectedIndex=nextView;selectors.Camera.onchange();
  selectors["Camera follows"].selectedIndex=0;selectors["Camera follows"].onchange();
  assert(!vehicleCamera);
  selectors["Camera follows"].selectedIndex=1;selectors["Camera follows"].onchange();
  assert(vehicleCamera&&en===nextView&&!pauseDrawn);
  panel.querySelectorAll=original;
  pl("setupDone").onclick();assert.equal(panel["aria-label"],"Paused");
  assert.equal(_l,"pause");tn();assert.equal(_l,"race");
  assert(El===racer&&El.s===distance&&vehicleCamera&&en===nextView);
  console.log("Paused setup updates both camera options and preserves race progress");
}

function exerciseAreas(){
  for(const id of [8,31]){
    const track=yc(id),scene=new it();
    const sky=or(scene,id,track,true);
    const gates=track.filter((t,k)=>t.areaGate?.index===k);
    assert.equal(gates.length,id===8?6:8);
    assert.equal(gates.map(t=>t.sector).join(),areaNames[id].join());
    const boards=scene.children.filter(o=>o.name.startsWith("Area bridge · "));
    assert.equal(boards.length,gates.length);
    const emitter={group:new oe,exhaust:new ol(0x66eeff)},surface={material:new za()};
    const lamps=roadLamps([surface],[emitter],id,track);
    const shader={uniforms:{},vertexShader:"#include <begin_vertex>",fragmentShader:"#include <opaque_fragment>"};
    surface.material.onBeforeCompile(shader);
    assert(shader.fragmentShader.includes("abs(across)*gatePower"));
    for(const t of gates){
      const {index,entry,name,span}=t.areaGate;
      const root=scene.getObjectByName("Area bridge · "+name),panel=root.getObjectByName("Area scoreboard");
      assert(!t.portal&&!t.tunnel&&!t.lane&&t.sector===name);
      assert(root.position.equals(t.pos));
      assert(new hi(0,0,1).applyQuaternion(root.quaternion).dot(t.f)<-.98);
      assert(panel.position.y-panel.geometry.parameters.height/2>=12);
      assert(track[entry].sector===name&&track[entry-1].sector!==name);
      const approach=track[index-Math.ceil(115/(track.worldStep||track.step))];
      assert(t.pos.clone().sub(approach.pos).normalize().dot(approach.f)>.88);
      emitter.group.position.copy(t.pos);
      lamps({power:1},t,0,true,false);
      assert(shader.uniforms.gateOrigin.value.equals(t.pos));
      assert(Math.abs(shader.uniforms.gatePower.value*span-1)<1e-6);
      const led={uniforms:{},fragmentShader:"#include <map_fragment>"};
      panel.material.onBeforeCompile(led);
      assert(led.fragmentShader.includes("areaPhase"));
      const car={i:0,s:index,x:0,v:18};
      const frame=time=>sky.userData.eventFX(time,approach.pos,car,"race",new te(),[car]);
      frame(.5);const phase=led.uniforms.areaPhase.value;frame(1);
      assert(root.visible&&phase!==led.uniforms.areaPhase.value);
    }
    console.log(id,gates.map(t=>t.sector).join(", "));Mm(scene);
  }
  assert.equal(areaSites(yc(0),0).length,0);
  const frames=[],renderer={domElement:{width:1280,height:720},setRenderTarget(){},render(scene){frames.push(scene)}};
  const fx=radiancePass(renderer),camera=new te(65,1,.18,4200),ship=Qr(0,garagePaint[0],1);
  const scene=new it(),world={direction:new hi(0,1,0),wet:0,sunlight:1};
  const draw=menu=>{
    frames.length=0;
    fx.draw(scene,camera,ship,{power:1,v:25},1,0,1,menu,world);
    return frames.at(-1).children[0]?.material?.uniforms?.raceBlur?.value;
  };
  const store=localStorage,prefs=new Map();
  localStorage={getItem:k=>prefs.get(k)??null,setItem:(k,v)=>prefs.set(k,v)};
  assert(!depthOfField&&!prefersDepthOfField());
  setPresentation("depthOfField",true);assert(prefersDepthOfField());
  setPresentation("depthOfField",false);assert(!prefersDepthOfField());
  localStorage=store;
  for(wm=1;wm<=4;wm++){
    effectsBudget=0;depthOfField=false;draw(false);assert.equal(frames.length,wm<3?1:3);
    depthOfField=true;assert(draw(false)>0);assert.equal(frames.length,wm<3?2:3);
    assert(!draw(true));effectsBudget=2;assert(!draw(false));assert.equal(frames.length,1);
  }
  // Switch cameras mid-boost, including a paused finish photo, then return to live racing.
  wm=4;effectsBudget=0;
  const border=(replay,boost=1,mode=replay?"replay":"race")=>{
    fx.draw(scene,camera,ship,{power:1,v:35,lean:.4},1,boost,3,false,world,showBoostBorder(mode,replay));
    const {velocity,vapour}=frames.at(-1).children[0].material.uniforms;
    assert(velocity.value>0);
    return vapour.value;
  };
  const live=border();
  assert(live>0);
  apex.boostLines=0;
  assert.equal(border(),0);
  assert.equal(border({view:0}),0);
  apex.boostLines=1;
  assert.equal(border(),live);
  assert.equal(border(null,1,"demo"),0);
  assert.equal(border(null,0,"demo"),0);
  assert.equal(border(),live);
  replayViews.forEach(({name},view)=>{
    assert.equal(border({view}),name==="Chase"?live:0,name);
    if(name!=="Chase")assert.equal(border({view},0),0,name);
  });
  assert.equal(border({view:0,photoView:true}),0);
  assert.equal(border({view:0}),live);
  assert.equal(border(),live);
  fx.release();Mm(ship.group);
  console.log("Area signs, approaches, pools of light and depth of field at all tiers passed");
}

function exerciseEvents(){
 {
   const quality=wm,budget=effectsBudget,scene=new it();
   const ships=[Qr(4,garagePaint[0],1),Qr(5,garagePaint[1],2)];
   const render=raceLighting(scene,ships,0xffffff);
   const wake=scene.getObjectByName("Turbo wakes"),{position,color}=wake.geometry.attributes;
   const cars=ships.map((_,i)=>({i,driving:true,power:.5,v:20,jet:0}));
   const stride=color.count/4;
   const frame=(j,boost,view=3)=>{
     ships.forEach((ship,i)=>ship.group.position.set(j*j*.015,0,-3*j-100*i));
     render(j/60,cars,boost,view,false);
   };
   for(wm=1;wm<=4;wm++){
     effectsBudget=wm===1?2:0;
     cars[0].draftTarget=cars[1];cars[0].draftTime=.8;
     cars[1].jet=0;frame(0,0);assert(!wake.visible);
     cars[1].jet=1;ships[1].body.visible=false;
     for(let j=1;j<=8;j++)frame(j,0);
     assert(wake.visible&&color.getW(0)===0&&color.getW(2*stride+4)>0);
     ships[1].body.visible=true;
     for(let j=9;j<=18;j++)frame(j,1);
     for(let i=0;i<color.count;i+=stride){
       assert(color.getW(i)>color.getW(i+4)&&color.getW(i+4)>0);
       assert(position.getX(i)>position.getX(i+4));
       assert(Math.abs(position.getZ(i)-position.getZ(i+stride-2))<=17.01);
     }
     cars[1].jet=0;frame(19,1,1);
     assert(color.getW(0)>0&&color.getW(2*stride)===0);
     assert(Math.abs(position.getZ(0)-position.getZ(stride-2))<=10.01);
     frame(20,0);assert(!wake.visible);
     frame(21,1);assert.equal(position.getZ(0),position.getZ(stride-4));
   }
   const centre=i=>new hi().fromBufferAttribute(position,i).lerp(new hi().fromBufferAttribute(position,i+2),.5);
   // One long frame through a banked turn must still produce a curved jet.
   for(const roll of [0,.38,-.38]){
     render(0,cars,0,3,false);
     for(const ship of ships){
       ship.group.scale.setScalar(.78);ship.group.rotation.set(0,.65,roll);
       ship.body.position.y=1.4;ship.body.rotation.set(.04,.08,.05);
       ship.group.position.set(5,0,15);
     }
     cars[1].jet=1;render(.01,cars,1,3,false);
     for(const ship of ships){
       ship.group.position.set(0,0,0);ship.group.rotation.set(0,0,roll);
     }
     render(.06,cars,1,3,false);
     for(const [n,ship] of ships.entries())for(const [j,jet] of ship.jets.entries()){
       const start=(2*n+j)*stride;
       const origin=jet.plume.getWorldPosition(new hi());
       assert(centre(start).distanceTo(origin)<.0001);
       const axis=new hi(0,0,1).transformDirection(jet.plume.matrixWorld);
       assert(centre(start+4).sub(origin).normalize().dot(axis)>.98);
       const mid=centre(start+32),last=centre(start+stride-4);
       assert(mid.distanceTo(origin.clone().lerp(last,8/15))>.5);
       assert(last.distanceTo(origin)<17.01);
     }
   }
   for(const ship of ships)Mm(ship.group);
   Mm(scene);wm=quality;effectsBudget=budget;
   console.log("Boost-only player and rival trails, length caps and restart passed");
 }
 for(const road of [true,false]){
   const texture=solaraSand(road),data=texture.image.getContext("2d").lastImage.data;
   assert.equal(texture.image.width,512);
   let low=255,high=0;
   for(let k=1;k<data.length;k+=4){
     low=Math.min(low,data[k]);high=Math.max(high,data[k]);
     assert.equal(data[k+2],255);
   }
   assert(high-low>60);
   texture.dispose();
 }
 const studio=showroom(6,garagePaint[0]);
 for(const yaw of [0,1.3,3.7]){
   const poses=[],renderer={render(scene,cam){poses.push(cam.position.clone())}};
   previewBoostEnd=-1;studio.draw(renderer,844,390,1,yaw);
   previewBoostEnd=3;studio.draw(renderer,844,390,2,yaw);
   studio.draw(renderer,844,390,4,yaw);
   assert(poses.every(p=>p.equals(poses[0])),"Boost preserves garage orbit");
 }
 previewBoostEnd=-1;Mm(studio.scene);
 const store=new Map();
 localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
 assert.equal(circuitWeather(3,0).sand,0);
 assert.equal(circuitWeather(3,39).sand,1);
 assert.equal(circuitWeather(3,81).sand,0);
 assert(circuitWeather(15,40).rain>.8&&circuitWeather(1,54).mist>.5);
 const daily=dailyDraw("2026-12-15"),home=Qi,model=le;
 assert.equal(daily.id,dailyDraw(daily.day).id);
 assert.notEqual(daily.id,dailyDraw("2026-12-16").id);
 startDaily(daily);assert.equal(Qi,daily.id);assert.equal(le,daily.model);
 assert(!trial.best&&!Ne&&re.length===1);
 beginCountdown();Ym=true;ft=true;
 for(let f=0;f<30000&&_l!=="trialResult";f++){
   ym(.012);
   if(f%12===0)d2();
 }
 assert.equal(_l,"trialResult");assert.equal(El.splits.index,2);
 assert(store.has("vecr.daily.1"));assert(!store.has(timeKey(Qi)+".trial1"));
 beginTrial();assert(trial.best);assert(ghostSplit(trial.best.frames,11+Gc/3)>0);
 It();assert.equal(Qi,home);assert.equal(le,model);
 assert(!readRun(daily.id));
 beginKnockout();assert(pl("qualify").hidden);
 _l="race";El.s=500;
 for(let n=0;n<15;n++){
   Fe=20+n*8;knockoutTick();assert.equal(knockout.left,15-n);
 }
 assert.equal(ca,1);assert.equal(_l,"trialResult");
 beginKnockout();_l="race";Fe=20;knockoutTick();
 assert.equal(ca,16);assert.equal(_l,"trialResult");It();
 assert(!knockout);
 const scene=new it(),ship=Qr(le,"#fa7540",1);
 assert(!scene.getObjectByName("Slipstream"));
 const damage=damageFX(scene,[ship]);
 El.damage=.86;El.strikeSide=1;damage([El],.2,true);
 assert(!scene.getObjectByName("Hull discharge"));
 assert(scene.getObjectByName("Engine smoke").visible);
 El.damage=0;damage([El],.2,true);
 const frame=(t,s)=>({t,cars:[{s,x:.2},{s:15}]});
 assert.equal(replayPass([frame(1,14),frame(2,16)],5).t,2);
 Oe=true;rivalId=4;duels[4]=12;
 assert.equal(duelStrength(4),1);assert.equal(duelStrength(3),0);
 Oe=false;ft=false;setPresentation("assistant",true);pl("setup").onclick();pl("testVoice").onclick();
 assert.equal(spoken.text,"Boost.");assert.equal(spoken.volume,.68);
 const nodes=[],audio={currentTime:0,destination:{},
   createGain:()=>({gain:{setTargetAtTime(){}},connect(){}}),
   createBuffer(c,n,rate){const samples=new Float32Array(n);return {duration:n/rate,getChannelData:()=>samples}},
   createBufferSource(){const source={connect(){},start(t){this.t=t},stop(){this.stopped=true}};nodes.push(source);return source}
 };
 cabinResponse(spoken,spoken.text,audio);spoken.onstart();
 assert.equal(nodes.length,1);assert.equal(nodes[0].t,0);
 for(const word of Object.keys(cabinWords)){
   const samples=reflectedWord(audio,word).getChannelData(0);
   assert(samples.slice(0,768).every(v=>v===0));
   assert(samples.some(v=>v>.001)&&samples.every(v=>Math.abs(v)<.06));
 }
 audio.currentTime=.22;spoken.onboundary({name:"word",charIndex:0});
 assert.equal(nodes.length,1);
 It();assert(!spoken&&!cabinStop&&nodes.every(s=>s.stopped));
 circuitBooks.clear();
 store.set(timeKey(Qi),JSON.stringify({lap:40,race:126,raceTag:"AB12",lapTag:"<i/>"}));
 const entry=pl("recordEntry"),tag=pl("recordName"),submit=()=>entry.onsubmit({preventDefault(){}});
 podiumRecord();assert(entry.hidden);assert(pl("recordCaption").textContent.includes("AB12"));
 assert(!circuitBook(Qi).lapTag);
 assert(!logTime("race",126));assert.equal(circuitBook(Qi).raceTag,"AB12");
 assert(logTime("race",120));assert(logTime("lap",37));
 podiumRecord();
 assert(pl("bestBanner").textContent.includes("−6.000s")&&pl("bestBanner").textContent.includes("−3.000s"));
 apex.celebrateBest=0;podiumRecord();assert(pl("bestBanner").hidden&&!entry.hidden);
 apex.celebrateBest=1;
 podiumRecord();assert(!entry.hidden&&!pl("recordSave").disabled);
 tag.value="a!2";tag.oninput();submit();assert(!entry.hidden&&!circuitBook(Qi).raceTag);
 podiumRecord();assert.equal(tag.value,"A2");
 tag.value="maYa5";tag.oninput();submit();
 assert(entry.hidden&&pl("recordCaption").textContent.includes("MAYA · 02:00.000"));
 circuitBooks.clear();
 assert.equal(circuitBook(Qi).lapTag,"MAYA");assert.equal(circuitBook(Qi).raceTag,"MAYA");
 Wm();assert(logTime("lap",34));podiumRecord();assert(!entry.hidden);
 tag.value="0042";tag.oninput();submit();
 circuitBooks.clear();assert.equal(circuitBook(Qi).lapTag,"0042");assert.equal(circuitBook(Qi).raceTag,"MAYA");
 assert(pl("records").innerHTML.includes('Best lap: <strong class="holder">0042</strong>'));
 assert(pl("records").innerHTML.includes('Best race: <strong class="holder">MAYA</strong>'));
 const today=new Date();
 const day=[today.getFullYear(),today.getMonth()+1,today.getDate()].map(n=>String(n).padStart(2,"0")).join("-");
 assert.equal(circuitBook(Qi).top.lap[0].date,day);
 assert.equal(circuitBook(Qi).top.lap[1].date,day);
 assert.equal(circuitBook(Qi).top.lap[2].date,undefined);
 assert.equal(circuitBook(Qi).top.race[0].date,day);
 assert.equal((recordRanks(Qi,"lap").match(/class="stamp" datetime=/g)||[]).length,2);
 const colours=recordTables(Qi).match(/--fourth:(#[a-f0-9]+);--fifth:(#[a-f0-9]+)/);
 assert(colours&&colours[1]!==colours[2]);
 assert.equal((recordTables(Qi).match(/role="tab"/g)||[]).length,2);
 assert.equal((recordRanks(Qi,"lap").match(/<li /g)||[]).length,5);
 assert.equal((recordRanks(Qi,"race").match(/class="vacant"/g)||[]).length,3);
 assert(recordRanks(Qi,"lap").includes('<strong><span class="arcadeLabel">0042</span>'));
 for(const type of ["lap","race"]){
   const board=recordRanks(Qi,type,"menu-");
   assert(!board.includes("<small>"));
   assert.deepEqual(Array.from(board.matchAll(/(\d+)<\/b><strong>/g),m=>m[1]),["1","2","3","4","5"]);
   assert(board.includes('fill="url(#menu-tag-0-shine)"'));
   assert(board.includes('fill="url(#menu-clock-0-shine)"'));
 }
 assert(!arcadeFace("MAYA","tag-0").includes("skew"));
 assert(arcadeFace("MAYA","tag-0").includes('class="arcadeLip"'));
 assert(arcadeFace("00:10.888","clock-0").includes('preserveAspectRatio="none"'));
 assert(!arcadeFace("ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789:.", "all").includes("undefined"));
 assert(recordRanks(Qi,"lap").includes('class="arcadeSide"'));
 assert(recordRanks(Qi,"lap").includes('class="arcadeLabel">MAYA</span>'));
 assert(recordRanks(Qi,"lap").includes('datetime="PT40.000S"'));
 bindRecordTabs(Qi);pl("raceTab").onclick();
 assert.equal(pl("recordRanks").innerHTML,recordRanks(Qi,"race"));
 pl("raceTab").onkeydown({key:"ArrowLeft",preventDefault(){},stopPropagation(){}});
 assert.equal(pl("recordRanks").innerHTML,recordRanks(Qi,"lap"));
 assert.deepEqual(circuitBook(Qi).top.race.map(row=>row.tag),["MAYA","AB12"]);
 Wm();
 for(const t of [124,121,123,122,128,122])assert(!logTime("race",t));
 podiumRecord();assert(!entry.hidden);
 tag.value="TOP5";tag.oninput();submit();circuitBooks.clear();
 const top=circuitBook(Qi).top.race;
 assert(top.every(row=>row.date===day));
 assert.equal(top.map(row=>row.time).join(),"120,121,122,123,124");
 assert.equal(top.map(row=>row.tag).join(),"MAYA,TOP5,TOP5,TOP5,TOP5");
 assert.equal(circuitBook(Qi).raceTag,"MAYA");
 Wm();assert(logTime("lap",31));podiumRecord();assert.equal(tag.value,"");
 submit();circuitBooks.clear();assert.equal(circuitBook(Qi).lapTag,"WXYZ");
 assert.equal(F6(59.999),"01:00.00");
 assert.equal(F6(60.01),"01:00.01");
 assert.equal(resolutionStep(1,30),.86);
 assert.equal(resolutionStep(.7,40),.66);
 assert.equal(resolutionStep(.8,55),.8);
 assert.equal(resolutionStep(.98,60),1);
 Wm();podiumRecord();assert(entry.hidden);
 console.log("Four-character race and lap tags, input, migration, ties, podium and reload passed");
 const lampScene=new it,mat=new za(),surface={material:mat};
 const emitter={group:new oe,exhaust:new ol(0x55ccff)};
 shadowField([surface],8);
 const lights=roadLamps([surface],[emitter],8,[]);
 const projected=passingLights(lampScene,[surface],[emitter]);
 const shader={uniforms:{},vertexShader:"#include <begin_vertex>",fragmentShader:"#include <color_fragment>\n#include <opaque_fragment>"};
 mat.onBeforeCompile(shader);
 assert(shader.vertexShader.includes("vrWorld=")&&shader.fragmentShader.includes("vrBeam")&&shader.fragmentShader.includes("veLight"));
 const oldQuality=wm;wm=3;
 const driver={i:0,power:1,x:0,v:23,s:12,model:0,coverage:.5,charging:true};
 projected([driver],true,false);
 assert(shader.vertexShader.includes("passPoint")&&shader.uniforms.passColour.value[0].g>0);
 const roadLight=shader.uniforms.passColour.value[0].clone();
 projected([{...driver,charging:false,jet:1,reactor:1}],true,false);
 assert(shader.uniforms.passColour.value[0].equals(roadLight));
 projected([driver],true,true);assert.equal(shader.uniforms.passColour.value[0].g,0);
 hudText("call","BOOST");assert.equal(pl("call").textContent,"BOOST");
 hudText("call","GO!");
 assert(pl("call").classList.contains("goCall"));
 hudText("call","");assert(!pl("call").classList.contains("goCall"));
 const lane=qi.zones[0];
 driver.s=lane.start;driver.x=lane.x+nn;
 const particles=chargeBolts(lampScene,[emitter]),field=lampScene.getObjectByName("Charge bolts");
 const ink=field.geometry.attributes.color;
 assert(field.material.blending!==ge&&ink.getX(6)<.04&&ink.getY(6)>ink.getZ(6));
 particles(1,[driver],5,false);assert.equal(field.geometry.drawRange.count,12*12);
 assert(field.geometry.attributes.position.array.every(Number.isFinite));
 const pos=field.geometry.attributes.position;
 for(let j=0;j<field.geometry.drawRange.count;j++)assert(pos.getX(j)<=.0001&&pos.getZ(j)>-8);
 driver.s=lane.end;particles(1,[driver],5,false);assert(!field.visible);
 driver.s=lane.start;driver.x=lane.x;
 driver.coverage=1;particles(2,[driver],5,false);assert.equal(field.geometry.drawRange.count,2*12*12);
 for(const extra of [{item:2},{jet:1},{reactor:1},{chargeStart:Fe}]){
   particles(2,[{...driver,charging:false,...extra}],5,false);
   assert(!field.visible&&field.geometry.drawRange.count===0);
 }
 effectsBudget=frameBudget(.68,0);particles(3,[driver],5,false);assert(!field.visible);
 effectsBudget=frameBudget(.8,2);particles(4,[driver],5,false);assert.equal(field.geometry.drawRange.count,12*12);
 effectsBudget=frameBudget(.98,1);assert.equal(effectsBudget,0);
 driver.x=-Cc+.01;assert(closeRush(driver,qi[12],null)<0);
 driver.wallSide=-1;assert.equal(closeRush(driver,qi[12],null),0);
 lights({power:1},{},.4,true,false);assert(shader.uniforms.vrLamp.value>.8);
 lights({power:1},{air:1},0,false,false);assert.equal(shader.uniforms.vrLamp.value,0);
 wm=oldQuality;
 for(const [model,family] of [[8,"Touring"],[9,"Cycle"],[0,"Canopy"],[13,"Formula"],[14,"Touring"],[15,"Cycle"],[16,"Cycle"],[17,"Cycle"],[18,"Cycle"],[19,"Cycle"],[20,"Cycle"],[21,"Cycle"],[22,"Cycle"],[23,"Cycle"],[24,"Cycle"],[25,"Canopy"],[26,"Canopy"],[27,"Canopy"],[28,"Canopy"],[29,"Canopy"]]){
   const shell=cockpitShell(lampScene,model),cam=new te(71,.46,.18,4200);
   shell(cam,1,El,Fe);const frame=lampScene.getObjectsByProperty("name",family+" cockpit").at(-1);
   assert(frame.visible&&frame.geometry.attributes.position.array.every(Number.isFinite));
   shell(cam,0,El,Fe);assert(!frame.visible);
 }
 Mm(lampScene);mat.dispose();
 console.log("Road light uniforms, shadow integration and four cockpit families passed");
 It();an(false);_l="race";cinematics=true;
 const songBefore=currentSong;
 onkeydown({code:"KeyN",target:{tagName:"DIV"}});
 assert.notEqual(currentSong,songBefore);
 const skipped=currentSong;
 for(const extra of [{repeat:true},{ctrlKey:true},{target:{tagName:"INPUT"}}]){
   onkeydown({code:"KeyN",target:{tagName:"DIV"},...extra});assert.equal(currentSong,skipped);
 }
 const toggleBoard=(repeat=false,tagName="DIV")=>onkeydown({code:"KeyM",repeat,target:{tagName}});
 const visibleBoard=()=>pl("timingTower").classList.contains("show");
 toggleBoard();assert(visibleBoard());toggleBoard(true);assert(visibleBoard());
 toggleBoard();timingTower();assert(!visibleBoard());
 El.crossings=1;timingTower();assert(visibleBoard());
 Vm+=4.99;timingTower();assert(visibleBoard());
 Vm+=.02;timingTower();assert(!visibleBoard());
 toggleBoard();assert(visibleBoard());toggleBoard();assert(!visibleBoard());
 for(let k=1;k<=20;k++){
   Fe=k*.05;
   for(const r of re){r.s=11+Gc*3-20+k-(r.i===1?0:33);r.v=20}
   if(k===20){
     re[1].done=Fe;timingTower();assert(visibleBoard());
     Vm+=6;expireRaceBoard();assert(visibleBoard());
   }
   recordFrame();
 }
 assert.equal(El.winnerCut,undefined);
 El.done=Fe=3;El.laps=[1,1,1];recordFrame();liveFinish();assert(!reel);
 assert(visibleBoard());Vm+=12;expireRaceBoard();liveFinish();assert(visibleBoard());
 toggleBoard();liveFinish();assert(!visibleBoard());
 toggleBoard();Vm+=6;expireRaceBoard();assert(visibleBoard());
 f2(.016);assert(window.lastScene.getObjectByName("Finish podium").visible);
 for(let k=0;k<20;k++)f2(.1);
 assert(!El.finishShot);assert.equal(El.done,3);
 for(const r of re){r.done=3+r.i;r.laps=[1,1,1]}
 Fe=El.done;I2();
 assert(visibleBoard());Vm+=4.99;expireRaceBoard();assert(visibleBoard());
 Vm+=60;expireRaceBoard();assert(visibleBoard());
 const finishBoard=pl("timingTower");
 assert(finishBoard.classList.contains("finishBoard"));
 assert.equal(finishBoard.innerHTML.match(/--team:/g).length,re.length);
 finishBoard.scrollTop=100;timingTower();assert.equal(finishBoard.scrollTop,100);
 pl("viewBoard").onclick();assert(!visibleBoard()&&finishBoard.inert);
 pl("viewBoard").onclick();assert(visibleBoard()&&pl("panel").hidden&&finishBoard.scrollTop===0);
 pl("fullResults").onclick();assert(visibleBoard()&&pl("panel").hidden&&finishBoard.classList.contains("expanded"));
 assert.equal(finishBoard.innerHTML.match(/<article /g).length,re.length);
 assert(finishBoard.innerHTML.includes("Best lap")&&finishBoard.innerHTML.includes("Field fastest"));
 pl("compactResults").onclick();
 pl("viewBoard").onclick();assert(!visibleBoard());
 toggleBoard(false,"INPUT");assert(!visibleBoard());
 toggleBoard();assert(visibleBoard());
 pl("timingTower").querySelector("button").onclick();assert(!visibleBoard());
 assert(!pl("podiumRecords").hidden);
 const times=circuitBook(Qi).top;
 assert(logTime("lap",.72));assert(!logTime("lap",.84));
 assert(!logTime("lap",.84)); // Duplicate entries never add a highlight.
 const newRanks=html=>Array.from(html.matchAll(/class="newRank"[^>]*>([1-5])</g),m=>m[1]).join();
 assert.equal(newRanks(recordTables(Qi,"menu-")),"");
 pl("podiumRecords").onclick();toggleBoard();assert(!visibleBoard());
 assert(pl("ceremony").hidden&&pl("panel").innerHTML.includes("Fastest laps"));
 assert.match(pl("panel").innerHTML,/<\/svg><span class="newRank"[^>]*>1<\/span>/);
 assert.equal(newRanks(pl("panel").innerHTML),times.lap.flatMap((row,i)=>El.placedTimes.includes(row)?[i+1]:[]).join());
 pl("raceTab").onclick();
 assert.equal(newRanks(pl("recordRanks").innerHTML),"1");
 pl("lapTab").onclick();assert(newRanks(pl("recordRanks").innerHTML).includes("2"));
 pl("panel").children.findLast(b=>b.textContent==="Podium").onclick();
 assert(!pl("ceremony").hidden&&pl("panel").hidden);
 assert(pl("setupLogo").classList.contains("homeLogo"));pl("setupLogo").onclick();assert.equal(_l,"menu");
 assert.equal(newRanks(recordTables(Qi,"menu-")),"");
 Wm();assert.equal(newRanks(recordRanks(Qi,"lap")),"");
 console.log("Direct podium, charge bolts, projected lights, adaptive quality and close passes passed");
 console.log("Daily ghost isolation, sector splits, elimination, weather, damage, wake, replay, rivalry and voice preview passed");
}

function exerciseOffline(){
 const store=new Map();
 localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
 Qi=3;an(false);
 assert(qi.every(a=>!a.air&&!a.launch));
 assert.equal(qi.filter((a,i)=>a.cave&&!qi[i-1]?.cave).length,6);
 assert(!El.ghostRun);tn();assert(!pl("panel").innerHTML.includes("Recorded ghost"));tn();
 const button=name=>pl("panel").children.findLast(b=>b.textContent===name);
 circuitBook(Qi).race=204;Om();tn();
 assert(El.ghostRun.pace&&!ghostVisible());
 assert(!pl("panel").innerHTML.includes('class="ghostTime"')&&!pl("panel").innerHTML.includes(clockText(204)));
 button("GHOST · OFF").onclick();assert(ghostVisible());
 assert(pl("panel").innerHTML.includes("Estimated pace"));
 assert(pl("panel").innerHTML.includes('class="ghostTime"')&&pl("panel").innerHTML.includes(clockText(204)));
 tn();
 const pace=paceLine(qi,204);assert.equal(ghostPose(pace,204000).s,11+3*Gc);
 _l="race";gridWaiting=false;Fe=.012;El.oldS=El.s;El.oldX=El.x;captureRace();
 El.s=156;El.x=.32;Fe=8;captureRace();
 Fe=El.done=199.5;El.s=11+3*Gc;captureRace();
 assert(logTime("race",El.done));storeRaceGhost();raceRuns.clear();
 const recorded=raceGhost(Qi);
 assert.equal(recorded.frames.length,3);assert.equal(ghostPose(recorded.frames,8000).x,.32);
 assert(!validTrace(null)&&!validTrace({...recorded,frames:[]}));
 const sc=new it;const display=makeGhost(sc,qi,recorded);
 Fe=8;El.s=156;display(true);assert(sc.getObjectByName("Personal best ghost").visible);
 display(false);assert(!sc.getObjectByName("Personal best ghost").visible);Mm(sc);
 ghostPreferences.clear();Om();tn();assert(ghostVisible());button("GHOST · ON").onclick();assert(!ghostVisible());
 assert(!pl("panel").innerHTML.includes('class="ghostTime"'));tn();
 console.log("Six grounded Solara caves, pace estimates, race ghost recording, pause toggle and reload passed");
 const track=qi;
 for(const side of [-1,1]){
   Om();_l="race";gridWaiting=false;El.v=20;Ym=true;
   N6[side<0?"KeyZ":"KeyX"]=true;ym(.012);assert(El.dx*side>0&&El.v<20);
 }
 const land=pitch=>{
   const car={s:0,trim:0,heave:0,heaveRate:0,takeoff:22,v:22,i:1};
   for(let k=0;k<90;k++)rideControl(car,{air:.7,f:track[0].f},track[1],.012,pitch);
   rideControl(car,track[0],track[1],.012,pitch);
   assert(car.heave<0&&Number.isFinite(car.heaveRate));return car.v;
 };
 assert(land(-.37)>land(1));
 ft=false;assistant=true;G$=[];Vm=100;lastCall=99.8;me=0;
 El.energy=90;El.onboard=null;El.jet=0;
 energyBoost(El,.012,true);energyBoost(El,.012,false);onboardAlerts();
 assert.equal(spoken.text,"Boost.");stopCall();
 const n=speechSynthesis.lines.length;
 Vm+=.2;onboardAlerts();energyBoost(El,.012,true);onboardAlerts();
 assert.equal(speechSynthesis.lines.length,n);
 Vm+=11;El.burst=false;onboardAlerts();El.burst=true;onboardAlerts();
 assert.equal(speechSynthesis.lines.length,n+1);
 console.log("Left and right air brakes, pitch, landing and short tap Boost call passed");
 It();careerMenu();button("Sign · "+constructorFor().name).onclick();assert.equal(ma,0);
 for(let k=0;k<9;k++){
   if(k&&k%3===0){It();careerMenu();button("Sign · "+constructorFor().name).onclick()}
   Om();El.laps=[45];creditPilot(1,El,k===8,1,true);creditPilot(1,El,true,1,true);
   assert.equal(pilotLog.races,k+1);
 }
 const log=readPilot();assert.equal(log.level,3);assert.equal(log.contracts,3);
 assert.equal(log.titles,1);assert.equal(log.cups,1);assert.equal(log.medals[Qi],3);
 assert(liveries.every(row=>row[1]()));
 It();careerMenu();button("Wear Crown").onclick();assert.equal(_l,"garage");assert.equal(Uc,8);
 It();ma=3;an(true);assert.equal(readSeason().level,3);
 assert.equal(readSeason().round,0);It();assert.equal(pl("start").textContent,"Championship");
 const firstRound=readSeason(),order=re.map(r=>r.i);
 memorySeason={...firstRound,round:1,circuit:firstRound.order[1],grid:order,standings:order};
 h6();assert.equal(pl("start").textContent,"Resume · R2");
 memorySeason=firstRound;restoreSeason(firstRound);assert(Number.isFinite(qualifyingTime(1)));
 console.log("Contracts, class progression, liveries, medals and Phantom championship passed");
 highlights=[];
 for(let k=0;k<13500;k++){
   Fe=k*.05;El.s=60+k;re[1].s=100+k*.5;El.strike=k<40?-1:2;
   recordFrame();
 }
 assert.equal(highlights[0].t,0);assert(highlights.at(-1).t>674);assert(highlights.length<=3000);
 openReplay(()=>{});assert.equal(reel.t,0);
 // Adjacent samples either side of a tile seam must not jerk the camera.
 const cam=window.lastCamera,ship=new oe;
 const mock=[0,1,2].map(i=>({u:new hi(0,1,0),f:new hi(0,0,-1),right:new hi(1,0,0),turn:0}));
 mock[1].f.set(.18,0,-.984);
 mock[1].right.set(.984,0,.18);
 const aim=s=>{
   ship.quaternion.setFromAxisAngle(pm,-.18*s);
   replayCamera(cam,mock,ship,{s,x:0});
   return cam.position.clone();
 };
 assert(aim(.99999).distanceTo(aim(1.00001))<.001);
 const original=ln.draw;
 let position;
 ln.draw=cars=>{position=cars[0].s};
 drawReplay(9.99);assert.equal(reel.view,0);
 drawReplay(.02);assert.equal(reel.view,1);
 pl("replayToggle").onclick();drawReplay(12);assert.equal(reel.view,1);
 pl("screen").click();assert.equal(reel.view,2);assert(!reel.playing);
 pl("replayToggle").onclick();drawReplay(9.95);assert.equal(reel.view,2);
 drawReplay(.1);assert.equal(reel.view,3);
 pl("screen").click();pl("screen").click();assert.equal(reel.view,0);
 const samples=[0,1,1.6,2].map((s,t)=>({t,cars:[{...El,s}],steer:0,boost:0}));
 const at=t=>{renderCut({t},samples,.016);return position};
 assert(Math.abs(at(1.001)-2*at(1)+at(.999))<.00001);
 ln.draw=original;
 reel.photo=false;reel.bestFinish=false;
 reel.t=reel.end-1;drawReplay(.1);assert(Math.abs(reel.end-reel.t-.9)<.001);
 reel.photo=true;reel.t=reel.end-1;drawReplay(.1);assert(Math.abs(reel.end-reel.t-.97)<.001);
 apex.slowFinish=0;assert.equal(replayRate(reel),1);apex.slowFinish=1;
 reel.manual=false;reel.t=reel.end-.5;drawReplay(.01);assert(reel.shot.line);
 assert(!showBoostBorder("replay",reel));
 apex.raceDirector=0;drawReplay(0);assert(!reel.shot);apex.raceDirector=1;
 nextReplayView();drawReplay(0);assert(!reel.shot);
 reel.t=reel.end;drawReplay(.05);drawReplay(1);assert.equal(_l,"end");assert(!reel);
 for(const [id,k] of [[1,450],[2,1350],[3,340],[4,166],[8,269],[10,626],[12,205]]){
   const scene=new it,t=yc(id),show=circuitMoment(scene,t,id);
   show(4,t[k].pos,{s:k},"race");scene.updateMatrixWorld();
   assert(scene.children[0].visible);
   scene.traverse(obj=>{
     assert(obj.matrixWorld.elements.every(Number.isFinite));
     if(obj.geometry)assert(obj.geometry.attributes.position.array.every(Number.isFinite));
   });
   show(4,t[0].pos,{s:0},"race");assert(!scene.children[0].visible);Mm(scene);
 }
 const billboard=new oe(),ledScene=new it(),metal=new za(),asphalt=new za();
 const ad=zl(billboard,new He(24.8,5.3),new ji({map:Xe(16,16,()=>{})}));
 ad.name="Sponsor LED";ledScene.add(billboard);metal.name="Team lacquer";
 const mirror=panelReflection(ledScene,[{material:asphalt}],[metal]);
 wm=3;mirror(new hi(5,0,0),.8,false);
 for(const m of [metal,asphalt]){
   const shader={uniforms:{},fragmentShader:"#include <opaque_fragment>"};
   m.onBeforeCompile(shader);
   assert(shader.fragmentShader.includes("texture2D(ledPanel,panelUV)"));
   assert.equal(shader.uniforms.ledLevel.value,1);
   assert.equal(shader.uniforms.ledPanel.value,ad.material.map);
   mirror(new hi(110,0,0),.8,false);assert.equal(shader.uniforms.ledLevel.value,0);
   mirror(new hi(5,0,0),.8,false);
 }
 Mm(ledScene);metal.dispose();asphalt.dispose();
 console.log("Full race replay, playback and trackside events passed");
}

function exerciseApex(){
 const chargingCar={i:0,charging:true,coverage:1,chargeStart:Fe-.53};
 assert.equal(chargeStrength(chargingCar),.65);
 chargingCar.coverage=.5;
 assert.equal(chargeStrength(chargingCar),.325);
 const prefs=new Map();
 localStorage={getItem:k=>prefs.get(k)??null,setItem:(k,v)=>prefs.set(k,v),removeItem:k=>prefs.delete(k)};
 Cr(0);It();xm(Oc.indexOf("High Nose"));const view=en,model=le;
 {
   const draw=f2,oldState=_l,clock=Vm;
   let draws=0;
   f2=()=>draws++;
   _l="pause";Cr(16);Cr(32);Cr(48);
   assert.equal(draws,1);assert.equal(Vm,clock);
   Cm();Cr(64);Cr(80);assert.equal(draws,2);
   _l=oldState;Cr(96);assert.equal(draws,3);
   f2=draw;
 }
 const before=JSON.stringify(pilotLog);
 for(const [model,hull] of chassisHulls.entries())for(const width of [1,1.6])for(const side of [-1,1]){
   const road={width,lane:{x:.3}},half=hull.span/(De*width);
   for(const fraction of [0,.25,.5,.75,1]){
     const car={model,v:20,energy:30,x:.3+side*(nn+(1-2*fraction)*half)};
     sB(car,road,.1,true);
     assert.equal(car.charging,fraction>0);
     assert(Math.abs(car.coverage-fraction)<1e-9);
     if(fraction)assert(Math.abs(car.energy-30-3.36*fraction)<1e-8);
   }
   const combo={model,x:.3+side*3/J6,energy:30};
   comboCharge(combo,{width,pad:.3,chargedPad:true});
   assert(Math.abs(combo.energy-36)<1e-8);
   const car={model,v:0,energy:99,x:.3};
   sB(car,road,.1,false);assert(!car.charging&&car.energy===99);
   car.v=20;sB(car,road,.1,false);assert.equal(car.energy,100);
   car.wallSide=1;sB(car,road,.1,false);assert(!car.charging);
 }
 const layer=pl("circuitWipe");
 let anim;
 layer.animate=()=>anim={cancel(){}};
 startAttract();assert.equal(_l,"menu");demoInput({type:"keydown",code:"Escape"});
 anim.onfinish();anim.onfinish();assert.equal(_l,"menu");assert(layer.hidden);
 startAttract();anim.onfinish();assert.equal(_l,"demo");anim.onfinish();
 const previous=Qi;endAttract();endAttract();assert.equal(_l,"demo");
 anim.onfinish();assert.equal(_l,"menu");assert.notEqual(previous,Qi);
 anim.onfinish();assert(layer.hidden&&!wipe);delete layer.animate;

 console.log("Charge coverage, wipe timing and cancellation passed");
 menuIdle(100);menuIdle(30099);assert.equal(_l,"menu");
 menuIdle(30100);assert.equal(_l,"demo");assert(!pl("demoNotice").hidden);
 const draw=ln.draw;
 let camera;
 ln.draw=(...args)=>{camera=args[5];draw(...args)};
 f2(.016);assert.equal(camera,5);assert.equal(en,view);
 let swallowed=false;const firstDemo=Qi;
 onkeydown({type:"keydown",code:"Space",preventDefault(){swallowed=true}});
 assert(swallowed&&_l==="menu");assert.notEqual(Qi,firstDemo);assert(pl("demoNotice").hidden);
 onkeydown({type:"keydown",repeat:true,code:"Space"});assert.equal(_l,"menu");
 onkeyup({code:"Space"});
 pl("setup").onclick();menuIdle(34000);menuIdle(86000);assert.equal(_l,"menu");It();
 const chosen=pl("tracks").children.find(b=>+b.dataset.n!==Qi);
 chosen.onclick();assert(d$);
 menuIdle(90000);menuIdle(119999);assert.equal(_l,"menu");
 menuIdle(120000);assert.equal(_l,"demo");assert.equal(Qi,+chosen.dataset.n);assert(!d$);assert.equal(pl("demoTrack").textContent,Je[Qi][0]);
 const secondDemo=Qi;demoInput({type:"pointerdown"});assert.equal(_l,"menu");assert.notEqual(Qi,secondDemo);
 let suppressed=false;demoInput({type:"click",stopImmediatePropagation:()=>suppressed=true});assert(suppressed);
 const buttons=Array.from({length:16},()=>({pressed:false,value:0}));
 window.navigator={getGamepads:()=>[{mapping:"standard",buttons,axes:[.02,.04]}]};
 pollPad();startAttract();const gamepadDemo=Qi;buttons[9].pressed=true;pollPad();assert.equal(_l,"menu");assert.notEqual(Qi,gamepadDemo);
 buttons[9].pressed=false;pollPad();
 const snapshot=JSON.stringify([...prefs]);
 console.log("Idle threshold, camera, panel exclusions, key, pointer and controller dismissal passed");
 for(const id of schedule){
   Qi=id;h6();const lineup=Ha.join(),demoLength=Gc;
   menuIdle(0);menuIdle(30001);assert.equal(_l,"demo");
   f2(.016);
   const dome=window.lastScene.getObjectByName("Circuit sky");
   const positions=dome.geometry.attributes.position;
   assert.equal(positions.count,129*14);
   for(let j=0;j<=128;j++){
     assert(Math.hypot(positions.getX(j),positions.getZ(j))<1e-6);
     assert.equal(positions.getY(j),2810);
   }
   for(let row=0;row<13;row++){
     const k=row*129;
     assert(positions.getY(k)>positions.getY(k+129));
     assert.equal(positions.getZ(k),positions.getZ(k+128));
   }
   const cap={fragmentShader:"#include <map_fragment>",uniforms:{}};
   dome.material.onBeforeCompile(cap);
   assert(cap.fragmentShader.includes("vMapUv.y")&&cap.uniforms.zenith.value.isColor);
   assert(dome.geometry.boundingSphere.radius<window.lastCamera.far);
   let maxS=0;
   for(let j=0;j<25001&&_l==="demo";j++){
     ym(.012);maxS=Math.max(maxS,El.s);
     if(j%400===0&&_l==="demo"){
       f2(.016);assert.equal(camera,5);
       assert(dome.position.distanceTo(window.lastCamera.position)<.001);
       if(id!==5)assert.equal(dome.visible,id!==4);
     }
     assert(Number.isFinite(El.s+El.v+El.dx));
   }
   assert.equal(_l,"menu");assert(maxS>demoLength+10&&demoDistance===1);
   assert.notEqual(Qi,id);assert(schedule.includes(Qi));assert.equal(pl("raceCaption").textContent,"Race · "+Je[Qi][0]);
   assert.equal(le,model);assert.equal(Ha.join(),lineup);assert.equal(en,view);
   assert.equal(JSON.stringify([...prefs]),snapshot);assert.equal(JSON.stringify(pilotLog),before);
   assert.equal(highlights.length,0);assert(pl("demoNotice").hidden&&pl("ceremony").hidden);
   console.log(Je[id][0],"demo completed");
 }
 ln.draw=draw;
 apex.sky=4;apex.weather=2;an(true);
 assert(circuitWeather(3,5).rain>.7);
 const season=readSeason();It();apex.sky=0;apex.weather=1;restoreSeason(season);
 assert.equal(conditions().sky,4);assert.equal(conditions().weather,2);
 f2(.02);It();assert.equal(circuitWeather(3,39).sand,0);
 for(const sky of [0,1,2,3,4]){apex.sky=sky;h6();f2(.016)}
 trial={daily:{}};assert.equal(circuitWeather(3,39).sand,1);trial=null;
 apex.weather=0;apex.sky=0;an(false);beginCountdown();_e=.1;N6.KeyW=true;
 for(let i=0;i<10;i++)ym(.01);
 assert(El.launched&&El.v>4);N6.KeyW=false;
 d2();assert(pl("countDigit").hidden);assert.equal(pl("call").textContent,"PERFECT LAUNCH");
 assert(bindKey("KeyA","KeyD"));assert.equal(mappedKey("KeyA"),"KeyD");assert(!bindKey("KeyB","Escape"));
 apex.shift=1;El.v=20;steeringTap("KeyA");Fe+=.14;steeringTap("KeyA");assert.equal(El.shiftSide,-1);
 shiftCraft(1);assert.equal(El.shiftSide,-1);
 window.navigator.getGamepads=()=>[];pollPad();assert.equal(_l,"pause");assert(!padState.x);
 driverSettings();assert(pl("panel").innerHTML.includes("Standard gamepad"));It();
 offlineMenu();assert(pl("offlineStatus").textContent.length>0);
 console.log("Race conditions, championship reload, launch, bindings, shift and pad disconnect passed");
}

function exerciseVehicles(){
  assert.equal(paintNames[conceptPaint[18]],"Carbon");
  assert.equal(paintNames[conceptPaint[20]],"Midnight");
  assert.equal(garagePaint.length,49);
  assert.equal(new Set(garagePaint).size,49);
  for(let i=42;i<49;i++){
    const ship=Qr(12,garagePaint[i],1);
    assert.equal(ship.wheels.length,0);
    assert.equal(ship.jets.length,2);
    const paint=ship.body.getObjectByName("GP-1 Team lacquer");
    assert(paint&&paint.material.emissiveIntensity>0);
    assert.equal(paint.material.roughness<.15,i>=46);
    const proxy=distantBody(ship,12,garagePaint[i]);
    for(const part of [paint,proxy]){
      const coords=part.geometry.attributes.position;
      assert(coords.array.every(Number.isFinite));
      assert(new t$().setFromObject(part).getSize(new hi()).z>8);
    }
    Mm(ship.group);
  }
  console.log("Verdant hover GT, distant shell, bike defaults and seven spectral paints passed");
  {
    const truck=Qr(8,garagePaint[conceptPaint[8]],1);
    assert.equal(de[8][0],"Sundog");assert.equal(garagePaint[conceptPaint[8]],"#202226");
    const panels=[];
    sundogPanels((kind,points)=>panels.push(...points));
    assert.equal(Math.min(...panels.map(p=>p[2])),sundogZ(-4.73));
    for(const side of [-1,1]){
      assert(panels.some(([x,y,z])=>x===side*.35&&y===-.18&&z===sundogZ(-4.52)));
      assert(panels.some(([x,y,z])=>x===side*2.03&&y<-.4&&z<sundogZ(-4.04)));
    }
    assert.equal(truck.wheels.length,6);
    assert.equal(truck.wheels.filter(w=>w.rear).length,4);
    assert(truck.wheels.every(w=>w.rear?w.radius===1.26:w.radius===.83));
    const front=truck.wheels.find(w=>!w.rear).hub.position.z;
    const rear=truck.wheels.find(w=>w.rear).hub.position.z;
    assert(Math.abs(rear-front-6.19)<1e-6);
    assert(Math.abs(chassisHulls[8].vertices[1]/Bt-5.33)<1e-6);
    assert(truck.jets.every(j=>Math.abs(j.plume.position.x)<.55));
    assert(truck.axles);
    const far=distantBody(truck,8,"#202226");
    assert(far);
    truck.group.traverse(o=>{if(o.isMesh)assert(o.geometry.attributes.position.array.every(Number.isFinite))});
    Mm(truck.group);
    console.log("Sundog six wheels, rear drive, armour and distance model passed");
  }
  const turns=[30,60,120].map(hz=>{
    const car={},body=new oe;
    body.rotation.set(.1,.35,.4);
    for(let i=0;i<hz/2;i++)vehicleFollowPose(car,body,1/hz);
    const peak=car.followPose.rotation.clone();
    body.rotation.set(-.1,-.35,-.4);
    assert(peak.angleTo(vehicleFollowPose(car,body,0))<1e-6);
    assert(peak.angleTo(vehicleFollowPose(car,body,1/hz))<.06);
    for(let i=1;i<hz/10;i++)vehicleFollowPose(car,body,1/hz);
    return car.followPose.rotation;
  });
  assert(turns.every(q=>q.angleTo(turns[0])<1e-6));
  const settled={},turning=new oe;
  turning.rotation.set(0,-.32,.35,"YXZ");
  for(let tick=0;tick<60;tick++)vehicleFollowPose(settled,turning,1/60);
  const behind=new bc(0,0,1).applyQuaternion(settled.followPose.heading);
  assert(behind.distanceTo(new bc(0,0,1).applyQuaternion(turning.quaternion))<.001,
    "Camera settles directly behind the chassis even when it rolls");
  assert.deepEqual(de[3].slice(0,2),["Venom","RX-9"]);
  for(const detail of [false,true]){
    const rows=corsaRings(detail),mid=rows[(rows.length-1)/2];
    assert(mid.top(0)[1]>mid.top(1)[1]+.12,"CS-3 roof crown");
    assert(mid.top(0)[1]>rows[0].top(0)[1]+.9);
    assert(mid.top(0)[1]>rows.at(-1).top(0)[1]+.8);
    for(const [i,row] of rows.entries()){
      assert(!i||rows[i-1].z<row.z);
      for(const side of [-1,1])assert.deepEqual(row.top(side),row.flank(side,0));
    }
  }
  assert.deepEqual(de.slice(13,15).map(c=>c.slice(0,2)),[["Kaspa","C-16"],["Corsa","CS-3"]]);
  assert(vehicleCamera);
  const storage=localStorage;
  localStorage={getItem:()=>"0"};assert(!prefersVehicleCamera());
  localStorage={getItem:()=>"1"};assert(prefersVehicleCamera());
  localStorage={getItem(){throw Error("disabled")}};assert(prefersVehicleCamera());
  localStorage=storage;
  const camera=new oe,group=new oe,body=new oe;
  group.position.set(9,5,-33);group.rotation.set(.2,.5,1.6);
  body.position.y=1.6;body.rotation.set(.08,.24,-.2,"YXZ");
  group.add(body);
  camera.position.set(0,5,13).applyQuaternion(group.quaternion).add(group.position);
  camera.quaternion.copy(group.quaternion);
  orientWithVehicle(camera,group,body);
  const relative=body.worldToLocal(camera.position.clone());
  assert(relative.distanceTo(new hi(0,3.4,13))<1e-6);
  assert(camera.quaternion.angleTo(body.getWorldQuaternion(new _i()))<1e-6);
  setPresentation("vehicleCamera",true);assert(vehicleCamera);
  setPresentation("vehicleCamera",false);assert(!vehicleCamera);
  console.log("Vehicle camera follows heading, pitch and bank in the local track frame");
  for(const detail of [true,false]){
    const screens=[];
    raleighCabin((kind,...vertices)=>{
      if(kind!=="glass")return;
      const [a,b,c,d]=vertices;
      if(a[2]!==b[2])return;
      assert(a[1]<d[1]&&b[1]<c[1]);
      assert(Math.abs(a[0])>Math.abs(d[0]));
      assert(Math.abs(a[2])>Math.abs(d[2]),"RA-6 roof edge must sit inside the screen base");
      screens.push(d[2]-a[2]);
    },detail);
    assert.equal(screens.length,2);
    assert(screens[0]>0&&screens[1]<0&&screens[0]<-screens[1]);
  }
  assert.deepEqual(de[10].slice(0,2),["Raleigh","RA-6"]);
  for(const detail of [true,false]){
    const rows=raleighShell(detail);
    assert(rows.every((row,i)=>!i||row[0][2]>rows[i-1][0][2]));
    for(const axle of [-2.49,1.97]){
      const lips=rows.map(row=>row.at(-1)).filter(p=>Math.abs(p[2]-axle)<1.08);
      assert(lips.length>=9);
      for(const [x,y,z] of lips){
        assert(x>1.75&&Math.hypot(y,z-axle)>1.06,"Raleigh wheel opening");
      }
    }
  }
  const raleigh=Qr(10,garagePaint[0],1);
  assert.equal(raleigh.wheels.length,4);
  for(const {hub,roll,radius} of raleigh.wheels){
    assert.equal(radius,.83);
    const rim=roll.getObjectByName("RA-6 Rally alloy");
    assert(rim&&rim.material.metalness>.5);
    const pos=rim.geometry.attributes.position;
    let lip=0;
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i)*Math.sign(hub.position.x);
      assert(x>.22&&x<.35,"Rim must face outwards and sit inside the arch");
      lip=Math.max(lip,Math.hypot(pos.getY(i),pos.getZ(i)));
    }
    assert(Math.abs(lip-.606)<.001);
    assert(hub.children.some(m=>m.isMesh&&m.material.color.getHex()===0xb42f23),"Fixed brake caliper");
  }
  const paintMesh=raleigh.body.getObjectByName("RA-6 Team lacquer");
  assert(paintMesh&&paintMesh.material.flatShading===false);
  for(const attr of Object.values(paintMesh.geometry.attributes))assert(attr.array.every(Number.isFinite));
  const glass=raleigh.body.children.find(m=>m.material?.color?.getHex()===0x15435c);
  assert(glass&&glass.geometry.attributes.position.count===36);
  const proxy=distantBody(raleigh,10,garagePaint[0]);
  assert(proxy.geometry.attributes.position.array.every(Number.isFinite));
  Mm(raleigh.group);
  console.log("RA-6 windscreen, hatch, quarter glass and distance model passed");
  for(const model of [4,10]){
    const ship=Qr(model,garagePaint[0],1);
    assert.equal(ship.wheels.length,4);
    assert(ship.wheels.every(w=>w.radius===(model===4?.83*.6:.83)));
    if(model===4){
      for(const wheel of ship.wheels){
        const sled=wheel.hub.getObjectByName(wheel.rear?"Rear sled":"Steering sled");
        assert(wheel.sled&&sled);
        assert.equal(wheel.roll.children.length,0);
        sled.geometry.computeBoundingBox();
        const {min,max}=sled.geometry.boundingBox;
        assert(Math.abs(min.y+wheel.radius)<1e-5);
        assert(wheel.rear?max.z>1.4:min.z< -1.4);
        assert.equal(wheel.hub.children.filter(c=>c.material===ship.fieldLight).length,wheel.rear?1:3);
      }
      driveGlow(ship,1,32,0,false,1,false,true);
      const cruise=ship.fieldLight.color.b;
      driveGlow(ship,1,32,0,true,1.1,false,true);
      assert(ship.fieldLight.color.b>cruise);
      assert(distantBody(ship,4,garagePaint[0]).geometry.attributes.position.array.every(Number.isFinite));
    }
    const roadUp=new hi(0,1,0);
    ship.group.rotation.set(.18,.7,-.41);
    roadUp.applyQuaternion(ship.group.quaternion);
    for(const hz of [30,60,120]){
      const car={model,v:21,dx:0,lean:0,leanRate:0,noseYaw:0,slide:0};
      for(const sign of [1,-1,0]){
        for(let j=0;j<hz*.5;j++){
          turnPose(car,sign,0,1/hz);
          bodyLoad(car,{turn:0},1/hz);
        }
        car.foreLoad=sign;
        ship.body.rotation.set(0,-car.noseYaw*.45,0,"YXZ");
        for(const wheel of ship.wheels)wheel.hub.rotation.y=wheel.rear?0:-.19*sign;
        roadSuspension(ship,car,1,.07*sign);
        if(sign)assert(ship.body.rotation.z*sign>.055,"Visible roll on a straight steering input");
        else assert(Math.abs(ship.body.rotation.z)<.001,"Suspension returns to level");
        ship.group.updateMatrixWorld(true);
        for(const {hub,radius} of ship.wheels){
          const pos=hub.getWorldPosition(new hi());
          const up=new hi(0,1,0).applyQuaternion(hub.getWorldQuaternion(new _i()));
          assert(up.dot(roadUp)>.999999,"Tyre tilted with body");
          assert(Math.abs(pos.dot(roadUp)-radius-.005)<1e-6,"Tyre lost road contact");
          const anchor=hub.position.clone().applyAxisAngle(pm,ship.body.rotation.y);
          anchor.y=radius+.005;
          assert(anchor.applyQuaternion(ship.group.quaternion).distanceTo(pos)<1e-6,"Axle shifted under load");
        }
      }
    }
    Mm(ship.group);
  }
  console.log("Tatsumaki and Raleigh body roll, recovery and planted wheels on banked roads passed");
  for(let id=0;id<de.length;id++){
    for(const index of [21+id%7,28+id%7,37+id%5]){
      const ship=Qr(id,garagePaint[index],1);
      let found=false;
      ship.body.traverse(part=>{
        const m=part.material;
        if(m?.name!=="Team lacquer")return;
        found=true;
        assert(index<28?m.roughness>.6&&m.metalness<.2:m.roughness<.2&&m.metalness>.8);
      });
      assert(found);Mm(ship.group);
    }
  }
  console.log("Satin and polished finishes on every chassis passed");
  for(const i of [18,19]){
    const colour=garagePaint[i];
    assert(polishedMetal(colour));
    for(let model=0;model<de.length;model++){
      const ship=Qr(model,colour,1);
      let finish=false;
      ship.body.traverse(part=>{
        const mat=part.material;
        if(mat?.name==="Team lacquer"){
          assert(mat.metalness>.8&&mat.roughness<.2);finish=true;
        }
        if(mat?.name==="brushed steel")assert.equal("#"+mat.color.getHexString(),colour);
      });
      assert(finish);
      if(ship.wheels.length){
        assert.equal(ship.shadow.material.map.image.width,256);
        for(const sign of [-1,1]){
          ship.body.rotation.set(.032*sign,.04,.046*sign,"YXZ");
          ship.body.position.y=.835+.07*sign;
          settleWheels(ship);
          ship.group.updateMatrixWorld(true);
          for(const wheel of ship.wheels){
            const pos=wheel.hub.getWorldPosition(new hi());
            assert(Math.abs(pos.y-wheel.radius-.005)<1e-6);
          }
        }
      }
      Mm(ship.group);
    }
  }
  for(const rate of [30,60,120]){
    const r={model:4,v:12,rideSpeed:12,dx:0};
    for(const sign of [1,-1]){
      for(let step=0;step<rate/2;step++){
        r.v+=sign*16/rate;bodyLoad(r,{turn:sign},1/rate);
      }
      assert(r.foreLoad*sign>.98&&r.sideLoad*sign>.25);
    }
    for(let step=0;step<rate;step++)bodyLoad(r,{turn:0},1/rate);
    assert(Math.abs(r.foreLoad)+Math.abs(r.sideLoad)<.001);
    assert(Math.abs(r.v-12)<.00001);
  }
  const track=yc(0),bridge=track.findIndex(t=>t.bridge);
  assert(bridge>0);
  const mat=new za();mat.name="Team lacquer";
  const reflect=railReflections([mat],track);
  const shader={fragmentShader:"#include <opaque_fragment>",uniforms:{}};
  mat.onBeforeCompile(shader);
  assert(shader.fragmentShader.includes("band*fade"));
  wm=3;effectsBudget=0;
  reflect({s:bridge+.5},false);
  assert(shader.uniforms.railSize.value.x>0);
  for(const key of ["railRight","railForward","railUp","railOrigin"])
    assert(shader.uniforms[key].value.toArray().every(Number.isFinite));
  reflect({s:bridge+.5},true);assert.equal(shader.uniforms.railSize.value.x,0);
  wm=2;reflect({s:bridge+.5},false);assert.equal(shader.uniforms.railSize.value.x,0);
  const beads=rainBeads();assert.equal(beads.image.width,512);beads.dispose();
  wm=3;
  const scene=new it(),ship=Qr(4,garagePaint[19],1);
  scene.add(ship.group);
  const wear=damageFX(scene,[ship],track);
  let paint;
  ship.body.traverse(o=>{if(o.material?.name==="Team lacquer")paint=o.material.map});
  const car={i:0,s:11,damage:0,strike:-1};
  const initial=paint.version;
  wear([car],0,true);assert.equal(paint.version,initial);
  car.s+=track.length;wear([car],80,true);assert.equal(paint.version,initial+1);
  wear([car],81,true);assert.equal(paint.version,initial+1);
  car.s=11;wear([car],0,true);assert.equal(paint.version,initial+2);
  assert.equal(car.damage,0);Mm(scene);mat.dispose();
  console.log("Rail reflections, rain, dirt, platinum, gold, hub contact and visual load transfer passed");
  const osprey=Qr(9,garagePaint[4],1);
  assert(osprey.body.getObjectByName("OS-3 Team lacquer"));
  assert(osprey.jets.length===2&&osprey.jets.every(j=>Math.abs(j.plume.position.x)<.4));
  const panels=osprey.body.getObjectByName("OS-3 Team lacquer").geometry.attributes.position;
  let halfWidth=0;
  for(let j=0;j<panels.count;j++)if(panels.getZ(j)>1.5)halfWidth=Math.max(halfWidth,Math.abs(panels.getX(j)));
  assert(halfWidth>.95&&halfWidth<1.04);
  for(const [z,width] of [[1.62,1.015],[2.98,.958],[3.99,.824],[4.04,.756]]){
    const corners=new Set();
    for(let i=0;i<panels.count;i++)if(Math.abs(panels.getZ(i)-z)<1e-5)
      corners.add([panels.getX(i).toFixed(4),panels.getY(i).toFixed(4)].join(","));
    assert.equal(corners.size,8);
    assert.equal(Math.max(...[...corners].map(c=>Number(c.split(",")[0]))),width);
  }
  Mm(osprey.group);
  assert.deepEqual(de.slice(15).map(m=>m[0]),["Anvil","Jackal","Comet","Dune","Scarlet","Mion","Harrier","Stratos","Herbert","Raptor","Kirbi","Lance","Mistral","Sind","Shade"]);
  const previous=le,original=Uc;
  assert.equal(de[garageOrder[17]][0],"Herbert");assert.equal(de[garageOrder[23]][0],"Comet");
  assert.deepEqual(garagePaint.slice(35,37),["#79ed23","#43b6ce"]);
  assert.equal(paintNames[37],"Dark Green");
  assert(garagePaint.slice(37).every(polishedMetal));
  assert.equal(de.length,30);assert.equal(chassisHulls.length,de.length);
  pickChassis(29);assert.equal(garagePaint[Uc],"#202226");
  const shade=Qr(29,garagePaint[Uc],1);
  assert(shade.jets.length===2&&shade.jets.every(j=>Math.abs(j.plume.position.x)===2.06));
  for(const side of [-1,1]){
    const blades=[];
    shadePanels((kind,rows)=>{
      if(rows[0][0]< -4.5&&rows[0][1]*side>0&&kind!=="amber"&&rows.some(r=>r[3]>1))blades.push(rows);
    });
    const [lip,wing]=blades;
    assert.equal(blades.length,4);
    assert(lip[0][0]<wing[0][0]);
    assert(wing[2][2]-wing[2][4]>lip[2][2]+lip[2][4],"Open slot between Shade blades");
  }
  const glow=boost=>{
    driveGlow(shade,1,25,0,boost,(shade.driveTime??0)+.15,true,true);
    return shade.coreGlow.emissiveIntensity;
  };
  const cruise=glow(false),boosted=glow(true);
  assert(boosted>cruise*2&&glow(false)<boosted);
  for(const mesh of [shade.body.getObjectByName("SH-30 Team lacquer"),distantBody(shade,29,garagePaint[Uc])]){
    const pos=mesh.geometry.attributes.position;
    assert(pos.array.every(Number.isFinite));
    let span=0;
    for(let j=0;j<pos.count;j++)if(pos.getZ(j)<-4)span=Math.max(span,Math.abs(pos.getX(j)));
    assert(Math.abs(span*Bt-chassisHulls[29].span)<.001);
  }
  Mm(shade.group);
  pickChassis(28);assert.equal(garagePaint[Uc],"#43b6ce");
  const sind=Qr(28,garagePaint[Uc],1);
  assert(!sind.wheels.length&&sind.jets.length===1);
  assert.deepEqual(sind.jets[0].plume.position.toArray(),[0,.04,4.48]);
  const canopy=sind.body.children.find(o=>o.material?.color.getHex()===0x15435c);
  canopy.geometry.computeBoundingBox();
  assert(canopy.geometry.boundingBox.min.z< -4.3&&canopy.geometry.boundingBox.max.z>1.8);
  for(const part of [sind.body.getObjectByName("SD-29 Team lacquer"),distantBody(sind,28,garagePaint[Uc])]){
    for(const attr of Object.values(part.geometry.attributes))assert(attr.array.every(Number.isFinite));
    part.geometry.computeBoundingBox();
    assert(part.geometry.boundingBox.max.x>1.6&&part.geometry.boundingBox.min.y> -1);
  }
  Mm(sind.group);
  pickChassis(27);assert.equal(garagePaint[Uc],"#e3e6ed");
  const mistral=Qr(27,garagePaint[Uc],1);
  assert(!mistral.wheels.length&&mistral.jets.length===1);
  assert.deepEqual(mistral.jets[0].plume.position.toArray(),[0,.48,4.48]);
  for(const part of [mistral.body.getObjectByName("M-28 Lime blades"),distantBody(mistral,27,garagePaint[Uc])]){
    const pos=part.geometry.attributes.position;
    let left=false,right=false;
    for(let i=0;i<pos.count;i++)if(pos.getZ(i)<-4){
      assert(Math.abs(pos.getX(i))>1);
      if(pos.getX(i)<0)left=true;else right=true;
    }
    assert(left&&right&&pos.array.every(Number.isFinite));
  }
  // Sight through the centre and both sides of the opening. The inner rim remains.
  mistral.body.updateMatrixWorld(true);
  for(const [dz,solid] of [[-.35,false],[0,false],[.25,true],[.35,false],[.47,true]]){
    const ray=new Tt(new hi(2,1.79,2.98+dz),new hi(-1,0,0)),hits=[];
    mistral.body.traverseVisible(o=>{if(o.isMesh)o.raycast({ray,near:0,far:4},hits)});
    assert.equal(!!hits.length,solid,"Mistral aperture "+dz);
  }
  Mm(mistral.group);
  pickChassis(26);assert.equal(garagePaint[Uc],"#202226");
  const lance=Qr(26,garagePaint[Uc],1);
  assert(!lance.wheels.length&&lance.jets.length===2);
  assert(lance.jets.every(j=>Math.abs(j.plume.position.x)===.82));
  assert(lance.body.getObjectByName("LN-27 Team lacquer").material.map);
  for(const part of [lance.body.getObjectByName("LN-27 Satin gold"),distantBody(lance,26,garagePaint[Uc])]){
    part.geometry.computeBoundingBox();
    assert(Math.abs(part.geometry.boundingBox.min.z+6.54)<.001);
    for(const attr of Object.values(part.geometry.attributes))assert(attr.array.every(Number.isFinite));
  }
  Mm(lance.group);
  pickChassis(25);assert.equal(garagePaint[Uc],"#f4f0e4");
  const kirbi=Qr(25,garagePaint[Uc],1);
  assert(!kirbi.wheels.length&&!kirbi.rider&&kirbi.jets.length===2);
  assert(kirbi.jets.every(j=>Math.abs(j.plume.position.x)===1.78));
  const pearl=kirbi.body.getObjectByName("KB-02 Team lacquer"),gold=kirbi.body.getObjectByName("KB-02 Gold carapace");
  assert(pearl.material.map&&!gold.material.flatShading);
  for(const part of [pearl,gold,distantBody(kirbi,25,garagePaint[Uc])]){
    for(const attr of Object.values(part.geometry.attributes))assert(attr.array.every(Number.isFinite));
    part.geometry.computeBoundingBox();
    assert(part.geometry.boundingBox.max.x>2.8&&part.geometry.boundingBox.min.x< -2.8);
  }
  Mm(kirbi.group);
  pickChassis(24);assert.equal(garagePaint[Uc],"#79ed23");
  pickChassis(16);assert.equal(garagePaint[Uc],"#c50c18");
  assert.equal(conceptPaint[16],conceptPaint[19]);
  pickChassis(18);assert.equal(garagePaint[Uc],"#202226");pickChassis(19);
  assert.equal(garagePaint[Uc],"#c50c18");
  pickChassis(20);assert.equal(garagePaint[Uc],"#111527");
  pickChassis(previous);assert.equal(Uc,original);
  for(const model of [11,15,16,17,18,19,20,21,22,23,24]){
    const moto=Qr(model,garagePaint[4],1);
    assert.equal(moto.wheels.length,[17,21,22,24].includes(model)?0:2);
    const rider=moto.body.getObjectByName("Bike pilot");
    assert.equal(!!rider,[11,16,17,18,19,20,23,24].includes(model));
    if(rider){
      assert(rider.getObjectByName("Pilot Armour")&&rider.getObjectByName("Pilot Leathers"));
      assert(rider.children.length<=4);
      assert(rider.children.every(mesh=>mesh.geometry.attributes.position.array.every(Number.isFinite)));
    }
    for(const wheel of moto.wheels){
      const cap=wheel.roll.getObjectByName("Disc Tinted wheel cover")||wheel.roll.getObjectByName("Rim Tinted wheel cover");
      if(model===15){
        assert(cap?.material.transparent&&!cap.material.depthWrite);
        assert(cap.material.opacity>.3&&cap.material.opacity<.65);
        const paint=moto.body.children.find(m=>m.material?.name==="Team lacquer");
        assert(paint&&!paint.material.transparent);
      }else assert(!cap);
      if(model===19){
        const disc=wheel.roll.getObjectByName("Disc Solid enamel");
        assert(disc&&!disc.material.transparent&&disc.material.opacity===1);
        assert(disc.material.color.equals(new ol(garagePaint[4])));
      }
    }
    if([16,18,20].includes(model)){
      const [front,rear]=moto.wheels;
      const hull=chassisHulls[model].vertices;
      assert(hull[1]/Bt>=front.radius-front.hub.position.z-1e-6);
      assert(-hull[7]/Bt>=rear.radius+rear.hub.position.z-1e-6);
      assert.equal(!!front.roll.getObjectByName("Disc Jackal enamel"),model===16);
      if(model===18)assert(moto.wheels.every(w=>w.roll.name==="Annular drive"&&w.roll.getObjectByName("Dune Ember")));
      if(model===16)moto.body.traverse(part=>{
        assert.notEqual(part.material?.color?.getHex(),0xf1c873,"No gold Jackal pinstripe");
      });
      assert(moto.body.children.some(m=>m.material?.name==="Team lacquer"));
      assert(moto.jets.every(j=>j.plume.position.y>rear.radius*2-.83||Math.abs(j.plume.position.x)>.74));
    }
    if(model===17){
      for(const boost of [false,true]){
        driveGlow(moto,boost?1:.38,boost?30:0,0,boost,boost?1:0,true,true);
        for(const {plume} of moto.jets){
          assert.equal(Math.abs(plume.position.x),.59);
          const radius=plume.geometry.attributes.position.getX(0)*plume.scale.x;
          assert(radius>.30&&radius<.53,"Comet jet fits the turbine collar");
        }
      }
    }
    const single=model===21||model===22||model===24;
    assert.equal(moto.jets.length,single?1:2);
    if(single){
      assert.equal(moto.jets[0].plume.position.x,0);
      const world=new it();world.add(moto.group);
      const lights=raceLighting(world,[moto],0xffffff);
      lights(1,[{i:0,driving:true,power:1,v:24}],1,3,false);
      const wake=world.getObjectByName("Turbo wakes").geometry.attributes.color;
      assert(wake.getW(0)>0&&wake.getW(wake.count/2)===0);
      world.remove(moto.group);Mm(world);
    }
    if(model===11){
      const [front,rear]=moto.wheels;
      assert(front.radius>1.25&&rear.radius>front.radius);
      assert(front.roll.getObjectByName("Vesper rim Light strips"));
      assert(moto.jets.every(j=>j.plume.position.y-.244>rear.radius*2-.83));
      assert.equal(garagePaint[conceptPaint[11]],"#202226");
      assert.equal(driveColours[11],0xff1429);
      for(const roll of [-.36,.36]){
        moto.body.rotation.z=roll;moto.body.position.y=.835;
        settleWheels(moto);moto.group.updateMatrixWorld(true);
        for(const wheel of moto.wheels)assert(Math.abs(wheel.hub.getWorldPosition(new hi()).y-wheel.radius-.005)<1e-6);
      }
    }
    if(model===19){
      const [front,rear]=moto.wheels;
      const glass=moto.body.getObjectByName("Scarlet windscreen");
      assert(glass.material.transparent&&!glass.material.depthWrite&&glass.material.opacity<.7);
      glass.geometry.computeBoundingBox();
      const bounds=glass.geometry.boundingBox;
      assert(bounds.max.y>3.4&&bounds.max.z<-.4&&bounds.min.z< -3.63&&bounds.min.z> -3.72);
      assert(glass.geometry.attributes.normal.array.every(Number.isFinite));
      for(const col of [1,2,3])for(let i=1;i<scarletScreen.length-1;i++){
        const a=scarletScreen[i-1],b=scarletScreen[i],c=scarletScreen[i+1];
        const slope=(u,v)=>Math.atan2(v[col]-u[col],v[0]-u[0]);
        assert(Math.abs(slope(a,b)-slope(b,c))<.055,"Continuous Scarlet visor curve");
      }
      for(let i=1;i<scarletCowl.length;i++){
        const [a,b,,h]=scarletCowl[i-1],[c,d,,H]=scarletCowl[i];
        for(let step=0;step<=20;step++){
          const f=step/20,z=a+(c-a)*f,y=(b-h)*(1-f)+(d-H)*f;
          assert(Math.hypot(z-front.hub.position.z,y-front.hub.position.y)>front.radius+.035,"Scarlet tyre clearance");
        }
      }
      assert(front.radius>rear.radius&&rear.hub.position.z-front.hub.position.z>6.3);
      assert(moto.jets.every(j=>j.plume.position.y>rear.radius*2-.83));
    }
    assert(moto.jets.every(j=>j.plume.position.z>3.9&&j.orb.position.y===j.plume.position.y));
    const proxy=distantBody(moto,model,garagePaint[4]);
    assert(proxy.geometry.attributes.position.array.every(Number.isFinite));
    if(rider){
      proxy.geometry.computeBoundingBox();
      assert(proxy.geometry.boundingBox.max.y>ridingPoses[model].head[1]);
    }
    Mm(moto.group);
    Qi=0;le=model;an(false);beginCountdown();_l="race";Fe=2;Ym=false;
    assert.equal(El.model,model);assert.equal(re.length,16);
    N6.KeyW=true;N6.ArrowRight=true;
    for(let j=0;j<40;j++){ym(.012);f2(.012)}
    N6.KeyW=N6.ArrowRight=false;
    assert(El.v>0&&Number.isFinite(El.x)&&El.s>0);
    assert(window.testShip.body.matrixWorld.elements.every(Number.isFinite));
    It();
  }
  for(const model of [25,26,27,28,29]){
    Qi=0;le=model;an(false);beginCountdown();_l="race";Fe=2;Ym=false;
    assert.equal(El.model,model);
    N6.KeyW=true;
    for(let j=0;j<40;j++){ym(.012);f2(.012)}
    N6.KeyW=false;
    assert(El.v>0&&Number.isFinite(El.x)&&El.s>0);
  }
  console.log("Osprey tail, eleven bike starts and Kirbi, Lance, Mistral, Sind and Shade launches passed");
  const skylance=Qr(6,garagePaint[0],1);
  assert.equal(skylance.wheels.length,2);
  assert(skylance.wheels.every(w=>w.roll.getObjectByName("Skylance turbine Rally alloy")));
  skylance.body.traverse(part=>{
    if(part.geometry?.type==="CylinderGeometry"&&part.position.x===0&&part.position.z===.28)
      assert(part.position.y<1,"No raised centre cylinder on Skylance");
  });
  Mm(skylance.group);
  Qi=0;le=6;an(false);beginCountdown();_l="race";Fe=2;Ym=false;re=[El];
  const gridX=El.x,gridS=El.s;
  for(const key of ["ArrowLeft","KeyD","KeyZ","KeyX"]){
    N6[key]=true;
    for(let frame=0;frame<60;frame++)ym(.012);
    N6[key]=false;
    assert.equal(El.v,0);assert.equal(El.s,gridS);assert.equal(El.x,gridX);assert.equal(El.dx,0);
  }
  N6.ArrowRight=true;N6.KeyW=true;
  for(let frame=0;frame<30;frame++)ym(.012);
  assert(El.v>0&&El.x>gridX,"Steering responds as soon as the vehicle rolls");
  N6.KeyW=false;N6.KeyS=true;
  for(let frame=0;frame<50;frame++)ym(.012);
  assert.equal(El.v,0);assert.equal(El.dx,0);
  const stopped=El.x;
  for(let frame=0;frame<60;frame++)ym(.012);
  assert.equal(El.x,stopped);
  console.log("Skylance centreline and stationary steering, launch and braking passed");
  N6.ArrowRight=N6.KeyS=false;
  setPresentation("vehicleCamera",true);
  for(const id of [0,7,10]){
    It();Qi=id;le=id===7?10:0;an(false);beginCountdown();_l="race";
    El.v=23;
    const bend=qi.reduce((a,b,i)=>Math.abs(b.turn)>Math.abs(qi[a].turn)?i:a,0);
    for(const side of [-1,1]){
      El.x=side*.75;El.lean=side*.28;El.noseYaw=side*.19;
      El.s=bend+.25;
      for(let k=0;k<cameraCycle.length;k++){
        if(cameraCycle[k]>=4)continue;
        xm(k);f2(.016);
        const camera=window.lastCamera,ship=window.testShip;
        camera.updateMatrixWorld();
        const pivot=ship.body.getWorldPosition(new bc());
        const lower=new Nl(),upper=new Nl(),uv=pivot.clone().project(camera).multiplyScalar(.5).addScalar(.5);
        racerBounds(ship.body,camera,lower,upper,new bc());
        assert(lower.x<uv.x&&uv.x<upper.x&&lower.y<uv.y&&uv.y<upper.y,"Sharp chassis in "+Oc[k]);
        assert(Math.abs(pivot.clone().project(camera).x)<1e-6,"Centred "+Oc[k]+" on "+Je[id][0]);
        const relative=camera.position.clone().sub(pivot).applyQuaternion(ship.group.quaternion.clone().multiply(El.followPose.heading).invert());
        assert(relative.z>0&&Math.abs(relative.x)<1e-6,"Behind vehicle in "+Oc[k]);
      }
    }
  }
  setPresentation("vehicleCamera",false);
  console.log("All four external cameras centred at both track edges on bends");
}

function exerciseDuels(){
  ft=false;commentary=true;assistant=false;
  _l="race";Fe=Vm=10;lastCall=-100;
  const player={i:0,v:20,s:31,x:0,nearby:[]},nova={i:2,name:"Nova",s:33,x:.33,v:20,dx:0};
  const sample=(gap,dt)=>{nova.s=player.s+gap;Fe+=dt;Vm+=dt;trackExchange(player,nova)};
  sample(2,0);sample(-.2,.1);sample(.4,.1);sample(-1,.07);sample(1,.07);
  assert.equal(player.battles[2].changes,0);
  for(let k=0;k<5;k++){
    const gap=k%2?1.4:-1.4;
    sample(gap,.1);sample(gap,.2);sample(gap,.1);
    assert.equal(player.battles[2].changes,k+1);
    assert.equal((k%2?player:nova).counterId,k%2?2:0);
  }
  assert.equal(player.radio.line,"Five position changes with Nova.");
  const voices=[{name:"Daniel",localService:true,lang:"en-GB"},{name:"Serena Enhanced",localService:true,lang:"en-GB"}];
  speechSynthesis.getVoices=()=>voices;
  assert.equal(lyraVoice(voices),voices[1]);
  battleRadio(player);assert.equal(spoken.text,"Five position changes with Nova.");
  assert.equal(spoken.voice,voices[1]);stopCall();
  const lines=speechSynthesis.lines.length;
  player.nearby=[{v:20,x:-.4,s:31},{v:20,x:.4,s:31}];
  Fe+=7;Vm+=7;battleRadio(player);assert(!spoken);Fe+=.2;battleRadio(player);
  assert.equal(spoken.text,"Three wide. Hold your line.");stopCall();
  battleRadio(player);assert.equal(speechSynthesis.lines.length,lines+1);
  queueBattle(player,"Three wide. Hold your line.",3,"wide");
  player.nearby=[];Fe+=.25;Vm+=.25;battleRadio(player);
  assert.equal(player.radio,null);
  {
    const savedTurn=qi[Pe(ie(player.s)+5)].turn;
    qi[Pe(ie(player.s)+5)].turn=.7;
    player.nearby=[{name:"Nova",s:player.s-2,v:25,x:.34}];
    Fe+=8;Vm+=8;battleRadio(player);
    assert.equal(spoken.text,"Nova on the inside.");stopCall();
    qi[Pe(ie(player.s)+5)].turn=savedTurn;
  }
  setPresentation("announcer",false);
  radioOptions()[3](2);assert.equal(lyraVoice(voices),voices[0]);
  assert.equal(voiceChoice,"");pl("setup").onclick();pl("testRadio").onclick();
  assert.equal(spoken.voice,voices[0]);assert(!assistant&&!commentary);stopCall();
  const follower={s:20,x:.07,v:23,nearby:[nova]};
  Object.assign(nova,{s:23,x:.12,v:20});
  assert(passingLine(follower,nova,{width:1},.5,.75,true)<0);
  follower.nearby.push({s:15,x:-.26,dx:0,v:31});
  assert(passingLine(follower,nova,{width:1},.5,.75,true)>0);
  const road=qi[20],spec={i:4,model:4,jet:0,energy:50,slot:6,x:0,dx:0,s:38,v:19,nearby:[],item:1,crossings:1};
  rivalId=spec.i;Oe=true;
  const a={...spec},b={...spec};El.s=2;raceRival(a,road,20,.01);
  El.s=420;raceRival(b,road,20,.01);
  assert.equal(a.v,b.v);assert.equal(a.energy,b.energy);assert.equal(a.jet,b.jet);
  const far={i:1,s:27,x:0},near={i:2,s:24,x:.05};
  re=[player,far,near];player.s=20;L6=true;
  draftPass(player,.1,true,0);assert.equal(player.draftTarget,near);
  console.log("Five exchanges, nose jitter, radio priority, voice independence, cutbacks, closing traffic, pace independence and closest wake passed");
}

// Diagnostic only. Never require a particular race outcome or pass count.
function sampleDuelRaces(){
 ft=true;Ym=true;Ne=false;ma=1;le=10;
 for(const id of [0,8,12]){
  Qi=id;Ha=Um();an(false);beginCountdown();
  for(let i=0;i<20000&&_l!=="end"&&!El.done;i++){
   const road=qi[Pe(Math.floor(El.s))],desired=road.turn*.39;
   const steer=road.turn*1.46*(El.v/24)**2+(desired-El.x)*5-El.dx*.35;
   N6.ArrowRight=steer>.3;N6.ArrowLeft=steer<-.3;
   ym(.016);
  }
  assert(El.done>0);
  const pairs=re.flatMap(r=>(r.battles||[]).filter(p=>p?.changes>=2));
  const passes=El.battles.map((p,j)=>p?.changes?Pr[j]+" "+p.changes:"").filter(Boolean);
  console.log(Je[id][0],"player exchanges",passes.join(", "),"repeat pairs",pairs.length);
  It();
 }
}

function exerciseMomentum(){
  for(const hz of [30,60,120]){
    const car={v:26,x:0,s:Gc-.1,model:0},road={width:1};
    const offset=(2*chassisHulls[0].span+.4)/De;
    const rival={v:36,x:offset,s:.1,model:0};
    assert(closeRush(car,road,rival)>0);
    rival.x=-offset;assert(closeRush(car,road,rival)<0);
    rival.phase=true;assert.equal(closeRush(car,road,rival),0);
    rival.phase=false;
    for(let k=0;k<hz/10;k++)passingPressure(car,[car,rival],road,Cc,1/hz);
    assert(car.airPulse<-.6);assert.equal(car.x,0);
    for(let k=0;k<hz;k++)passingPressure(car,[car],road,Cc,1/hz);
    assert(Math.abs(car.airPulse)<.001);
    speedLens(car,0,false);car.v=37;
    for(let k=0;k<hz/2;k++)speedLens(car,1/hz,true);
    assert(Math.abs(car.lensSpeed-16.18)<.06);
    car.v=20;assert(speedLens(car,1/hz,true)>14);
    assert.equal(speedLens(car,0,false),20*.34);
  }
  for(const hz of [30,60,120]){
    const car={v:34},dt=1/hz;
    momentumLoss(car,dt,true,28,36,8*dt,false);
    for(let i=1;i<=5*hz;i++){
      const old=car.v;
      car.v-=Math.min(car.v-28,momentumLoss(car,dt,false,28,36,8*dt,false));
      assert(car.v<=old&&car.v>=28);
      if(i===hz)assert(car.v>32);
      if(i===2.1*hz)assert(Math.abs(car.v-31)<1e-6);
    }
    assert.equal(car.v,28);assert.equal(car.momentum,0);
  }
  // Check line quality at the same speed and bend, mirrored in both directions.
  for(const side of [-1,1]){
    const run=(x,dx)=>{
      const car={v:35,momentum:momentumSeconds,x:x*side,dx:dx*side};
      for(let k=0;k<120;k++)car.v-=momentumLoss(car,1/60,false,28,36,8/60,false,side*.6);
      return car.v;
    };
    const clean=run(.35,.12);
    assert(clean>31.5&&run(-.65,.12)<clean-1&&run(.35,1.6)<clean-1);
  }
  const bend={v:35,momentum:momentumSeconds};
  assert.equal(momentumLoss(bend,.1,false,28,34,1,false),1);
  assert(bend.momentum>4&&bend.momentum<momentumSeconds);
  bend.v=34;
  assert(momentumLoss(bend,.1,false,28,34,1,false)<1);
  // Drive an isolated straight to measure actual speed after releasing B.
  Qi=0;le=0;an(false);beginCountdown();_l="race";Fe=2;Ym=true;apex.autoBoost=false;
  re=[El];El.s=11;El.x=0;El.energy=88;El.v=28;
  for(const road of qi){
    Object.assign(road,{turn:0,limit:36,air:0,seaLane:false,pad:null,lane:null});
    road.f.y=0;
  }
  N6.KeyB=true;
  for(let i=0;i<35;i++)ym(.01);
  const peak=El.v,reserve=El.energy;
  assert(peak>35&&peak<=36);
  N6.KeyB=false;
  let expected=reserve;
  for(let i=0;i<100;i++){
    expected-=El.v*.01*.053*dynamics(El).draw;
    ym(.01);
  }
  assert(Math.abs(El.energy-expected)<1e-6,"Only normal running energy after boost");
  assert(!El.burst&&El.v>peak-1.2);
  const after=El.v;
  for(let i=0;i<240;i++)ym(.01);
  assert(El.v>Yr()+.3);
  for(let i=0;i<100;i++)ym(.01);
  assert(Math.abs(El.v-Yr())<.01);
  console.log("Peak / after one second / cruise",peak,after,El.v);
  for(const cause of ["brake","drag","wall","corner"]){
    El.v=34;El.momentum=momentumSeconds;El.safe=El.shield=El.phase=0;
    if(cause==="brake")N6.KeyS=true;
    if(cause==="drag")El.drag=1;
    if(cause==="corner")qi[Math.floor(El.s)].limit=qi[Math.ceil(El.s)].limit=20;
    if(cause==="wall")barrierContact(El,false);
    ym(.01);assert.equal(El.momentum,0,cause);assert(El.v<33.95);
    El.wallSide=0;El.drag=0;N6.KeyS=false;
  }
  console.log("Clean boost carry, frame rates, brake, wall, drag and corner limits passed");
}

function exerciseRoads(){
  function checkAzure(track,scene){
    assert.equal(track.length,1680);
    assert(timeKey(5).endsWith(".azure-lagoon"));
    assert(track.filter(t=>t.dive).length===551);
    assert(track.filter(t=>t.seaLane).every(t=>t.width>1.7&&!t.dive));
    assert(!scene.getObjectByName("Kairo Casino"));
    assert(scene.getObjectByName("Reef guidance lights"));
    const pool=new it(),point=(j,x)=>track[j].pos.clone().addScaledVector(track[j].right,x*De*track[j].width/15);
    const update=azureBuoys(pool,track,point),cone=pool.getObjectByName("Floating cone");
    const k=track.findIndex((t,j)=>t.seaLane&&j%3===0);
    const boat={i:0,model:0,s:k-1,x:-.7,v:28,dx:0},view=track[k].pos;
    update(0,view,boat,"demo");const home=cone.position.clone();
    boat.s=k+1;update(.08,view,boat,"demo");update(.25,view,boat,"demo");
    assert(cone.position.distanceTo(home)>2&&boat.v===28);
    for(let t=.35;t<4;t+=.1)update(t,view,boat,"demo");
    assert(cone.position.distanceTo(home)<.3);
    const wake=surfaceTrails(pool,track,5);
    wake([boat],0,false);wake([boat],.05,false);
    for(const name of ["Sea spray","Sea droplets","Foam trail"])assert(pool.getObjectByName(name).visible);
    const stage=scene.getObjectByName("Azure · Breakwater");
    const eye=track[reef.lagoon+50].pos,arena=new it(),fight=azureDuel(arena);
    const centre=arena.getObjectByName("Azure · Breakwater");
    assert(stage&&stage.position.equals(centre.position));
    const fist=centre.getObjectByName("Silverback fist"),jaw=centre.getObjectByName("Reefbreaker jaw");
    const poses=new Set(),bites=new Set();
    for(let k=0;k<64;k++){
      fight(k/10,eye,{raceTime:k/10},"replay");
      centre.updateMatrixWorld(true);
      poses.add(fist.rotation.z);bites.add(jaw.rotation.z);
      for(const name of ["Silverback","Reefbreaker","Reefbreaker tail"]){
        const part=centre.getObjectByName(name);
        const box=new t$().setFromObject(part,true);
        const x=Math.max(Math.abs(box.min.x-stage.position.x),Math.abs(box.max.x-stage.position.x));
        const z=Math.max(Math.abs(box.min.z-stage.position.z),Math.abs(box.max.z-stage.position.z));
        assert(Math.hypot(x,z)<340,name+" clears the road");
      }
    }
    assert(poses.size>20&&bites.size>5);
    // Project the animated heads from the standard widescreen chase position
    // and ray-test the course so a tower or bridge cannot hide the fight.
    const chase=new te(61,16/9,.1,2000);
    scene.updateMatrixWorld(true);
    for(const j of [35,45,55,65,75]){
      const road=track[reef.lagoon+j];
      chase.position.copy(road.pos).addScaledVector(road.f,-16.8).addScaledVector(road.u,7);
      chase.up.copy(road.u);
      chase.lookAt(road.pos.clone().addScaledVector(road.f,31).addScaledVector(road.u,2));
      chase.updateMatrixWorld(true);
      fight(j/10,chase.position,{raceTime:j/10},"replay");
      centre.updateMatrixWorld(true);
      for(const name of ["Silverback brow","Coral crest"]){
        const target=centre.getObjectByName(name).getWorldPosition(new hi());
        const screen=target.clone().project(chase);
        assert(Math.abs(screen.x)<.35&&Math.abs(screen.y)<.83&&screen.z<1,name+" framing at "+j);
        const ray=new Tt(chase.position,target.clone().sub(chase.position).normalize());
        const probe={ray,near:0,far:chase.position.distanceTo(target)};
        scene.traverseVisible(mesh=>{
          if(mesh===stage||!mesh.isMesh||stage.getObjectById(mesh.id))return;
          const hits=[];
          mesh.raycast(probe,hits);
          assert(!hits.length,name+" blocked at "+j+" by "+mesh.name+" at "+hits[0]?.distance);
        });
      }
    }

    fight(0,new hi(2100,50,1800),{},"menu");assert(!centre.visible);
  }
  function checkBaySpiral(track,scene){
    const upper=track.filter(t=>t.sector==="Upper spiral"),lower=track.filter(t=>t.sector==="Lower spiral");
    assert(upper.length>180&&upper.length===lower.length);
    assert(timeKey(0).endsWith(".breakwater"));
    assert(scene.getObjectByName("Kairo double deck bridge"));
    assert(!scene.getObjectByName("Silverback"));
    const casino=scene.getObjectByName("Kairo Casino");
    assert(casino&&casino.getObjectByName("Kairo marquee"));
    const testScene=new it(),spin=kairoCasino(testScene);
    const rotor=testScene.getObjectByName("Revolving gallery");
    spin(0,null,{raceTime:0},"replay");const before=rotor.rotation.y;
    spin(1,null,{raceTime:1},"replay");assert(rotor.rotation.y>before&&rotor.rotation.y-before<.1);
    const ends=[],quad=(...q)=>ends.push(q);
    for(const side of [-1,1]){
      ends.length=0;
      const at=(x,y)=>new hi(x,y,0);
      assert(bayBlock(track,1,side,at,at,{quad},{quad})>5);
      assert(ends.some(([a,b])=>a.x===side*21&&b.x===side*46&&a.y===5));
      assert(ends.some(([a,b,c])=>a.y>5&&a.y===b.y&&b.y===c.y&&c.x===side*46));
    }
    for(const level of [upper,lower]){
      let rotation=0;
      for(let j=0;j<level.length;j++){
        const a=level[j],b=level[(j+1)%level.length];
        const u=a.f.clone().setY(0).normalize(),v=b.f.clone().setY(0).normalize();
        const angle=Math.atan2(u.clone().cross(v).y,u.dot(v));
        assert(angle>0&&angle<.05);
        rotation+=angle;
      }
      assert(Math.abs(rotation-2*Math.PI)<.001);
      assert(level[0].pos.distanceTo(level[level.length/2].pos)>590);
    }
    for(let j=0;j<upper.length;j++){
      const gap=upper[j].pos.clone().sub(lower[j].pos);
      assert(Math.hypot(gap.x,gap.z)<.01&&gap.y>75);
    }
    const deck=track.filter(a=>a.bridge);
    for(let i=0;i<deck.length;i++){
      const a=deck[i];
      if(i){
        const b=deck[i-1];
        assert(Math.abs(a.pos.distanceTo(b.pos)-track.step)<1);
        assert(a.f.angleTo(b.f)<.08,"Ramp kink at "+i);
      }
      for(let j=i+14;j<deck.length;j++){
        const b=deck[j];
        if(Math.hypot(a.pos.x-b.pos.x,a.pos.z-b.pos.z)<55)assert(a.pos.y-b.pos.y>45);
      }
    }
    console.log("Kairo Bay double spiral, ramp joins and clearance passed");
  }

  for(const id of schedule){
    const track=yc(id),scene=new it(),n=track.length;
    or(scene,id,track,true);
    if(id===0)checkBaySpiral(track,scene);
    if(id===5)checkAzure(track,scene);
    if(id===6)scene.traverse(o=>{
      if(o.isPoints)assert(![540,960,312].includes(o.geometry.attributes.position.count));
    });
    if(id===31)for(const p of falPassages){
      assert(scene.getObjectByName(p.name+" tunnel"));
      for(const label of [" LED walls"," roof lights"]){
        const mesh=scene.getObjectByName(p.name+label);
        assert(mesh?.material.map&&mesh.geometry.attributes.position.array.every(Number.isFinite));
      }
      assert(track.filter(t=>t.tunnel&&t.sector===p.name).length>10);
    }
    const roads=scene.children.filter(m=>m.name==="Racing surface");
    assert(roads.length);
    const rows=new Map(),surface=track.ribbon||track;
    const surveyIndex=track.ribbon&&new Map(surface.map((t,i)=>[Math.round(t.m*4*falData.road.length/surface.metres),i]));
    for(const mesh of roads){
      const {position,normal,uv,color}=mesh.geometry.attributes;
      assert(mesh.geometry.index&&position.count===normal.count);
      for(let i=0;i<position.count;i++){
        const j=surveyIndex?surveyIndex.get(Math.round(uv.getY(i)*4*falData.road.length/surface.repeats)%(4*falData.road.length)):Math.round(uv.getY(i)*4)%surface.length;
        const k=Math.round(uv.getX(i)*10);
        const p=new hi().fromBufferAttribute(position,i),v=new hi().fromBufferAttribute(normal,i);
        assert(Math.abs(v.length()-1)<1e-5&&v.dot(surface[j].u)>.09);
        const expected=track.ribbon?falPoint(surface[j],(k-5)/5):track[j].pos.clone().addScaledVector(track[j].right,(k*3-15)*wc*track[j].width);
        assert(p.distanceTo(expected)<.002,Je[id][0]+" road position "+j);
        if(i<11||i>=position.count-11||uv.getY(i-11)!==uv.getY(i)-.25||uv.getY(i+11)!==uv.getY(i)+.25){
          const key=j*11+k,values=[...p.toArray(),...v.toArray(),color.getX(i),color.getY(i),color.getZ(i)];
          if(rows.has(key))assert.deepEqual(values,rows.get(key),Je[id][0]+" join "+j);
          rows.set(key,values);
        }
      }
    }
    Mm(scene);
    if(id!==8)continue;
    for(const lane of [-1,-.75,-.5,0,.5,.75,1]){
      const edge=j=>{
        const t=track[(j+n)%n];
        return t.pos.clone().addScaledVector(t.right,lane*De*t.width);
      };
      for(let j=0;j<n;j++){
        const t=track[j],p=edge(j),a=p.clone().sub(edge(j-1)),b=edge(j+1).sub(p);
        assert(!t.air&&!t.launch&&t.width>=1.4);
        assert(b.dot(t.f)>3,"Plymouth folded edge "+j);
        assert(Math.abs(b.y-a.y)<.16,"Plymouth bump "+j);
        assert(Math.abs(b.y/b.length())<.16,"Plymouth grade "+j);
      }
    }
    // Sweep the full lap at fixed low, race and boost speeds, one physics tick at a time.
    for(const speed of [12,24,36])for(const x of [-.8,0,.8]){
      const car={...El,x,v:speed,heave:0,heaveRate:0,takeoff:0,trim:0};
      let last;
      for(let tick=0;tick<=Math.ceil(n*120/speed);tick++){
        car.s=tick*speed/120;
        const j=Math.floor(car.s)%n,t=track[j],next=track[(j+1)%n];
        rideControl(car,t,next,1/120,0);
        const right=new hi(1,0,0).applyQuaternion(t.q.clone().slerp(next.q,car.s%1));
        const y=spaPoint(track,car.s).y+right.y*x*De*widthAt(t,next,car.s%1)+car.heave;
        assert(!car.takeoff&&Number.isFinite(y)&&Math.abs(car.heave)<.14);
        if(last!=null)assert(Math.abs(y-last)<.5,"Plymouth high-speed step "+t.sector);
        last=y;
      }
    }
    console.log("Plymouth edge, grade and ride checks passed");
  }
  console.log("Road positions, colours and smooth lighting at batch joins passed on all 30 circuits");
}

function exerciseRiviera(){
  assert(!schedule.includes(1)&&!championshipOrder.includes(1)&&yc(1).polar);
  assert.equal(championshipOrder[4],31);
  assert.notEqual(timeKey(1),timeKey(31));
  assert.notEqual(trialKey(1),trialKey(31));
  an(true);
  const legacy=readSeason();
  const order=championshipOrder.map(id=>id===31?1:id),grid=Array.from({length:16},(_,j)=>j);
  memorySeason={...legacy,order,circuit:1,round:4,grid,standings:grid,qualifying:grid};
  const saved=readSeason();
  assert.equal(resumeCircuit(saved),31);assert(!saved.qualifying);
  assert.deepEqual(saved.points,legacy.points);assert.deepEqual(saved.order,championshipOrder);
  memorySeason=null;It();
  Qi=31;an(false);_l="race";Ym=true;
  const track=qi,n=track.length;
  assert.equal(re.length,16);assert.equal(falData.road.length,14766);assert(track.ribbon.length>14766);
  assert.equal(track.zones.length,5);assert.equal(track.step*n,26579.64);
  assert.equal(falData.buildings.length,5794);
  // Two of the widest hulls must fit, with clearance, even on High Street.
  const hull=Math.max(...chassisHulls.map(h=>h.span));
  assert(Math.min(...track.ribbon.map(t=>t.width*De))>3*hull);
  let peak=0,pace=0;
  for(let j=0;j<n;j++){
    const a=track[j],b=track[(j+1)%n];
    const angle=Math.abs(Math.atan2(a.f.x*b.f.z-a.f.z*b.f.x,a.f.x*b.f.x+a.f.z*b.f.z));
    peak=Math.max(peak,angle*Math.max(roadLimit(track,j,true),roadLimit(track,j+1,true)));
    pace+=1/a.limit;
    assert(a.limit*a.limit-b.limit*b.limit<=21.00001);
    assert(b.limit*b.limit-a.limit*a.limit<=24.00001);
  }
  assert(peak<2.6&&pace>220&&pace<295);
  assert(Math.max(...track.map(t=>t.limit))===26);
  assert(Math.abs(track[11].m-54)<.1);
  assert(track.ribbon[track.finishIndex].pos.distanceTo(track[11].pos)<.001);
  for(let slot=1;slot<=16;slot++){
    const t=track.sample(sa(slot,track).s);
    assert(track.ribbon[track.offsets[Math.floor(track.rowAt(sa(slot,track).s))]].deck);
    assert(t.width*De/falScale>5.4);
  }
  for(let m=115;m<=300;m+=2)assert(track.sample(track.toTick(m)).width*De/falScale>6.4);
  const hairpin=track.toTick(3616);
  const apex=Math.min(...track.filter(t=>Math.abs(t.m-3616)<25).map(t=>t.limit));
  console.log("Penmere apex",apex);
  assert(apex<2.6);
  for(const [i,row] of track.rows.entries())if(row[7])assert(row[5]>=falData.road[i][5]);
  console.log("Falmouth boosted heading rate",peak,"rad/s, speed-limit lap",pace,"seconds");
  const edge=(j,x)=>falPoint(track.ribbon[(j+track.ribbon.length)%track.ribbon.length],x);
  for(const [i,t] of track.ribbon.entries()){
    assert(t.width*De>2*hull+1);
    for(const side of [-1,1]){
      const a=edge(i,side),before=a.clone().sub(edge(i-1,side)),after=edge(i+1,side).sub(a);
      before.y=after.y=0;
      assert(before.angleTo(after)<Math.PI/30,"Angular kerb "+i+" "+before.angleTo(after));
    }
  }
  const savedView=en;
  setPresentation("vehicleCamera",true);
  // Both steering directions at the sharp bend near 3616 m, including full lock.
  for(const name of ["Far","Wide","Close","Chase"]){
    xm(Oc.indexOf(name));
    for(const side of [-1,1])for(let j=-12;j<=12;j++){
      El.s=hairpin+j*.1;El.x=side*.68;El.noseYaw=side*.39;
      f2(1/60);
      const ship=window.testShip;
      const behind=window.lastCamera.position.clone().sub(ship.group.position);behind.y=0;
      const back=new hi(0,0,1).applyQuaternion(ship.body.quaternion).applyQuaternion(ship.group.quaternion);back.y=0;
      assert(behind.angleTo(back)<.07,name+" chase angle "+behind.angleTo(back));
      window.lastCamera.updateMatrixWorld();
      assert(Math.abs(ship.body.getWorldPosition(new hi()).project(window.lastCamera).x)<1e-5,name+" centred");
    }
  }
  El.noseYaw=0;El.followPose=null;
  xm(savedView);
  // A steady lane must stay aligned even with steering applied to balance
  // the corner. Compare the rendered nose against actual nearby road points.
  const originalMotion={v:El.v,dx:El.dx,noseYaw:El.noseYaw};
  const body=new ni();
  let maxError=0;
  for(const x of [-.68,0,.68])for(let j=0;j<track.length*10;j++){
    const s=j/10;
    falPose(track,body,s,x);
    const travel=falPoint(track.sample(s+.045),x).sub(falPoint(track.sample(s-.045),x));
    maxError=Math.max(maxError,travel.angleTo(new hi(0,0,-1).applyQuaternion(body.quaternion)));
  }
  console.log("Worst Falmouth lane heading error",maxError*180/Math.PI,"degrees");
  assert(maxError<.045);
  for(const dx of [-.55,0,.55]){
    Object.assign(El,{s:hairpin,x:.38,v:roadLimit(track,hairpin),dx,noseYaw:.26});
    f2(1/60);
    const ship=window.testShip,step=.004;
    const point=t=>falPoint(track.sample(El.s+t*El.v),El.x+t*dx/track.sample(El.s).width);
    const nose=new hi(0,0,-1).applyQuaternion(ship.body.quaternion).applyQuaternion(ship.group.quaternion);
    assert(nose.angleTo(point(step).sub(point(-step)))<.06,"Nose tracks the occupied lane");
  }
  Object.assign(El,originalMotion);
  // Cover the same distance at 60 Hz. Subdivide where a 0.1 tick step would
  // exceed the local boosted speed limit (about triple the limit at Penmere).
  // Sample both edges and check that bank never rolls the chase horizon.
  for(const name of ["Far","Wide"]){
    xm(Oc.indexOf(name));
    for(const m of [553,1120,2635,3616,6078]){
      for(const side of [-1,1]){
        let last;
        const mid=track.toTick(m);
        for(let s=mid-2.4;s<=mid+2.4;s+=Math.min(.1,roadLimit(track,s,true)/60)){
          El.s=s;El.x=side*.58;
          f2(1/60);
          const camera=window.lastCamera;
          camera.updateMatrixWorld();
          const screen=window.testShip.body.getWorldPosition(new hi()).project(camera);
          assert(Math.abs(screen.x)<.42&&Math.abs(screen.y)<.85,"Keep racer in view");
          assert(Math.abs(new hi(1,0,0).applyQuaternion(camera.quaternion).y)<1e-5);
          if(last)assert(last.angleTo(camera.quaternion)<.09,name+" yaw at "+m);
          last=camera.quaternion.clone();
        }
      }
    }
    El.s=11;El.x=0;El.noseYaw=-.35;
    for(let k=0;k<40;k++)f2(1/60);
    const left=window.lastCamera.getWorldDirection(new hi());
    El.noseYaw=.35;for(let k=0;k<40;k++)f2(1/60);
    const right=window.lastCamera.getWorldDirection(new hi());
    assert(right.sub(left).dot(track[11].right)>.1,"Steer the "+name+" camera");
    El.noseYaw=0;El.followPose=null;
  }
  xm(savedView);
  const clouds=window.lastScene.getObjectByName("Ardennes cloud cover");
  assert(clouds.position.y>=Math.max(...track.ribbon.map(t=>t.pos.y))+329);
  const camera=window.lastCamera.clone(),scene=window.lastScene;
  const display=scene.getObjectByName("Falmouth race display");
  assert(display&&display.parent.name==="Falmouth start gantry");
  const sky=scene.children.find(obj=>obj.userData.motion);
  const map=display.material.map,version=map.version;
  sky.userData.motion(1,track[11].pos,El,"count",2);
  sky.userData.motion(1.3,track[11].pos,El,"race",0);
  assert(map.version>=version+2);
  assert.equal(gridMessage("count",El),"START");
  assert.equal(gridMessage("race",{s:12}),"GO !");
  assert.equal(gridMessage("race",{s:track.length,crossings:raceLaps()}),"FINISH");
  const {x,y,z}=packetSite;
  for(const aspect of [16/9,9/16])for(const t of [3,3.7,4.4,5.1,5.79]){
    camera.aspect=aspect;flyover={t};gridTour(camera,track,El,0);
    assert(pl("tourTitle").textContent.includes("Packet Monument"));
    camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
    const dome=scene.children.find(obj=>obj.userData.motion);
    dome.userData.motion(t,camera.position,El,"count",0);
    scene.updateMatrixWorld(true);
    for(const height of [.1,4.8,9.66]){
      const point=new hi(x,y+height,z).multiplyScalar(falScale).project(camera);
      assert(Math.abs(point.x)<.8&&Math.abs(point.y)<.9&&point.z<1);
      if(height===.1)continue;
      const target=new hi(x,y+height-.15,z).multiplyScalar(falScale);
      const probe={ray:new Tt(camera.position,target.clone().sub(camera.position).normalize()),
        near:0,far:camera.position.distanceTo(target)-falScale};
      scene.traverseVisible(mesh=>{
        if(!mesh.isMesh||mesh===dome) return;
        const hits=[];mesh.raycast(probe,hits);
        assert(!hits.length,"Monument blocked at "+t+" by "+mesh.name+" at "+hits[0]?.distance);
      });
    }
  }
  flyover=null;
  console.log("Falmouth steering, framing and level chase horizon passed");
  const pair=re.slice(0,2);
  for(const m of [553,615,6078]){
    pair.forEach((r,i)=>Object.assign(r,{oldS:track.toTick(m)-i*.1,s:track.toTick(m)+i*.1,x:i?.48:-.48}));
    falTraffic();
    assert(pair[1].s>pair[0].s&&pair[0].x<-.45&&pair[1].x>.45);
  }
  const link=falData.buildings.find(b=>b[0]===656533927);
  assert.equal(link[6],"tunnel");
  for(const id of [656533924,656533926]){
    const other=falData.buildings.find(b=>b[0]===id);
    assert.equal(other[1].filter(([x,z])=>link[1].some(p=>x===p[0]&&z===p[1])).length,2);
  }
  for(const m of [6074.76,6078.32,6081.88]){
    const s=track.toTick(m),a=track.sample(s),t=track[Math.floor(s)];
    assert(Math.abs(a.m-m)<1e-6&&Math.abs(a.width*De/falScale-2.75)<1e-5);
    assert(a.bank.every(x=>x===0)&&t.guide===1&&!t.pickup&&!t.lane&&t.pad===null);
    assert(link[4]-a.pos.y/falScale>4);
  }
  let raised=0;
  for(let j=0;j<n;j++){
    const a=track[j];
    if(a.bank.some(k=>k>.15))raised++;
    const pose=new ni();
    for(const x of [-.68,0,.68]){
      falPose(track,pose,j,x);
      assert(pose.position.distanceTo(falPoint(a,x))<1e-5);
      assert(Math.abs(pose.quaternion.length()-1)<1e-5);
    }
  }
  assert(raised>50);
  for(let i=0;i<2;i++){
    const r=re[i],side=i?-1:1;
    r.s=track.toTick(17800+20*i);r.oldS=r.s;
    Object.assign(r,{x:side*falEdge(r),dx:side*2,v:21,strike:-1,nextImpact:0});
    Fe+=1;barrierContact(r,!!i);
    assert.equal(Math.sign(r.hedgeHit.key),side);
    El.s=r.s;f2(.016);
    const scene=window.lastScene;
    assert(scene.getObjectsByProperty("name","Hedge debris").some(m=>m.visible));
  }
  console.log("Riviera geometry, historic link, player and rival hedge strikes passed");
  It();Qi=31;an(false);Ym=true;_l="race";
  const seen=new Set();
  for(let tick=0;tick<85000&&_l==="race";tick++){
    const road=qi[Pe(Math.floor(El.s))];seen.add(road.sector);
    const steer=road.turn*1.46*(El.v/24)**2+(road.turn*.39-El.x)*5-El.dx*.35;
    N6.ArrowRight=steer>.3;N6.ArrowLeft=steer<-.3;
    ym(.012);
    if(tick%400===0){f2(.016);d2()}
    if(tick%2400===0)console.log("Riviera",Math.round(Fe),road.sector,Math.floor(El.s));
    for(const car of re){
      assert(Number.isFinite(car.s+car.x+car.v));
      if(car.s>15&&car.s<100)assert(car.s>car.oldS,"Opening grid stalled at "+car.s);
    }
  }
  assert(El.done&&El.laps.length===3);
  assert(seen.has("High Street tunnel")&&seen.has("Swanpool"));
  console.log("Completed three Riviera laps with 16 racers",El.laps);
}

function exerciseUpgrade(){
  Qi=31;an(false);Ym=true;_l="count";gridWaiting=true;
  const prefs=new Map(),savedStorage=localStorage;
  localStorage={getItem:k=>prefs.get(k)??null,setItem:(k,v)=>prefs.set(k,v)};
  const panel=pl("panel"),query=panel.querySelectorAll;
  const controls=Object.keys(presentationLabels).map(option=>({dataset:{option},selectedIndex:0}));
  panel.querySelectorAll=selector=>selector==="[data-option]"?controls:[];
  bindApex();
  for(const control of controls){
    control.onchange();
    assert.equal(JSON.parse(prefs.get("vecr.apex.1"))[control.dataset.option],0);
    control.selectedIndex=1;control.onchange();
  }
  panel.querySelectorAll=query;
  assert(flyover);f2(.016);
  assert(pl("tourStats").textContent.includes("km")&&pl("tourRegion").textContent===Je[Qi][1]);
  pl("tourBar").onclick();assert(!flyover&&gridWaiting);
  for(const [id,key,read] of gridSwitches){
    const button=pl(id),before=!!read();
    if(key==="tilt"){
      button.onclick();assert(!tiltOn&&!tiltPending);
      window.isSecureContext=true;window.DeviceOrientationEvent={};window.screen={};window.performance={now:()=>100};
      button.onclick();assert(tiltPending&&!tiltOn);
      readTilt({beta:0,gamma:0});assert(tiltOn&&button["aria-pressed"]==="true");
      button.onclick();assert(!tiltOn&&!tiltPending);
      continue;
    }
    button.onclick();
    assert.equal(!!read(),!before);
    assert.equal(button["aria-pressed"],String(!before));
    if(key in apex)assert.equal(JSON.parse(prefs.get("vecr.apex.1"))[key],+!before);
    else assert.equal(prefs.get("vecr."+key),String(+!before));
    button.onclick();assert.equal(!!read(),before);
  }
  tn();
  assert.equal(_l,"pause");
  assert(!panel.innerHTML.includes("Touch or keyboard steering"));
  assert(panel.innerHTML.includes('>Paused</h2><button type="button" id="resumeRace" class="main">Resume</button>'));
  assert(panel.innerHTML.includes('</header>'+pauseShortcuts()));
  assert.equal(pl("resumeRace").onclick,tn);
  assert(panel.innerHTML.includes("Driver aids"));
  for(const [id,key,read] of gridSwitches){
    const shortcut=pl("pause-"+id),before=!!read();
    assert.equal(shortcut["aria-pressed"],String(before));
    shortcut.onclick();
    if(key==="tilt")readTilt({beta:20,gamma:10});
    assert.equal(!!read(),!before);
    if(key==="vehicleCamera")assert.equal(shortcut.dataset.follow,before?"track":"vehicle");
    shortcut.onclick();assert.equal(!!read(),before);
  }
  pl("pause-gridCamera").onclick();pl("resumeRace").onclick();
  assert.equal(pl("gridCamera").dataset.follow,vehicleCamera?"vehicle":"track");
  pl("gridCamera").onclick();
  localStorage=savedStorage;
  pl("tourAuto").onclick();assert.equal(apex.circuitIntro,0);
  gridIntro();assert(!flyover);
  pl("tourAuto").onclick();assert.equal(apex.circuitIntro,1);
  gridIntro();assert(flyover&&!apex.circuitIntro);
  pl("tourBar").onclick();gridIntro();assert(!flyover);
  pl("tourStart").onclick();assert(flyover);
  for(const t of [0,3,6,8]){
    flyover.t=t;f2(.016);
    if(t<8)assert(flyover.t>t);
  }
  const tile=qi[qi.zones[0].start];
  const car={model:El.model,v:20,x:tile.lane.x,energy:100,damage:1};
  sB(car,tile,.05,false);assert(Math.abs(car.damage-.986)<1e-6);
  car.x+=nn;sB(car,tile,.05,false);assert(Math.abs(car.damage-.979)<1e-6);
  car.wallSide=1;sB(car,tile,.05,false);assert(Math.abs(car.damage-.979)<1e-6);
  assert(!flyover&&gridWaiting);tn();openStudio();assert(studioShot);
  studioShot.period=3;studioShot.blur=.5;f2(0);
  assert(ln.still().width>=1920);closeStudio();tn();It();
  for(const seconds of [900,1800,3600]){
    Qi=0;endurance={seconds,cue:0};an(false);Ym=true;_l="race";gridWaiting=false;
    assert(circuitWeather(0,seconds*.29).rain>.5);
    for(let k=0;k<100;k++)ym(.012);
    Fe=seconds-.005;recordFrame();ym(.01);
    assert.equal(highlights.at(-1).t,seconds);
    assert.deepEqual(finishOrder().map(r=>r.s),re.map(r=>r.s).sort((a,b)=>b-a));
    assert.equal(_l,"end");assert.equal(Fe,seconds);
    assert(!El.newBest);assert(re.every(r=>r.done===seconds));
    pl("watchReplay").onclick();f2(.016);openStudio();assert(!reel.playing);
    f2(0);closeStudio();assert(reel.playing);pl("leaveReplay").onclick();It();assert(!endurance);
  }
  an(false);assert(!flyover&&gridWaiting);
  pl("gridMenu").onclick();assert.equal(_l,"menu");
  an(false);beginCountdown();_l="race";Ne=true;El.item=3;
  const body=new oe,effects=chassisEffects({body,bubble:new oe},{x:1,y:1,z:1},pickupProjector());
  for(const enabled of [1,0,1,0]){
    apex.weaponWireframes=enabled;effects(El,1,false);
    assert.equal(body.children[0].visible,!!enabled);
    assert.equal(El.item,3);
  }
  const touch=(type,points)=>pl("screen")[type]({type,changedTouches:points.map(([identifier,clientX])=>({identifier,clientX,clientY:100}))});
  touch("touchstart",[[1,30]]);touch("touchmove",[[1,760]]);assert.equal(El.item,3);
  touch("touchstart",[[2,30]]);assert(El.shield>0&&El.item===-1);
  El.item=3;touch("touchmove",[[2,44]]);touch("touchend",[[1,760],[2,44]]);assert.equal(El.item,3);
  touch("touchstart",[[3,40],[4,760]]);assert.equal(El.item,-1);
  touch("touchend",[[3,40],[4,760]]);
  const press=(code,repeat=false)=>onkeydown({code,repeat,target:{tagName:"BODY"},preventDefault(){}});
  for(const [first,second] of [["ArrowRight","ArrowLeft"],["KeyA","KeyD"]]){
    El.item=3;press(first);assert.equal(El.item,3);
    press(second);assert.equal(El.item,-1);
    El.item=3;press(second,true);assert.equal(El.item,3);
    onkeyup({code:first});onkeyup({code:second});
  }
  console.log("Grid controls, weapon projections, two-thumb and keyboard fire, studio, timed finishes and replay passed");
}

function exerciseEngines(){
  assert.equal(new Set(engines.map(e=>e.id)).size,10);
  assert(!enginePicker().includes('d="undefined"'));
  const store=new Map();
  localStorage={getItem:key=>store.get(key)??null,setItem:(key,v)=>store.set(key,v)};
  const levels=[],tones=[];
  const param=()=>({value:0,setTargetAtTime(v){assert(Number.isFinite(v));this.value=v}});
  const node=()=>({connect(n){return n},frequency:param(),Q:param(),pan:param(),delayTime:param(),start(){}});
  const ctx={currentTime:0,sampleRate:44100,destination:node(),createDelay:node,
    createOscillator(){const o=node();tones.push(o.frequency);return o},
    createBufferSource:node,createBiquadFilter:node,createStereoPanner:node,
    createBuffer:(c,n)=>({getChannelData:()=>new Float32Array(n)}),
    createGain(){const gain=param();levels.push(gain);return {...node(),gain}}};
  const sound=makeDriveSound(ctx);
  ft=false;assert(!calmFX);
  for(const model of garageOrder){
    le=model;Tr();
    const stats=de[model].slice(),audio=new Set(),idle=new Set(),boost=new Set();
    for(const engine of engines){
      pl("showEngine").onclick();pl("fit-"+engine.id).onclick();
      assert(!pl("garageEngine").hidden&&pl("garageVehicle").hidden&&pl("garageTeam").hidden);
      assert.equal(pl("engineName").textContent,engine.name);
      assert.equal(fittedEngine(model),engine);
      assert(enginePicker().includes('id="fit-'+engine.id+'" aria-pressed="true"'));
      const ship=Qr(model,garagePaint[Uc],1);
      assert.equal(ship.engine,engine);
      const p=ship.jets[0].plume;
      driveGlow(ship,.44,0,0,false,.61,false,true);
      idle.add(p.scale.z);
      const z=p.scale.z;
      driveGlow(ship,1,30,0,true,.61,false,true);
      boost.add(p.scale.z);
      assert(p.scale.z>z);
      for(const jet of ship.jets){
        for(const key of ["color","position"])assert(jet.plume.geometry.attributes[key].array.every(Number.isFinite));
      }
      ctx.currentTime+=.1;sound.update();
      assert(levels[1].value>0);audio.add(tones.map(t=>t.value).join());
      Vm+=1.4;ctx.currentTime+=1.4;sound.update();assert(levels[1].value>0);
      ft=true;sound.update();assert.equal(levels[1].value,0);ft=false;
      Mm(ship.group);
    }
    for(const unique of [audio,idle,boost])assert.equal(unique.size,engines.length);
    assert.deepEqual(de[model],stats);
  }
  assert.equal(driveResonance.length,de.length);
  assert.equal(new Set(driveResonance.map(row=>row.join())).size,de.length);
  le=4;Tr();pl("showEngine").onclick();
  const check=pl("soundCheck");
  check.onclick();assert.equal(soundCheckStart,Vm);
  const start=Vm,fit=fitted[4];
  function audition(age){
    Vm=start+age;ctx.currentTime+=.2;B2();sound.update();
    assert.equal(fitted[4],fit);
  }
  audition(.1);const idlePitch=tones[1].value,open=levels[2].value;
  audition(2.6);assert(levels[2].value>open&&tones[1].value>idlePitch);
  assert(check.textContent.includes("Tunnel"));
  const tunnelPitch=tones[1].value;
  audition(4.2);assert(tones[1].value>tunnelPitch&&levels[2].value===open);
  assert(check.textContent.includes("Boost"));
  audition(6.1);assert.equal(soundCheckStart,null);assert.equal(levels[1].value,0);
  check.onclick();showGaragePage("Vehicle");assert.equal(soundCheckStart,null);
  le=0;Tr();pl("fit-grid").onclick();f2(.016);
  le=1;Tr();assert.equal(fitted[le],engines.at(-1));f2(.016);
  le=0;Tr();assert.equal(fitted[le].id,"grid");f2(.016);
  engineLevel=0;sound.update();assert.equal(levels[1].value,0);
  an(false);assert.equal(El.model,le);f2(.016);assert.equal(window.testShip.engine.id,"grid");
  _l="race";
  const weather=apex.weather;
  engineLevel=1;ft=false;El.x=.96;El.v=30;apex.weather=2;
  apex.environmentAudio=0;ctx.currentTime+=.1;sound.update();const dry=levels.map(p=>p.value);
  apex.environmentAudio=1;ctx.currentTime+=.1;sound.update();
  // The normal motor oscillates with audio time. Compare only channels that
  // were silent before switching on the wet-weather and wall reflections.
  const ambient=levels.filter((p,i)=>dry[i]===0&&p.value>0);
  assert(ambient.length>=2);
  apex.environmentAudio=0;ctx.currentTime+=.1;sound.update();
  assert(ambient.every(p=>p.value===0));
  apex.environmentAudio=1;apex.weather=weather;
  El.crossings=2;assert.equal(raceTempo(),1);
  El.crossings=3;El.s=11+2.25*Gc;
  racePlayer={paused:false,playbackRate:1,currentTime:51};
  B2();assert.equal(racePlayer.playbackRate,1.02);
  assert.equal(racePlayer.currentTime,51);
  setPresentation("dynamicTempo",false);B2();assert.equal(racePlayer.playbackRate,1);
  assert.equal(store.get("vecr.dynamicTempo"),"0");
  setPresentation("dynamicTempo",true);El.s=11+3*Gc;B2();assert.equal(racePlayer.playbackRate,1.04);
  _l="menu";B2();assert.equal(racePlayer.playbackRate,1);
  racePlayer=null;
  const oldTone=gi,oldContext=Li,notes=[];
  gi=(hz,duration,gain,type,start)=>notes.push({hz,start});
  Li={currentTime:9};_l="race";
  finishChord(false);assert.equal(notes.length,4);
  notes.length=0;finishChord(true);assert.equal(notes.length,5);
  assert(notes[4].start>notes[1].start&&notes[4].hz>notes[1].hz);
  ft=true;finishChord(true);assert.equal(notes.length,5);
  ft=false;_l="demo";finishChord(true);assert.equal(notes.length,5);
  gi=oldTone;Li=oldContext;
  localStorage={getItem(){throw Error("disabled")}};
  assert.equal(fittedEngine(0).id,"factory");
  console.log("Engine fitting, "+de.length*engines.length+" chassis combinations, pulses, sounds, mute and race handoff passed");
}

function exerciseDesign(){
  finishLoad();pl("panel").hidden=true;
  const storage=new Map();
  localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)};
  const team=teamIndex;
  storage.set("vecr.entry.1",JSON.stringify({team:constructorFor().name,model:9,paint:4}));
  storage.set("vecr.details",JSON.stringify([garagePaint[1],null,null]));
  loadDetails();startEntry();
  assert.equal(le,9);assert.equal(Uc,4);assert.equal(details[1],garagePaint[1]);
  Tr();pl("showPaint").onclick();
  const change=(id,value)=>pl(id).onchange({target:{value:String(value)}});
  for(let i=0;i<4;i++){paintPart=i;selectPaint(28+i)}
  change("paintNumber",0);
  assert(designOptions().includes('<option value="0" selected>None</option><option value="1">01</option>'));
  pickChassis(19);pickChassis(9);
  assert.equal(raceNumber,0);
  for(const style of [0,1]){
    change("paintPattern",style);
    const blank=teamPaint(9,garagePaint[Uc],1,"#ffffff");
    assert(!/ \d+$/.test(blank.name));blank.dispose();
  }
  change("paintNumber",73);
  for(let i=0;i<patterns.length;i++){
    change("paintPattern",i);
    const texture=teamPaint(9,garagePaint[Uc],1,"#ffffff");
    assert.equal(texture.userData.pattern,i);assert(texture.name.endsWith(" 73"));texture.dispose();
    const rival=teamPaint(9,garagePaint[Uc],3,"#ffffff");
    assert.equal(rival.userData.pattern,0);assert(rival.name.endsWith(" 03"));rival.dispose();
  }
  assert(designStatusText().includes("Saved"));
  for(let model=0;model<de.length;model++)for(pattern=0;pattern<patterns.length;pattern++){
    const texture=teamPaint(model,garagePaint[Uc],1,"#ffffff");
    assert.equal(texture.userData.pattern,pattern);texture.dispose();
  }
  pattern=4;
  const design=currentDesign(),key=paintKey(),skies=new Set();
  for(let i=0;i<4;i++){
    change("paintLight",i);f2(.016);
    assert.equal(window.lastScene.name,"Garage studio");
    skies.add(window.lastScene.background.getHex());
    assert.equal(paintKey(),key);assert.equal(storage.get("vecr.light"),String(i));
  }
  assert.equal(skies.size,4);
  pickChassis(19);assert.equal(Uc,20);assert.equal(pattern,0);assert.equal(raceNumber,1);
  assert(details.slice(1).every(c=>c===null));
  paintPart=0;selectPaint(21);change("paintPattern",2);
  chooseTeam((team+1)%8);assert.equal(Uc,20);assert.equal(pattern,0);
  chooseTeam(team);assert.equal(Uc,21);assert.equal(pattern,2);
  pickChassis(9);garageFinishes.clear();applyDesign();startEntry();
  assert.deepEqual(currentDesign(),design);
  an(true);checkpoint(0);const save=readSeason();assert.equal(save.raceNumber,73);
  It();applyDesign();restoreSeason(save);assert.deepEqual(currentDesign(),design);
  It();startDaily({day:"2026-12-18",id:0,model:19});assert.equal(Uc,21);
  It();assert.deepEqual(currentDesign(),design);
  localStorage={getItem(){throw Error("blocked")},setItem(){throw Error("blocked")}};
  pickChassis(10);paintPart=2;selectPaint(28);pickChassis(9);pickChassis(10);
  assert.equal(details[2],garagePaint[28]);
  assert(designStatusText().includes("this session"));
  applyDesign({body:500,parts:["bad"],pattern:999,raceNumber:-1});
  assert.equal(pattern,0);assert.equal(raceNumber,1);assert.equal(details[1],null);
  console.log("Design migration, paints, patterns, race numbers, lighting, team switches, season, daily and storage fallback passed");
}

function exerciseCups(){
  finishLoad();pl("panel").hidden=true;
  const storage=new Map();
  localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)};
  const action=label=>pl("panel").children.findLast(b=>b.textContent===label).onclick();
  an(true);It();
  const world=storage.get(seasonKey),home=[ma,Ne,Qi];
  assert(world);
  trialMenu();action("Cups");pl("cupPick0").onclick();action("Start cup");
  assert.equal(raceLaps(),2);assert.equal(conditions().sky,3);
  assert.equal(Qi,31);assert(!El.ghostRun);
  assert.equal(logTime("race",12),false);
  for(let round=0;round<4;round++){
    assert.equal(dt,round);assert.equal(Qi,cupTypes[0].order[round]);
    for(const car of re){
      for(let i=0;i<=2;i++){
        car.s=11+i*Gc;
        dB(car,car.s-1,1+40*i+car.i*i*.1,.01);
        assert.equal(!!car.done,i===2);
      }
    }
    Fe=El.done;I2();
    assert.equal(u6[0],26*(round+1));
    if(!round){
      It();assert.deepEqual([ma,Ne,Qi],home);
      cupSaves.clear();cupMenu();pl("cupPick0").onclick();action("Resume round 2");
    }else if(round<3)pl("advance").onclick();
  }
  assert.equal(readSeason(0),null);
  assert.equal(readPilot().cupWins[0],1);
  assert.equal(pilotLog.titles,0);assert.equal(pilotLog.cups,0);
  assert(El.reward.includes("Sea glass"));It();
  Tr();showGaragePage("Trophies");pl("award32").onclick();f2(.016);
  assert.equal(window.lastScene.name,"Trophy Room");
  pl("wearCup").onclick();assert.equal(Uc,17);It();
  cupMenu();pl("cupPick6").onclick();pl("clearCup").onclick();
  pl("calendar15").onclick();assert(pl("reviewCup").disabled);
  pl("calendar31").onclick();assert(!pl("reviewCup").disabled);
  for(const [key,v] of Object.entries({laps:5,level:2,sky:4,weather:2,pickups:0}))pl("cup-"+key).value=String(v);
  pl("reviewCup").onclick();action("Start cup");assert.deepEqual(seasonOrder,[15,31]);
  assert.equal(raceLaps(),5);assert(!Ne);assert.equal(conditions().weather,2);
  It();cupSaves.clear();restoreSeason(readSeason(customCup));assert.equal(raceLaps(),5);
  for(const n of [1,2,3,4,5]){
    activeCup.laps=n;
    const car={s:0,crossings:0,laps:[]};
    for(let i=0;i<=n;i++){
      car.s=11+i*Gc;dB(car,car.s-1,10+i*20,.01);assert.equal(!!car.done,i===n);
    }
    assert.equal(car.laps.length,n);
  }
  It();assert.equal(storage.get(seasonKey),world);assert.equal(raceLaps(),3);
  assert(!cupRules(customCup,{...readSeason(customCup).cup,order:[31,31]}));
  assert.equal(cupTypes.length,6);
  assert(arcadeFace("MAYA","tag-0").includes("arcadeCase"));
  assert(!arcadeFace("00:12.345","clock-0").includes("arcadeCase"));
  const frames=[0,6,12,21].map(t=>({t,cars:[{s:t*2,carStrike:t>=12?12:null},{s:5+t}]}));
  assert.equal(replayClips(frames).map(x=>x.label).join(),"Overtake,Contact,Finish");
  assert(replayClips(frames,16).some(c=>c.label==="Best lap"&&c.start<16&&c.until>16));
  assert.equal(replayClips(frames,6).length,3);
  highlights=frames;openReplay(()=>{});
  for(const [t,name] of [[6,"Low pass"],[12,"Contact cam"],[20.9,"Trackside"]]){
    reel.t=t;assert.equal(directorShot(reel).name,name);
  }
  pl("leaveReplay").onclick();highlights=[];
  const oldWeather=apex.weather;apex.weather=0;
  assert(circuitWeather(31,49).wet>circuitWeather(31,115).wet);
  apex.weather=oldWeather;
  const drive={i:0,v:23,crossings:1,lastLine:0};
  for(let i=1;i<=3;i++){
    Fe=i*10;drive.s=11+Gc*i/3;
    measureDrive(drive,drive.s-1,.01);
  }
  assert(drive.driveStats.clean);assert.deepEqual(drive.driveStats.best,[10,10,10]);
  El.driveStats=drive.driveStats;El.laps=[30];El.s=11+Gc;
  logMastery(pilotLog,1,El,[]);
  assert.equal(pilotLog.goals[Qi],7);assert(masterySummary(Qi).includes("00:30.000"));
  savePilot();assert.equal(readPilot().sectors[3*Qi],10000);
  pilotLog.teams[le]=30;Tr();pl("masterPaint").onclick();
  assert(paintNames[Uc].endsWith("Chrome"));It();
  for(const c of cupTypes)assert(c.order.every(id=>schedule.includes(id)));
  console.log("Cup grid, restart storage, championship isolation, trophies, livery and custom 1–5 lap races passed");
}

function exerciseTrophies(){
  finishLoad();pl("panel").hidden=true;
  const paths=[];
  window.Path2D=class {constructor(d){paths.push(d)}};
  for(const t of raceTeams){
    paintTeam(document.createElement("canvas").getContext("2d"),t.name,256,46,357,65);
    assert(teamPicker().includes(teamMark(t.name)));
    assert(teamMark(t.name).includes('d="'+paths.at(-1)+'"'));
  }
  assert.equal(new Set(paths).size,8);
  Tr();pl("showTrophies").onclick();f2(.016);
  assert.equal(window.lastScene.name,"Trophy Room");
  assert.equal(featuredAward.rank,0);
  assert(pl("awardInfo").textContent.includes("top three"));
  assert.equal(collection().length,38);
  const canvas=document.createElement("canvas").getContext("2d"),draw=canvas.fillText;
  const savedName=driverProfile.name,labels=[];
  canvas.fillText=text=>labels.push(text);
  for(const [name,rank,expected] of [["",1,"WXYZ"],["Alex Morgan",2,"Alex Morgan"],["Kai",3,"Kai"],["Kai",0,"–"]]){
    driverProfile.name=name;
    const scene=new it();
    awardDisplay(scene,{index:2,label:"Circuit",rank});
    assert.equal(labels.at(-1),expected);
    const inlay=scene.children.find(child=>child.material?.name==="Carbon fibre inlay");
    assert(inlay?.material.map.name==="Carbon twill"&&inlay.material.bumpScale>0);
    Mm(scene);
  }
  canvas.fillText=draw;driverProfile.name=savedName;
  pilotLog.titles=2;pilotLog.cups=1;
  schedule.forEach((id,k)=>pilotLog.medals[id]=k%4);
  const before=JSON.stringify(pilotLog);
  pl("showVehicle").onclick();f2(.016);
  assert.equal(window.lastScene.name,"Garage studio");
  pl("showTrophies").onclick();
  assert.equal(featuredAward.count,2);
  for(let i=0;i<32;i++){
    pl("award"+i).onclick();
    assert.equal(pl("award"+i)["aria-pressed"],"true");
    if(i>=2){
      assert.equal(featuredAward.rank,pilotLog.medals[schedule[i-2]]);
      assert(pl("awardInfo").textContent.includes(Je[schedule[i-2]][0]));
    }
    f2(.016);
    assert.equal(window.lastScene.name,"Trophy Room");
    assert(!new t$().setFromObject(window.lastScene).isEmpty());
  }
  pl("showTeam").onclick();f2(.016);
  assert.equal(window.lastScene.name,"Garage studio");
  assert.equal(JSON.stringify(pilotLog),before);
  assert.equal(pl("garageRace").textContent,"Test Centre");
  const home=Qi;
  pl("showTrophies").onclick();pl("awardFilter").onclick();
  assert(pl("award5").hidden&&!pl("award4").hidden);
  assert.equal(featuredAward.rank,0);
  pl("awardFilter").onclick();assert(!pl("award5").hidden);
  pl("award4").onclick();assert.equal(pl("garageRace").textContent,"Race for Gold");
  assert.equal(Qi,home);
  startGarageRace();assert.equal(Qi,schedule[2]);assert(!Oe);
  creditPilot(1,El,false,0,false);assert(El.reward.includes("Gold medal"));
  Om();creditPilot(2,El,false,0,false);assert.equal(pilotLog.medals[Qi],3);
  assert(!El.reward.includes("medal"));
  It();Tr();pilotLog.medals.fill(3);pl("showTrophies").onclick();
  assert(pl("awardFilter").disabled);
  console.log("Eight shared team wordmarks, empty collection, both cups and all 30 medals passed");
}

function exerciseTeams(){
  finishLoad();pl("panel").hidden=true;
  const prefs=new Map();
  localStorage={getItem:k=>prefs.get(k)??null,setItem:(k,v)=>prefs.set(k,v),removeItem:k=>prefs.delete(k)};
  for(const team of raceTeams){
    Tr();pl("showTeam").onclick();pl("join-"+team.name).onclick();
    assert(!pl("garageTeam").hidden&&pl("garageEngine").hidden&&pl("garageVehicle").hidden);
    assert(teamPicker().includes('id="join-'+team.name+'" aria-pressed="true"'));
    pl("showVehicle").onclick();assert(!pl("garageVehicle").hidden);
    assert.equal(constructorFor(),team);assert.equal(Pr[1],team.drivers[1]);
    assert.equal(new Set(Pr).size,16);
    an(false);assert.equal(El.team,team.name);assert.equal(re[1].team,El.team);
    assert.equal(new Set(re.map(r=>r.team)).size,8);
    assert.equal(new Set(re.map(r=>teamColour(r.i))).size,8);
    assert.equal(teamTable(re).length,8);assert(pl("gridHint").textContent.includes(team.name));
    It();
  }
  startEntry();assert.equal(constructorFor().name,"LUCKY");
  an(true);assert(!pl("gridCar").hidden);
  const former=le,other=Ha[2];
  changeGridCar({target:{value:String(other)}});
  assert.equal(El.model,other);assert.equal(re[1].model,other);assert.equal(Ha[2],former);
  assert.deepEqual(readSeason().models,Ha);assert.equal(new Set(Ha).size,8);
  qualifiedGrid=Pr.map((_,i)=>i);
  changeGridCar({target:{value:String(former)}});assert.equal(El.model,other);
  qualifiedGrid=null;
  const first=Ha.slice(),crew=Pr.join();
  for(const r of re){r.done=100+r.i;r.laps=[32,34,33]}
  Fe=El.done;I2();const points=u6.join(),saved=readSeason();
  assert.equal(saved.team,"LUCKY");assert.equal(teamTable(finishOrder())[0].name,"LUCKY");
  pl("advance").onclick();assert.deepEqual(saved.models,Ha);assert.equal(Pr.join(),crew);
  assert.equal(Ha[0],first[0]);assert(Ha.slice(2).every((m,i)=>m!==first[i+2]));
  It();Tr();pl("join-BONES").onclick();It();
  restoreSeason(saved);assert.equal(Pr.join(),crew);assert.equal(u6.join(),points);
  assert.deepEqual(Ha,saved.models);assert.equal(constructorFor().name,"LUCKY");
  It();restoreSeason({...saved,team:undefined});assert.equal(constructorFor().name,"ARGYLE");
  It();f2(.016);
  const ship=window.testShip,eye=window.lastCamera.position.clone(),centre=ship.group.position.clone();
  const pointer={button:0,pointerId:65,clientX:100};
  assert(beginOrbit(pointer));dragOrbit({...pointer,clientX:100+Math.min(700,innerWidth*.86)/2});f2(.016);
  assert(eye.distanceTo(window.lastCamera.position)>20);assert(centre.distanceTo(ship.group.position)<.001);
  dragOrbit({...pointer,clientX:100+Math.min(700,innerWidth*.86)});f2(.016);
  assert(eye.distanceTo(window.lastCamera.position)<.001);
  releaseJets(pointer);assert(!orbitDrag);
  console.log("Eight constructors, driver pairs, chassis rotation, saved grids, legacy saves and full menu orbit passed");
}

function exercisePilot(){
  finishLoad();pl("panel").hidden=true;
  const prefs=new Map();
  localStorage={getItem:k=>prefs.get(k)??null,setItem:(k,v)=>prefs.set(k,v)};
  Tr();pl("showTeam").onclick();
  const change=(id,value)=>pl(id).onchange({target:{value,checked:value}});
  pl("driverName").value="Maya";pl("driverName").oninput();
  assert.equal(readDriver().visible,true);
  assert.equal(pl("driverVisible").checked,true);
  assert(pilotEditor().includes('id="driverVisible" checked'));
  prefs.set(profileKey,JSON.stringify({name:"Ace"}));
  assert.equal(readDriver().visible,true);
  assert(!pilotEditor().includes("driverGender"));
  assert.equal(pilotKits.length,8);
  for(let k=0;k<pilotKits.length;k++){
    change("pilotKit",String(k));
    assert.deepEqual(Object.keys(pilotColours).map(key=>readDriver()[key]),pilotKits[k].slice(1));
  }
  const colours=["#ff0199","#11aabb","#223355","#554433","#aabb77"];
  Object.keys(pilotColours).forEach((k,i)=>{
    const field=pl("kit-"+k);field.value=colours[i];field.onchange();
  });
  pl("join-BONES").onclick();
  assert.equal(Pr[0],"Maya");assert(!("gender" in readDriver()));
  assert.deepEqual(readDriver(),driverProfile);
  assert.equal(cleanPilotName("<b>"),"b");
  function inspect(id,number=1){
    const ship=Qr(id,garagePaint[Uc],number),used=new Set();
    let count=0;
    ship.body.traverse(o=>{if(o.isMesh){
      count+=o.geometry.attributes.position.count;
      used.add("#"+o.material.color.getHexString());
    }});
    Mm(ship.group);return {count,used};
  }
  for(let id=0;id<de.length;id++){
    const rider=[11,16,17,18,19,20,23,24].includes(id),helmet=rider||id===12||id===13;
    change("driverVisible",true);change("driverBand",true);
    const visible=inspect(id);
    for(const c of colours.slice(0,rider?5:helmet?3:0))assert(visible.used.has(c),de[id][0]+" lacks "+c);
    change("driverBand",false);
    assert(!inspect(id).used.has(colours[1]));
    change("driverVisible",false);
    const hidden=inspect(id);
    assert.equal(visible.count>hidden.count,helmet,de[id][0]);
    assert(!hidden.used.has(colours[0]));
    if(helmet)assert(inspect(id,2).count>hidden.count,de[id][0]+" teammate");
  }
  assert.equal(readDriver().visible,false);
  pl("resetKit").onclick();assert.equal(readDriver().helmet,null);
  an(false);assert.equal(El.name,"Maya");
  console.log("Pilot controls, storage, grid and visibility across all vehicles passed");
}

function exerciseContact(){
  finishLoad();Qi=0;le=11;an(false);beginCountdown();_l="race";Fe=3;
  for(const model of [11,16,17,18,19,20,23,24]){
    const ship=Qr(model,garagePaint[2],1),rider=ship.body.getObjectByName("Bike pilot");
    const visor=rider.children.find(m=>m.material.name==="Visor");
    for(const mesh of rider.children){
      assert.equal(mesh.morphTargetInfluences.length,3);
      for(const key of ["position","normal"])for(const target of mesh.geometry.morphAttributes[key]){
        assert.equal(target.count,mesh.geometry.attributes.position.count);
        assert(target.array.every(Number.isFinite));
      }
    }
    const eye=()=>visor.getVertexPosition(0,new hi());
    const neutral=eye();
    for(const side of [-1,1]){
      ship.rider(side,0);assert((eye().x-neutral.x)*side>.4);
      ship.rider(side,1);assert(eye().y<neutral.y-.2&&eye().z<neutral.z-.1);
    }
    driveGlow(ship,1,25,0,false,0,true,true);
    for(let j=1;j<=20;j++)driveGlow(ship,1,25,0,true,j/60,true,true);
    assert(ship.tuck>.95&&eye().y<neutral.y-.2);
    for(let j=21;j<=80;j++)driveGlow(ship,1,25,0,false,j/60,true,true);
    assert(eye().distanceTo(neutral)<.01);
    Mm(ship.group);
  }
  for(const tile of qi)Object.assign(tile,{turn:0,width:1,pad:null,lane:null,pickup:null,air:0,limit:35});
  {
    const scene=new it(),ships=[1,2].map(i=>Qr(11,garagePaint[2],i));
    const draw=damageFX(scene,ships),sparks=scene.getObjectByName("Impact sparks");
    const streaks=scene.getObjectByName("Impact streaks"),quality=wm;
    const plays=[],param=()=>({value:0,setTargetAtTime(){}});
    const node=()=>({gain:param(),frequency:param(),pan:param(),Q:param(),delayTime:param(),playbackRate:param(),
      connect(n){this.next=n;return n},start(){if(this.buffer&&!this.loop)plays.push(this)}});
    const ctx={sampleRate:44100,currentTime:1,destination:node(),createGain:node,createDelay:node,
      createBufferSource:node,createOscillator:node,createBiquadFilter:node,createStereoPanner:node,
      createBuffer(c,n){const data=new Float32Array(n);return {getChannelData:()=>data}}};
    wm=3;ft=false;engineLevel=1;driveSound=makeDriveSound(ctx);
    function crash(speed,side){
      ctx.currentTime+=1;Fe+=1;
      Wm();re=re.slice(0,2);
      const [a,b]=re;
      for(const r of re)Object.assign(r,{s:50,oldS:50,x:0,oldX:0,model:11,v:20,dx:0});
      b.x=b.oldX=side*(2*chassisHulls[11].span-.02)/De;
      a.dx=side*speed;a.oldX=-a.dx/60;
      const before=plays.length;
      resolveTraffic(1/60);
      assert.equal(plays.length,before+1);
      assert(side*a.contactFX.x>0);
      draw(re,Fe,true);
      const count=sparks.geometry.drawRange.count;
      assert(count>0&&count<=24&&streaks.geometry.drawRange.count===count*6);
      assert(side*sparks.geometry.attributes.position.getX(0)>0);
      draw(re,Fe+.05,true);
      assert(streaks.geometry.attributes.position.array.every(Number.isFinite));
      const sound=plays.at(-1),data=sound.buffer.getChannelData(0);
      assert(data.every(Number.isFinite)&&data.some(v=>Math.abs(v)>.05));
      assert(sound.next.next.pan.value*side>0);
      const hit=a.contactFX;
      a.x=0;b.x=side*(2*chassisHulls[11].span-.02)/De;
      ctx.currentTime+=.1;Fe+=.1;resolveTraffic(1/60);
      assert.equal(plays.length,before+1);assert.equal(a.contactFX,hit);
      draw(re,Fe+.5,true);assert(!sparks.visible&&!streaks.visible);
      return [count,hit.life,sound.next.gain.value,data.length];
    }
    const soft=crash(.35,-1),hard=crash(2.2,1);
    assert(hard.every((v,i)=>v>soft[i]));
    ctx.currentTime+=1;ft=true;driveSound.impact(1,0);ft=false;
    driveSound.impact(1,0,80);assert.equal(plays.length,2);
    _l="pause";driveSound.impact(1,0);assert.equal(plays.length,2);_l="race";
    // A centred rear-end hit throws sparks from the nose, not both doors.
    Wm();re=re.slice(0,2);Fe+=1;ctx.currentTime+=1;
    const [rear,front]=re;
    for(const car of re)Object.assign(car,{model:11,s:50,oldS:50,v:16,x:0,oldX:0,dx:0});
    rear.v=35;front.s+=9/qi.step;front.oldS=front.s;rear.s+=3/qi.step;
    resolveTraffic(1/60);
    assert(rear.contactFX.z< -3&&Math.abs(rear.contactFX.x)<.01);
    assert.equal(plays.length,3);
    draw(re,Fe+.04,true);assert(sparks.visible);
    draw(re,Fe+.04,false);assert(!sparks.visible&&!streaks.visible);
    driveSound=undefined;wm=quality;Mm(scene);for(const ship of ships)Mm(ship.group);
    console.log("Contact burst, force scaling, impact panning, cooldown and mute passed",soft,hard);
  }
  function hit(side,hz,shield=0,phase=0){
    const dt=1/hz;
    Wm();re=re.slice(0,2);
    const [a,b]=re;
    for(const car of re)Object.assign(car,{s:50,oldS:50,x:0,oldX:0,v:20,model:11,energy:20,dx:0});
    b.x=b.oldX=side*(2*chassisHulls[11].span-.04)/De;
    b.shield=shield;b.phase=phase;
    a.dx=side*2;a.oldX=-a.dx*dt;
    const start=b.x;
    resolveTraffic(dt);
    if(phase){assert.equal(b.dx,0);assert.equal(b.energy,20);return}
    assert(side*b.dx>0&&a.energy<20&&b.energy<20);
    re=[b];
    for(let k=0;k<Math.round(hz*.2);k++){
      Fe+=dt;raceRival(b,qi[50],50,dt);b.x+=b.dx*dt;
    }
    const travel=side*(b.x-start)*De;
    for(let k=0;k<hz;k++){
      Fe+=dt;raceRival(b,qi[50],50,dt);b.x+=b.dx*dt;
    }
    assert(Math.abs(b.x)<.14,"Rival failed to regain control");
    return travel;
  }
  for(const side of [-1,1]){
    const distances=[30,60,120].map(hz=>hit(side,hz));
    assert(Math.min(...distances)>2);
    assert(Math.max(...distances)-Math.min(...distances)<.55);
    assert(hit(side,60,1)<distances[1]*.7);
    hit(side,60,0,1);
    console.log("Lateral displacement after 200ms",distances);
  }
  // Close a two-unit gap using the real steering input, then let go.
  // The rival must keep moving after contact without continued pressure.
  Ym=false;N6.KeyW=true;
  for(const model of [11,8,1,16])for(const side of [-1,1]){
    le=model;Ha[0]=Ha[1]=model;Wm();re=re.slice(0,2);Fe=10;me=0;
    const [a,b]=re;
    for(const car of re)Object.assign(car,{s:50,x:0,v:22,energy:20});
    a.x=-side*(2*chassisHulls[model].span+2)/De;
    N6.ArrowLeft=side<0;N6.ArrowRight=side>0;
    for(let k=0;k<60&&!a.rubUntil[1];k++)ym(1/60);
    assert(a.rubUntil[1]>0,"Missed sideswipe "+de[model][0]);
    N6.ArrowLeft=N6.ArrowRight=false;
    const start=b.x;
    for(let k=0;k<12;k++)ym(1/60);
    assert(side*(b.x-start)*De>1,"Rival held its line "+de[model][0]);
  }
  console.log("Rider lean, boost tuck, sideswipes, recovery, shields and phase passed");
}

function exerciseNewYork(){
  const track=yc(22),scene=new it;
  or(scene,22,track,true);
  const p=new hi();
  for(const name of ["Manhattan office lights","New York rooftops","Times Square","Times Square ticker",
      "Broadway marquees","Duffy Square red steps","New York streets and piers"]){
    const mesh=scene.getObjectByName(name);
    assert(mesh,name);
    const points=mesh.geometry.attributes.position;
    let min=Infinity,at=0;
    for(let i=0;i<points.count;i++){
      p.fromBufferAttribute(points,i);
      assert(Number.isFinite(p.x+p.y+p.z));
      for(let j=0;j<track.length;j++){
        const q=track[j].pos,d=(p.x-q.x)**2+(p.z-q.z)**2;
        if(d<min){min=d;at=j}
      }
    }
    const clearance=name==="Times Square"?35:25;
    assert(min>clearance**2,name+" encroaches on route at "+at);
  }
  const spill=scene.getObjectByName("Broadway light spill");
  assert(spill&&!spill.material.depthWrite&&spill.material.transparent);
  const strip=scene.getObjectByName("Times Square ticker").material.map;
  assert.equal(strip.wrapS,1000,"News must repeat without mirroring");
  scene.userData.timesSquare(2,false);assert(strip.offset.x>0);
  scene.userData.timesSquare(2,true);assert.equal(strip.offset.x,0);
  console.log("New York landmarks, clearance, LED spill and reduced motion passed");
  Mm(scene);
}

function exerciseRecordCalls(){
  Qi=0;an(false);_l="race";ft=false;assistant=false;commentary=true;
  const lines=speechSynthesis.lines;
  stopCall();lines.length=0;
  El.crossings=2;El.laps=[42];playerLapComplete(El);raceCalls();raceCalls();
  assert.equal(Pm,"NEW LAP RECORD");
  assert.equal(lines.join(),"New lap record. Lap 2.");
  El.crossings=3;El.laps.push(43);playerLapComplete(El);raceCalls();
  assert.equal(Pm,"FINAL LAP");assert.equal(lines.at(-1),"Final lap.");
  El.crossings=4;El.laps.push(40);El.done=Fe=125;
  playerLapComplete(El);liveFinish();
  assert.equal(lines.at(-1),"New lap record.");
  assert(!pl("finishLapCall").hidden&&pl("finishLapCall").textContent.includes("NEW LAP RECORD"));
  for(const r of re){r.done=125+r.i;r.laps=[42,43,40]}
  I2();assert.equal(spoken.text,"New lap record.");
  spoken.onend();assert.equal(lines.at(-1),"Victory!");
  It();an(false);_l="race";commentary=false;assistant=false;
  El.crossings=2;El.laps=[39];lines.length=0;playerLapComplete(El);raceCalls();
  assert.equal(Pm,"NEW LAP RECORD");assert.equal(lines.length,0);
  console.log("Lap record call, slower lap, final podium handoff and silent notification passed");
}

function exerciseTunnel(){
  It();Tr();
  const original=morphMode;
  for(let model=0;model<de.length;model++){
    pickChassis(model);Tr();startGarageRace();
    assert(testRig&&!pl("testCentre").hidden);
    pl("rigEvo").onclick();testRig.right=true;testRig.boost=true;
    for(let j=0;j<10;j++){Vm+=.06;f2(.06)}
    const scene=window.lastScene;
    assert.equal(scene.name,"Test Centre");
    const wind=scene.getObjectByName("Wind streamlines");
    assert(wind.visible&&wind.geometry.attributes.position.array.every(Number.isFinite));
    const sled=scene.getObjectByName("Hydro bow");
    assert.equal(!!sled,!!bikeAxles[model]);
    if(sled)assert(sled.visible&&scene.getObjectByName("Hydro aft").visible);
    pl("rigWind").onclick();pl("rigEvo").onclick();
    for(let j=0;j<10;j++){Vm+=.06;f2(.06)}
    assert(!wind.visible&&(!sled||!sled.visible));
    pl("rigDone").onclick();f2(.016);
    assert(!testRig&&window.lastScene.name==="Garage studio");
    assert.equal(morphMode,original);
  }
  for(let model=0;model<de.length;model++){
    if(!adjustableWheels(model))continue;
    const fit=wheelFit(model);
    for(const wheel of [1,2])for(const tyre of [0,1]){
      Object.assign(fit,{wheel,tyre});
      const bike=Qr(model,"#23ddff",1);
      assert(bike.wheels.length>0);
      for(const axle of bike.wheels)assert(axle.roll.getObjectByName(wheelMenu.wheel[wheel]+" · "+wheelMenu.tyre[tyre]));
      Mm(bike.body);
    }
    if(bikeAxles[model])for(const sled of [0,1,2]){
      Object.assign(fit,{sled,sleds:true});
      const bike=Qr(model,"#23ddff",1);
      for(const {runner,roll} of bike.hydro){
        assert(runner.visible&&!roll.visible);
        const hull=new t$().setFromObject(runner);
        assert(hull.max.z-hull.min.z>2.9&&hull.max.x-hull.min.x>.9);
        assert(runner.children.some(m=>m.material.color.getHex()===0x23ddff));
      }
      hydroDrive(bike,true,1);assert(bike.wheels.every(w=>w.roll.visible));
      hydroDrive(bike,false,1);assert(bike.wheels.every(w=>!w.roll.visible));
      Mm(bike.body);
    }
    wheelFits.delete(model);
  }
  pickChassis(18);Tr();paintPart=4;Tr();
  const store=localStorage,saved=new Map();
  localStorage={getItem:key=>saved.get(key)??null,setItem:(key,value)=>saved.set(key,value)};
  pickChassis(27);Tr();
  assert.equal(wheelFit(27).height,2);
  pl("fitheight4").onclick();wheelFits.delete(27);
  assert.equal(wheelFit(27).height,4);
  assert.equal(wheelFit(0).height,2);
  assert.equal(Qr(27,garagePaint[Uc],2).rideOffset,0);
  pl("fitheight0").onclick();assert.equal(wheelFit(27).height,0);
  pickChassis(18);Tr();
  pl("fitwheel1").onclick();pl("fittyre1").onclick();pl("fitsleds1").onclick();pl("fitsled2").onclick();
  wheelFits.delete(18);
  assert.deepEqual(wheelFit(18),{sleds:true,wheel:1,tyre:1,sled:2});
  assert.equal(evoTarget(18,"sled"),"Wheels");
  assert.equal(wheelFit(19).sleds,false);
  openTestCentre();
  Vm+=.1;f2(.05);const duneScene=window.lastScene;
  pl("rigSize").oninput({target:{value:"85"}});
  pl("rigVehicle").onchange({target:{value:"27"}});
  assert.equal(le,27);assert.equal(testRig.size,85);assert.equal(testRig.mode,3);
  assert(!pl("rigMode").innerHTML.includes("Hydro"));
  assert.equal(JSON.parse(saved.get("vecr.entry.1")).model,27);
  Vm+=.1;f2(.05);assert.equal(window.lastScene.name,"Test Centre");assert.notEqual(window.lastScene,duneScene);
  closeTestCentre();assert.equal(le,27);
  openTestCentre();assert.equal(pl("rigVehicle").value,27);
  pl("rigVehicle").onchange({target:{value:"18"}});
  assert(pl("rigMode").innerHTML.includes("Hydro · Wheels"));
  closeTestCentre();assert.equal(le,18);
  localStorage=store;wheelFits.delete(18);paintPart=0;Tr();
  openTestCentre();Vm+=.1;f2(.05);
  pl("rigNext").onclick();assert(testRig.on&&testRig.mode===3);
  pl("rigPrev").onclick();assert(testRig.mode===4&&morphMode===original);
  assert(!ln.fireMenuJets(0,0));
  const target=new hi(0,1.3,0).project(window.lastCamera);
  assert(ln.fireMenuJets((1+target.x)*innerWidth/2,(1-target.y)*innerHeight/2));
  assert(previewBoostEnd>Vm+.7);
  pl("rigReset").onclick();assert(previewBoostEnd<Vm);
  closeTestCentre();
  console.log("Wheel and sled profiles, paint, reverse conversion, quick cycling and boost picking passed");
  pickChassis(16);Tr();openTestCentre();pl("rigSave").onclick();assert.equal(morphMode,4);
  closeTestCentre();Qi=5;Ne=false;an(false);beginCountdown();_l="race";Fe=4;El.energy=0;
  El.s=qi.findIndex(t=>t.seaLane);assert(El.s>0);
  f2(.05);assert(!El.morph);
  toggleMorph();assert.equal(El.morph.type,"sled");
  for(let i=0;i<10;i++){Vm+=.05;Fe+=.05;H2(.05);f2(.05)}
  assert(window.testShip.wheels.every(w=>!w.roll.visible));
  assert(window.testShip.body.getObjectByName("Hydro bow").visible);
  El.s=11;Fe+=60;H2(.05);assert(El.morph&&El.sizeFactor===1&&El.energy===0);
  toggleMorph();for(let i=0;i<10;i++)f2(.05);
  assert(window.testShip.wheels.every(w=>w.roll.visible&&w.roll.scale.x===1));
  for(const level of [0,2,4]){
    It();Tr();pickChassis(27);paintPart=4;Tr();pl("fitheight"+level).onclick();
    an(false);beginCountdown();_l="race";Fe=0;f2(.016);
    const ship=window.testShip;
    assert.equal(ship.model,27);
    assert(Math.abs(ship.body.position.y-1.54/.9-rideOffsets[level])<.001,"Race height "+level);
  }
  console.log("Saved hover presets, independent rivals and race ride height passed");
  console.log("30 wind tunnel vehicles, controls, manual sled conversion on water and return to wheels passed");
}
