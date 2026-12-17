// Exercise the actual streaming and pause handlers with a controllable audio element.
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const html=fs.readFileSync(path.join(__dirname,"../index.html"),"utf8");
// Both drawer states sit below the same button row in every orientation.
assert.match(html,/<div id="toolDock"><div id="tools">.*?<\/button><\/div><div id="nowPlaying".*?<\/div><\/div><\/div><aside/);
const drawerRules=[...html.matchAll(/#nowPlaying\{([^}]*)\}/g)].map(m=>m[1]).join(";");
assert.deepEqual(drawerRules.match(/top:[^;]+/g),["top:calc(100% + 8px)"]);
assert(drawerRules.includes("position:absolute")&&drawerRules.includes("right:0;"));
const elements={},pl=id=>elements[id]??={dataset:{},blur(){},insertAdjacentHTML(_,html){this.innerHTML+=html}};
const noop=()=>{};
class Audio {
  getAttribute(key){return this[key]}
  removeAttribute(key){delete this[key]}
  pause(){this.paused=true}
  load(){this.ended=false;this.error=null;this.currentTime=0}
  play(){this.paused=false;return Promise.resolve()}
}
const state={document:{hidden:false},window:{addEventListener:noop},_m:noop,Audio,assert,pl,console,ft:false,gridWaiting:true,_l:"count",El:{},Oe:false,tiltOn:false,Ym:true,
  tn:noop,driverSettings:noop,controlsMenu:noop,Om:noop,It:noop,$n:(name,body)=>pl("panel").innerHTML=body,
  Li:{createGain:()=>({gain:{},connect:noop}),createMediaElementSource:()=>({connect:gain=>gain})},
  check:file=>assert(fs.statSync(path.join(__dirname,"..",file)).size>0)};
const extract=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
vm.runInNewContext(extract("const raceTracks=[","function B2()")+extract("function pauseMenu()", 'pl("help").onclick')+`
  for(const [,file] of raceTracks)check(file);
  assert.equal(raceTracks.length,18);
  assert.equal(savedSong("12"),0);
  assert.equal(savedSong("music/grime.mp3"),0);
  assert.equal(savedSong("11"),11);
  assert.equal(savedSong("13"),savedSong("music/liquid.mp3"));
  assert.equal(savedSong("14"),0);
  assert.equal(savedSong("music/cognition.mp3"),0);
  assert.equal(savedSong("15"),savedSong("music/glue.mp3"));
  assert.equal(savedSong("20"),18);
  syncRaceMusic(true);assert(!racePlayer);
  gridWaiting=false;syncRaceMusic();const player=racePlayer;
  assert(!player.loop);assert.equal(player.src,raceTracks[currentSong][1]);
  const panel=pl("nowPlaying"),drawer=pl("songDrawer");
  assert(!panel.hidden);assert.equal(panel.dataset.state,"loading");
  assert.equal(pl("songTitle").textContent,"");
  player.onplaying();
  assert.equal(panel.dataset.state,"playing");
  assert(!pl("nowPlaying").hidden);
  assert.equal(pl("songTitle").textContent,raceTracks[currentSong][0]);
  panel.onanimationend({target:drawer,animationName:"discArrive"});assert(!panel.hidden);
  panel.onanimationend({target:drawer,animationName:"songDrawer"});player.onplaying();assert(panel.hidden);
  _l="pause";syncRaceMusic();pauseMenu();assert(player.paused);
  assert(pl("panel").innerHTML.includes('id="pauseSong"'));
  const first=currentSong;
  pl("skipSong").onclick();assert.notEqual(currentSong,first);
  assert.equal(pl("pauseSong").selectedIndex,currentSong);
  pl("pauseSong").selectedIndex=17;pl("pauseSong").onchange();
  assert(player.paused);assert.equal(_l,"pause");assert.equal(musicChoice,0);
  _l="race";syncRaceMusic();assert.equal(player.src,raceTracks[17][1]);
  player.onplaying();assert.equal(pl("songArtist").textContent,"TeknoAXE");
  assert.equal(pl("songTitle").textContent,raceTracks[17][0]);
  player.currentTime=37;_l="pause";syncRaceMusic();_l="race";syncRaceMusic();
  assert.equal(player.currentTime,37);player.onplaying();assert(pl("nowPlaying").hidden);
  player.ended=true;player.onended();assert.notEqual(currentSong,17);assert(!player.paused);
  assert.equal(panel.dataset.state,"loading");assert.equal(pl("songArtist").textContent,"");
  const missing=currentSong;player.error={};player.onerror();assert.notEqual(currentSong,missing);
  player.onplaying();musicChoice=3;syncRaceMusic(true);assert(player.loop);assert.equal(currentSong,2);
  chooseSong(5);syncRaceMusic();player.onplaying();
  assert.equal(pl("songArtist").textContent,"VECR");assert.equal(pl("songTitle").textContent,"Redline");
  panel.onanimationend({target:drawer,animationName:"songStill"});assert(panel.hidden);
  chooseSong(5);syncRaceMusic();assert.equal(panel.dataset.state,"loading");
  ft=true;syncRaceMusic();assert(pl("nowPlaying").hidden);assert(player.paused);
  assert.equal(player,racePlayer);
  ft=false;musicChoice=0;_l="menu";currentSong=-1;
  unlockMenuMusic();assert(!player.paused);player.onplaying();assert(!pl("nowPlaying").hidden);
  const menuSong=currentSong;player.currentTime=21;
  for(const mode of ["garage","garage","menu"]){
    _l=mode;syncRaceMusic();
    assert(!player.paused);assert.equal(player.currentTime,21);assert.equal(currentSong,menuSong);
  }
  _l="demo";syncRaceMusic();assert.equal(player.currentTime,21);assert.equal(currentSong,menuSong);
  player.ended=true;player.onended();assert.notEqual(currentSong,menuSong);assert(!player.paused);
  document.hidden=true;syncRaceMusic();assert(player.paused);
  document.hidden=false;_l="menu";syncRaceMusic();assert(!player.paused);
  _l="garage";syncRaceMusic();
  const garageSong=currentSong;
  player.ended=true;player.onended();assert.notEqual(currentSong,garageSong);assert(!player.paused);
  player.onplaying();assert.equal(pl("songTitle").textContent,raceTracks[currentSong][0]);
  musicLevel=0;syncRaceMusic();assert(player.paused);
`,state);
console.log("Streaming, garage continuity, pause selection, skip, resume, automatic advance, offline fallback, pinned track and mute passed");
