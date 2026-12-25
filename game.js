"use strict";

const $ = id => document.getElementById(id);
const root = document.body;
const desktopBuild = window.location.protocol==="last-signal:";
const canvas = $("world");
const mediaTouch = () => window.matchMedia("(pointer:coarse)").matches;
function roundLabel(value){
  let n=clamp(Math.trunc(value)||0,0,50), label="";
  for(const [amount,letter] of [[50,"L"],[40,"XL"],[10,"X"],[9,"IX"],[5,"V"],[4,"IV"],[1,"I"]]){
    while(n>=amount){label+=letter;n-=amount;}
  }
  return label||"0";
}
const number = n => n.toLocaleString();
const stageText = {prep:"Prepare",fight:"Incoming",break:"Sector clear"};
const defaults={quality:"low",difficulty:"standard",mode:"survival",sensitivity:1,volume:.55,vsync:true,fpsLimit:60,adaptive:true,showFps:false,fsrPreset:"off",stingers:true,...EFFECT_PRESETS.low};
const FPS_LIMITS=[30,45,60,90,120,144,240,0];
const controls = {
  forward:["Move forward","KeyW"], back:["Move backward","KeyS"], left:["Strafe left","KeyA"], right:["Strafe right","KeyD"],
  sprint:["Sprint","ShiftLeft"], jump:["Jump","Space"], slide:["Slide","KeyC"], fire:["Fire (keyboard)","KeyX"], aim:["Aim (keyboard)","KeyZ"],
  use:["Use / buy / repair","KeyE"], reload:["Reload","KeyR"], swap:["Swap weapons","KeyQ"],
  primary:["Primary slot","Digit1"], sidearm:["Secondary slot","Digit2"], knife:["Knife slot","Digit3"], equipment:["Lethal equipment / cycle","Digit4"],
  melee:["Quick melee","KeyV"], shock:["Shock charge","KeyG"], tactical:["Tactical gear","KeyH"], streak:["Scorestreak","KeyT"], ultimate:["Specialist ultimate","KeyF"], map:["Sector map","KeyM"],
  turnLeft:["Look left","ArrowLeft"], turnRight:["Look right","ArrowRight"],
  lookUp:["Look up","PageUp"], lookDown:["Look down","PageDown"]
};
const defaultBindings = Object.fromEntries(Object.entries(controls).map(([id,[,code]])=>[id,code]));
const reservedKeys = new Set(["Escape","Tab","MetaLeft","MetaRight","ContextMenu","Unidentified",""]);
const bindable = code => typeof code==="string" && /^[A-Za-z0-9]+$/.test(code) && !reservedKeys.has(code);
const displayKey = code => code.replace(/^Key|^Digit|^Arrow/,"").replace(/(Left|Right)$/," $1").replace(/^ /,"").replace(/^Page/,"Page ");
const keyBindings={};
const savedBindings=readLocal("last-signal-bindings",{});
// Old saves used Space as the default keyboard fire key.
if(!savedBindings.jump&&savedBindings.fire==="Space")delete savedBindings.fire;
// Move the old default to V, swapping an existing V binding into its former key.
if(savedBindings.melee==="KeyF"){
  const conflict=Object.keys(controls).find(action=>savedBindings[action]==="KeyV");
  if(conflict)savedBindings[conflict]="KeyF";
  savedBindings.melee="KeyV";
}
const assigned=new Set();
for(const action of Object.keys(controls)){
  const code=savedBindings[action];
  if(bindable(code)&&!assigned.has(code)){
    keyBindings[action]=code;
    assigned.add(code);
  }
}
const extraKeys=["Digit4","Digit5","Digit6","Digit7","BracketLeft","BracketRight","KeyU","KeyJ","KeyF","KeyH","KeyT"];
for(const [action,code] of Object.entries(defaultBindings)){
  if(keyBindings[action])continue;
  const next=[code,...extraKeys,...Object.values(defaultBindings)].find(candidate=>!assigned.has(candidate));
  keyBindings[action]=next;
  assigned.add(next);
}
function readLocal(key,fallback) {
  try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}
}
function saveLocal(key,value){
  try{localStorage.setItem(key,JSON.stringify(value));}catch{/* Private browsing can disable storage. */}
}
const storedSettings=readLocal("last-signal-settings",{});
const savedPreset=Object.prototype.hasOwnProperty.call(GRAPHICS,storedSettings.quality)?storedSettings.quality:"low";
const settings={...defaults,...EFFECT_PRESETS[savedPreset]};
const savedKeys=Object.keys(storedSettings);
for(const id of savedKeys)if(Object.hasOwn(defaults,id))settings[id]=storedSettings[id];
if(!Object.hasOwn(DIFFICULTIES,settings.difficulty))settings.difficulty=defaults.difficulty;
if(!Object.prototype.hasOwnProperty.call(GRAPHICS,settings.quality))settings.quality=defaults.quality;
if(!Object.prototype.hasOwnProperty.call(MODES,settings.mode))settings.mode=defaults.mode;
// ?quality=high pins a preset for a shared link without rewriting saved settings.
const pinnedQuality=(()=>{try{return new URLSearchParams(location.search).get("quality");}catch{return null;}})();
if(pinnedQuality&&Object.prototype.hasOwnProperty.call(GRAPHICS,pinnedQuality)){
  settings.quality=pinnedQuality;
  Object.assign(settings,EFFECT_PRESETS[pinnedQuality]);
}
if(!FPS_LIMITS.includes(settings.fpsLimit))settings.fpsLimit=defaults.fpsLimit;
for(const [id,min,max] of [["volume",0,1],["sensitivity",.35,2.25]]){
  settings[id]=Number.isFinite(settings[id])?clamp(settings[id],min,max):defaults[id];
}
for(const id of ["vsync","adaptive","showFps","ao","reflections","stingers"])if(typeof settings[id]!=="boolean")settings[id]=defaults[id];
if(settings.aa==="taa")settings.aa="fxaa";
const selectValues={
  lighting:["soft","balanced","cinematic"],rt:["off","low","high"],sharpness:["off","soft","strong"],
  shadows:["off","contact","projected"],aa:Object.keys(AA_MODES),volumetric:["off","low","high"]
};
if(!Object.hasOwn(FSR1_PRESETS,settings.fsrPreset))settings.fsrPreset=defaults.fsrPreset;
for(const [id,values] of Object.entries(selectValues))if(!values.includes(settings[id]))settings[id]=EFFECT_PRESETS[settings.quality][id];
if(savedKeys.some(id=>settings[id]!==storedSettings[id]||!Object.hasOwn(defaults,id))){
  saveLocal("last-signal-settings",settings);
}
let lastVolume=settings.volume||.55;
function savedCount(value,max=Number.MAX_SAFE_INTEGER){
  return Number.isFinite(value)?clamp(Math.trunc(value),0,max):0;
}
const savedRecord=readLocal("last-signal-best",{});
const record={round:savedCount(savedRecord.round,50),kills:savedCount(savedRecord.kills),wins:savedCount(savedRecord.wins)};
const savedProgress=readLocal("last-signal-arena-progress",{});
const arenaProgress={};
for(const {id} of MAPS){
  const stats=savedProgress[id];
  if(stats)arenaProgress[id]={round:savedCount(stats.round,50),wins:savedCount(stats.wins)};
}
// Persistent service record: XP and rank, per-weapon camo progress, intel found.
const savedProfile=readLocal("last-signal-profile",{});
const profile={xp:savedCount(savedProfile.xp),runs:savedCount(savedProfile.runs),kills:savedCount(savedProfile.kills),headshots:savedCount(savedProfile.headshots),bosses:savedCount(savedProfile.bosses),camos:{},intel:{}};
for(const [id,stats] of Object.entries(savedProfile.camos||{})){
  if(!Object.hasOwn(WEAPONS,id)||!stats)continue;
  profile.camos[id]={kills:savedCount(stats.kills),heads:savedCount(stats.heads),camo:Object.hasOwn(CAMOS,stats.camo)?stats.camo:"standard"};
}
for(const {id} of MAPS){
  const found=Array.isArray(savedProfile.intel?.[id])?savedProfile.intel[id].filter(n=>Number.isInteger(n)&&n>=0&&n<3):[];
  if(found.length)profile.intel[id]=[...new Set(found)];
}
function saveProfile(){saveLocal("last-signal-profile",profile);}
function rankFor(xp){
  let index=0;
  while(index+1<RANKS.length&&xp>=RANKS[index+1].xp)index++;
  const floor=RANKS[index].xp,next=RANKS[index+1];
  return {index,name:RANKS[index].name,floor,next:next?next.xp:null,progress:next?clamp((xp-floor)/(next.xp-floor),0,1):1};
}
function gunProgress(id){
  if(!profile.camos[id])profile.camos[id]={kills:0,heads:0,camo:"standard"};
  return profile.camos[id];
}
function camoUnlocked(id,camoId){
  const camo=CAMOS[camoId];if(!camo)return false;
  if(!camo.kills&&!camo.heads)return true;
  const stats=gunProgress(id);
  return (!camo.kills||stats.kills>=camo.kills)&&(!camo.heads||stats.heads>=camo.heads);
}
function camoMap(){
  const map={};
  for(const [id,stats] of Object.entries(profile.camos))if(stats.camo!=="standard"&&Object.hasOwn(WEAPONS,id)&&camoUnlocked(id,stats.camo))map[id]=stats.camo;
  return map;
}
const intelLogIndex=(id,index)=>{let h=0;for(const ch of id)h=(h*31+ch.charCodeAt(0))>>>0;return (h+index*3)%INTEL_LOGS.length;};
let chosen=clamp(Math.trunc(Number(readLocal("last-signal-arena",0))||0),0,MAPS.length-1);
let renderer,game,menu=null,previousFocus,binding=null;
let frameTime=null,simulationDebt=0,hudTime=0,renderTime=0,frameHandle=null,frameToken=0,refreshInterval=0,frameChannel=null;
let desktopGpuBusy=false,desktopLastRender=null;
let sampleStart=null,drawnFrames=0,drawCost=0,resolutionStep=0,recoverySamples=0;
const SIMULATION_STEP=1/120;
const CARDINAL_STEPS=[[-1,0],[1,0],[0,-1],[0,1]];
const RESOLUTION_STEPS=[1,.87,.75,.64];
let audio,master,noiseBuffer;
const keys=new Set();
const touch={x:0,z:0,shoot:false,aim:false,look:null,stick:null};
let mouseFire=false,mouseAim=false;
let captureState="idle",captureTimer,lockAttempt=0,hadLock=false,hoverPosition=null;
let releasePending=false,captureWanted=false,lockInterrupted=false,blurTimer;
const prefersMouse=()=>!mediaTouch()||window.matchMedia("(any-pointer:fine)").matches;
const mouseLocked = () => document.pointerLockElement===canvas;
const held = action => keys.has(keyBindings[action]);

let sessionLog=null;
const LOG_KEY="last-signal-session-log";
function logEvent(event,details={}){
  if(!sessionLog||sessionLog.endedAt)return;
  if(sessionLog.events.length>=120)sessionLog.events.splice(1,1);
  sessionLog.events.push({event,at:new Date().toISOString(),round:game?.round||0,...details});
}
function saveSession(){
  if(sessionLog)saveLocal(LOG_KEY,sessionLog);
}
function endSession(reason){
  if(!sessionLog||sessionLog.endedAt)return;
  logEvent("end",{reason,round:game?.round||0,cleared:game?.cleared||0,kills:game?.kills||0,playSeconds:Math.round(game?.time||0)});
  sessionLog.endedAt=new Date().toISOString();
  sessionLog.outcome=reason;
  saveSession();
}
function downloadSession(){
  const log=sessionLog||readLocal(LOG_KEY,null);
  if(typeof log?.startedAt!=="string")return;
  const url=URL.createObjectURL(new Blob([JSON.stringify(log,null,2)+"\n"],{type:"application/json"}));
  const link=document.createElement("a");
  link.href=url;link.download="cal-baz-session-"+log.startedAt.replace(/[:.]/g,"-")+".json";
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function logButton(){
  return sessionLog||typeof readLocal(LOG_KEY,null)?.startedAt==="string"?outline("download-log","Download session log"):"";
}
window.addEventListener("error",e=>{logEvent("error",{message:String(e.message||"Script error").slice(0,220)});saveSession();});
window.addEventListener("unhandledrejection",e=>{logEvent("error",{message:String(e.reason?.message||"Unhandled rejection").slice(0,220)});saveSession();});
window.addEventListener("pagehide",()=>endSession("page closed or reloaded"));

function unlockAudio(){
  if(!audio){
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio)return;
    audio=new Audio();
    master=audio.createGain();
    master.connect(audio.destination);
    noiseBuffer=audio.createBuffer(1,Math.ceil(audio.sampleRate*.25),audio.sampleRate);
    const d=noiseBuffer.getChannelData(0);
    for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  }
  master.gain.value=settings.volume;
  if(audio.state==="suspended")audio.resume().catch(()=>{});
}
function tone(hz,end,len,volume=.19,type="triangle",delay=0){
  if(!audio||settings.volume<=0)return;
  const t=audio.currentTime+delay,osc=audio.createOscillator(),amp=audio.createGain();
  osc.type=type;osc.frequency.setValueAtTime(hz,t);osc.frequency.exponentialRampToValueAtTime(end,t+len);
  amp.gain.setValueAtTime(volume,t);amp.gain.exponentialRampToValueAtTime(.002,t+len);
  osc.connect(amp).connect(master);osc.start(t);osc.stop(t+len);
}
function noise(freq,len,volume){
  if(!audio||settings.volume<=0)return;
  const t=audio.currentTime,source=audio.createBufferSource(),amp=audio.createGain(),filter=audio.createBiquadFilter();
  source.buffer=noiseBuffer;
  filter.type="lowpass";filter.frequency.value=freq;
  amp.gain.setValueAtTime(volume,t);amp.gain.exponentialRampToValueAtTime(.002,t+len);
  source.connect(filter).connect(amp).connect(master);source.start(t);source.stop(t+len);
}
function chime(){
  tone(330,311,.23,.10);tone(495,465,.24,.08,"sine",.075);tone(660,640,.32,.08,"sine",.15);
}
function announce(text,seconds=2.6){
  game.alert=text;
  game.alertUntil=game.time+seconds;
}
function banner(text,seconds=2.3){
  game.banner=text;
  game.bannerUntil=game.time+seconds;
}
// Round-start dispatch callout: a radio squelch and a short stinger per wave type.
const ROUND_LINES=[
  "Dispatch · wave inbound, hold the line",
  "Signal Command · fresh contacts inside the wire",
  "Intercom · movement along the floodline",
  "Tower · undead on the approach, keep your lanes",
  "Dispatch · they heard you, here they come",
  "Intercom · sectors moving, stand ready",
  "Tower · round logged, eyes forward",
  "Dispatch · another surge on the line"
];
function squelch(volume=.09){
  if(!audio||settings.volume<=0)return;
  noise(2600,.055,volume);
  tone(1320,880,.05,volume*.4,"square",.035);
}
function jingle(kind="round"){
  if(settings.stingers===false||!audio||settings.volume<=0)return;
  squelch(.08);
  const scales={
    round:[[196,0],[247,.13],[294,.26]],
    hunt:[[262,0],[311,.1],[233,.2],[262,.3]],
    boss:[[98,0],[110,.22],[92,.44],[73,.72]],
    wave:[[220,0],[277,.12],[330,.24]]
  };
  const notes=scales[kind]||scales.round;
  for(const [hz,delay] of notes){
    tone(hz,hz*.985,.52,.07,"square",.06+delay);
    tone(hz*.5,hz*.492,.62,.055,"triangle",.06+delay);
  }
}
function showCaptureState(state){
  captureState=state;
  const bar=$("capture-bar"),button=$("capture-button"),link=$("standalone-link");
  bar.hidden=!prefersMouse()||state==="locked"||!game||!!menu||game.ended;
  button.disabled=state==="pending";
  button.textContent=state==="pending"?"Capturing…":"Lock mouse";
  $("capture-message").textContent=state==="blocked"?"Mouse lock unavailable. Move the mouse over the game to look.":"";
  link.hidden=state!=="blocked"||window.self===window.top;
  if(!link.hidden)link.href=window.location.href;
}
function captureLook(fromMouse=false){
  if((!fromMouse&&!prefersMouse())||releasePending||captureState==="pending")return;
  captureWanted=true;
  if(mouseLocked()){hadLock=true;showCaptureState("locked");return;}
  const attempt=++lockAttempt;
  hoverPosition=null;
  canvas.focus({preventScroll:true});
  showCaptureState("pending");
  const blocked=()=>{
    if(attempt!==lockAttempt||!captureWanted||mouseLocked())return;
    clearTimeout(captureTimer);
    logEvent("pointer capture blocked");
    showCaptureState("blocked");
  };
  if(!canvas.requestPointerLock){blocked();return;}
  captureTimer=setTimeout(blocked,1100);
  try{
    // Call in the original click handler. Animation frames and awaited work lose user activation.
    const result=canvas.requestPointerLock();
    result?.catch(blocked);
  }catch{blocked();}
}
function releaseLook(){
  captureWanted=false;
  hadLock=false;
  ++lockAttempt;
  clearTimeout(captureTimer);
  hoverPosition=null;
  if(mouseLocked()&&!releasePending){
    releasePending=true;
    document.exitPointerLock?.();
  }
  showCaptureState("idle");
}
function clearInput(){
  keys.clear();
  if(game){game.player.jumpRequested=false;game.player.slideRequested=false;}
  mouseFire=false;mouseAim=false;hoverPosition=null;
  Object.assign(touch,{x:0,z:0,shoot:false,aim:false,look:null,stick:null});
  $("stick").firstElementChild.style.transform="";
  $("touch-aim").setAttribute("aria-pressed","false");
}
function current(){return game.player.loadout[game.player.slot];}
function mapRecord(){
  $("arena-count").textContent=MAPS.length+" arenas · "+(MODES[settings.mode]||MODES.survival).name;
  const rankName=rankFor(profile.xp).name;
  $("record").textContent=(record.round?"Best round "+roundLabel(record.round)+" · "+number(record.kills)+" kills"+(record.wins?" · "+record.wins+" cleared":""):"No record yet")+" · "+rankName;
  const map=MAPS[chosen],stats=arenaProgress[map.id];
  $("lobby-arena-art").src="arenas/"+map.id+".webp?v=15";
  $("lobby-arena-art").alt=map.name+" arena";
  $("lobby-arena-name").textContent=map.name;
  $("lobby-arena-terrain").textContent=map.category+" · "+map.terrain;
  $("lobby-arena-best").textContent=stats?.round?"Best round "+roundLabel(stats.round)+" of 50":"Not yet deployed";
  $("lobby-quality").textContent=GRAPHICS[settings.quality].name;
  $("lobby-fps").textContent=settings.fpsLimit?settings.fpsLimit+" FPS":"Uncapped";
  $("lobby-record").textContent=record.kills?number(record.kills)+" kills":"No record yet";
}
function createArenaMenu(){
  $("sector-list").innerHTML=MAPS.map((map,i)=>
    '<button class="sector-button" data-action="pick" data-map="'+i+'" aria-pressed="false">'+
    '<img src="arenas/'+map.id+'.webp?v=15" alt="" loading="lazy" decoding="async"><strong>'+map.name+'</strong></button>'
  ).join("");
}
function refreshModes(){
  const picker=$("mode-picker");
  if(!picker)return;
  picker.innerHTML=Object.entries(MODES).map(([id,mode])=>
    '<button data-action="mode" data-mode="'+id+'" aria-pressed="'+String(settings.mode===id)+'">'+
    '<strong>'+mode.name+'</strong><small>'+mode.info+'</small></button>').join("");
}
function refreshArena(){
  const map=MAPS[chosen],stats=arenaProgress[map.id];
  // Keep the lobby card in step with the arena picker.
  $("lobby-arena-art").src="arenas/"+map.id+".webp?v=15";
  $("lobby-arena-name").textContent=map.name;
  $("lobby-arena-terrain").textContent=map.category+" · "+map.terrain;
  $("lobby-arena-best").textContent=stats?.round?"Best round "+roundLabel(stats.round)+" of 50":"Not yet deployed";
  $("arena-name").textContent=map.name;
  $("arena-category").textContent=map.category;
  $("arena-detail").textContent=map.detail;
  $("arena-terrain").textContent=map.terrain+" · "+WALL_STOCK.length+" wall weapons";
  $("arena-record").textContent=stats?.round?"Best round "+roundLabel(stats.round)+" · 50 rounds":"50 rounds";
  $("arena-difficulty").value=settings.difficulty;
  refreshModes();
  $("arena-deploy").textContent="Deploy";
  $("arena-deploy").dataset.arena=map.id;
  $("arena-deploy").setAttribute("aria-label","Deploy to "+map.name);
  const image=$("arena-image");
  const url="arenas/"+map.id+".webp?v=15";
  if(image.getAttribute("src")!==url)image.src=url;
  $("sector-list").querySelectorAll("[data-map]").forEach(el=>el.setAttribute("aria-pressed",String(Number(el.dataset.map)===chosen)));
}
function openArenas(){
  if(!$("sector-list").firstElementChild)createArenaMenu();
  refreshArena();
  root.dataset.screen="arenas";
  $("deployment").hidden=false;
  $("sector-list").querySelector('[aria-pressed="true"]')?.focus();
}
function closeArenas(){
  $("deployment").hidden=true;
  root.dataset.screen="home";
  mapRecord();
  $("home").querySelector('[data-action="maps"]')?.focus();
}
function saveArenaResult(state,won=false){
  const id=state.map.spec.id,prior=arenaProgress[id]||{round:0,wins:0};
  arenaProgress[id]={round:Math.max(prior.round,state.round),wins:prior.wins+Number(won)};
  saveLocal("last-signal-arena-progress",arenaProgress);
}
function newGun(id){const item=WEAPONS[id];return {id,ammo:item.mag,stock:item.reserve,level:0};}
function saveRunResult(state,won=false){
  saveArenaResult(state,won);
  record.round=Math.max(record.round,state.round);
  record.kills=Math.max(record.kills,state.kills);
  if(won)record.wins++;
  saveLocal("last-signal-best",record);
  profile.xp+=state.xp||0;
  profile.runs++;
  profile.kills+=state.kills||0;
  profile.headshots+=state.stats?.headshots||0;
  profile.bosses+=state.stats?.bossKills||0;
  saveProfile();
}
function pickContracts(mode){
  const pool=CONTRACTS.filter(c=>!c.minRound||mode.rounds===Infinity||mode.rounds>=c.minRound);
  for(let i=pool.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]];}
  return pool.slice(0,3).map(c=>({...c,done:false}));
}
function contractValue(c){
  const g=game;
  if(c.stat==="round")return g.round;
  if(c.stat==="earned")return Math.round(g.earned);
  return g.stats[c.stat]||0;
}
function checkContracts(){
  const g=game;if(!g||!g.contracts)return;
  for(const c of g.contracts){
    if(c.done||contractValue(c)<c.goal)continue;
    c.done=true;
    g.xp+=c.xp;earn(c.credits);
    announce("Contract complete · "+c.text+" · +"+c.xp+" XP",4);
    chime();
  }
}
function bumpStat(id,amount=1){
  const g=game;if(!g||!g.stats)return;
  g.stats[id]=(g.stats[id]||0)+amount;
  checkContracts();
}
function start(spec=MAPS[chosen]){
  if(game&&!game.ended)saveRunResult(game);
  endSession("restarted");
  const graphics={...settings};delete graphics.volume;delete graphics.sensitivity;
  sessionLog={version:11,startedAt:new Date().toISOString(),arena:spec.name,arenaId:spec.id,settings:graphics,events:[],frames:{base:0,slowCallbacks:0}};
  logEvent("start",{round:1});
  saveSession();
  unlockAudio();
  if(!renderer){
    try{renderer=new Renderer(canvas);}catch(err){console.error(err);logEvent("renderer error",{message:err.message});endSession("renderer unavailable");showMenu("unsupported");return;}
  }
  const map=buildMap(spec),[x,z,yaw]=spec.start;
  const difficulty=DIFFICULTIES[settings.difficulty];
  game={
    spec,map,difficulty,mode:MODES[settings.mode]||MODES.survival,time:0,round:0,stage:"prep",stageEnd:0,
    queued:0,waveSize:0,nextSpawn:0,path:null,pathCell:-1,aim:false,
    gum:{id:null,until:0,round:0},combo:{count:0,last:-Infinity,until:0},
    kills:0,cleared:0,earned:0,points:difficulty.credits,repairCredits:0,
    enemies:[],drops:[],particles:[],corpses:[],throws:[],tacticalFx:[],power:false,
    streakScore:0,streaks:{ready:[false,false,false],uavUntil:0,package:null,turret:null},box:{slot:0,rolls:0,until:0,ready:0,prize:null,free:false},
    alert:"",alertUntil:0,banner:"",bannerUntil:0,boosts:{double:0,impact:0,sale:0,frenzy:0,blind:0},
    builds:[],pendingBursts:[],pendingSpawns:[],perkNullUntil:0,bossKind:null,xp:0,contracts:[],rankBefore:"",camos:{},stats:{kills:0,headshots:0,repairs:0,streaks:0,melee:0,bossKills:0,ults:0,plates:0},
    player:{x,z,yaw,pitch:0,height:0,verticalSpeed:0,slideAmount:0,stride:0,gait:0,runBlend:0,slideUntil:0,nextSlide:0,slideX:0,slideZ:0,hp:100,max:100,loadout:[null,newGun("rivet"),newGun("rescue")],slot:SLOTS.sidearm,slashEnd:0,perks:{},charges:2,lethals:[1,1,1],lethalIndex:0,lethalEquipped:false,revives:0,invulnerable:0,lastHurt:-10,hurt:0,flash:0,cool:0,dry:0,reload:0,repairAt:0,armor:0,ult:0,ultUntil:0,recoil:0,recoilYaw:0,tacticals:[2,1,1,1],tacticalIndex:0,benchCool:0,lastDamageAt:-10},
    ended:false
  };
  // Service record carries into the run: rank bonuses, equipped camos, intel cache.
  const rank=rankFor(profile.xp);
  game.rankBefore=rank.name;
  game.camos=camoMap();
  game.contracts=pickContracts(game.mode);
  if((profile.intel[spec.id]||[]).length>=3){game.box.free=true;game.points+=600;}
  if(rank.index>=5)game.player.armor=1;
  if(rank.index>=10)game.player.tacticals[2]=1;
  if(rank.index>=15)game.points+=500;
  closeMenu(false);
  lockInterrupted=false;
  $("deployment").hidden=true;
  root.dataset.screen="game";
  $("hud").hidden=false;
  $("hud-arena").textContent=spec.name+(game.mode&&game.mode.name!=="Survival"?" · "+game.mode.name:"");
  clearInput();
  captureLook();
  renderer.build(map,settings.quality,settings);
  if(desktopBuild){
    sessionLog.platform="desktop";
    sessionLog.frames.gpuBusyCallbacks=0;
    sessionLog.frames.longestCallbackMs=0;
    sessionLog.frames.longestRenderGapMs=0;
  }
  logEvent("renderer ready",{webgl:renderer.multisample?2:1});
  startRound(true);
  refreshHud();
  resetFramePacing(true);
  renderer.render(game,settings.quality,1,settings);
  queueFrame();
  if(typeof window!=="undefined")window.game=game;
}
function startRound(first=false){
  const g=game;
  g.round++;
  if(!first)g.player.lethals=g.player.lethals.map(count=>Math.min(2,count+1));
  logEvent("round started");
  saveSession();
  g.stage="prep";
  g.repairCredits=0;
  g.combo.count=0;g.combo.last=-Infinity;g.combo.until=0;
  const mode=g.mode||MODES.survival;
  g.stageEnd=g.time+(first?4:3)*mode.prep;
  g.bossKind=BOSS_FOR_ROUND(g.round);
  g.hunt=!g.bossKind&&g.round%7===0;
  g.queued=Math.round((5+Math.floor(g.round*1.17)+(g.round===50?8:0))*mode.spawn*(g.bossKind?.72:1));
  g.waveSize=g.queued;
  g.nextSpawn=g.stageEnd+.35;
  const isElite=g.round%5===0;
  banner(g.bossKind?(g.bossKind==="warden"?"WARDEN AWAKENS · ":"PALE MATRIARCH · ")+roundLabel(g.round):g.hunt?"HUNTER WAVE · "+roundLabel(g.round):isElite?"BREACH · "+roundLabel(g.round):"ROUND "+roundLabel(g.round),2.65);
  if(first)announce("Mystery box in this sector · "+WALL_STOCK.length+" wall weapons across the map"+(g.box.free?" · Intel cache: first roll free":""),4.2);
  else if(g.bossKind)announce("Intercom · something heavy is coming through the channels",3.4);
  else announce(ROUND_LINES[(g.round-2+ROUND_LINES.length)%ROUND_LINES.length],2.8);
  jingle(g.bossKind?"boss":g.hunt?"hunt":"round");
  checkContracts();
}
function placedMapIndex(x,z){return Math.floor(z)*game.map.size+Math.floor(x);}
function tileOpen(x,z){
  const {map}=game;
  if(x<0||z<0||x>=map.size||z>=map.size)return false;
  const i=z*map.size+x,cell=map.cells[i];
  return cell===1||cell===2&&Boolean(map.doorsAt[i]?.open);
}
function canWalk(x,z,r,props=true){
  if(!tileOpen(Math.floor(x-r),Math.floor(z-r))||!tileOpen(Math.floor(x+r),Math.floor(z-r))||
     !tileOpen(Math.floor(x-r),Math.floor(z+r))||!tileOpen(Math.floor(x+r),Math.floor(z+r)))return false;
  if(props&&game.map.obstacles.some(o=>(x-o.x)**2+(z-o.z)**2<(o.r+r)**2))return false;
  if(game&&game.builds&&game.builds.some(b=>b.hp>0&&(x-b.x)**2+(z-b.z)**2<(r+.52)**2))return false;
  return true;
}
function move(actor,dx,dz,r,props=true){
  if(dx&&canWalk(actor.x+dx,actor.z,r,props))actor.x+=dx;
  if(dz&&canWalk(actor.x,actor.z+dz,r,props))actor.z+=dz;
}
function makePath(){
  const {map,player}=game;
  const width=map.size;
  const path=(game.path??=new Int16Array(width*width)).fill(-1);
  const queue=(game.pathQueue??=new Uint16Array(width*width));
  const start=placedMapIndex(player.x,player.z);
  let read=0,write=1;
  queue[0]=start;path[start]=0;
  while(read<write){
    const i=queue[read++],x=i%width,z=Math.floor(i/width);
    for(const [dx,dz] of CARDINAL_STEPS){
      const nx=x+dx,nz=z+dz;
      const ni=nz*width+nx;
      if(path[ni]!==-1||!tileOpen(nx,nz))continue;
      path[ni]=path[i]+1;
      queue[write++]=ni;
    }
  }
  game.pathCell=start;
}
function visible(ax,az,bx,bz,allowTarget=false){
  let x=Math.floor(ax),z=Math.floor(az);
  const endX=Math.floor(bx),endZ=Math.floor(bz),dx=bx-ax,dz=bz-az;
  const sx=Math.sign(dx),sz=Math.sign(dz);
  const stepX=1/Math.abs(dx),stepZ=1/Math.abs(dz);
  let nextX=sx?(sx>0?x+1-ax:ax-x)*stepX:Infinity;
  let nextZ=sz?(sz>0?z+1-az:az-z)*stepZ:Infinity;
  while(x!==endX||z!==endZ){
    const tx=x===endX?Infinity:nextX,tz=z===endZ?Infinity:nextZ;
    if(tx<tz){x+=sx;nextX+=stepX;}
    else if(tz<tx){z+=sz;nextZ+=stepZ;}
    else{
      if(!tileOpen(x+sx,z)&&!tileOpen(x,z+sz))return false;
      x+=sx;z+=sz;nextX+=stepX;nextZ+=stepZ;
    }
    if(allowTarget&&x===endX&&z===endZ)return true;
    if(!tileOpen(x,z))return false;
  }
  return true;
}
function makeEnemy(kind,x,z){
  const g=game,p=g.player,def=ENEMY_STATS[kind]||ENEMY_STATS.walker;
  const hp=(69+g.round*8+Math.pow(g.round,1.43)*1.27)*g.difficulty.health;
  const e={
    x,z,yaw:Math.atan2(p.x-x,p.z-z),kind,hp:hp*(def.hp??1),maxHp:hp*(def.hp??1),
    speed:(def.speed??.8)+g.round*.017,
    phase:Math.random()*TAU,gait:0,motion:0,attack:0,hit:0,reachUntil:0,window:null,tear:g.time+.26+Math.random()*.37,
    boss:Boolean(def.boss),roar:g.time+5.5
  };
  g.enemies.push(e);
  return e;
}
function flushSpawns(){
  const g=game;let guard=0;
  while(g.pendingSpawns.length&&guard++<24){
    const item=g.pendingSpawns.shift();
    let x=item.x,z=item.z;
    if(!canWalk(x,z,.2,false)){
      for(const [dx,dz] of [[.6,0],[-.6,0],[0,.6],[0,-.6],[.9,.9],[-.9,.9]])if(canWalk(item.x+dx,item.z+dz,.2,false)){x=item.x+dx;z=item.z+dz;break;}
    }
    const e=makeEnemy(item.kind,x,z);
    if(item.window)e.window=item.window;
  }
}
function spawn(){
  const g=game,p=g.player,r=g.round;
  const ordered=g.map.windows.filter(w=>g.path[placedMapIndex(w.innerX,w.innerZ)]>=0)
    .map(w=>({w,d:Math.hypot(p.x-w.innerX,p.z-w.innerZ)}));
  // Prefer lanes outside the player's personal space, with room for more than one spawn.
  const good=ordered.filter(o=>o.d>3.1);
  const choices=good.length?good:ordered;
  if(!choices.length)return;
  let roomiest=[],best=Infinity;
  for(const {w} of choices){
    const nearby=g.enemies.filter(e=>(e.x-w.innerX)**2+(e.z-w.innerZ)**2<1.1).length;
    if(nearby<best){best=nearby;roomiest=[];}
    if(nearby===best)roomiest.push(w);
  }
  const w=roomiest[Math.floor(Math.random()*roomiest.length)];
  const nth=g.waveSize-g.queued;
  // Boss rounds lead with the boss (round 10, 30, 50 = Warden; 20, 40 = Pale Matriarch).
  const bossRound=Boolean(g.bossKind)&&nth===0;
  // Independent rolls keep every elite reachable instead of shadowing later kinds.
  const elite=!g.bossKind&&r%5===0&&nth%Math.max(5,12-Math.floor(r/8))===0;
  // Crawlers arrive as a small pack every fourth round from round 6 on.
  const pack=!g.bossKind&&r>=6&&r%4===2&&nth>2&&nth%11===5;
  const kind=g.hunt?"hunter":
    bossRound?g.bossKind:
    elite?"brute":
    pack?"crawler":
    r>=12&&Math.random()<.035?"mute":
    r>=9&&Math.random()<.06?"bloater":
    r>=8&&Math.random()<.07?"soldier":
    r>=6&&Math.random()<.05?"screamer":
    r>=4&&Math.random()<Math.min(.57,.13+r*.008)?"runner":"walker";
  const e=makeEnemy(kind,w.innerX,w.innerZ);
  e.window=w;
  g.queued--;
  if(pack)g.pendingSpawns.push({kind:"crawler",x:w.innerX,z:w.innerZ,window:w},{kind:"crawler",x:w.innerX,z:w.innerZ,window:w});
  if(bossRound){
    if(kind==="warden")g.pendingSpawns.push({kind:"runner",x:w.innerX,z:w.innerZ,window:w},{kind:"runner",x:w.innerX,z:w.innerZ,window:w});
    noise(300,.5,.3);tone(70,36,.9,.24,"sawtooth");
  }
  if(nth%5===0||bossRound){const f=kind==="brute"||e.boss?73:105;noise(400,.13,.16);tone(f,f*.51,.55,.075,"sawtooth");}
}
function wave(dt){
  const g=game;
  if(g.stage==="prep"&&g.time>=g.stageEnd)g.stage="fight";
  if(g.stage==="fight"){
    if(g.queued&&g.enemies.length<17&&g.time>=g.nextSpawn){
      spawn();
      g.nextSpawn=g.time+(g.hunt?.72:Math.max(.57,1.72-g.round*.027));
    }
    if(g.queued===0&&g.enemies.length===0){
      g.cleared=g.round;
      const mode=g.mode||MODES.survival;
      if(mode.rounds!==Infinity&&g.round>=mode.rounds){finish(true);return;}
      g.stage="break";
      g.stageEnd=g.time+7*mode.break;
      const grant=Math.round((175+g.round*15)*mode.credits);
      earn(grant);
      if(g.hunt){resupply();announce("Hunter wave cleared · maximum ammo",4);}
      else if(g.round%5===0){
        g.player.charges=Math.min(3,g.player.charges+1);
        resupply(.37);
        announce("Supply drop · reserves and a shock charge",4);
      }else announce("Round bonus  +"+number(grant),3);
      banner("SECTOR CLEAR",2.25);
      tone(147,142,.35,.14);
      tone(196,190,.4,.13,"triangle",.16);
      tone(294,280,.75,.10,"sine",.31);
    }
  }
  if(g.stage==="break"&&g.time>=g.stageEnd)startRound();
}
function enemyTarget(e,p){
  if(e.sees&&gap(e,p)<3.2)return p;
  const {map,path}=game;
  const x=Math.floor(e.x),z=Math.floor(e.z),value=path[z*map.size+x];
  if(value===0)return p;
  let best=null,bestCost=Infinity;
  for(const [dx,dz] of CARDINAL_STEPS){
    const nx=x+dx,nz=z+dz;
    const dist=path[nz*map.size+nx];
    if(dist<0||dist>=value)continue;
    const score=dist+Math.hypot(p.x-nx-.5,p.z-nz-.5)*.025;
    if(score<bestCost){bestCost=score;best={x:nx+.5,z:nz+.5};}
  }
  return best||p;
}
// Smoke canisters conceal anyone standing inside them. Enemies lose sight
// instead of tracking straight through the cloud.
function smokeAt(x,z){
  const g=game,time=g.time;
  for(const fx of g.tacticalFx||[]){
    if(fx.id!=="smoke"||fx.until<=time||time-fx.start<.35)continue;
    if((x-fx.x)**2+(z-fx.z)**2<fx.radius*fx.radius)return true;
  }
  return false;
}
// Perks are switched off while a Mute or the Pale Matriarch is close enough.
function hasPerk(id){
  const g=game,p=g&&g.player;
  return Boolean(p&&p.perks[id]&&g.time>=(g.perkNullUntil||0));
}
function armorCap(){return ARMOR_MAX+(hasPerk("aegis")?2:0);}
function hurt(amount,source){
  const g=game,p=g.player;
  if(g.time<p.invulnerable||g.time-p.lastHurt<.32)return;
  p.lastHurt=g.time;p.lastDamageAt=g.time;
  if(p.ultUntil>g.time)amount*=.55;
  if(p.armor>0&&amount>0){
    // A plate takes the entire hit. Health is untouched, so a full carrier
    // survives three clean hits before the next one reaches vitals.
    p.armor--;
    p.hurt=g.time+.34;
    p.lastDamageAt=g.time;
    p.hitBearing=Math.atan2(source.x-p.x,source.z-p.z);
    noise(430,.12,.2);tone(130,80,.16,.11);
    particles(p.x,1.1,p.z,[.62,.68,.74],5);
    return;
  }
  p.hp=Math.max(0,p.hp-amount*(activeGum(g)==="shell"?.7:1)*(hasPerk("grit")?.82:1));
  p.hurt=g.time+.53;
  p.hitBearing=Math.atan2(source.x-p.x,source.z-p.z);
  noise(750,.15,.22);tone(85,45,.21,.18);
  if(p.hp>0)return;
  if(!hasPerk("recovery")){finish(false);return;}
  p.perks={};
  p.max=100;p.hp=100;p.invulnerable=g.time+3.2;
  p.reload=0;
  announce("Last Breath revived you · perks lost",4);
  particles(p.x,1,p.z,BLUE,16);
  chime();
}
function updateEnemies(dt){
  const g=game,p=g.player;
  const blind=g.boosts.blind>g.time;
  // Mutes and the Matriarch smother perks in a short radius around themselves.
  let nullUntil=g.perkNullUntil||0;
  for(const e of g.enemies){
    if(e.kind!=="mute"&&e.kind!=="matriarch")continue;
    if(gap(e,p)<(e.kind==="matriarch"?7.5:5.5))nullUntil=Math.max(nullUntil,g.time+.3);
  }
  g.perkNullUntil=nullUntil;
  for(const e of g.enemies){
    const distance=gap(e,p);
    e.motion=Math.max(0,(e.motion||0)-dt*5);
    // A flashbang stops the whole enemy update, including barricade tearing and
    // the point-blank attack check below.
    if(e.stunUntil>g.time){
      e.attack=Math.max(0,e.attack-dt*1.9);
      e.motion=0;
      continue;
    }
    // Deployed barricades stop a lane; anything touching one hacks at it instead.
    if(g.builds.length){
      const wall=g.builds.find(b=>b.hp>0&&gap(e,b)<1.02);
      if(wall){
        e.yaw=Math.atan2(wall.x-e.x,wall.z-e.z);
        if(g.time>=(e.buildAt||0)){
          e.buildAt=g.time+.85;e.reachUntil=g.time+.22;
          wall.hp-=(e.boss?15:e.kind==="brute"?10:5);
          particles(wall.x,.7,wall.z,[.62,.45,.26],4);
          noise(330,.09,.15);
          if(wall.hp<=0){wall.hp=0;announce("Barricade destroyed");particles(wall.x,.6,wall.z,[.62,.45,.26],14);noise(220,.3,.2);}
        }
        e.motion=0;
        continue;
      }
    }
    if(e.kind==="warden"&&g.time>=(e.roar||0)){
      e.roar=g.time+11;
      if(g.enemies.length<16&&distance<16){
        for(let i=0;i<2;i++)g.pendingSpawns.push({kind:"runner",x:e.x,z:e.z});
        announce("The Warden calls the horde",2.6);
        noise(240,.45,.3);tone(64,40,.7,.2,"sawtooth");
      }
    }
    if(e.window){
      if(e.window.boards>0&&g.time>=e.tear){
        e.window.boards--;
        e.window.brokenAt=g.time;
        if(e.window.repairedAt)e.window.repairedAt.length=e.window.boards;
        particles(e.window.x,.78+e.window.boards*.361,e.window.z,[.55,.36,.21],4);
        e.reachUntil=g.time+.22;
        e.tear=g.time+(e.kind==="hunter"?.37:.63);
        if(distance<9)noise(650,.115,.14);
      }
      if(e.window.boards>0)continue;
      e.window=null;
    }
    if(distance<.80||g.time>=(e.seeAt||0)){
      e.seeAt=g.time+.16+Math.random()*.13;
      e.sees=!blind&&visible(e.x,e.z,p.x,p.z)&&!smokeAt(p.x,p.z);
    }
    if(distance<.80&&e.sees&&!blind){
      e.yaw=Math.atan2(p.x-e.x,p.z-e.z);
      e.attack+=dt;
      if(e.attack>.89){
        e.attack=.08;
        e.reachUntil=g.time+.22;
        hurt((ENEMY_STATS[e.kind]?.damage??21)*g.difficulty.hurt,e);
        if(g.ended)return;
      }
      continue;
    }
    e.attack=Math.max(0,e.attack-dt*1.9);
    // While blinded, undead stagger toward a drifting point instead of the player.
    const target=blind?{x:e.x+Math.sin((e.phase||0)+g.time*.55)*2.4,z:e.z+Math.cos((e.phase||0)*1.7+g.time*.48)*2.4}:enemyTarget(e,p);
    let dx=target.x-e.x,dz=target.z-e.z;
    const len=Math.max(.001,Math.hypot(dx,dz));
    e.yaw=Math.atan2(dx,dz);
    dx=dx/len;dz=dz/len;
    let avoidX=0,avoidZ=0;
    for(const other of g.enemies){
      if(other===e)continue;
      const x=e.x-other.x,z=e.z-other.z,sq=x*x+z*z;
      if(sq<.29&&sq>.00001){
        avoidX+=x*(.29-sq)*2.2;
        avoidZ+=z*(.29-sq)*2.2;
      }
    }
    const pace=e.speed*(e.hit>g.time?.64:1)*(TERRAIN[terrainAt(g.map,e.x,e.z)].speed||1)*slowAt(e.x,e.z)*dt;
    const beforeX=e.x,beforeZ=e.z;
    move(e,(dx+clamp(avoidX,-.36,.36))*pace,(dz+clamp(avoidZ,-.36,.36))*pace,.16,false);
    const traveled=Math.hypot(e.x-beforeX,e.z-beforeZ);
    const previousGait=e.gait||0;
    e.gait=previousGait+traveled*8;
    if(distance<6&&e.sees&&g.time>=(g.nextEnemyStep||0)&&Math.floor(e.gait/Math.PI)>Math.floor(previousGait/Math.PI)){
      g.nextEnemyStep=g.time+.17;
      const volume=.11*(1-distance/6);
      noise(e.kind==="brute"?250:510,.09,volume);
      tone(e.kind==="brute"?78:105,42,.10,volume*.72,"sine");
    }
    if(traveled>.0001)e.motion=Math.min(1,e.motion+dt*11);
  }
}
function earn(amount){game.points+=amount;game.earned+=amount;}
function spend(amount){
  if(game.points<amount){announce("Need "+number(amount-game.points)+" more credits");tone(128,100,.17,.09);return false;}
  game.points-=amount;
  return true;
}
function particles(x,y,z,color,count=6){
  const g=game,limit=settings.quality==="low"?58:114;
  for(let i=0;i<count&&g.particles.length<limit;i++)g.particles.push({
    x,y,z,vx:(Math.random()-.5)*3,vy:Math.random()*2.3-.35,vz:(Math.random()-.5)*3,
    size:.022+Math.random()*.035,life:.19+Math.random()*.29,color
  });
}
function combatCredits(amount){
  const g=game,p=g.player;
  const double=g.boosts.double>g.time?2:1,profit=activeGum(g)==="profit"&&double===1?2:1;
  g.points+=amount*double*profit;
  g.earned+=amount*double*profit;
  const gain=amount*double*profit,streak=g.streaks,previous=streak.ready.slice();
  g.streakScore=Math.min(3200,g.streakScore+Math.max(1,Math.round(gain*.40)));
  for(let i=0;i<SCORESTREAKS.length;i++)streak.ready[i]=g.streakScore>=SCORESTREAKS[i].cost;
  if(streak.ready.some((ready,i)=>ready&&!previous[i]))tone(660,880,.16,.07,"triangle");
  // A walker fills roughly 7% of the meter, so Overdrive arrives every
  // 14-20 kills instead of taking an entire run.
  if(p.ultUntil<=g.time&&p.ult<100)p.ult=Math.min(100,p.ult+Math.max(2.2,gain*.068));
}
function resupply(fraction=1){
  for(const gun of game.player.loadout){
    if(!gun||weaponSlot(gun.id)===SLOTS.knife)continue;
    const def=WEAPONS[gun.id];
    gun.stock=Math.min(def.reserve,gun.stock+Math.ceil(def.reserve*fraction));
    if(fraction===1)gun.ammo=def.mag;
  }
  if(fraction===1)game.player.reload=0;
}
function kill(e,head,loot=true,meleeKill=false){
  const g=game,i=g.enemies.indexOf(e);
  if(i<0)return;
  g.enemies.splice(i,1);g.kills++;
  const combo=g.combo;
  combo.count=g.time-combo.last<=2?combo.count+1:1;
  combo.last=g.time;
  if(combo.count>=2)combo.until=g.time+1.6;
  combatCredits((ENEMY_STATS[e.kind]?.bounty??100)+(meleeKill?50:head?30:0));
  particles(e.x,1,e.z,e.boss||e.kind==="brute"?BLUE:RUST,e.boss?18:e.kind==="brute"?12:7);
  if(g.stats){
    g.stats.kills++;
    if(head)g.stats.headshots++;
    if(meleeKill)g.stats.melee++;
    g.xp+=ENEMY_STATS[e.kind]?.xp??10;
  }
  if(e.boss)announce(ENEMY_STATS[e.kind].name+" down · the horde staggers",3.6);
  // Leave a body where it fell. The oldest is dropped when the cap is reached.
  const bodyCap=settings.quality==="low"?5:10;
  g.corpses.push({
    x:e.x,z:e.z,yaw:e.yaw,kind:e.kind,death:g.time,phase:e.phase||0,
    pool:.55+((e.phase||0)%1)*.6
  });
  if(g.corpses.length>bodyCap)g.corpses.splice(0,g.corpses.length-bodyCap);
  if(loot&&g.drops.length<5&&(e.boss||g.kills%11===0||e.kind==="brute"||Math.random()<.06)){
    g.drops.push({x:e.x,z:e.z,kind:rollDrop(),until:g.time+20});
  }
  if(e.boss&&g.drops.length<5)g.drops.push({x:e.x+.3,z:e.z+.3,kind:"ammo",until:g.time+25});
  // Bloaters burst a moment later and the Matriarch tears open into crawlers.
  if(e.kind==="bloater")g.pendingBursts.push({x:e.x,z:e.z,round:g.round});
  if(e.kind==="matriarch")for(let i=0;i<3;i++)g.pendingSpawns.push({kind:"crawler",x:e.x,z:e.z});
  checkContracts();
}
function strike(e,amount,head,meleeKill=false){
  e.hit=game.time+.14;e.hp-=amount;
  if(e.hp<=0||game.boosts.impact>game.time&&e.kind!=="brute"&&!e.boss){
    kill(e,head,true,meleeKill);
    game.player.killmark=game.time+.2;
    $("hitmarker").classList.add("kill");
    return true;
  }
  return false;
}
// Per-weapon kill tracking feeds camo unlocks and a trickle of XP.
function trackGunKill(id,head){
  const g=game;if(!g||!WEAPONS[id])return;
  const before=Object.keys(CAMOS).filter(c=>c!=="standard"&&camoUnlocked(id,c));
  const stats=gunProgress(id);
  stats.kills++;if(head)stats.heads++;
  g.xp+=head?2:1;
  for(const camo of Object.keys(CAMOS)){
    if(camo==="standard"||before.includes(camo)||!camoUnlocked(id,camo))continue;
    announce(CAMOS[camo].name+" camo unlocked · "+WEAPONS[id].name+" · equip it in Records",4.2);
    chime();
    g.camos=camoMap();saveProfile();
  }
}
function rollDrop(){
  const entries=Object.entries(DROPS);let total=0;
  for(const [,drop] of entries)total+=drop.weight||1;
  let roll=Math.random()*total;
  for(const [kind,drop] of entries){roll-=drop.weight||1;if(roll<=0)return kind;}
  return "ammo";
}
function pickup(item){
  const g=game,def=DROPS[item.kind]||DROPS.ammo;
  if(item.kind==="ammo"){resupply();announce(def.name+" · magazines and reserves refilled");}
  if(item.kind==="sale"){g.boosts.sale=g.time+25;announce(def.name+" · mystery box rolls cost 100 for 25 seconds",4);}
  if(item.kind==="double"){g.boosts.double=g.time+25;announce(def.name+" · 2× credits for 25 seconds");}
  if(item.kind==="impact"){g.boosts.impact=g.time+18;announce(def.name+" · instant kills on ordinary undead, 18 seconds",3.6);}
  if(item.kind==="repair"){
    for(const window of g.map.windows){
      window.repairedAt??=[];
      for(let board=window.boards;board<3;board++)window.repairedAt[board]=g.time;
      window.boards=3;
    }
    announce(def.name+" · all barricades restored");
  }
  if(item.kind==="surge"){
    const enemies=g.enemies.slice();
    for(const enemy of enemies)kill(enemy,false,false);
    announce(def.name+" · all active undead eliminated");
    noise(660,.22,.28);
  }
  if(item.kind==="freeze"){
    for(const enemy of g.enemies)if(!enemy.boss){enemy.stunUntil=Math.max(enemy.stunUntil||0,g.time+8);enemy.hit=g.time+.2;}
    particles(g.player.x,1,g.player.z,[.56,.82,.97],12);
    announce(def.name+" · active undead frozen in place for 8 seconds",3.6);
    tone(1200,420,.5,.12,"sine");
  }
  if(item.kind==="frenzy"){g.boosts.frenzy=g.time+20;announce(def.name+" · faster fire and reload for 20 seconds",3.6);tone(420,760,.3,.1,"square");}
  if(item.kind==="blind"){g.boosts.blind=g.time+10;announce(def.name+" · undead lose track of you for 10 seconds",3.6);noise(900,.3,.14);}
  if(item.kind==="jackpot"){const payout=400+g.round*40;earn(payout);announce(def.name+" · +"+number(payout)+" credits",3.4);}
  chime();
}
function reload(){
  const g=game,p=g.player,gun=current(),def=WEAPONS[gun.id];
  if(p.lethalEquipped||def.shape==="blade"||p.reload>g.time||gun.ammo===def.mag||!gun.stock)return;
  p.reloadBegan=g.time;
  p.reload=g.time+def.reload*(hasPerk("hands")||activeGum(g)==="hands"?.65:1)*(g.boosts.frenzy>g.time?.78:1);
  noise(1600,.10,.13);tone(125,72,.15,.08);
}
function hitTest(yaw,pitch,max){
  const p=game.player,dx=Math.sin(yaw)*Math.cos(pitch),dy=Math.sin(pitch),dz=Math.cos(yaw)*Math.cos(pitch);
  let match=null,nearest=max;
  for(const e of game.enemies){
    const h=ENEMY_STATS[e.kind]?.height??1;
    const ex=e.x-p.x,ez=e.z-p.z;
    if(ex*ex+ez*ez>nearest*nearest+.5)continue;
    for(const [y,r,head] of [[1.53*h,.23*h,true],[1.0*h,.36*h,false],[.49*h,.30*h,false]]){
      const ey=y-playerEyeHeight(p),depth=ex*dx+ey*dy+ez*dz;
      if(depth<0||depth>=nearest)continue;
      const deviation=(ex-dx*depth)**2+(ey-dy*depth)**2+(ez-dz*depth)**2;
      if(deviation>r*r||!visible(p.x,p.z,e.x,e.z))continue;
      nearest=depth;match={e,head,y};
    }
  }
  return match;
}
function equipLethal(){
  const p=game.player;
  if(p.lethalEquipped)p.lethalIndex=(p.lethalIndex+1)%THROWABLES.length;
  p.lethalEquipped=true;
  p.reload=0;p.slashEnd=0;
  updateAim();
  refreshHud();
}
function throwLethal(){
  const g=game,p=g.player,id=p.lethalIndex;
  if(p.cool>g.time)return;
  if(!p.lethals[id]){
    if(p.dry<=g.time){announce("Out of "+THROWABLES[id].name+" charges");p.dry=g.time+.85;}
    return;
  }
  const dx=Math.sin(p.yaw),dz=Math.cos(p.yaw);
  const range=clamp(5.4+p.pitch*4,1.3,8.5);
  let x=p.x,z=p.z;
  for(let d=.18;d<=range;d+=.18){
    const tx=p.x+dx*d,tz=p.z+dz*d;
    if(!canWalk(tx,tz,.08,false))break;
    x=tx;z=tz;
  }
  p.lethals[id]--;
  p.thrownAt=g.time;
  p.cool=g.time+.76;
  g.throws.push({id,x,z,fromX:p.x,fromY:playerEyeHeight(p),fromZ:p.z,start:g.time,land:g.time+.48,tick:g.time+.48,left:THROWABLES[id].ticks});
  noise(680,.13,.13);
}
function tickLethals(){
  const g=game;
  g.throws=g.throws.filter(item=>{
    if(g.time<item.tick)return true;
    const def=THROWABLES[item.id];
    if(item.tick===item.land)noise(item.id===1?760:490,.24,.34);
    for(const enemy of g.enemies.slice()){
      if(gap(item,enemy)<def.radius&&visible(item.x,item.z,enemy.x,enemy.z)){
        strike(enemy,def.damage+g.round*(def.ticks===1?7:2),false);
      }
    }
    particles(item.x,.27,item.z,def.color,item.left===def.ticks?14:6);
    item.tick=g.time+.60;
    return --item.left>0;
  });
}
function fire(){
  if(game.player.lethalEquipped){throwLethal();return;}
  const g=game,p=g.player,gun=current(),def=WEAPONS[gun.id];
  if(def.shape==="blade"){melee();return;}
  if(p.reload>g.time||p.cool>g.time)return;
  if(!gun.ammo){
    if(gun.stock){reload();return;}
    if(g.time>p.dry){tone(180,108,.07,.08);announce("Out of ammo");p.dry=g.time+.9;}
    return;
  }
  gun.ammo--;
  p.cool=g.time+def.rate*(g.boosts.frenzy>g.time?.74:1);p.flash=g.time+.064;
  if(def.splash){tone(535,95,.24,.23,"sawtooth");noise(1800,.13,.11);}
  else{noise(def.pellets?1900:3550,.13,def.pellets?.59:.43);tone(def.pellets?93:132,42,.11,.22);}
  const level=[1,1.8,2.8,4.15][gun.level];
  const boost=(g.boosts.impact>g.time?1.65:1)*(p.ultUntil>g.time?1.6:1);
  let hit=false;
  for(let i=0,n=def.pellets||1;i<n;i++){
    const spread=def.spread*(g.aim?.36:1);
    const side=i===0?0:(Math.random()-.5)*spread*2;
    const vert=i===0?0:(Math.random()-.5)*spread;
    const result=hitTest(p.yaw+side,p.pitch+vert,28);
    if(!result)continue;
    const {e,head,y}=result;
    hit=true;
    const ex=e.x,ez=e.z;
    const killed=strike(e,def.damage*(head?1.88:1)*(head&&hasPerk("deadeye")?1.35:1)*level*boost,head);
    if(killed)trackGunKill(gun.id,head);
    particles(ex,y,ez,def.splash?BLUE:RUST,head?(settings.quality==="low"?4:6):3);
    // The Hoarfrost Coil locks what it touches in place for a couple of seconds.
    if(def.freeze&&!killed&&!e.boss)e.stunUntil=Math.max(e.stunUntil||0,g.time+def.freeze);
    if(def.splash){
      for(const other of g.enemies.slice()){
        if(other===e||gap({x:ex,z:ez},other)>=def.splash||!visible(ex,ez,other.x,other.z))continue;
        const splashKilled=strike(other,def.damage*.55*level*boost,false);
        if(splashKilled)trackGunKill(gun.id,false);
        if(def.freeze&&!splashKilled&&!other.boss)other.stunUntil=Math.max(other.stunUntil||0,g.time+def.freeze*.7);
      }
    }
  }
  if(hit){
    p.hitmark=g.time+.13;
    combatCredits(10);
  }
}
function melee(){
  const g=game,p=g.player,knife=p.loadout[SLOTS.knife];
  if(p.cool>g.time||!knife)return;
  p.cool=g.time+WEAPONS[knife.id].rate;
  p.slashEnd=g.time+MELEE_DURATION;
  p.slashHitAt=g.time+MELEE_CONTACT;
  meleeLunge();
  p.reload=p.flash=0;
  $("hud").dataset.optic="";
  noise(590,.11,.15);
}
function lungeTarget(){
  const g=game,p=g.player;
  let best=null,bestScore=0;
  for(const e of g.enemies){
    const dx=e.x-p.x,dz=e.z-p.z,distance=Math.hypot(dx,dz);
    if(distance>3.2||distance<.2||!visible(p.x,p.z,e.x,e.z))continue;
    const facing=(dx*Math.sin(p.yaw)+dz*Math.cos(p.yaw))/distance;
    const score=facing-.16*distance;
    if(facing>.55&&score>bestScore){bestScore=score;best={e,distance};}
  }
  return best;
}
function meleeLunge(){
  const g=game,p=g.player,match=lungeTarget();
  if(!match)return;
  const e=match.e;
  const x=e.x-Math.sin(p.yaw)*.62,z=e.z-Math.cos(p.yaw)*.62;
  if(canWalk(x,z,.24,false)){p.x=x;p.z=z;}
  p.yaw=Math.atan2(e.x-p.x,e.z-p.z);
  noise(520,.1,.12);
}
function meleeImpact(){
  const g=game,p=g.player,knife=p.loadout[SLOTS.knife];
  p.slashHitAt=0;
  const def=WEAPONS[knife.id],level=[1,1.8,2.8,4.15][knife.level];
  const match=hitTest(p.yaw,p.pitch-.14,def.range)||hitTest(p.yaw,p.pitch,def.range);
  if(match){
    if(strike(match.e,(def.damage+Math.min(90,g.round*3))*level,false,true))trackGunKill(knife.id,false);
    p.hitmark=g.time+.14;
  }
}
function discharge(){
  const g=game,p=g.player;
  if(!p.charges){announce("No shock charges");return;}
  p.charges--;
  tone(158,36,.46,.32,"sawtooth");noise(1200,.24,.32);
  particles(p.x,.35,p.z,BLUE,24);
  for(const e of g.enemies.slice()){
    const distance=gap(e,p);
    if(distance<4.3&&visible(p.x,p.z,e.x,e.z))strike(e,460+(4.3-distance)*60+g.round*4,false);
  }
  announce("Shock charge deployed");
}
// --- Tactical gear, scorestreaks and the specialist ultimate ---
function findDeploySpot(distance){
  const p=game.player;
  for(const d of [distance,distance*1.5,distance*2]){
    for(const side of [0,.5,-.5,Math.PI]){
      const angle=p.yaw+side;
      const x=p.x+Math.sin(angle)*d,z=p.z+Math.cos(angle)*d;
      if(canWalk(x,z,.42,false))return {x,z};
    }
  }
  return {x:p.x,z:p.z};
}
function throwTactical(){
  const g=game,p=g.player;
  if(p.cool>g.time)return;
  // Switch to the other canister and throw it in the same press. Bailing out
  // here made the key feel broken whenever the selected type was empty.
  let index=p.tacticalIndex;
  if(!p.tacticals[index]){
    // Any canister the player still carries can be thrown next.
    const other=TACTICALS.findIndex((_,i)=>i!==index&&p.tacticals[i]>0);
    if(other<0){
      announce("No tactical gear · buy restocks at the reforge bench");
      p.dry=g.time+.9;
      return;
    }
    p.tacticalIndex=index=other;
  }
  const def=TACTICALS[index];
  const dx=Math.sin(p.yaw),dz=Math.cos(p.yaw);
  let x=p.x,z=p.z;
  // Barricades need a step of clearance so the player is never sealed in place.
  for(let d=def.id==="barricade"?1:.2;d<=6.2;d+=.2){
    const tx=p.x+dx*d,tz=p.z+dz*d;
    if(!canWalk(tx,tz,def.id==="barricade"?.3:.08,false))break;
    x=tx;z=tz;
  }
  p.tacticals[index]--;
  p.cool=g.time+.62;
  if(def.id==="barricade"){
    g.builds.push({x,z,yaw:p.yaw,hp:26,max:26,until:g.time+TACTICAL_DURATION.barricade,placed:g.time});
    announce("Barricade placed · it blocks the lane until they break it",3.2);
    noise(360,.2,.2);tone(140,90,.22,.12);
    return;
  }
  g.tacticalFx.push({id:def.id,x,z,start:g.time,until:g.time+TACTICAL_DURATION[def.id],radius:def.radius,burst:false});
  noise(620,.16,.15);
  tone(240,180,.2,.09,"sine");
}
// Snare canisters drag anything standing inside them to a crawl.
function slowAt(x,z){
  const g=game;
  for(const fx of g.tacticalFx||[]){
    if(fx.id!=="snare"||fx.until<=g.time||g.time-fx.start<.25)continue;
    if((x-fx.x)**2+(z-fx.z)**2<fx.radius*fx.radius)return .42;
  }
  return 1;
}
function tickTacticals(){
  const g=game;
  if(!g.tacticalFx.length)return;
  g.tacticalFx=g.tacticalFx.filter(fx=>fx.until>g.time);
  for(const fx of g.tacticalFx){
    if(fx.id==="flash"&&!fx.burst){
      fx.burst=true;
      tone(1400,240,.22,.2,"sawtooth");
      particles(fx.x,.8,fx.z,[.96,.96,.78],12);
      for(const e of g.enemies){
        if(gap(fx,e)<fx.radius&&visible(fx.x,fx.z,e.x,e.z)){
          e.stunUntil=g.time+3.4;
          e.hit=g.time+.12;
        }
      }
    }
    if(fx.id==="snare"&&!(fx.tick>g.time)){
      // Slow canisters billow in place for their whole duration.
      fx.tick=g.time+.4;
      particles(fx.x,.5+Math.random()*.5,fx.z,[.55,.36,.86],3);
    }
  }
}
function tickStreaks(){
  const g=game,s=g.streaks,p=g.player;
  if(s.package){
    if(g.time>s.package.until)s.package=null;
    else if(gap(s.package,p)<.9){
      equip(s.package.weaponId);
      resupply();
      announce("Munitions drop opened · "+WEAPONS[s.package.weaponId].name+" and full ammo",4);
      chime();
      s.package=null;
    }
  }
  const turret=s.turret;
  if(turret){
    if(g.time>turret.until){
      s.turret=null;
      announce("Sentry post went offline");
    }else{
      turret.cool=Math.max(0,turret.cool-SIMULATION_STEP);
      let best=null,nearest=14;
      for(const e of g.enemies){
        const d=gap(turret,e);
        if(d<nearest&&visible(turret.x,turret.z,e.x,e.z)){nearest=d;best=e;}
      }
      if(best)turret.angle=Math.atan2(best.x-turret.x,best.z-turret.z);
      if(best&&turret.cool<=0){
        turret.cool=Math.max(.2,.44-g.round*.003);
        turret.flash=g.time+.07;
        strike(best,80+g.round*5,false);
        noise(2400,.07,.10);
        particles(best.x,1,best.z,[.92,.62,.24],2);
      }
    }
  }
  if(p.ultUntil>0&&p.ultUntil<=g.time){
    p.ultUntil=0;
    announce("Overdrive ended");
  }
}
function useUltimate(){
  const g=game,p=g.player;
  if(p.ultUntil>g.time)return;
  if(p.ult<100){
    announce("Specialist meter "+Math.floor(p.ult)+"% · charge it with kills and repairs");
    tone(180,140,.12,.07);
    return;
  }
  p.ult=0;p.ultUntil=g.time+13;
  bumpStat("ults");
  p.invulnerable=Math.max(p.invulnerable,g.time+.5);
  particles(p.x,1,p.z,BLUE,18);
  announce("OVERDRIVE · 13 seconds of faster, harder-hitting fire",4);
  tone(320,880,.5,.18,"sawtooth");chime();
}
function activateStreak(){
  const g=game,s=g.streaks;
  if(s.turret&&s.ready[2]){announce("A sentry post is already deployed");return;}
  const index=s.ready.findIndex(Boolean);
  if(index<0){
    announce("No scorestreak ready · keep earning credits");
    tone(180,140,.1,.06);
    return;
  }
  const def=SCORESTREAKS[index];
  g.streakScore=Math.max(0,Math.round(g.streakScore-def.cost*.62));
  // Readiness is derived from the score, not left over from before the spend.
  // Otherwise a slot below its cost stayed "READY" and could be fired free.
  for(let i=0;i<SCORESTREAKS.length;i++)s.ready[i]=g.streakScore>=SCORESTREAKS[i].cost;
  bumpStat("streaks");
  if(index===0){
    s.uavUntil=g.time+20;
    announce("UAV online · targets marked for 20 seconds",3.6);
    tone(520,780,.35,.12);
  }else if(index===1){
    const spot=findDeploySpot(2.2);
    const id=BOX_POOL[Math.floor(Math.random()*BOX_POOL.length)];
    s.package={x:spot.x,z:spot.z,start:g.time,until:g.time+45,weaponId:id};
    announce("Munitions drop inbound · walk to the marker to open it",4);
    tone(300,520,.5,.11,"triangle");
  }else{
    const spot=findDeploySpot(2.8);
    s.turret={x:spot.x,z:spot.z,until:g.time+22,angle:g.player.yaw,cool:.3,flash:0};
    announce("Sentry post deployed · 22 seconds",3.6);
    noise(900,.2,.2);tone(220,140,.3,.11);
  }
  chime();
}
function benchPrice(amount){
  const g=game;
  return Math.round(amount*(hasPerk("engineer")?.8:1));
}
function refillTacticals(){
  const g=game,p=g.player;
  if(g.time<p.benchCool)return;
  p.benchCool=g.time+.3;
  const cap=armorCap();
  if(p.armor<cap){
    if(!spend(benchPrice(BENCH_ARMOR_PRICE)))return;
    p.armor++;
    bumpStat("plates");
    announce("Plate carrier reinforced · armor "+p.armor+"/"+cap);
    chime();
    return;
  }
  if(p.tacticals.some(count=>count<2)){
    if(!spend(benchPrice(BENCH_TACTICAL_PRICE)))return;
    p.tacticals=p.tacticals.map(count=>Math.min(2,count+1));
    announce("Tactical restock · one of each canister");
    chime();
    return;
  }
  announce("Armor and tactical gear are already full");
  tone(180,140,.1,.06);
}
function selectSlot(slot){
  const g=game,p=g.player;
  if(p.slot===slot&&!p.lethalEquipped)return;
  if(!p.loadout[slot]){
    announce("Primary slot empty · buy a wall weapon or use the mystery box");
    return;
  }
  p.lethalEquipped=false;
  p.slot=slot;p.reload=0;p.slashEnd=0;p.cool=g.time+.19;
  tone(215,128,.09,.09);
}
function swap(){
  const p=game.player;
  const slot=p.slot===SLOTS.primary||!p.loadout[SLOTS.primary]?SLOTS.sidearm:SLOTS.primary;
  selectSlot(slot);
}
function purchaseSlot(player,id){
  const owned=player.loadout.findIndex(gun=>gun?.id===id);
  if(owned>=0)return owned;
  if(weaponSlot(id)===SLOTS.knife)return SLOTS.knife;
  if(!player.loadout[SLOTS.primary])return SLOTS.primary;
  if(!player.loadout[SLOTS.sidearm])return SLOTS.sidearm;
  return player.slot===SLOTS.knife?SLOTS.primary:player.slot;
}
function equip(id){
  const g=game,p=g.player,slot=purchaseSlot(p,id);
  const owned=p.loadout[slot];
  if(owned?.id===id)owned.stock=WEAPONS[id].reserve;
  else p.loadout[slot]=newGun(id);
  selectSlot(slot);
  p.reload=0;p.slashEnd=0;p.cool=g.time+.26;
  announce(WEAPONS[id].name+" equipped · "+controls[Object.keys(SLOTS)[slot]][0]);
  chime();
}
function nearby(){
  const g=game,p=g.player;
  let best=null,distance=2.35;
  const activeBox=g.map.boxes[g.box.slot];
  for(const s of g.map.interactables){
    if(s.type==="door"&&s.open||s.type==="window"&&s.boards>=3||s.type==="box"&&s!==activeBox)continue;
    const d=gap(s,p);
    if(d>distance||d>(s.type==="door"?2.1:1.95))continue;
    const aim=Math.sin(p.yaw)*(s.x-p.x)+Math.cos(p.yaw)*(s.z-p.z);
    if(aim<d*.22&&d>.62)continue;
    if(!visible(p.x,p.z,s.x,s.z,s.type==="door"||s.type==="window"))continue;
    best=s;distance=d;
  }
  return best;
}
function label(s){
  if(!s)return "";
  const g=game,p=g.player,gun=current();
  if(s.type==="door")return s.openingAt!==undefined?"Bulkhead opening…":"Open bulkhead · "+number(s.cost);
  if(s.type==="window")return "Repair barricade · "+s.boards+"/3";
  if(s.type==="wall"){
    if(!p.loadout.some(x=>x?.id===s.id))return "Buy "+WEAPONS[s.id].name+" · "+number(s.cost)+" · "+controls[Object.keys(SLOTS)[purchaseSlot(p,s.id)]][0];
    return weaponSlot(s.id)===SLOTS.knife?"Equip "+WEAPONS[s.id].name:
      "Buy "+WEAPONS[s.id].name+" ammo · "+number(Math.round(s.cost*.53));
  }
  if(s.type==="gum")return g.gum.round===g.round?"Gum Machine · returns next round":"Gum Machine · "+number(GUM_PRICE);
  if(s.type==="power")return g.power?"Power online":"Restore station power";
  if(s.type==="perk"){
    const status=p.perks[s.id]?"Active":s.id==="recovery"&&p.revives>=3?"Sold out":g.power||s.id==="recovery"?number(PERKS[s.id].price):"Restore power";
    return PERKS[s.id].name+" · "+status;
  }
  if(s.type==="trap"){
    if(!g.power)return "Arc trap · Restore power";
    if(s.activeUntil>g.time)return "Arc trap · Active";
    if(s.readyAt>g.time)return "Arc trap · "+Math.ceil(s.readyAt-g.time)+"s";
    return "Arm arc trap · "+number(TRAP_PRICE);
  }
  if(s.type==="vendor"){
    if(p.armor<armorCap())return "Armor plate "+p.armor+"/"+armorCap()+" · "+number(benchPrice(BENCH_ARMOR_PRICE));
    if(p.tacticals.some(count=>count<2))return "Tactical restock · "+number(benchPrice(BENCH_TACTICAL_PRICE));
    return "Armor and tacticals full";
  }
  if(s.type==="box")return g.box.prize?"Take "+WEAPONS[g.box.prize].name+(["tesla","rift","frost"].includes(g.box.prize)?" · WONDER WEAPON":""):g.box.until>g.time?"Mystery box rolling…":g.box.free?"Mystery box · FREE intel roll":"Mystery box · "+number(boxPrice(g));
  return !g.power?"Reforge bench · Restore power":gun.level===3?(weaponSlot(gun.id)===SLOTS.knife?"Knife fully reforged":"Resupply "+WEAPONS[gun.id].name+" · 800"):"Reforge "+WEAPONS[gun.id].name+" · "+number(upgradePrice(gun));
}
function upgradePrice(gun){return [3500,4900,6500][gun.level];}
function activeGum(state){return state.gum.until>state.time?state.gum.id:null;}
function boxPrice(state){return state.box.free?0:state.boosts.sale>state.time?100:BOX_PRICE;}
function interact(repeated=false){
  const g=game,p=g.player;
  if(repeated&&p.repairAt>g.time)return;
  const s=nearby();
  if(!s||repeated&&s.type!=="window")return;
  if(s.type==="door"&&s.openingAt===undefined&&spend(s.cost)){
    s.openingAt=g.time;
    announce("Bulkhead opening");
    noise(960,.20,.27);tone(140,57,.43,.17);
  }
  if(s.type==="window"&&p.repairAt<=g.time){
    p.repairAt=g.time+.42;p.lastRepairAt=g.time;
    (s.repairedAt??=[])[s.boards++]=g.time;
    p.repairBegan=g.time;
    if(g.repairCredits<60){g.repairCredits+=15;combatCredits(15);}
    bumpStat("repairs");
    noise(530,.085,.21);
    if(s.boards===3)announce("Barricade repaired");
  }
  if(s.type==="gum"&&g.gum.round!==g.round&&spend(GUM_PRICE)){
    const choices=Object.keys(GUMS);
    const id=choices[Math.floor(Math.random()*choices.length)];
    g.gum={id,until:g.time+GUM_DURATION,round:g.round};
    if(id==="jugg")g.player.armor=Math.min(ARMOR_MAX,g.player.armor+2);
    if(id==="ammo")resupply();
    s.dispensedAt=g.time;s.dispensedId=id;
    announce(GUMS[id].name+" · "+GUMS[id].info+" for "+GUM_DURATION+"s",4);
    chime();
  }
  if(s.type==="power"&&!g.power){
    g.power=true;
    s.usedAt=g.time;
    announce("Power restored · perk stations and reforge bench online",4);
    chime();
  }
  if(s.type==="wall"){
    const owned=p.loadout.find(x=>x?.id===s.id);
    if(owned){
      if(weaponSlot(s.id)===SLOTS.knife){selectSlot(SLOTS.knife);return;}
      if(owned.stock===WEAPONS[s.id].reserve){announce("Ammo reserves full");return;}
      if(spend(Math.round(s.cost*.53))){owned.stock=WEAPONS[s.id].reserve;announce("Ammunition purchased");chime();}
    }else if(spend(s.cost))equip(s.id);
  }
  if(s.type==="trap"&&g.power&&s.readyAt<=g.time&&spend(benchPrice(TRAP_PRICE))){
    s.activeUntil=g.time+15;s.readyAt=g.time+42;s.tickAt=g.time;
    announce("Arc trap armed · 15 seconds");
    tone(152,55,.45,.19,"sawtooth");
  }
  if(s.type==="vendor"&&g.time>=p.benchCool)refillTacticals();
  if(s.type==="perk"&&(g.power||s.id==="recovery")&&!p.perks[s.id]&&!(s.id==="recovery"&&p.revives>=3)&&spend(PERKS[s.id].price)){
    p.perks[s.id]=true;
    s.usedAt=g.time;
    if(s.id==="guard"){p.max=175;p.hp=175;}
    if(s.id==="recovery")p.revives=(p.revives||0)+1;
    announce(PERKS[s.id].name+" · "+PERKS[s.id].info);
    chime();
  }
  if(s.type==="upgrade"&&g.power){
    const gun=current(),def=WEAPONS[gun.id];
    if(gun.level===3){
      if(def.shape==="blade"){announce("Knife fully reforged");return;}
      if(gun.stock===def.reserve){announce("Ammo reserves full");return;}
      if(spend(800)){gun.stock=def.reserve;announce("Reforged weapon resupplied");chime();}
    }else if(spend(benchPrice(upgradePrice(gun)))){
      s.usedAt=g.time;
      gun.level++;gun.ammo=def.mag;gun.stock=def.reserve;p.reload=0;
      announce(def.name+" · Reforge "+gun.level+" / 3");chime();
    }
  }
  if(s.type==="box"){
    if(g.box.prize){
      equip(g.box.prize);
      g.box.prize=null;g.box.until=0;g.box.closedAt=g.time;
    }else if(g.box.until<=g.time){
      const price=boxPrice(g);
      if(price>0&&!spend(price))return;
      g.box.paid=price;g.box.openedAt=g.time;g.box.closedAt=undefined;
      g.box.until=g.time+13;g.box.ready=g.time+1.55;g.box.rolls++;
      tone(310,640,.42,.13);tone(420,530,.42,.11,"triangle",.15);
    }
  }
}
function boxTick(){
  const g=game,b=g.box;
  if(b.ready&&g.time>=b.ready){
    b.ready=0;
    if(b.rolls%5===0){
      b.slot=(b.slot+1)%g.map.boxes.length;b.until=0;b.closedAt=undefined;
      g.points+=b.paid;
      announce("Mystery box relocated · roll refunded. Check the sector map.",4);
      tone(385,68,.7,.17,"sawtooth");
      return;
    }
    b.prize=BOX_POOL[Math.floor(Math.random()*BOX_POOL.length)];
    b.free=false;
    chime();
  }
  if(b.prize&&g.time>=b.until){b.prize=null;b.closedAt=b.until;}
}
function tickTraps(){
  const g=game;
  for(const trap of g.map.traps){
    if(trap.activeUntil<=g.time||trap.tickAt>g.time)continue;
    trap.tickAt=g.time+.28;
    particles(trap.x,.24,trap.z,BLUE,4);
    for(const enemy of g.enemies.slice()){
      if(gap(enemy,trap)<1.8&&visible(trap.x,trap.z,enemy.x,enemy.z))strike(enemy,330+g.round*8,false);
    }
  }
}
function updateEnemyMarkers(){
  const g=game,holder=$("enemy-markers");
  if(!holder)return;
  if(g.streaks.uavUntil<g.time||mediaTouch()&&settings.quality==="low"){holder.innerHTML="";return;}
  const p=g.player,sin=Math.sin(p.yaw),cos=Math.cos(p.yaw),zoom=1/Math.tan(worldFov(g)*.5);
  let html="";
  for(const e of g.enemies){
    const dx=e.x-p.x,dz=e.z-p.z,depth=dx*sin+dz*cos;
    if(depth<.6||depth>26)continue;
    const x=50+(dx*cos-dz*sin)*zoom/depth*canvas.clientHeight/canvas.clientWidth*50;
    const y=50-(1.05*Math.cos(p.pitch)-depth*Math.sin(p.pitch))*zoom/depth*50;
    if(Math.abs(x-50)>46||Math.abs(y-50)>46)continue;
    html+='<i class="'+(e.boss||e.kind==="brute"?"brute":e.kind==="soldier"?"soldier":"")+'" style="left:'+x.toFixed(1)+'%;top:'+y.toFixed(1)+'%"></i>';
  }
  if(holder.innerHTML!==html)holder.innerHTML=html;
}
function updateBoxMarker(target){
  const g=game,marker=$("box-marker"),box=g.map.boxes[g.box.slot],p=g.player;
  const shipping=g.streaks.package&&g.streaks.package.until>g.time;
  if(!box||target?.type==="box"||!visible(p.x,p.z,box.x,box.z)||shipping){
    if(shipping)return; // the drop marker owns the element this frame
    marker.hidden=true;
    return;
  }
  const dx=box.x-p.x,dz=box.z-p.z;
  const sin=Math.sin(p.yaw),cos=Math.cos(p.yaw),tilt=Math.sin(p.pitch),rise=Math.cos(p.pitch);
  const ahead=dx*sin+dz*cos,vertical=.57;
  const depth=ahead*rise+vertical*tilt;
  if(depth<=1.5||depth>11){marker.hidden=true;return;}
  const zoom=1/Math.tan(worldFov(g)*.5);
  const x=(dx*cos-dz*sin)*zoom/depth*canvas.clientHeight/canvas.clientWidth;
  const y=(vertical*rise-ahead*tilt)*zoom/depth;
  marker.hidden=Math.abs(x)>.82||Math.abs(y)>.8;
  if(!marker.hidden){
    marker.style.left=(50+x*50)+"%";
    marker.style.top=(50-y*50)+"%";
    marker.textContent=g.box.prize?"BOX REWARD":"MYSTERY BOX";
  }
}
function updatePickupMarker(){
  const g=game,marker=$("box-marker"),p=g.player,drop=g.streaks.package;
  if(!drop||drop.until<g.time){marker.hidden=true;return;}
  const dx=drop.x-p.x,dz=drop.z-p.z;
  const sin=Math.sin(p.yaw),cos=Math.cos(p.yaw),tilt=Math.sin(p.pitch),rise=Math.cos(p.pitch);
  const ahead=dx*sin+dz*cos,depth=ahead*rise+.57*tilt;
  if(depth<=1.2||depth>14){marker.hidden=true;return;}
  const zoom=1/Math.tan(worldFov(g)*.5);
  const x=(dx*cos-dz*sin)*zoom/depth*canvas.clientHeight/canvas.clientWidth;
  const y=(.57*rise-ahead*tilt)*zoom/depth;
  if(Math.abs(x)>.82||Math.abs(y)>.8){marker.hidden=true;return;}
  marker.hidden=false;
  marker.style.left=(50+x*50)+"%";
  marker.style.top=(50-y*50)+"%";
  marker.textContent="MUNITIONS DROP";
}
function updateAim(){
  game.aim=!game.player.lethalEquipped&&WEAPONS[current().id].shape!=="blade"&&(mouseAim||touch.aim||held("aim"));
}
function collectIntel(spot){
  const g=game,id=g.map.spec.id,list=profile.intel[id]||(profile.intel[id]=[]);
  const fresh=!list.includes(spot.index);
  const log=INTEL_LOGS[intelLogIndex(id,spot.index)];
  if(!fresh){announce("Intel "+list.length+"/3 · already logged",2.6);return;}
  list.push(spot.index);g.xp+=60;
  chime();saveProfile();
  if(list.length>=3)announce("Intel 3/3 · "+log.text+" · "+g.map.spec.name+" supply cache unlocked: +600 starting credits and a free first box roll",7);
  else announce("Intel "+list.length+"/3 · "+log.title+" — "+log.text,6);
}
// Bloaters burst on a short delay so a chain of them never recurses.
function flushBursts(){
  const g=game;let guard=0;
  while(g.pendingBursts.length&&guard++<12){
    const burst=g.pendingBursts.shift();
    particles(burst.x,.9,burst.z,[.60,.80,.32],16);
    noise(260,.3,.26);tone(88,40,.38,.18,"sawtooth");
    for(const other of g.enemies.slice())if(gap(burst,other)<2.3)strike(other,400+burst.round*12,false);
    if(gap(burst,g.player)<2.3)hurt(30*g.difficulty.hurt,burst);
    if(g.ended)return;
  }
}
function update(dt){
  if(dt<=0)return;
  const g=game,p=g.player;
  g.time+=dt;
  let opened=false;
  for(const door of g.map.doors){
    if(!door.open&&door.openingAt!==undefined&&g.time-door.openingAt>=DOOR_OPEN_TIME){
      door.open=true;
      opened=true;
    }
  }
  if(opened)makePath();
  updateAim();
  const turn=Number(held("turnRight"))-Number(held("turnLeft"));
  const tilt=Number(held("lookUp"))-Number(held("lookDown"));
  const edge=hoverPosition&&captureState==="blocked"
    ?clamp((hoverPosition.x-canvas.clientWidth+24)/24,0,1)-clamp((24-hoverPosition.x)/24,0,1)
    :0;
  p.yaw=(p.yaw+(turn+edge)*dt*1.9)%TAU;
  p.pitch=clamp(p.pitch+tilt*dt,-1.13,1.13);
  const forward=Number(held("forward")||unassignedKey("ArrowUp"))-Number(held("back")||unassignedKey("ArrowDown"))+touch.z;
  const strafe=Number(held("right"))-Number(held("left"))+touch.x;
  const inputLength=Math.hypot(forward,strafe);
  const force=Math.max(1,inputLength);
  const sprint=held("sprint")||keyBindings.sprint==="ShiftLeft"&&unassignedKey("ShiftRight");
  const terrainSpeed=TERRAIN[terrainAt(g.map,p.x,p.z)].speed||1;
  // Long Haul upgrades the sprint rather than inventing a stamina bar.
  const sprintSpeed=4.18*(hasPerk("stamina")?1.22:1);
  const speed=(g.aim?1.45:sprint?sprintSpeed:2.83)*(hasPerk("boots")?1.15:1)*(activeGum(g)==="rush"?1.18:1)*(p.ultUntil>g.time?1.3:1)*terrainSpeed;
  const side=Math.cos(p.yaw),ahead=Math.sin(p.yaw);
  const moveX=ahead*forward+side*strafe,moveZ=side*forward-ahead*strafe;
  if(p.jumpRequested&&p.height===0&&g.time>=p.slideUntil)p.verticalSpeed=3.9;
  if(p.slideRequested&&g.time>=p.nextSlide&&p.height===0&&p.verticalSpeed===0&&inputLength>.15){
    p.slideX=moveX/inputLength;
    p.slideZ=moveZ/inputLength;
    p.slideUntil=g.time+(hasPerk("stamina")?.70:.54);
    p.nextSlide=g.time+(hasPerk("stamina")?.70:.86);
  }
  p.jumpRequested=p.slideRequested=false;
  if(p.height>0||p.verticalSpeed>0){
    p.height=Math.max(0,p.height+p.verticalSpeed*dt);
    p.verticalSpeed=p.height>0?p.verticalSpeed-13*dt:0;
  }
  const sliding=g.time<p.slideUntil;
  p.slideAmount+=((sliding?1:0)-p.slideAmount)*(1-Math.exp(-dt*20));
  const fromX=p.x,fromZ=p.z;
  if(sliding){
    const distance=(2.8+7*(p.slideUntil-g.time))*dt*terrainSpeed;
    const {x,z}=p;
    move(p,p.slideX*distance,p.slideZ*distance,.24);
    if(Math.hypot(p.x-x,p.z-z)<distance*.12)p.slideUntil=g.time;
  }else{
    move(p,moveX*speed*dt/force,moveZ*speed*dt/force,.24);
  }
  const traveled=Math.hypot(p.x-fromX,p.z-fromZ);
  const stride=sliding||p.height>0?0:clamp(traveled/(2.83*dt),0,1);
  p.stride=clamp(p.stride+(stride-p.stride)*(1-Math.exp(-dt*13)),0,1);
  const running=sprint&&!g.aim&&p.stride>.04&&stride>.08;
  p.runBlend+=((running?1:0)-p.runBlend)*(1-Math.exp(-dt*12));
  const gaitRate=8.5-4.1*p.runBlend;
  if(stride>0)p.gait=(p.gait+traveled*gaitRate)%TAU;
  if(g.time-p.lastHurt>3.6&&p.hp>0)p.hp=Math.min(p.max,p.hp+dt*20);
  if(p.ultUntil>g.time&&Math.random()<dt*9)particles(p.x+Math.sin(g.time*7)*.3,.3+Math.random()*1.2,p.z+Math.cos(g.time*7)*.3,BLUE,1);
  if(p.reload&&p.reload<=g.time){
    const gun=current(),amount=Math.min(WEAPONS[gun.id].mag-gun.ammo,gun.stock);
    gun.ammo+=amount;gun.stock-=amount;p.reload=0;noise(2250,.075,.12);
  }
  if(p.slashEnd){
    if(p.slashHitAt&&g.time>=p.slashHitAt)meleeImpact();
    if(g.time>=p.slashEnd){
      p.slashEnd=0;
      $("hud").dataset.optic=activeOptic(g);
    }
  }
  if(mouseFire||touch.shoot||held("fire"))fire();
  if(held("use"))interact(true);
  if(!g.path||g.pathCell!==placedMapIndex(p.x,p.z))makePath();
  boxTick();
  tickTraps();
  if(g.throws.length)tickLethals();
  tickTacticals();
  tickStreaks();
  flushSpawns();
  wave(dt);
  if(g.ended)return;
  // Intel caches are logged just by walking over them.
  if(g.map.intel)for(const spot of g.map.intel){
    if(spot.taken||gap(spot,p)>.85)continue;
    spot.taken=true;collectIntel(spot);
  }
  updateEnemies(dt);
  if(g.ended)return;
  flushBursts();
  if(g.ended)return;
  if(g.builds.length)g.builds=g.builds.filter(build=>build.hp>0&&build.until>g.time);
  if(g.drops.length)g.drops=g.drops.filter(item=>{
    if(item.until<g.time)return false;
    if(gap(item,p)<.62){pickup(item);return false;}
    return true;
  });
  let activeParticles=0;
  for(const item of g.particles){
    item.life-=dt;
    item.x+=item.vx*dt;item.y+=item.vy*dt;item.z+=item.vz*dt;item.vy-=dt*4.8;
    if(item.life>0&&item.y>0)g.particles[activeParticles++]=item;
  }
  g.particles.length=activeParticles;
  // Bodies stay for a while, then are cleared so the floor does not fill up.
  const corpseLife=26;
  if(g.corpses.length)g.corpses=g.corpses.filter(body=>g.time-body.death<corpseLife);
}
function refreshHud(){
  const g=game,p=g.player,gun=current(),def=WEAPONS[gun.id];
  $("round").textContent=roundLabel(g.round);
  $("round").setAttribute("aria-label",String(g.round));
  $("remaining").textContent=g.stage==="fight"?(g.enemies.length+g.queued)+" remaining":stageText[g.stage]+" · "+Math.max(0,Math.ceil(g.stageEnd-g.time))+"s"+(g.stage==="prep"?" · "+g.waveSize+" incoming":"");
  $("points").textContent=number(g.points);
  $("hp").textContent=Math.ceil(p.hp);
  $("health-fill").style.width=(p.hp/p.max*100)+"%";
  $("banner").textContent=g.bannerUntil>g.time?g.banner:"";
  $("alert").textContent=g.alertUntil>g.time?g.alert:"";
  const {count,until}=g.combo;
  $("multikill").textContent=until>g.time?(count===2?"DOUBLE KILL":count===3?"TRIPLE KILL":count+"× MULTI KILL"):"";
  $("hitmarker").style.opacity=p.hitmark>g.time?"1":"0";
  if(!(p.killmark>g.time))$("hitmarker").classList.remove("kill");
  const direction=$("damage-direction");
  direction.style.opacity=String(clamp((p.hurt-g.time)*2.5,0,1));
  if(p.hurt>g.time)direction.style.rotate=(p.hitBearing-p.yaw)+"rad";
  $("vignette").style.setProperty("--hurt",String(clamp((p.hurt-g.time)*1.12,0,.68)));
  const optic=activeOptic(g);
  $("hud").dataset.optic=optic;
  if(g.streaks.package&&g.streaks.package.until>g.time)updatePickupMarker();
  else $("box-marker").hidden=true;
  const sight=OPTICS[weaponOptic(gun)];
  $("weapon-class").textContent=p.reload>g.time?"Reloading…":
    def.type+(sight?" · "+sight.name:"")+(gun.level?" · Reforge "+gun.level:"");
  $("weapon-name").textContent=def.name;
  if(p.lethalEquipped){
    $("weapon-class").textContent="Lethal equipment";
    $("weapon-name").textContent=THROWABLES[p.lethalIndex].name;
  }
  $("mag").textContent=p.lethalEquipped?p.lethals[p.lethalIndex]:def.shape==="blade"?"—":gun.ammo;
  $("reserve").textContent=p.lethalEquipped?"Charges":def.shape==="blade"?(p.cool>g.time?"Swinging":"Ready"):gun.stock;
  $("inventory").textContent="Shock "+p.charges+" · "+p.loadout.map((item,slot)=>
    key(Object.keys(SLOTS)[slot])+": "+(item?WEAPONS[item.id].name:"Empty")).join(" · ");
  const gum=activeGum(g);
  const muted=g.time<(g.perkNullUntil||0);
  $("effects").textContent=[gum?GUMS[gum].name+" "+Math.ceil(g.gum.until-g.time)+"s":"",...Object.keys(p.perks).map(k=>muted?PERKS[k].name+" (muted)":PERKS[k].name),g.boosts.double>g.time?"2× credits":"",g.boosts.impact>g.time?"Overcharge":"",g.boosts.sale>g.time?"Box Rush "+Math.ceil(g.boosts.sale-g.time)+"s":"",g.boosts.frenzy>g.time?"Frenzy "+Math.ceil(g.boosts.frenzy-g.time)+"s":"",g.boosts.blind>g.time?"Blind Spot "+Math.ceil(g.boosts.blind-g.time)+"s":""].filter(Boolean).join(" · ");
  const target=nearby();
  $("prompt").textContent=target?(mediaTouch()?"":"["+displayKey(keyBindings.use)+"]  ")+label(target):"";
  updateBoxMarker(target);
  $("armor").textContent=p.armor+"/"+armorCap();
  const boss=g.enemies.find(enemy=>enemy.boss),bossBar=$("boss-bar");
  if(bossBar){
    bossBar.hidden=!boss;
    if(boss){
      $("boss-name").textContent=ENEMY_STATS[boss.kind].name.toUpperCase()+(boss.hp<boss.maxHp*.5?" · STAGGERING":"");
      $("boss-fill").style.width=Math.max(0,Math.min(100,boss.hp/boss.maxHp*100))+"%";
    }
  }
  $("tactical").textContent=p.tacticals.map((count,index)=>count+(TACTICALS[index].short||"")).join(" ");
  $("ultimate").textContent=p.ultUntil>g.time?"ACTIVE":Math.floor(p.ult)+"%";
  $("hud").dataset.ult=p.ult>=100&&p.ultUntil<=g.time?"ready":"";
  const streak=g.streaks,topCost=SCORESTREAKS[SCORESTREAKS.length-1].cost;
  $("streak-score").textContent=number(Math.round(g.streakScore));
  $("streak-fill").style.width=Math.min(100,g.streakScore/topCost*100)+"%";
  $("streak-slots").innerHTML=SCORESTREAKS.map((def,index)=>
    '<div class="streak-slot'+(streak.ready[index]?" ready":"")+'"><span><b>'+def.short+
    '</b> <small>'+number(def.cost)+'</small></span><span>'+
    (index===2&&streak.turret?Math.ceil(streak.turret.until-g.time)+"s":
     streak.ready[index]?"READY":Math.max(0,Math.round(def.cost-g.streakScore)))+
    '</span></div>').join("");
  updateEnemyMarkers();
  $("audio-toggle").textContent=settings.volume>0?"♪":"×";
}
function finish(won){
  const g=game;
  if(g.ended)return;
  g.ended=true;
  stopFrame();
  g.won=won;
  endSession(won?"victory":"player defeated");
  saveRunResult(g,won);
  clearInput();
  refreshHud();
  releaseLook();
  if(won)chime();else tone(180,37,.85,.23,"triangle");
  showMenu("result");
}

const primary = (action,text) => '<button class="primary" data-action="'+action+'">'+text+'</button>';
const outline = (action,text) => '<button class="outline" data-action="'+action+'">'+text+'</button>';
const buttons = (...content) => '<div class="panel-actions">'+content.join("")+'</div>';
const focusables = 'button:not(:disabled), select, input';
const key = action => displayKey(keyBindings[action]);
const helpRows = () => [
  [[key("forward"),key("left"),key("back"),key("right")].join(" / "),"Move. Hold "+key("sprint")+" to sprint."],
  [key("jump")+" / "+key("slide"),"Jump / slide while moving"],
  ["Mouse","Move the mouse to look. Left-click to fire or hold right-click to aim."],
  [key("equipment"),"Equip or cycle lethals. Use Fire to throw."],
  [key("reload")+" / "+key("swap"),"Reload / swap firearms"],
  [[key("primary"),key("sidearm"),key("knife")].join(" / "),"Select primary, sidearm, or knife"],
  [key("use")+" / "+key("melee"),"Use or buy. Hold to repair barricades. Melee kills earn extra credits."],
  [key("shock")+" / "+key("map"),"Shock charge / sector map"],
  [key("tactical"),"Throw or place the selected tactical: flashbang, smoke, snare cloud or barricade kit. The snare slows, the barricade blocks a lane until it is hacked apart."],
  ["Kill drops","Power-ups: Max Ammo, Double Credits, Overcharge, Repair Kit, Surge, Box Rush, Deep Freeze, Frenzy, Blind Spot and Jackpot. Bosses arrive every tenth round."],
  ["Intel","Three intel caches are hidden in every arena. Find all three for that arena to unlock a supply cache: +600 starting credits and a free first box roll."],
  [key("streak")+" / "+key("ultimate"),"Fire the next scorestreak (UAV, munitions drop, sentry) or your specialist Overdrive at 100%."],
  ["Esc","Pause and release the mouse. Resume to capture it again."],
  ["Touch","Use the stick to move and drag the scene to look. Use the on-screen actions."]
];
const qualityCopy = {
  low:"780px base render cap · light FXAA and sharpening · lowest GPU load",
  medium:"1,150px base render cap · FXAA, sharpening, extra arena detail",
  high:"1,560px base render cap · richer effects",
  ultra:"2,300px base render cap · highest resolution and full detail"
};
function fillSettings(){
  for(const name of Object.keys(defaults)){
    const field=$(name);
    if(!field)continue;
    if(field.type==="checkbox")field.checked=settings[name];
    else field.value=settings[name];
  }
}
let fsrWebgl2;
function qualityNote(){
  if(!renderer&&fsrWebgl2===undefined){
    const probe=document.createElement("canvas").getContext("webgl2");
    fsrWebgl2=Boolean(probe);
    probe?.getExtension("WEBGL_lose_context")?.loseContext();
  }
  const supported=renderer?renderer.fsrSupported():fsrWebgl2;
  const usingFsr=supported&&settings.fsrPreset!=="off";
  $("fsrPreset").disabled=!supported;
  if(!supported)$("fsrPreset").value="off";
  $("sharpness").disabled=usingFsr;
  $("fsr-note").textContent=!supported?
    "FSR 1 is unavailable in this graphics context. The game uses its standard renderer.":
    "AMD FSR 1 renders at a lower resolution, then reconstructs and sharpens the image. Hardware MSAA can still apply. Edge sharpening controls FSR sharpening. Other anti-aliasing modes apply when FSR 1 is off.";

  $("quality-note").textContent=qualityCopy[settings.quality]+" · changing the preset resets its lighting and AA options";
  $("aa-note").textContent=
    "MSAA uses hardware samples where supported and supersampling on fallback. CSAA-style and EQAA-style combine sampling with edge filters.";
}
function updateBindingButtons(message){
  $("panel-content").querySelectorAll("[data-bind]").forEach(button=>{
    const action=button.dataset.bind,active=action===binding;
    button.textContent=active?"Press a key":key(action);
    button.setAttribute("aria-pressed",String(active));
  });
  $("binding-status").textContent=message;
}
function unassignedKey(code){
  return keys.has(code)&&!Object.values(keyBindings).includes(code);
}
function contractsHtml(){
  const g=game;if(!g||!g.contracts)return "";
  return '<h3 class="settings-heading">Contracts</h3><div class="contract-list">'+g.contracts.map(c=>{
    const value=Math.min(c.goal,contractValue(c));
    return '<div class="contract'+(c.done?" done":"")+'"><span>'+c.text+'</span><b>'+(c.done?"DONE":number(value)+" / "+number(c.goal))+'</b><small>+'+c.xp+' XP · +'+number(c.credits)+' credits</small></div>';
  }).join("")+'</div>';
}
function sectorOverview(){
  const {map,player,box}=game;
  const {size,cells}=map;
  const seen=new Map();
  for(const s of map.stations){
    const marks={box:"B",gum:"G",power:"P",perk:"+",upgrade:"R",wall:"W",trap:"T"};
    if(s.type!=="box"||s.slot===box.slot)seen.set(placedMapIndex(s.x,s.z),marks[s.type]);
  }
  for(const d of map.doors)if(!d.open)seen.set(placedMapIndex(d.x,d.z),"D");
  for(const spot of map.intel||[])if(!(profile.intel[map.spec.id]||[]).includes(spot.index))seen.set(placedMapIndex(spot.x,spot.z),"I");
  seen.set(placedMapIndex(player.x,player.z),"@");
  let grid="";
  for(let z=1;z<size-1;z++)for(let x=1;x<size-1;x++){
    const i=z*size+x,mark=seen.get(i)||"";
    const ground=map.terrain[i];
    const terrainClass=ground==="shallows"?" flooded":ground==="grate"?" grated":TERRAIN[ground]?.outdoor?" outdoors":"";
    grid+='<span class="'+(cells[i]?'tile':'')+terrainClass+(mark?' mark':'')+'">'+mark+'</span>';
  }
  return '<div class="sector-map" style="--map-columns:'+(size-2)+'" aria-hidden="true">'+grid+'</div><p class="map-legend">@ You · D Bulkhead · W Wall weapon · B Current mystery box · G Gum Machine · P Power · + Perk · R Reforge · T Trap · I Unlogged intel</p><p class="map-legend terrain-legend"><span>Open air</span><span>Water</span><span>Grating</span></p>';
}
function showMenu(type){
  if(!menu)previousFocus=document.activeElement;
  binding=null;
  menu=type;
  const panel=$("panel"),content=$("panel-content");
  panel.dataset.menu=type;
  const title={
    help:"Field guide",settings:"Settings",graphics:"Graphics",bindings:"Keybinds",pause:"Paused",map:"Sector map",
    credits:"Credits",operators:"Operators",records:"Records",
    result:game?.won?"Floodline held":"Signal lost",unsupported:"3D unavailable",restart:"Restart run?",exit:"Leave this run?"
  };
  $("panel-title").textContent=title[type];
  if(type==="help"){
    content.innerHTML='<dl class="guide">'+helpRows().map(([key,text])=>'<dt>'+key+'</dt><dd>'+text+'</dd>').join("")+'</dl><p>The mystery box starts in your sector and relocates after every fifth roll. Wall buys and mystery-box rewards go to the matching primary, sidearm, or knife slot. Restore power for traps, perks, and weapon reforging. Last Breath can revive you once per purchase. Hunter waves award maximum ammo. Every tenth round sends a boss: the Warden at 10, 30 and 50, the Pale Matriarch at 20 and 40. Mutes and the Matriarch smother perks nearby. Contracts pay XP and credits; XP raises your rank in Records, and weapon kills unlock camos you can equip there.</p>'+buttons(outline("back","Close"));
  }
  if(type==="settings"){
    const limits=FPS_LIMITS.map(limit=>'<option value="'+limit+'">'+(limit?limit+' FPS':'Uncapped')+'</option>').join("");
    content.innerHTML=
      '<h3 class="settings-heading">Display</h3>'+
      '<label class="setting">VSync<select id="vsync"><option value="true">On · display paced</option><option value="false">Off · timer paced</option></select></label>'+
      '<label class="setting">FPS limit<select id="fpsLimit">'+limits+'</select></label>'+
      '<label class="setting">Show FPS<input type="checkbox" id="showFps"></label>'+
      '<p class="setting-note">This limits base renders. Uncapped removes the game limit. VSync still follows the display refresh rate.</p>'+
      '<h3 class="settings-heading">Game and controls</h3>'+
      '<label class="setting">Difficulty<select id="difficulty" '+(game&&!game.ended?'disabled':'')+'><option value="relaxed">Relaxed</option><option value="standard">Standard</option><option value="hard">Hard</option></select></label>'+
      '<label class="setting">Look sensitivity<input type="range" id="sensitivity" min=".35" max="2.25" step=".05"></label>'+
      '<label class="setting">Sound volume<input type="range" id="volume" min="0" max="1" step=".05"></label>'+
      '<label class="setting">Round announcer stingers<input type="checkbox" id="stingers"></label>'+
      buttons(outline("graphics","Graphics"),outline("bindings","Keybinds"),logButton(),game&&!game.ended?primary("resume","Resume"):primary("back","Done"));
    fillSettings();
  }
  if(type==="graphics"){
    const select=(label,id,items)=>'<label class="setting">'+label+'<select id="'+id+'">'+
      Object.entries(items).map(([value,name])=>'<option value="'+value+'">'+name+'</option>').join("")+
      '</select></label>';
    const checkbox=(label,id)=>'<label class="setting">'+label+'<input type="checkbox" id="'+id+'"></label>';
    content.innerHTML=
      select("Graphics preset","quality",Object.fromEntries(Object.entries(GRAPHICS).map(([id,preset])=>[id,preset.name])))+
      '<p id="quality-note" class="setting-note"></p><details class="graphics-options"><summary>General graphics</summary>'+
      '<h3 class="settings-heading">Lighting and detail</h3>'+
      select("Lighting","lighting",{soft:"Soft",balanced:"Balanced",cinematic:"Cinematic"})+
      select("Ray-tracing style","rt",{off:"Off",low:"Low · bounced lighting",high:"High · ray reconstruction style"})+
      '<p class="setting-note">High adds directional lighting, soft fixture shadows, texture relief and reconstructed reflections on WebGL 2. It uses more GPU time.</p>'+
      select("Shadows","shadows",{off:"Off",contact:"Contact",projected:"Projected"})+
      checkbox("Ambient occlusion","ao")+
      select("Volumetric lighting","volumetric",{off:"Off",low:"Low",high:"High"})+
      checkbox("Wet-surface highlights","reflections")+
      select("Edge sharpening","sharpness",{off:"Off",soft:"Soft",strong:"Strong"})+
      '<h3 class="settings-heading">Anti-aliasing and resolution</h3>'+
      select("Anti-aliasing","aa",Object.fromEntries(Object.entries(AA_MODES).map(([id,mode])=>[id,mode.name])))+
      '<p id="aa-note" class="setting-note"></p>'+
      checkbox("Adaptive resolution","adaptive")+
      '<h3 class="settings-heading">Upscaling</h3>'+
      select("AMD FSR 1","fsrPreset",Object.fromEntries(Object.entries(FSR1_PRESETS).map(([id,preset])=>[id,preset.name])))+
      '<p id="fsr-note" class="setting-note"></p></details>'+
      buttons(outline("settings","Back to settings"),game&&!game.ended?primary("resume","Resume"):primary("back","Done"));
    fillSettings();
    qualityNote();
  }
  if(type==="bindings"){
    const rows=Object.entries(controls).map(([id,[label]])=>'<div class="binding"><span>'+label+'</span><button data-action="bind" data-bind="'+id+'" aria-label="Set '+label+' key" aria-pressed="false">'+displayKey(keyBindings[id])+'</button></div>').join("");
    content.innerHTML='<p class="setting-note">Select an action and press a key. Escape opens the pause menu. Left and right mouse buttons fire and aim.</p><div class="binding-grid">'+rows+'</div><p class="binding-status" id="binding-status" aria-live="polite"></p>'+buttons(outline("reset-bindings","Reset defaults"),primary("settings","Back to settings"));
  }
  if(type==="credits"){
    const people=[
      ["999frv3","Owner · project direction, arenas, art brief"],
      ["codex","Engineering · engine, renderer, gameplay passes"]
    ];
    const licences=[
      ["Barlow Condensed","SIL Open Font License 1.1","barlow-OFL.txt"],
      ["AMD FidelityFX Super Resolution 1","MIT licence, ported to WebGL 2","fsr1-LICENSE.txt"],
      ["CAL:BAZ source","Original work, no third-party game assets",""]
    ];
    content.innerHTML=
      '<h3 class="settings-heading">Built by</h3><div class="credit-list">'+
      people.map(([who,what])=>'<div class="credit"><strong>'+who+'</strong><span>'+what+'</span></div>').join("")+
      '</div><p class="setting-note">Taken from the repository history at github.com/999frv3/last-signal. Every commit is either '+
      '999frv3 or codex; no other contributors exist on the remote.</p>'+
      '<h3 class="settings-heading">Third-party licences</h3><div class="credit-list">'+
      licences.map(([name,terms,file])=>'<div class="credit"><strong>'+name+'</strong><span>'+terms+
        (file?' · <code>'+file+'</code>':'')+'</span></div>').join("")+
      '</div><p class="setting-note">CAL:BAZ is an original game. It is inspired by the survival-shooter genre but shares no '+
      'code, art, audio or names with any commercial title, and is not affiliated with or endorsed by one.</p>'+
      buttons(outline("back","Close"));
  }
  if(type==="operators"){
    const p=game?.player;
    const rows=[
      ["Operator","Mara Voss · Flood Rescue"],
      ["Start loadout",p?p.loadout.map(gun=>gun?WEAPONS[gun.id].name:"Empty").join(" · "):"Rivet 9 · Rescue Knife"],
      ["Armour","3 plates, each stops one hit fully"],
      ["Tacticals","Flashbang and smoke canister, restock at the reforge bench"],
      ["Lethals","Molotov · Frag · Arc, one extra per round"],
      ["Specialist","Overdrive at 100%: faster, +60% damage, -45% damage taken"],
      ["Scorestreaks","Recon Sweep 600 · Munitions Drop 900 · Sentry Post 1250"]
    ];
    const perks=Object.entries(PERKS).map(([id,perk])=>
      '<div class="perk-chip" style="--perk:'+perk.color.map(v=>Math.round(v*255)).join(",")+'">'+
      '<strong>'+perk.name+'</strong><span>'+perk.info+'</span><small>'+number(perk.price)+'</small></div>').join("");
    content.innerHTML='<dl class="guide operator-guide">'+
      rows.map(([k,v])=>'<dt>'+k+'</dt><dd>'+v+'</dd>').join("")+
      '</dl><h3 class="settings-heading">Field perks</h3><div class="perk-grid">'+perks+'</div>'+
      buttons(outline("back","Close"));
  }
  if(type==="records"){
    const rank=rankFor(profile.xp);
    const toNext=rank.next?" · "+number(rank.next-profile.xp)+" XP to "+RANKS[rank.index+1].name:" · maximum rank";
    const arenas=MAPS.map(map=>{
      const stats=arenaProgress[map.id]||{round:0,wins:0};
      const intel=(profile.intel[map.id]||[]).length;
      return '<div class="record-row"><span>'+map.name+'</span><b>'+(stats.round?roundLabel(stats.round):"—")+
        '</b><small>'+(intel?intel+"/3 intel":"")+(intel&&stats.wins?" · ":"")+(stats.wins?stats.wins+" cleared":"")+'</small></div>';
    }).join("");
    const cams=Object.entries(WEAPONS).map(([id,def])=>{
      const stats=profile.camos[id]||{kills:0,heads:0,camo:"standard"};
      const unlocked=Object.keys(CAMOS).filter(c=>c==="standard"||camoUnlocked(id,c));
      const buttons=unlocked.map(c=>'<button class="camo-btn'+(stats.camo===c?" active":"")+'" data-action="camo" data-gun="'+id+'" data-camo="'+c+'" aria-pressed="'+(stats.camo===c)+'">'+CAMOS[c].name+'</button>').join("");
      const nextCamo=Object.entries(CAMOS).find(([c])=>c!=="standard"&&!camoUnlocked(id,c));
      const progress=nextCamo?nextCamo[1].name+" · "+nextCamo[1].info:"All camos unlocked";
      return '<div class="camo-row"><span><strong>'+def.name+'</strong><small>'+progress+'</small></span>'+
        '<span class="camo-stats">'+number(stats.kills)+' kills<br>'+number(stats.heads)+' headshots</span>'+
        '<div class="camo-btns">'+buttons+'</div></div>';
    }).join("");
    content.innerHTML=
      '<div class="rank-card"><span class="rank-name">'+rank.name+'</span><span class="rank-xp">'+number(profile.xp)+' XP'+toNext+'</span>'+
      '<div class="xp-track"><i style="width:'+Math.round(rank.progress*100)+'%"></i></div></div>'+
      '<div class="results"><span><b>'+profile.runs+'</b> Deployments</span><span><b>'+number(profile.kills)+'</b> Lifetime kills</span><span><b>'+profile.bosses+'</b> Bosses down</span></div>'+
      '<p class="setting-note">Rank bonuses: '+RANK_BONUSES.map(([level,text])=>RANKS[level].name+" — "+text).join(" · ")+'.</p>'+
      '<h3 class="settings-heading">Weapon camos</h3><p class="setting-note">Kills with a weapon unlock its camos; pick one here and it is applied to that weapon in game.</p>'+
      '<div class="camo-list">'+cams+'</div>'+
      '<h3 class="settings-heading">Per arena</h3><div class="record-list">'+arenas+'</div>'+
      buttons(outline("back","Close"));
  }
  if(type==="pause"){
    const lord=game.enemies.find(enemy=>enemy.boss);
    content.innerHTML='<p>'+game.map.spec.name+' · Round '+roundLabel(game.round)+' · '+(lord?ENEMY_STATS[lord.kind].name+" loose":"no boss loose")+'</p>'+
      (lockInterrupted?'<p class="setting-note">Mouse capture was interrupted. Select Resume to capture it again.</p>':"")+
      contractsHtml()+
      buttons(primary("resume","Resume"),outline("map","Sector map"),outline("settings","Settings"),outline("restart","Restart"),outline("exit","Main menu"));
  }
  if(type==="map")content.innerHTML=sectorOverview()+buttons(primary("resume","Resume"),outline("pause","Pause menu"),outline("help","Field guide"));
  if(type==="result"){
    const g=game;
    const mode=g.mode||MODES.survival;
    const total=mode.rounds===Infinity?"endless":mode.rounds;
    const rank=rankFor(profile.xp),promoted=rank.name!==g.rankBefore;
    content.innerHTML='<p>'+g.map.spec.name+' · '+g.difficulty.name+' · '+mode.name+'</p><div class="results"><span><b>'+g.cleared+'/'+total+'</b> Rounds cleared</span><span><b>'+number(g.kills)+'</b> Kills</span><span><b>'+number(g.earned)+'</b> Credits earned</span></div>'+
      '<div class="results"><span><b>+'+number(g.xp)+'</b> XP earned</span><span><b>'+rank.name+'</b> '+(promoted?"Promoted":"Rank")+'</span><span><b>'+(g.contracts||[]).filter(c=>c.done).length+'/3</b> Contracts</span></div>'+
      contractsHtml()+buttons(primary("start","Play again"),logButton(),outline("home","Main menu"));
  }
  if(type==="restart")content.innerHTML='<p>Restart from round 1 with a fresh loadout.</p>'+buttons(primary("start","Restart run"),outline("back","Cancel"));
  if(type==="exit")content.innerHTML='<p>Return to the main menu and end this run.</p>'+buttons(primary("home","Leave run"),outline("back","Cancel"));
  if(type==="unsupported")content.innerHTML='<p>This browser could not start the 3D renderer. Enable WebGL or open the game in another browser.</p>'+buttons(outline("back","Main menu"));
  $("overlay").hidden=false;
  $("home").inert=true;
  $("deployment").inert=true;
  showCaptureState(captureState);
  $("hud").inert=true;
  const resumeButton=type==="pause"?content.querySelector?.('[data-action="resume"]'):null;
  (resumeButton||panel).focus();
}
function closeMenu(restoreFocus=true){
  menu=null;
  $("overlay").hidden=true;
  $("home").inert=false;
  $("deployment").inert=false;
  showCaptureState(captureState);
  $("hud").inert=false;
  if(restoreFocus&&previousFocus?.getClientRects().length)previousFocus.focus();
}
function pause(type="pause"){
  if(!game||game.ended)return;
  logEvent("pause",{menu:type});
  stopFrame();clearInput();showMenu(type);releaseLook();
}
function resume(){
  if(!game||game.ended)return;
  if(renderer.gl.isContextLost()){
    announce("Waiting for graphics recovery");
    refreshHud();
    return;
  }
  if(releasePending&&mouseLocked())return;
  releasePending=false;
  logEvent("resume");
  closeMenu(false);clearInput();
  captureLook();
  resetFramePacing();
  queueFrame();
}
function home(){
  endSession("returned to main menu");
  stopFrame();
  if(game){
    if(!game.ended)saveRunResult(game);
    game=null;
  }
  clearInput();
  releaseLook();
  root.dataset.screen="home";
  $("deployment").hidden=true;
  $("hud").hidden=true;
  closeMenu();
  mapRecord();
}
function back(){
  if(menu==="bindings"){showMenu("settings");return;}
  if(menu==="result"){home();return;}
  if(menu==="pause"||menu==="map"){
    if(prefersMouse()&&window.navigator?.userActivation&&!window.navigator.userActivation.isActive){
      $("panel-content").querySelector('[data-action="resume"]')?.focus();
    }else resume();
    return;
  }
  if(game&&!game.ended){showMenu("pause");return;}
  closeMenu();
}
function toggleAudio(){
  if(settings.volume>0){lastVolume=settings.volume;settings.volume=0;}
  else settings.volume=lastVolume;
  unlockAudio();
  saveLocal("last-signal-settings",settings);
  refreshHud();
}
document.addEventListener("click",event=>{
  const b=event.target.closest("[data-action]");
  if(!b)return;
  const action=b.dataset.action;
  if(action==="download-log")downloadSession();
  if(action==="start"){
    const spec=b.dataset.arena?MAPS.find(map=>map.id===b.dataset.arena):game?.spec;
    if(spec)start(spec);
  }
  if(action==="maps")openArenas();
  if(action==="shelter")closeArenas();
  if(action==="resume")resume();
  if(action==="capture"&&gameplay())captureLook();
  if(action==="back")back();
  if(action==="home")home();
  if(action==="audio")toggleAudio();
  if(action==="pause")pause();
  if(action==="map")pause("map");
  if(["help","settings","graphics","bindings","restart","exit","credits","operators","records"].includes(action))showMenu(action);
  if(action==="bind"){binding=b.dataset.bind;updateBindingButtons("Press a key for "+controls[binding][0].toLowerCase()+". Escape cancels.");}
  if(action==="reset-bindings"){
    binding=null;
    Object.assign(keyBindings,defaultBindings);
    saveLocal("last-signal-bindings",keyBindings);
    updateBindingButtons("Default bindings restored.");
  }
  if(action==="camo"){
    const gunId=b.dataset.gun,camo=b.dataset.camo;
    if(WEAPONS[gunId]&&Object.hasOwn(CAMOS,camo)&&camoUnlocked(gunId,camo)){
      gunProgress(gunId).camo=camo;saveProfile();
      if(game&&!game.ended)game.camos=camoMap();
      showMenu("records");
    }
    return;
  }
  if(action==="mode"){
    if(!Object.prototype.hasOwnProperty.call(MODES,b.dataset.mode))return;
    settings.mode=b.dataset.mode;
    saveLocal("last-signal-settings",settings);
    refreshModes();
    mapRecord();
    return;
  }
  if(action==="pick"){
    chosen=Number(b.dataset.map);
    saveLocal("last-signal-arena",chosen);
    refreshArena();
  }
});
$("arena-difficulty").addEventListener("change",e=>{
  settings.difficulty=e.target.value;
  saveLocal("last-signal-settings",settings);
});
$("sector-list").addEventListener("keydown",e=>{
  const columns=Number(getComputedStyle(e.currentTarget).getPropertyValue("--arena-columns"))||1;
  const direction={ArrowUp:-columns,ArrowDown:columns,ArrowLeft:-1,ArrowRight:1}[e.code];
  if(!direction)return;
  e.preventDefault();
  const next=clamp(chosen+direction,0,MAPS.length-1);
  const button=e.currentTarget.querySelector('[data-map="'+next+'"]');
  button.click();
  button.focus();
});
$("panel-content").addEventListener("input",e=>{
  const {id,type,value,checked}=e.target;
  if(!Object.prototype.hasOwnProperty.call(defaults,id))return;
  settings[id]=type==="checkbox"?checked:id==="vsync"?value==="true":typeof defaults[id]==="number"?Number(value):value;
  if(id==="volume"){if(settings.volume>0)lastVolume=settings.volume;unlockAudio();}
  if(id==="quality"){
    Object.assign(settings,EFFECT_PRESETS[value]);
    fillSettings();
  }
  if(["quality","shadows","aa","volumetric","ao","reflections","lighting","rt","sharpness","fsrPreset"].includes(id)&&game&&!game.ended){
    if(["quality","ao","lighting","rt"].includes(id))renderer.build(game.map,settings.quality,settings);
    renderer.render(game,settings.quality,1,settings);
  }
  if(menu==="graphics")qualityNote();
  logEvent("setting changed",{setting:id});
  saveLocal("last-signal-settings",settings);
  if(["quality","adaptive","fpsLimit","vsync","aa","fsrPreset"].includes(id)){
    resetFramePacing(true);
    queueFrame();
  }
  if(id==="showFps")$("fps").hidden=!settings.showFps;
});
const gameplay = () => game&&!game.ended&&!menu;
document.addEventListener("keydown",e=>{
  if(binding){
    e.preventDefault();
    if(e.code==="Escape"){
      binding=null;updateBindingButtons("Binding canceled.");return;
    }
    if(!bindable(e.code)||e.repeat){updateBindingButtons("Choose a different key.");return;}
    const action=binding,conflict=Object.keys(controls).find(id=>id!==action&&keyBindings[id]===e.code);
    if(conflict)keyBindings[conflict]=keyBindings[action];
    keyBindings[action]=e.code;binding=null;
    saveLocal("last-signal-bindings",keyBindings);
    updateBindingButtons(controls[action][0]+" set to "+key(action)+(conflict?". Swapped with "+controls[conflict][0].toLowerCase()+".":"."));
    return;
  }
  if(e.code==="Escape"){
    if(e.repeat)return;
    if((menu==="pause"||menu==="map")&&prefersMouse()){
      e.preventDefault();
      $("panel-content").querySelector('[data-action="resume"]')?.focus();
      return;
    }
    if(menu){e.preventDefault();back();}
    else if(gameplay()){e.preventDefault();pause();}
    else if(root.dataset.screen==="arenas"){e.preventDefault();closeArenas();}
    return;
  }
  if(menu&&e.key==="Tab"){
    const items=[...$("panel").querySelectorAll(focusables)];
    if(!items.length)return;
    const current=document.activeElement;
    if(e.shiftKey&&(current===items[0]||current===$("panel"))){e.preventDefault();items[items.length-1].focus();}
    if(!e.shiftKey&&current===items[items.length-1]){e.preventDefault();items[0].focus();}
    return;
  }
  if(!gameplay())return;
  const action=Object.keys(controls).find(id=>keyBindings[id]===e.code);
  if(action||["ArrowUp","ArrowDown","Digit1","Digit2"].includes(e.code))e.preventDefault();
  keys.add(e.code);
  if(e.repeat)return;
  if(action==="jump")game.player.jumpRequested=true;
  if(action==="slide")game.player.slideRequested=true;
  if(action==="reload")reload();
  if(action==="swap")swap();
  if(Object.prototype.hasOwnProperty.call(SLOTS,action))selectSlot(SLOTS[action]);
  if(action==="melee")melee();
  if(action==="shock")discharge();
  if(action==="equipment")equipLethal();
  if(action==="tactical")throwTactical();
  if(action==="streak")activateStreak();
  if(action==="ultimate")useUltimate();
  if(action==="fire"){updateAim();fire();}
  if(action==="use")interact();
  if(action==="map")pause("map");
});
document.addEventListener("keyup",e=>keys.delete(e.code));
function look(dx,dy,multiplier=1){
  if(!gameplay())return;
  const p=game.player,scale=.00265*settings.sensitivity*multiplier*(worldFov(game)/1.26);
  p.yaw=(p.yaw+clamp(dx,-200,200)*scale)%TAU;
  p.pitch=clamp(p.pitch-clamp(dy,-200,200)*scale,-1.13,1.13);
}
canvas.addEventListener("contextmenu",e=>e.preventDefault());
canvas.addEventListener("pointerdown",e=>{
  if(!gameplay()||e.pointerType!=="touch")return;
  e.preventDefault();
  touch.look={id:e.pointerId,x:e.clientX,y:e.clientY};
  canvas.setPointerCapture(e.pointerId);
});
// Mouse events report each button change, including a second button pressed while aiming.
canvas.addEventListener("mousedown",e=>{
  if(!gameplay()||e.sourceCapabilities?.firesTouchEvents)return;
  if(e.button===2){
    mouseAim=true;
    updateAim();
  }
  if(e.button===0){
    if(!mouseLocked()&&captureState!=="blocked"){captureLook(true);return;}
    mouseFire=true;
    updateAim();
    fire();
  }
});
canvas.addEventListener("pointermove",e=>{
  if(!touch.look||touch.look.id!==e.pointerId)return;
  look(e.clientX-touch.look.x,e.clientY-touch.look.y,1.6);
  touch.look.x=e.clientX;touch.look.y=e.clientY;
});
function endLook(e){if(touch.look?.id===e.pointerId)touch.look=null;}
canvas.addEventListener("pointerup",endLook);
canvas.addEventListener("pointercancel",endLook);
canvas.addEventListener("mouseleave",()=>{hoverPosition=null;});
document.addEventListener("mousemove",e=>{
  if(!gameplay()||!prefersMouse())return;
  if(mouseLocked()){
    look(e.movementX,e.movementY);
    return;
  }
  if(e.target!==canvas){hoverPosition=null;return;}
  if(hoverPosition)look(e.clientX-hoverPosition.x,e.clientY-hoverPosition.y);
  hoverPosition={x:e.clientX,y:e.clientY};
});
document.addEventListener("mouseup",e=>{
  if(e.sourceCapabilities?.firesTouchEvents)return;
  if(e.button===0)mouseFire=false;
  if(e.button===2){
    mouseAim=false;
    if(gameplay())updateAim();
  }
});
document.addEventListener("pointerlockchange",()=>{
  const locked=mouseLocked();
  if(locked){
    if(!gameplay()||!captureWanted){releaseLook();return;}
    if(releasePending)return;
    hadLock=true;lockInterrupted=false;
    clearTimeout(captureTimer);
    showCaptureState("locked");
    return;
  }
  const intentional=releasePending;
  const interrupted=hadLock&&!intentional&&gameplay();
  releasePending=false;hadLock=false;
  if(interrupted){
    lockInterrupted=true;
    pause();
  }else if(captureState!=="pending"&&gameplay())showCaptureState("idle");
});
document.addEventListener("pointerlockerror",()=>{
  if(gameplay()&&captureWanted&&captureState==="pending"&&!mouseLocked()){
    clearTimeout(captureTimer);
    logEvent("pointer capture blocked");
    showCaptureState("blocked");
  }
});
window.addEventListener("blur",()=>{
  clearTimeout(blurTimer);
  if(!gameplay())return;
  blurTimer=setTimeout(()=>{
    if(gameplay()&&(document.hidden||document.hasFocus?.()===false))pause();
  },120);
});
document.addEventListener("visibilitychange",()=>{if(document.hidden&&gameplay())pause();});
canvas.addEventListener("webglcontextlost",e=>{e.preventDefault();logEvent("graphics context lost");saveSession();if(gameplay())pause();});
canvas.addEventListener("webglcontextrestored",()=>{
  try{
    renderer=new Renderer(canvas);
    if(game){
      renderer.build(game.map,settings.quality,settings);
      renderer.render(game,settings.quality,1,settings);
    }
    logEvent("graphics context restored");
    if(menu==="graphics")qualityNote();
  }catch(error){
    renderer=undefined;
    stopFrame();
    logEvent("graphics recovery failed",{message:String(error.message||error)});
    endSession("graphics recovery failed");
    if(game)game.ended=true;
    showMenu("unsupported");
  }
});

const stick=$("stick");
function stickMove(e){
  const r=stick.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2;
  const len=Math.max(33,Math.hypot(dx,dy));
  touch.x=dx/len;touch.z=-dy/len;
  stick.firstElementChild.style.transform="translate("+touch.x*29+"px,"+(-touch.z*29)+"px)";
}
stick.addEventListener("pointerdown",e=>{
  if(!gameplay())return;
  touch.stick=e.pointerId;stick.setPointerCapture(e.pointerId);stickMove(e);
});
stick.addEventListener("pointermove",e=>{if(touch.stick===e.pointerId)stickMove(e);});
function endStick(e){
  if(touch.stick!==e.pointerId)return;
  touch.stick=null;touch.x=0;touch.z=0;stick.firstElementChild.style.transform="";
}
stick.addEventListener("pointerup",endStick);
stick.addEventListener("pointercancel",endStick);
document.querySelectorAll("[data-touch]").forEach(button=>{
  button.addEventListener("pointerdown",e=>{
    if(!gameplay())return;
    e.preventDefault();button.setPointerCapture(e.pointerId);
    const action=button.dataset.touch;
    if(action==="jump")game.player.jumpRequested=true;
    if(action==="slide")game.player.slideRequested=true;
    if(action==="use")interact();
    if(action==="reload")reload();
    if(action==="swap")swap();
    if(action==="knife")selectSlot(game.player.slot===SLOTS.knife?SLOTS.sidearm:SLOTS.knife);
    if(action==="melee")melee();
    if(action==="shoot"){touch.shoot=true;fire();}
    if(action==="shock")discharge();
    if(action==="equipment")equipLethal();
    if(action==="tactical")throwTactical();
    if(action==="streak")activateStreak();
    if(action==="ultimate")useUltimate();
    if(action==="aim"){
      touch.aim=!touch.aim;
      button.setAttribute("aria-pressed",String(touch.aim));
    }
  });
  const stop=()=>{if(button.dataset.touch==="shoot")touch.shoot=false;};
  button.addEventListener("pointerup",stop);
  button.addEventListener("pointercancel",stop);
});
function stopFrame(){
  desktopGpuBusy=false;
  desktopLastRender=null;
  frameToken++;
  if(frameHandle){
    if(frameHandle.kind==="display")window.cancelAnimationFrame?.(frameHandle.id);
    if(frameHandle.kind==="timer")clearTimeout(frameHandle.id);
    frameHandle=null;
  }
}
function resetFramePacing(resetResolution=false){
  stopFrame();
  frameTime=null;simulationDebt=0;renderTime=0;hudTime=0;sampleStart=null;
  drawnFrames=0;
  refreshInterval=0;recoverySamples=0;
  if(resetResolution){resolutionStep=0;drawCost=0;}
  $("fps").hidden=!settings.showFps;
  if(settings.showFps)showFrameRate("—");
}
function queueFrame(){
  if(frameHandle!==null||!gameplay())return;
  const token=frameToken,vsync=settings.vsync;
  const run=now=>{if(token===frameToken)frame(now);};
  const uncappedDesktop=desktopBuild&&!vsync&&settings.fpsLimit===0;
  if(vsync)frameHandle={kind:"display",id:requestAnimationFrame(run)};
  else if(uncappedDesktop&&desktopGpuBusy){
    // Yield while the GPU drains rather than submitting another frame or spinning.
    frameHandle={kind:"timer",id:setTimeout(()=>run(performance.now()),1)};
  }else if(settings.fpsLimit===0&&window.MessageChannel){
    // Yield to the event loop without imposing a nested timer delay on Uncapped.
    if(!frameChannel){
      frameChannel=new window.MessageChannel();
      frameChannel.port1.onmessage=e=>{
        if(e.data===frameToken&&frameHandle?.kind==="message")frame(performance.now());
      };
    }
    frameHandle={kind:"message"};
    frameChannel.port2.postMessage(token);
  }else{
    frameHandle={kind:"timer",id:setTimeout(()=>run(performance.now()),Math.max(0,Math.ceil(renderTime-performance.now())))};
  }
}
function showFrameRate(fps){
  $("fps").textContent=fps+" FPS";
}
function measureFrames(now){
  if(sampleStart===null)sampleStart=now;
  const seconds=(now-sampleStart)/1000;
  if(seconds<1.05)return;
  const fps=Math.round(drawnFrames/seconds);
  const cap=settings.fpsLimit||Infinity;
  const target=settings.vsync?Math.min(cap,1000/(refreshInterval||1000/60)):cap;
  if(settings.adaptive&&Number.isFinite(target)){
    if(fps+2<target*.92||drawCost>780/target){
      resolutionStep=Math.min(RESOLUTION_STEPS.length-1,resolutionStep+1);
      recoverySamples=0;
    }else if(++recoverySamples>=7){
      resolutionStep=Math.max(0,resolutionStep-1);
      recoverySamples=0;
    }
  }
  if(settings.showFps)showFrameRate(fps);
  sampleStart=now;drawnFrames=0;
}
function refreshEstimate(elapsed){
  if(!settings.vsync||elapsed<2||elapsed>55)return;
  if(!refreshInterval){refreshInterval=elapsed;return;}
  // Missed refreshes come in multiples. Give on-time callbacks more weight.
  const weight=elapsed<refreshInterval?.30:elapsed<refreshInterval*1.35?.10:.006;
  refreshInterval+=weight*(elapsed-refreshInterval);
}
function frame(now){
  frameHandle=null;
  if(!gameplay())return;
  const elapsed=Math.max(0,now-(frameTime??now));
  refreshEstimate(elapsed);
  frameTime=now;
  // Keep simulation work bounded even when rendering or polling the GPU uncapped.
  simulationDebt=Math.min(.1,simulationDebt+elapsed/1000);
  while(simulationDebt>=SIMULATION_STEP&&!game.ended){
    simulationDebt-=SIMULATION_STEP;
    update(SIMULATION_STEP);
  }
  if(game.ended)return;
  const tolerance=settings.vsync?.8:.2;
  const frames=sessionLog&&!sessionLog.endedAt?sessionLog.frames:null;
  const uncappedDesktop=desktopBuild&&!settings.vsync&&settings.fpsLimit===0;
  const fenceFrames=uncappedDesktop&&renderer.supportsFrameFence();
  desktopGpuBusy=fenceFrames&&!renderer.previousFrameReady();
  if(frames){
    if(elapsed>50)frames.slowCallbacks++;
    if(desktopBuild){
      if(desktopGpuBusy)frames.gpuBusyCallbacks++;
      frames.longestCallbackMs=Math.max(frames.longestCallbackMs,Math.round(elapsed*10)/10);
    }
  }
  if(!desktopGpuBusy&&now+tolerance>=renderTime){
    const interval=settings.fpsLimit?1000/settings.fpsLimit:0;
    renderTime=interval&&renderTime&&now-renderTime<interval?renderTime+interval:now+interval;
    const started=performance.now();
    renderer.render(game,settings.quality,RESOLUTION_STEPS[resolutionStep],settings);
    if(uncappedDesktop)renderer.markFrameSubmitted();
    if(frames){
      frames.base++;
      if(desktopBuild){
        if(desktopLastRender!==null){
          const gap=Math.round((now-desktopLastRender)*10)/10;
          frames.longestRenderGapMs=Math.max(frames.longestRenderGapMs,gap);
        }
        desktopLastRender=now;
      }
    }
    drawCost=drawCost*.88+(performance.now()-started)*.12;
    drawnFrames++;
  }
  if(now>=hudTime){hudTime=now+70;refreshHud();}
  measureFrames(now);
  queueFrame();
}
mapRecord();
// Exposed for the automated smoke test and for debugging in the console.
if(typeof window!=="undefined")window.game=game;
window.addEventListener("last-signal:debug",()=>window.game=game);
