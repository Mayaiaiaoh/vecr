// Exercise the actual streaming and pause handlers with a controllable audio element.
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const html=fs.readFileSync(path.join(__dirname,"../index.html"),"utf8");
// The track notification slides out alongside the disc in the top row.
for(const selector of ["#nowPlaying strong","#songList .trackName"]){
  const css=html.split(selector+"{")[1].split("}")[0];
  assert(css.includes("white-space:nowrap")&&css.includes("text-overflow:ellipsis"));
}
assert.match(html,/<div id="toolDock"><div id="tools"><div id="musicShelf"><div id="nowPlaying".*?<button id="musicButton".*?<\/button><\/div>.*?<\/div><button id="full".*?<\/button>\s*<section id="musicPicker"/);
assert.match(html,/#toolDock\{[^}]*display:flex;flex-direction:column;align-items:flex-end/);
assert(!/#(?:nowPlaying|musicShelf|songDrawer|musicPicker)\{[^}]*position:(absolute|fixed)/.test(html));
assert.match(html,/#musicShelf\{[^}]*overflow:hidden/);
assert.equal(html.match(/id="sound"/g).length,1);
const header=html.split('<section id="musicPicker"')[1].split("</header>")[0];
const icons=[...header.matchAll(/<button id="([^"]+)"[^>]*aria-label="[^"]+"[^>]*><svg[^>]*>.*?<\/svg><\/button>/g)];
assert.deepEqual(icons.map(m=>m[1]),["shuffleMusic","pauseMusic","sound"]);
const elements={},pl=id=>elements[id]??={hidden:id==="musicPicker",children:[],classList:{toggle(k,v){this[k]=v}},setAttribute(k,v){this[k]=v},focus(){},dataset:{},blur(){},insertAdjacentHTML(_,html){this.innerHTML+=html}};
const noop=()=>{};
class Audio {
  getAttribute(key){return this[key]}
  removeAttribute(key){delete this[key]}
  pause(){this.paused=true}
  load(){this.ended=false;this.error=null;this.currentTime=0}
  play(){this.paused=false;return Promise.resolve()}
}
const state={innerWidth:1024,innerHeight:800,getComputedStyle:()=>({rowGap:"8px"}),localStorage:{getItem:()=>null,setItem(k,v){this[k]=v}},document:{hidden:false,fullscreenEnabled:true},window:{addEventListener:noop},_m:noop,Audio,assert,pl,console,ft:false,gridWaiting:true,_l:"count",El:{},Oe:false,tiltOn:false,Ym:true,
  gi:noop,driveSound:null,stopCall:noop,closeMenuRecords:()=>{pl("menuRecords").hidden=true},raceLaps:()=>3,tn:noop,openStudio:noop,driverSettings:noop,pauseShortcuts:()=>"",bindShortcuts:noop,controlsMenu:noop,Om:noop,It:noop,$n:(name,body)=>pl("panel").innerHTML=body,
  soundCheckStart:null,spoken:null,Li:{currentTime:0,createGain:()=>({gain:{setTargetAtTime(v){this.value=v}},connect:noop}),createMediaElementSource:()=>({connect:gain=>gain})},
  check:file=>assert(fs.statSync(path.join(__dirname,"..",file)).size>0)};
const extract=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
vm.runInNewContext(extract("function balanceMusic()","// SpeechSynthesis")+extract("const raceTracks=[","function B2()")+extract("function pauseMenu()", 'function pilotGuide()')+extract("function yr(){","// Register after the game")+`
  for(const [,file] of raceTracks)check(file);
  assert.equal(raceTracks.length,28);
  assert.equal(savedSong("5"),0);
  assert.equal(savedSong("7"),0);
  assert.equal(savedSong("music/slipstream.mp3"),0);
  assert.equal(savedSong("8"),savedSong("music/nightfall.mp3"));
  assert.equal(savedSong("music/philosophies.mp3"),0);
  assert.equal(savedSong("6"),0);assert.equal(savedSong("music/redline.mp3"),0);
  assert.equal(savedSong("12"),0);
  assert.equal(savedSong("music/grime.mp3"),0);
  assert.equal(savedSong("11"),8);
  assert.equal(savedSong("13"),savedSong("music/liquid.mp3"));
  assert.equal(savedSong("14"),0);
  assert.equal(savedSong("music/cognition.mp3"),0);
  assert.equal(savedSong("15"),savedSong("music/glue.mp3"));
  assert.equal(savedSong("20"),15);
  syncRaceMusic(true);assert(!racePlayer);
  gridWaiting=false;syncRaceMusic();const player=racePlayer;
  assert(player.preservesPitch);
  assert.equal(musicGain.gain.value,.32);
  soundCheckStart=1;balanceMusic();assert.equal(musicGain.gain.value,.32*.26);
  soundCheckStart=null;balanceMusic();assert.equal(musicGain.gain.value,.32);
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
  assert(!/pauseSong|skipSong|Next track|pauseMusic/.test(pl("panel").innerHTML));
  const first=currentSong;
  nextSong();assert.notEqual(currentSong,first);
  chooseSong(14);
  assert(player.paused);assert.equal(_l,"pause");assert.equal(musicChoice,0);
  _l="race";syncRaceMusic();assert.equal(player.src,raceTracks[14][1]);
  player.onplaying();assert.equal(pl("songArtist").textContent,"TeknoAXE");
  assert.equal(pl("songTitle").textContent,raceTracks[14][0]);
  player.currentTime=37;_l="pause";syncRaceMusic();_l="race";syncRaceMusic();
  assert.equal(player.currentTime,37);player.onplaying();assert(pl("nowPlaying").hidden);
  player.ended=true;player.onended();assert.notEqual(currentSong,14);assert(!player.paused);
  assert.equal(panel.dataset.state,"loading");assert.equal(pl("songArtist").textContent,"");
  const missing=currentSong;player.error={};player.onerror();assert.notEqual(currentSong,missing);
  player.onplaying();musicChoice=3;syncRaceMusic(true);assert(!player.loop);assert.equal(currentSong,2);
  chooseSong(4);syncRaceMusic();player.onplaying();
  assert.equal(pl("songArtist").textContent,"VECR");assert.equal(pl("songTitle").textContent,"Nightfall");
  panel.onanimationend({target:drawer,animationName:"songStill"});assert(panel.hidden);
  chooseSong(4);syncRaceMusic();assert.equal(panel.dataset.state,"loading");
  ft=true;syncRaceMusic();assert(pl("nowPlaying").hidden);assert(player.paused);
  assert.equal(player,racePlayer);
  ft=false;musicChoice=0;_l="menu";currentSong=-1;
  unlockMenuMusic();assert(!player.paused);player.onplaying();assert(!pl("nowPlaying").hidden);
  const menuSong=currentSong;player.currentTime=21;
  for(const mode of ["garage","garage","menu","finishing","end"]){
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
  pl("musicButton").onclick();
  const picker=pl("musicPicker"),full=pl("full"),list=pl("songList");
  assert(!picker.hidden&&!full.hidden);
  pl("musicButton").onclick();assert(picker.hidden&&!full.hidden);
  pl("musicButton").onclick();assert(!picker.hidden&&!full.hidden);
  picker.style={setProperty(k,v){this[k]=v}};
  const grid={width:370,right:420,top:150,bottom:560},tools={right:760,bottom:72};
  pl("tools").getBoundingClientRect=()=>tools;
  pl("musicButton").getBoundingClientRect=()=>({right:tools.right-51});
  pl("tracks").getBoundingClientRect=()=>grid;
  fitMusicPicker();
  assert.equal(picker.style["--musicInset"],"51px");
  assert.equal(picker.style["--musicRoom"],"279px");
  full.getBoundingClientRect=()=>({width:44});
  pl("musicButton").getBoundingClientRect=()=>({right:tools.right-38});
  fitMusicPicker();assert.equal(picker.style["--musicInset"],"47px");
  tools.right=380;grid.right=374;
  fitMusicPicker();
  assert.equal(picker.style["--musicRoom"],"");
  assert.equal(picker.style["--musicDrop"],"490px");
  assert.equal(picker.style["--musicHeight"],"220px");
  innerWidth=390;closeTrackList();
  pl("menuRecords").hidden=false;
  pl("musicButton").onclick();
  assert(!picker.hidden&&!pl("menuRecords").hidden);
  pl("musicButton").onclick();
  assert(picker.hidden&&!pl("menuRecords").hidden);
  pl("musicButton").onclick();
  assert.equal(picker.style["--musicDrop"],"");
  assert.equal(picker.style["--musicHeight"],"");
  innerWidth=1024;grid.top=320;grid.bottom=650;
  fitMusicPicker();
  assert.equal(picker.style["--musicDrop"],"");
  assert.equal(picker.style["--musicHeight"],"230px");
  pl("menu").hidden=true;fitMusicPicker();
  assert.equal(picker.style["--musicHeight"],"");
  assert.equal(list.innerHTML.match(/data-song=/g).length,raceTracks.length);
  assert.equal(list.innerHTML.match(/class="trackName"/g).length,raceTracks.length);
  assert(list.innerHTML.includes('data-song="'+currentSong+'" aria-current="true"'));
  pl("closeMusic").onclick();assert(picker.hidden&&!full.hidden);
  pl("songDrawer").onclick();assert(!picker.hidden);
  list.onclick({target:{closest:()=>({dataset:{song:"4"}})}});
  assert(picker.hidden&&!full.hidden);
  assert.equal(currentSong,4);assert.equal(musicChoice,5);assert(!player.loop);
  assert.equal(localStorage["vecr.song"],raceTracks[4][1]);
  _l="race";syncRaceMusic(true);assert.equal(player.src,raceTracks[4][1]);
  player.onplaying();assert.equal(pl("songTitle").textContent,"Nightfall");
  openTrackList();pl("sound").onclick();
  assert(ft&&player.paused&&!picker.hidden&&pl("sound")["aria-pressed"]==="true");
  pl("sound").onclick();assert(!ft&&!player.paused&&pl("sound")["aria-pressed"]==="false");
  player.currentTime=13;pl("pauseMusic").onclick();assert(player.paused);
  assert(pl("pauseMusic").classList.paused&&pl("pauseMusic")["aria-label"]==="Resume music");
  pl("sound").onclick();pl("sound").onclick();assert(musicPaused&&player.paused);
  closeTrackList();
  syncRaceMusic(true);assert(player.paused);assert.equal(player.currentTime,13);
  pl("pauseMusic").onclick();assert(!player.paused);assert.equal(player.currentTime,13);
  assert(!pl("pauseMusic").classList.paused&&pl("pauseMusic")["aria-label"]==="Pause music");
  player.ended=true;player.onended();assert.notEqual(currentSong,4);assert.equal(musicChoice,0);
  pl("musicButton").onclick();pl("shuffleMusic").onclick();assert.equal(musicChoice,0);assert(!player.loop);
  ft=true;syncRaceMusic();openTrackList();pickTrack(2);assert(player.paused&&ft&&picker.hidden);
  ft=false;syncRaceMusic();assert.equal(player.src,raceTracks[1][1]);
  assert.equal(new Set(raceTracks.map(track=>track[1])).size,28);
  for(let i=15;i<raceTracks.length;i++){
    const [title,file,artist]=raceTracks[i];
    assert.equal(artist,"MAYA");
    openTrackList();assert(list.innerHTML.includes(title));
    list.onclick({target:{closest:()=>({dataset:{song:String(i)}})}});
    assert.equal(player.src,file);assert.equal(savedSong(file),i+1);
    player.onplaying();assert.equal(pl("songTitle").textContent,title);
    assert.equal(pl("songArtist").textContent,"MAYA");
  }
  musicLevel=0;syncRaceMusic();assert(player.paused);
  console.log("Drawer controls, all tracks, persistence, race start, shuffle and global mute passed");
`,state);
console.log("Streaming, garage continuity, pause selection, skip, resume, automatic advance, offline fallback, manual selection and mute passed");
