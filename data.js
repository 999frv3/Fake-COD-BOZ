"use strict";

const WEAPONS = {
  rescue:{name:"Rescue Knife",type:"Melee",damage:120,range:1.40,rate:.53,mag:0,reserve:0,color:[.43,.46,.43],shape:"blade"},
  breach:{name:"Breach Knife",type:"Heavy melee",damage:197,range:1.53,rate:.59,mag:0,reserve:0,color:[.54,.50,.41],shape:"blade"},
  tern:{name:"Tern Compact",type:"Automatic sidearm",damage:49,mag:18,reserve:126,rate:.126,reload:1.47,spread:.028,color:[.38,.40,.42],shape:"pistol",compact:true},
  rivet: {name:"Rivet 9", type:"Sidearm", damage:42, mag:12, reserve:84, rate:.25, reload:1.25, spread:.014, color:[.36,.37,.37], shape:"pistol"},
  spur: {name:"Spur-6", type:"Lever carbine", damage:98, mag:8, reserve:72, rate:.45, reload:1.65, spread:.009, color:[.40,.25,.16], shape:"rifle"},
  spark: {name:"Spark M2", type:"Automatic SMG", damage:53, mag:30, reserve:240, rate:.105, reload:1.45, spread:.048, color:[.31,.39,.36], shape:"smg"},
  sledge: {name:"Sledge 12", type:"Pump scattergun", damage:54, mag:7, reserve:77, rate:.73, reload:1.9, pellets:7, spread:.128, color:[.43,.31,.23], shape:"shotgun"},
  sentinel: {name:"Sentinel", type:"Service rifle", damage:115, mag:25, reserve:225, rate:.15, reload:1.58, spread:.023, color:[.31,.38,.43], shape:"rifle"},
  chain: {name:"Chainlock", type:"Belt-fed repeater", damage:93, mag:62, reserve:310, rate:.11, reload:2.48, spread:.061, color:[.37,.34,.25], shape:"heavy"},
  marlin:{name:"Marlin .45",type:"Heavy sidearm",damage:77,mag:8,reserve:72,rate:.28,reload:1.24,spread:.019,color:[.38,.39,.38],shape:"pistol"},
  tide:{name:"Tide Twin",type:"Twin-barrel scattergun",damage:68,mag:2,reserve:54,rate:.49,reload:1.28,pellets:8,spread:.17,color:[.40,.28,.19],shape:"double"},
  switch:{name:"Switch 45",type:"Compact SMG",damage:59,mag:24,reserve:216,rate:.079,reload:1.27,spread:.064,color:[.33,.37,.40],shape:"smg"},
  beacon:{name:"Beacon K4",type:"Patrol carbine",damage:79,mag:24,reserve:216,rate:.137,reload:1.40,spread:.025,color:[.38,.45,.34],shape:"rifle"},
  north:{name:"Northwind",type:"Compact assault rifle",damage:101,mag:33,reserve:231,rate:.112,reload:1.62,spread:.042,color:[.36,.37,.32],shape:"carbine"},
  longshot:{name:"Ridgeline",type:"Precision rifle",damage:375,mag:6,reserve:60,rate:.66,reload:1.88,spread:.005,color:[.28,.34,.38],shape:"marksman"},
  bulwark:{name:"Bulwark 48",type:"Support repeater",damage:103,mag:48,reserve:288,rate:.096,reload:2.38,spread:.046,color:[.29,.33,.33],shape:"heavy"},
  cinder:{name:"Cinder Array",type:"Prototype burst emitter",damage:475,mag:5,reserve:42,rate:.52,reload:2.18,spread:.035,splash:2.2,color:[.49,.25,.14],shape:"emitter"},
  kestrel:{name:"Kestrel 58",type:"High-capacity SMG",damage:48,mag:58,reserve:290,rate:.078,reload:2.16,spread:.059,color:[.24,.39,.35],shape:"smg"},
  ferrite:{name:"Ferrite",type:"Slug shotgun",damage:258,mag:5,reserve:55,rate:.66,reload:1.72,spread:.019,color:[.43,.39,.30],shape:"shotgun"},
  shard:{name:"Shard 410",type:"Scatter sidearm",damage:34,mag:5,reserve:50,rate:.44,reload:1.53,pellets:5,spread:.115,color:[.41,.33,.30],shape:"pistol",compact:true},
  sundial:{name:"Sundial",type:"Fast precision rifle",damage:234,mag:12,reserve:96,rate:.30,reload:2.06,spread:.008,color:[.36,.41,.35],shape:"marksman"},
  nova:{name:"Nova Coil",type:"Wide-blast prototype",damage:285,mag:4,reserve:36,rate:.79,reload:2.36,spread:.043,splash:3.15,color:[.51,.33,.61],shape:"emitter"},
  arc: {name:"Arc Lantern", type:"Prototype emitter", damage:425, mag:15, reserve:105, rate:.36, reload:1.95, spread:.014, splash:1.65, color:[.22,.47,.49], shape:"arc"},
  verdict:{name:"Verdict 44",type:"Heavy revolver",damage:186,mag:6,reserve:48,rate:.52,reload:2.05,spread:.006,color:[.33,.31,.30],shape:"pistol"},
  gale:{name:"Gale 90",type:"High-rate SMG",damage:38,mag:40,reserve:280,rate:.061,reload:1.72,spread:.072,color:[.30,.36,.41],shape:"smg"},
  brig:{name:"Brig 74",type:"Compact carbine",damage:88,mag:28,reserve:252,rate:.103,reload:1.50,spread:.031,color:[.42,.36,.27],shape:"carbine"},
  hammer:{name:"Hammerhead",type:"Belt-fed support",damage:112,mag:80,reserve:400,rate:.10,reload:2.72,spread:.058,color:[.30,.32,.29],shape:"heavy"},
  hail:{name:"Hailstorm",type:"Triple scattergun",damage:46,mag:9,reserve:72,rate:.58,reload:2.05,pellets:10,spread:.185,color:[.35,.30,.24],shape:"shotgun"},
  osprey:{name:"Osprey LR",type:"Semi-auto marksman",damage:242,mag:10,reserve:120,rate:.34,reload:1.94,spread:.007,color:[.31,.36,.33],shape:"marksman"},
  tor:{name:"Tor",type:"Breaching scattergun",damage:310,mag:2,reserve:40,rate:.66,reload:1.66,pellets:6,spread:.075,color:[.40,.30,.22],shape:"double"},
  sable:{name:"Sable 12",type:"Auto scattergun",damage:41,mag:12,reserve:96,rate:.27,reload:2.2,pellets:6,spread:.135,color:[.27,.27,.29],shape:"shotgun"},
  pike:{name:"Pike 30",type:"Semi-auto rifle",damage:142,mag:14,reserve:112,rate:.28,reload:1.9,spread:.011,color:[.30,.33,.36],shape:"rifle"},
  wisp:{name:"Wisp",type:"Machine sidearm",damage:31,mag:24,reserve:168,rate:.068,reload:1.55,spread:.064,color:[.40,.34,.28],shape:"pistol",compact:true},
  anvil:{name:"Anvil",type:"Heavy slugger",damage:205,mag:6,reserve:42,rate:.5,reload:2.3,spread:.02,color:[.30,.28,.24],shape:"heavy"},
  tesla:{name:"Stormvein",type:"Wonder emitter",damage:880,mag:48,reserve:240,rate:.19,reload:2.1,spread:.022,splash:2.8,color:[.36,.72,.96],shape:"arc",wonder:true},
  rift:{name:"Rift Cannon",type:"Wonder launcher",damage:2300,mag:2,reserve:12,rate:1.15,reload:2.6,spread:.03,splash:4.4,color:[.60,.34,.88],shape:"emitter",wonder:true},
  frost:{name:"Hoarfrost Coil",type:"Wonder emitter",damage:520,mag:24,reserve:144,rate:.28,reload:1.9,spread:.022,splash:2.0,freeze:2.6,color:[.72,.9,.98],shape:"arc",wonder:true}
};
const WALL_STOCK = [
  ["rivet",350],["spur",550],["marlin",650],["tern",780],["switch",850],["spark",950],["tide",1100],
  ["beacon",1250],["sledge",1350],["breach",1500],["north",1650],["brig",1750],["gale",1825],["sentinel",1900],
  ["sable",1985],["ferrite",2050],["hail",2125],["pike",2175],["longshot",2200],["kestrel",2325],["bulwark",2450],["hammer",2550],["osprey",2650],["verdict",2750],["tor",2850]
];
const MODES = {
  survival:{name:"Survival", info:"Fifty rounds, then extraction", rounds:50, spawn:1, credits:1, prep:1, break:1},
  horde:{name:"Horde", info:"Endless waves that never stop growing", rounds:Infinity, spawn:1.3, credits:1.15, prep:.85, break:.8},
  blitz:{name:"Blitz", info:"Shorter prep, heavier waves, richer bounties", rounds:50, spawn:1.75, credits:1.45, prep:.55, break:.65}
};

const BOX_POOL = ["marlin","tern","breach","spur","switch","spark","tide","beacon","sledge","north","sentinel","longshot","bulwark","chain","chain","arc","cinder","ferrite","kestrel","shard","sundial","nova","verdict","gale","brig","hammer","hail","osprey","tor","sable","pike","wisp","anvil","anvil","tesla","rift","frost","tesla","frost","rift"];
// Kill drops. The first six are the familiar power-up set; the last four are
// CAL:BAZ originals that bend the round in a different way each time.
const DROPS={
  ammo:{name:"Max Ammo",info:"Magazines and reserves refilled",color:[.43,.90,.55],weight:16},
  double:{name:"Double Credits",info:"2× credits for 25 seconds",color:[.97,.58,.24],weight:11},
  impact:{name:"Overcharge",info:"Instant kills on ordinary undead for 18 seconds",color:[.22,.81,.84],weight:9},
  repair:{name:"Repair Kit",info:"Every barricade restored",color:[.86,.76,.42],weight:9},
  surge:{name:"Surge",info:"All active undead cleared",color:[.92,.36,.33],weight:6},
  sale:{name:"Box Rush",info:"Mystery box rolls cost 100 for 25 seconds",color:[.82,.47,.94],weight:6},
  freeze:{name:"Deep Freeze",info:"Active undead frozen in place for 8 seconds",color:[.56,.82,.97],weight:7},
  frenzy:{name:"Frenzy",info:"Fire 35% faster and reload 25% faster for 20 seconds",color:[.96,.38,.62],weight:7},
  blind:{name:"Blind Spot",info:"Undead lose track of you for 10 seconds",color:[.88,.87,.72],weight:5},
  jackpot:{name:"Jackpot",info:"Instant payout that grows with the round",color:[1,.82,.30],weight:5}
};
const DROP_COLORS=Object.fromEntries(Object.entries(DROPS).map(([kind,drop])=>[kind,drop.color]));
const TRAP_PRICE=1250;
const REVIVE_PRICE=500;
const BOX_PRICE=900;
const DOOR_OPEN_TIME=.65;
const BOARD_PLACE_TIME=.32;
const BOX_LID_TIME=.33;
const GUM_DISPENSE_TIME=.9;
const GUM_COLORS={rush:[.41,.84,.55],shell:[.42,.66,.96],hands:[.86,.59,.94],jugg:[.34,.76,.44],profit:[.96,.78,.28],ammo:[.40,.88,.96]};
const GUM_PRICE=450;
const GUM_DURATION=32;
const GUMS={
  rush:{name:"Rush Gum",info:"18% faster movement"},
  shell:{name:"Shell Gum",info:"30% less damage taken"},
  hands:{name:"Snap Gum",info:"35% faster reloads"},
  jugg:{name:"Brick Gum",info:"Absorbs two hits with bonus armor"},
  profit:{name:"Take Gum",info:"Double credits while it lasts"},
  ammo:{name:"Refill Gum",info:"Instantly tops up all ammunition"}
};
const ARMOR_MAX=3;
const PERKS = {
  recovery:{name:"Last Breath", info:"Get back up once after a fatal hit", price:REVIVE_PRICE, color:[.29,.66,.63]},
  guard:{name:"Iron Lung", info:"Raise maximum health to 175", price:1800, color:[.7,.22,.21]},
  hands:{name:"Quickhands", info:"Reload 35% faster", price:1600, color:[.8,.57,.22]},
  boots:{name:"Fleet Step", info:"Move 15% faster", price:1400, color:[.24,.57,.48]},
  stamina:{name:"Long Haul", info:"Sprint 22% faster and longer slides", price:1200, color:[.5,.36,.78]},
  engineer:{name:"Sapper", info:"Armor, tacticals, and traps cost 20% less", price:1500, color:[.9,.6,.22]},
  deadeye:{name:"Deadeye", info:"Headshots deal 35% more damage", price:1700, color:[.74,.48,.2]},
  grit:{name:"Grit", info:"Take 18% less damage once armor is gone", price:1600, color:[.42,.5,.3]},
  aegis:{name:"Riot Plating", info:"Carry 2 more armor plates; every plate stops a whole hit", price:1900, color:[.52,.6,.66]}
};
const TACTICALS=[
  {name:"Flashbang", id:"flash", color:[.94,.94,.78], radius:3.1, price:250, short:"F"},
  {name:"Smoke Canister", id:"smoke", color:[.62,.66,.66], radius:2.9, price:250, short:"S"},
  {name:"Snare Canister", id:"snare", color:[.55,.36,.86], radius:3.4, price:250, short:"N"},
  {name:"Barricade Kit", id:"barricade", color:[.72,.55,.32], radius:.62, price:300, short:"B"}
];
const TACTICAL_DURATION={flash:4.2,smoke:7.5,snare:6.5,barricade:40};
const SCORESTREAKS=[
  {name:"Recon Sweep", short:"UAV", cost:600, info:"Marks every live target for 20 seconds"},
  {name:"Munitions Drop", short:"DROP", cost:900, info:"Crate with a random weapon and full ammo"},
  {name:"Sentry Post", short:"TURRET", cost:1250, info:"Self-aiming sentry for 22 seconds"}
];
const BENCH_ARMOR_PRICE=750;
const BENCH_TACTICAL_PRICE=500;
const ENEMY_STATS={
  walker:{hp:1,speed:.80,damage:21,color:[.34,.40,.31],bounty:100,height:1},
  runner:{hp:.79,speed:1.55,damage:16,color:[.42,.27,.23],bounty:120,height:.94},
  brute:{hp:2.75,speed:.71,damage:33,color:[.29,.39,.43],bounty:250,height:1.24},
  hunter:{hp:.68,speed:1.99,damage:22,color:[.42,.32,.25],bounty:130,height:.75},
  soldier:{hp:1.75,speed:.66,damage:26,color:[.20,.24,.19],bounty:180,height:1.04},
  screamer:{hp:1.35,speed:.92,damage:12,color:[.30,.20,.31],bounty:200,height:1.02,xp:22},
  crawler:{name:"Crawler",hp:.44,speed:2.32,damage:13,color:[.44,.35,.27],bounty:90,height:.58,width:.84,xp:13},
  bloater:{name:"Bloater",hp:1.5,speed:.60,damage:30,color:[.36,.44,.24],bounty:200,height:1.06,width:1.14,xp:20},
  mute:{name:"Mute",hp:1.45,speed:.98,damage:18,color:[.22,.17,.26],bounty:230,height:1.12,width:.92,xp:24},
  warden:{name:"Warden",hp:15,speed:.60,damage:52,color:[.20,.32,.40],bounty:1500,height:1.62,width:1.34,boss:true,xp:320},
  matriarch:{name:"Pale Matriarch",hp:12,speed:.72,damage:44,color:[.36,.22,.42],bounty:1400,height:1.5,width:1.16,boss:true,xp:320}
};
// Boss rounds: every tenth round sends a Warden, every twentieth a Pale Matriarch.
const BOSS_FOR_ROUND=round=>round%20===0?"matriarch":round%10===0?"warden":null;
const RANKS=[
  {name:"Recruit",xp:0},{name:"Deckhand",xp:300},{name:"Rigger",xp:800},{name:"Medic",xp:1600},
  {name:"Sweeper",xp:2800},{name:"Sapper",xp:4500},{name:"Lookout",xp:7000},{name:"Bosun",xp:10000},
  {name:"Breacher",xp:14000},{name:"Signalman",xp:19000},{name:"Gunsmith",xp:25000},{name:"Pathfinder",xp:32000},
  {name:"Quartermaster",xp:40000},{name:"Marksman",xp:50000},{name:"Marshal",xp:62000},{name:"Veteran",xp:76000},
  {name:"Executioner",xp:92000},{name:"Floodline",xp:110000},{name:"Nightwatch",xp:130000},{name:"Legend",xp:156000}
];
const RANK_BONUSES=[[5,"One armor plate at deployment"],[10,"A Snare Canister at deployment"],[15,"500 bonus credits at deployment"]];
const CAMOS={
  standard:{name:"Standard",info:"Factory finish",mult:[1,1,1]},
  riverbed:{name:"Riverbed",info:"40 kills",kills:40,mult:[.76,1.06,1.0]},
  gilded:{name:"Gilded",info:"60 headshot kills",heads:60,mult:[1.42,1.16,.62]},
  kiln:{name:"Kiln",info:"140 kills",kills:140,mult:[1.3,.78,.58]},
  floodlight:{name:"Floodlight",info:"320 kills",kills:320,mult:[.92,1.12,1.38]},
  blight:{name:"Blight",info:"800 kills",kills:800,mult:[.66,.94,.70]}
};
const CONTRACTS=[
  {id:"heads",text:"Land 25 headshot kills",stat:"headshots",goal:25,xp:240,credits:300},
  {id:"kills",text:"Eliminate 90 undead",stat:"kills",goal:90,xp:220,credits:250},
  {id:"repair",text:"Repair 12 barricade boards",stat:"repairs",goal:12,xp:160,credits:200},
  {id:"streak",text:"Use 3 scorestreaks",stat:"streaks",goal:3,xp:200,credits:250},
  {id:"melee",text:"Melee kill 12 undead",stat:"melee",goal:12,xp:200,credits:220},
  {id:"boss",text:"Bring down a boss",stat:"bossKills",goal:1,xp:450,credits:600,minRound:10},
  {id:"round",text:"Reach round 8",stat:"round",goal:8,xp:180,credits:200},
  {id:"earned",text:"Earn 14,000 credits",stat:"earned",goal:14000,xp:240,credits:300},
  {id:"ult",text:"Use Overdrive 3 times",stat:"ults",goal:3,xp:220,credits:260},
  {id:"plates",text:"Buy 3 armor plates",stat:"plates",goal:3,xp:150,credits:180}
];
const INTEL_LOGS=[
  {title:"Tide reading",text:"Gauge four is underwater again. Whatever comes through the channels now is not drifting in by accident."},
  {title:"Evac order 9",text:"The last convoy left before dusk. Anyone still reading this is on the floodline until further notice."},
  {title:"Handler note",text:"Do not answer voices behind the boarded windows. They have learned the sound of a name."},
  {title:"Engineer log",text:"Arc traps hold if the grid holds. The grid holds if the pumps hold. The pumps hold if nobody opens the wrong bulkhead."},
  {title:"Medical addendum",text:"Bites do not turn you quickly. It is the quiet ones, the ones that stand still in the smoke, that you watch."},
  {title:"Signals memo",text:"Three relay pings are still unaccounted for in every sector. Command pays in credits for a clean recovery."},
  {title:"Quartermaster slip",text:"Four crates never made it out of storage. If the bell rings and the lid rises, you are standing in the right room."},
  {title:"Warden file",text:"Something large walks the flooded sectors wearing a rescue harness. It used to answer to a call sign."},
  {title:"Final entry",text:"If you find all three of these, look in the supply locker. We left a little extra for whoever reads the fine print."}
];
const DIFFICULTIES = {
  relaxed:{name:"Relaxed", health:.80, hurt:.70, credits:750},
  standard:{name:"Standard", health:1, hurt:1, credits:500},
  hard:{name:"Hard", health:1.20, hurt:1.30, credits:500}
};
const GRAPHICS = {
  low:{name:"Low", scale:.60, width:780, pixelLimit:405000, details:0},
  medium:{name:"Medium", scale:.80, width:1150, pixelLimit:840000, details:1},
  high:{name:"High", scale:1, width:1560, pixelLimit:1450000, details:2},
  ultra:{name:"Ultra", scale:1.25, width:2300, pixelLimit:2550000, details:3}
};
const EFFECT_PRESETS={
  low:{lighting:"soft",rt:"off",sharpness:"soft",shadows:"contact",aa:"fxaa",volumetric:"off",ao:false,reflections:true},
  medium:{lighting:"balanced",rt:"off",sharpness:"soft",shadows:"contact",aa:"fxaa",volumetric:"low",ao:true,reflections:true},
  high:{lighting:"balanced",rt:"off",sharpness:"soft",shadows:"projected",aa:"fxaa",volumetric:"low",ao:true,reflections:true},
  ultra:{lighting:"cinematic",rt:"off",sharpness:"soft",shadows:"projected",aa:"fxaa",volumetric:"high",ao:true,reflections:true}
};
const FSR1_PRESETS={
  off:{name:"Off",scale:1},
  quality:{name:"Quality",scale:1/1.5},
  balanced:{name:"Balanced",scale:1/1.7},
  performance:{name:"Performance",scale:1/2}
};
const AA_MODES={
  off:{name:"Off"},fxaa:{name:"FXAA-style",edge:1},
  ssaa2:{name:"SSAA 2×",scale:Math.SQRT2,resolve:2},
  ssaa4:{name:"SSAA 4×",scale:2,resolve:4},
  fsaa:{name:"FSAA 4× · rotated supersampling",scale:2,resolve:5},
  msaa2:{name:"MSAA 2×",samples:2},
  msaa4:{name:"MSAA 4×",samples:4},
  msaa8:{name:"MSAA up to 8×",samples:8},
  csaa:{name:"CSAA-style · coverage approximation",samples:4,edge:2},
  eqaa:{name:"EQAA-style · edge quality approximation",samples:4,edge:3}
};
const OPTICS={
  reflex:{name:"Reflex",fov:1.04},
  combat:{name:"Combat optic",fov:.69},
  precision:{name:"Precision scope",fov:.46}
};
const THROWABLES=[
  {name:"Molotov", color:[.94,.37,.10], radius:2.05, damage:115, ticks:6},
  {name:"Frag Grenade", color:[.48,.56,.30], radius:2.65, damage:610, ticks:1},
  {name:"Arc Grenade", color:[.28,.79,.98], radius:3.2, damage:195, ticks:3}
];
const MELEE_DURATION=.34;
const MELEE_CONTACT=.12;
const SLOTS={primary:0,sidearm:1,knife:2};
function weaponSlot(id){
  const shape=WEAPONS[id].shape;
  return shape==="blade"?SLOTS.knife:shape==="pistol"?SLOTS.sidearm:SLOTS.primary;
}
function weaponOptic(gun){
  const shape=WEAPONS[gun.id].shape;
  if(shape==="blade")return "";
  if(shape==="marksman")return "precision";
  if(["rifle","carbine","heavy"].includes(shape))return "combat";
  return "reflex";
}
function activeOptic(state){
  const player=state.player;
  return state.aim&&player.reload<=state.time&&!(player.slashEnd>state.time)?weaponOptic(player.loadout[player.slot]):"";
}
function worldFov(state){
  const optic=activeOptic(state);
  return optic?OPTICS[optic].fov:1.26;
}
const OPERATOR = {coat:[.29,.33,.25], glove:[.13,.15,.13], trim:[.61,.30,.15]};
const MAPS = [
  {
    id:"terminal", name:"Keno der Taten", category:"Pump station", terrain:"4 sectors · Flood channels",
    detail:"Follow the pipes across a tall spillway hall, past falling water and into the grated filter galleries. Open the Flood Bypass for a new route.",
    annex:{room:[6,20,16,25],doors:[[7,19],[15,19]],terrain:"grate",zones:[[8,22,13,24,"shallows"]],cuts:[],box:[12.45,24.9],gum:[7.25,4.05],cover:[[8.0,21.7],[14.25,23.85]]},
    stone:[.43,.38,.33], floor:[.34,.31,.28], fog:[.095,.075,.068], light:[1,.74,.54], style:"pump", stripe:[.56,.31,.15],
    equipment:[[2.7,5.8,.48],[2.7,7.0,.48]],
    start:[5.5,5.1,0], boxStart:[5.68,7.60], recovery:[4.07,4.42], traps:[[10.8,6.75],[13.45,12.84]],
    rooms:[[2,3,8,10],[10,3,19,10],[3,12,17,18]],
    voids:[[4,8,6,9]],
    zones:[[10,3,19,10,"grate"],[3,12,17,18,"concrete"],[6,14,15,17,"shallows"]],
    horizon:[[.27,.39,.41],[.09,.20,.24]],
    links:[[9,6,0,850],[7,11,1,950],[14,11,1,1000]],
    windows:[[6,11,6,10],[1,6,2,6],[7,2,7,3],[20,5,19,5],[14,2,14,3],[19,11,19,10],[2,15,3,15],[11,19,11,18],[18,15,17,15]],
    stations:[[11.4,4.0,"box"],[13.3,16.6,"box"],[6.4,13.2,"box"],[18.05,8.35,"power"],[15.4,8.4,"perk","guard"],[4.15,14.0,"perk","boots"],[11.5,17.4,"perk","hands"],[16.0,16.0,"upgrade"]],
    pillars:[[3.6,4.5],[12.65,5.6],[16.6,6.4],[5.1,16.6],[11.5,14.5]],
    crates:[[3.25,8.8],[11.2,8.6],[17.2,3.6],[7.4,15.3],[14.6,15.6]],
    lamps:[[5.4,4.5],[7.9,9.6],[11.0,6.3],[15.2,4.2],[18.3,8.7],[5.5,13.1],[9.5,16.0],[15.5,14.8]]
  },
  {
    id:"vault", name:"Askension", category:"Foundry", terrain:"5 sectors · Furnace and casting lanes",
    detail:"Start on the casting floor beneath the hoist. Circle the glowing slag trench and unlock the side workshops. Open the Slag Yard for a new route.",
    annex:{room:[8,21,15,25],doors:[[9,20],[13,20]],terrain:"concrete",zones:[[11,22,11,24,"grate"]],cuts:[],box:[14.1,24.5],gum:[13.7,11.3],cover:[[10.25,23.6],[13.25,22.8]]},
    stone:[.45,.34,.30], floor:[.31,.25,.25], fog:[.11,.065,.058], light:[1,.62,.40], style:"foundry", stripe:[.53,.23,.16],
    start:[10.45,12.7,.08], boxStart:[8.55,14.0], recovery:[8.5,11.35], traps:[[10.45,10.72],[16.05,6.7]],
    rooms:[[8,2,13,8],[3,4,6,12],[15,4,19,12],[7,10,14,19]],
    zones:[[8,2,13,8,"deck"],[7,10,14,19,"concrete"],[12,14,14,17,"grate"]],
    voids:[[10,16,11,17]],
    links:[[7,6,0,700],[14,6,0,950],[11,9,1,1000],[6,14,0,1000],[15,14,0,1000]],
    cuts:[[5,12,5,14],[5,14,6,14],[16,12,16,14],[15,14,16,14]],
    windows:[[9,1,9,2],[13,9,13,8],[2,8,3,8],[4,13,4,12],[20,8,19,8],[18,13,18,12],[11,20,11,19],[7,20,7,19],[15,18,14,18]],
    stations:[[4.4,5.35,"box"],[16.3,8.7,"box"],[10.45,6.7,"box"],[18.2,5.6,"power"],[4.6,10.4,"perk","guard"],[16.5,10.6,"perk","hands"],[12.2,13.8,"perk","boots"],[12.2,17.8,"upgrade"]],
    pillars:[[9.2,6.9],[12.25,7.4],[5.3,8.5],[17.1,7.6],[9.3,11.2],[12.9,15.5],[8.6,16.65]],
    crates:[[12.6,3.3],[4.7,7.1],[17.2,5.4],[18.0,11.4],[8.25,11.8],[11.0,18.4]],
    lamps:[[10.6,4.4],[10.6,7.4],[4.1,6.0],[5.3,11.3],[16.5,6.0],[18.2,10.0],[10.4,12.0],[9.0,17.7],[13.3,17.0]]
  },
  {
    id:"relay", name:"Kal of the Dedd", category:"Coastal transmitter", terrain:"4 sectors · Cliffside terrace",
    detail:"Deploy on the exposed coastal terrace, with the ocean below and a cyan-lit observation deck above. Open the Signal Pier for a new route.",
    annex:{room:[11,21,20,26],doors:[[12,20],[19,20]],terrain:"coastwalk",zones:[[14,22,17,25,"deck"]],cuts:[],box:[15.6,25.35],gum:[7.3,11.43],cover:[[13.35,23.7],[17.8,22.85]]},
    stone:[.35,.42,.43], floor:[.27,.32,.34], fog:[.055,.088,.092], light:[.59,.86,1], style:"relay", stripe:[.25,.52,.51],
    start:[5.9,12.0,Math.PI*.46], boxStart:[8.4,12.45], recovery:[4.35,12.0], traps:[[5.6,11.78],[15.65,15.83]],
    rooms:[[2,3,9,9],[3,11,17,13],[11,15,20,19]],
    zones:[[2,3,9,9,"deck"],[3,11,17,13,"coastwalk"],[11,15,20,19,"deck"]],
    horizon:[[.35,.50,.54],[.11,.24,.30]],
    links:[[5,10,1,750],[15,14,1,1150],[10,7,0,1200],[12,10,1,900]],
    cuts:[[11,7,12,9]],
    windows:[[5,2,5,3],[1,7,2,7],[9,10,9,9],[2,12,3,12],[9,14,9,13],[18,12,17,12],[13,20,13,19],[21,18,20,18],[18,14,18,15]],
    stations:[[5.65,7.9,"box"],[13.4,16.5,"box"],[11.65,8.25,"box"],[17.2,17.9,"power"],[12.05,12.3,"perk","hands"],[12.05,18.15,"perk","guard"],[19.45,15.95,"perk","boots"],[19.5,18.65,"upgrade"]],
    pillars:[[3.4,4.1],[8.0,6.8],[4.7,8.5],[13.55,12.45],[13.0,16.0],[16.7,16.25]],
    crates:[[3.3,8.2],[8.0,8.15],[5.75,12.9],[11.3,11.55],[15.7,18.6],[18.8,15.65]],
    lamps:[[5.7,4.7],[5.5,7.5],[6.1,12.1],[11.95,9.0],[11.6,12.0],[16.25,12.0],[13.25,17.0],[18.35,17.25]]
  },
  {
    id:"drydock", name:"Mob of the Dedd", category:"Ship repair dock", terrain:"5 sectors · Ship cradle and repair bays",
    detail:"Fight beside an unfinished ship hull under the gantry crane, then cross the grated repair bay to reach the pumps. Open the Breakers Yard for a new route.",
    annex:{room:[13,21,21,26],doors:[[14,18],[20,20]],terrain:"deck",zones:[[18,22,21,25,"grate"]],cuts:[[14,19,14,20]],box:[18.4,24.9],gum:[13.8,9.65],cover:[[14.3,22.85],[19.7,23.6]]},
    stone:[.47,.48,.40], floor:[.36,.37,.31], fog:[.080,.096,.078], light:[.78,1,.84], style:"dock", stripe:[.65,.47,.16],
    start:[11.6,8.45,Math.PI*.72], boxStart:[14.55,7.6], recovery:[10.1,9.2], traps:[[9.75,7.87],[18.6,14.1]],
    rooms:[[2,4,7,10],[9,3,19,10],[3,12,16,17],[18,12,21,19]],
    zones:[[2,4,7,10,"deck"],[9,3,19,10,"deck"],[3,12,16,17,"grate"],[18,12,21,19,"deck"]],
    voids:[[10,3,18,4]],
    horizon:[[.39,.49,.52],[.15,.24,.30]],
    links:[[8,7,0,800],[5,11,1,950],[15,11,1,950],[17,15,0,1100],[19,11,1,1100]],
    windows:[[2,3,2,4],[1,8,2,8],[7,11,7,10],[16,11,16,10],[20,7,19,7],[10,11,10,10],[2,15,3,15],[10,18,10,17],[22,15,21,15],[19,20,19,19]],
    stations:[[5.4,8.55,"box"],[12.5,16.15,"box"],[19.2,13.25,"box"],[20.3,17.15,"power"],[18.8,6.25,"perk","hands"],[4.1,15.75,"perk","guard"],[18.7,18.2,"perk","boots"],[20.5,18.75,"upgrade"]],
    pillars:[[3.65,6.2],[6.9,8.55],[12.4,6.4],[7.8,13.85],[13.1,15.45],[19.8,16.15]],
    crates:[[3.25,9.9],[9.6,8.4],[14.55,5.8],[17.6,8.85],[6.25,16.3],[18.5,15.5]],
    lamps:[[5.4,5.2],[5.5,8.65],[10.4,6.7],[14.7,6.75],[18.05,8.2],[6.5,13.85],[12.4,15.45],[19.5,13.7],[20.4,18.2]]
  },
  {
    id:"sable", name:"Tranzet", category:"Rail station", terrain:"5 sectors · Long platforms",
    detail:"Fight across a shuttered platform and a narrow crossover between service rooms. Open the Freight Platform for a new route.",
    annex:{room:[12,21,20,25],doors:[[14,20],[19,20]],terrain:"pavers",zones:[[15,21,16,25,"grate"]],cuts:[],box:[17.5,24.45],gum:[9.3,7.15],cover:[[13.7,23.4],[18.7,22.2]]},
    stone:[.47,.44,.40], floor:[.37,.34,.34], fog:[.095,.078,.087], light:[1,.78,.62], style:"rail", stripe:[.55,.36,.25],
    start:[10.5,4.85,0], boxStart:[10.55,6.95], recovery:[11.86,3.5], traps:[[10.60,9.60],[14.07,13.65]],
    rooms:[[8,3,13,7],[4,9,17,11],[2,13,8,18],[12,13,20,19]],
    cuts:[[9,15,11,15]],
    zones:[[8,3,13,7,"checker"],[4,9,17,11,"pavers"],[12,13,20,19,"pavers"]],
    horizon:[[.35,.39,.40],[.21,.22,.29]],
    links:[[10,8,1,750],[6,12,1,850],[14,12,1,1000],[10,15,0,1050]],
    windows:[[7,5,8,5],[12,2,12,3],[13,8,13,7],[3,10,4,10],[18,10,17,10],[9,12,9,11],[1,15,2,15],[5,19,5,18],[21,15,20,15],[18,20,18,19]],
    stations:[[15.6,10.5,"box"],[4.55,17.2,"box"],[13.7,17.75,"box"],[19.35,17.4,"power"],[7.0,16.75,"perk","boots"],[12.65,13.9,"perk","guard"],[7.75,9.45,"perk","hands"],[18.5,18.35,"upgrade"]],
    pillars:[[9.15,5.7],[12.45,6.1],[6.6,10.6],[13.15,9.45],[4.8,15.45],[7.3,16.1],[15.5,15.0],[17.45,16.75]],
    crates:[[8.6,4.3],[12.7,7.4],[4.6,9.4],[16.2,11.3],[3.15,17.3],[17.8,13.75]],
    lamps:[[10.55,4.1],[10.6,6.8],[5.8,10.55],[10.4,10.5],[15.7,10.55],[4.9,14.9],[6.1,17.6],[14.3,14.4],[18.3,17.1]]
  },
  {
    id:"coldwater", name:"Fyve", category:"Refrigeration lab", terrain:"5 sectors · Perimeter loop",
    detail:"A cold storage complex with two routes into the experiment wing. Open the Cooling Hall for a new route.",
    annex:{room:[8,20,17,24],doors:[[10,19],[15,19]],terrain:"checker",zones:[[10,21,15,22,"ceramic"]],cuts:[],box:[13.4,23.65],gum:[19,4.4],cover:[[9.55,22.6],[15.95,22.55]]},
    stone:[.40,.49,.50], floor:[.38,.43,.44], fog:[.071,.102,.119], light:[.65,.87,1], style:"lab", stripe:[.28,.48,.60],
    start:[16.5,5.15,0], boxStart:[16.64,7.38], recovery:[15.38,4.1], traps:[[16.64,11.78],[7.65,11.85]],
    rooms:[[14,3,20,9],[3,3,12,9],[4,11,11,18],[13,11,20,18]],
    zones:[[14,3,20,9,"checker"],[3,3,12,9,"ceramic"],[4,11,11,18,"deck"],[13,11,20,18,"deck"]],
    links:[[13,6,0,850],[16,10,1,900],[12,15,0,1100],[7,10,1,850]],
    windows:[[18,2,18,3],[21,7,20,7],[14,10,14,9],[2,6,3,6],[10,2,10,3],[6,10,6,9],[3,15,4,15],[9,19,9,18],[21,15,20,15],[17,19,17,18]],
    stations:[[10.4,4.55,"box"],[7.65,16.65,"box"],[16.3,17.15,"box"],[19.4,16.5,"power"],[4.7,7.9,"perk","hands"],[5.65,13.5,"perk","boots"],[15.4,16.8,"perk","guard"],[18.95,17.9,"upgrade"]],
    pillars:[[15.4,6.6],[18.85,7.4],[5.45,5.7],[10.4,6.8],[6.8,15.3],[10.45,16.5],[16.4,13.25],[19.2,14.75]],
    crates:[[15.0,4.1],[20.25,8.85],[4.45,5.25],[11.15,8.3],[4.75,16.2],[14.1,12.65]],
    lamps:[[16.4,4.65],[16.55,8.0],[4.9,5.1],[9.5,5.85],[6.6,8.4],[6.6,12.35],[8.5,16.9],[15.75,12.65],[18.35,16.25]]
  },
  {
    id:"meridian", name:"Muun", category:"Lunar observatory", terrain:"6 sectors · Open lunar traverse",
    detail:"Cross exposed lunar dust and basalt before taking shelter in the sealed pressure hub and metal-floored rover bay. Open the Rover Range for a new route.",
    annex:{room:[9,22,18,27],doors:[[10,21],[17,21]],terrain:"lunarDust",zones:[[10,24,13,26,"deck"]],cuts:[],box:[15.9,26.5],gum:[6.7,3.4],cover:[[12.45,23.95],[15.25,25.35]]},
    stone:[.55,.61,.68], floor:[.32,.36,.44], fog:[.048,.059,.10], light:[.74,.84,1], style:"lunar", stripe:[.82,.48,.21],
    start:[4.4,4.5,0], boxStart:[4.55,6.9], recovery:[2.85,3.05], traps:[[10.4,11.5],[16.5,12.85]],
    rooms:[[2,2,7,8],[9,9,13,13],[11,2,20,7],[15,9,20,14],[8,16,18,20]],
    cuts:[[6,9,7,10],[11,14,11,14],[1,4,1,6],[2,9,4,10]],
    zones:[[1,2,7,10,"lunarDust"],[6,8,7,10,"grate"],[9,9,13,13,"deck"],[11,2,20,7,"deck"],[15,9,20,14,"grate"],[8,16,18,20,"deck"]],
    horizon:[[.009,.012,.025],[.018,.021,.041]],
    links:[[8,10,0,750],[12,8,1,950],[14,11,0,950],[11,15,1,1100],[18,15,1,1150]],
    windows:[[3,1,3,2],[1,7,2,7],[5,9,5,8],[16,1,16,2],[21,5,20,5],[8,12,9,12],[21,12,20,12],[15,15,15,14],[7,18,8,18],[14,21,14,20]],
    stations:[[12.6,3.35,"box"],[16.35,13.15,"box"],[9.1,19.5,"box"],[19.25,10.1,"power"],[11.75,12.8,"perk","hands"],[17.6,4.35,"perk","guard"],[12.05,18.05,"perk","boots"],[17.25,19.2,"upgrade"]],
    pillars:[[3.55,7.4],[6.45,5.25],[13.16,12.66],[16.4,5.6],[18.4,12.8],[10.2,18.04],[15.24,18.4]],
    crates:[[7.3,7.2],[9.45,12.76],[19.65,2.56],[15.52,10.6],[18.4,20.3]],
    lamps:[[4.5,3.7],[4.5,6.6],[7.4,9.55],[11.4,10.4],[12.7,5.4],[17.8,5.6],[17.6,11.0],[19.1,13.5],[11.05,17.2],[15.9,19.1]],
    landmarks:[[12.9,20.82,Math.PI,"observatory"],[18.1,2.14,0,"porthole"],[13.77,10.05,-Math.PI/2,"bulk"],[20.78,11.5,-Math.PI/2,"panel"]]
  },
  {
    id:"breakwater", name:"Nakht der Untoden", category:"Listening bunker", terrain:"4 sectors · Bunker and motor pool",
    detail:"Hold the low radio bunker, then take either route around a collapsed service pit in the exposed motor pool. Open the Supply Compound for a new route.",
    annex:{room:[5,21,12,26],doors:[[6,20],[11,20]],terrain:"gravel",zones:[[7,22,8,25,"concrete"]],cuts:[],box:[9.9,25.25],gum:[9.6,4],cover:[[6.6,23.75],[10.4,22.8]]},
    stone:[.40,.39,.34], floor:[.27,.25,.21], fog:[.074,.068,.053], light:[1,.79,.49], style:"redoubt", stripe:[.47,.41,.24],
    start:[7.4,5.3,0], boxStart:[9.2,7.6], recovery:[4.5,4.0], traps:[[14.15,6.6],[8.3,14.1]],
    rooms:[[3,3,11,8],[13,4,19,11],[4,10,11,19]],
    cuts:[[16,13,16,15],[13,15,16,15]],
    voids:[[6,14,7,16]],
    zones:[[3,3,11,8,"concrete"],[4,10,11,12,"grate"],[4,13,11,19,"gravel"]],
    horizon:[[.31,.39,.47],[.10,.16,.23]],
    links:[[12,6,0,800],[7,9,1,850],[16,12,1,1050],[12,15,0,950]],
    windows:[[2,5,3,5],[6,2,6,3],[10,9,10,8],[17,3,17,4],[20,7,19,7],[14,12,14,11],[3,13,4,13],[12,17,11,17],[8,20,8,19]],
    stations:[[15.5,10.5,"box"],[5.4,17.6,"box"],[10.4,11.12,"box"],[18.45,9.9,"power"],[17.45,5.2,"perk","hands"],[5.25,12.25,"perk","guard"],[10.35,17.0,"perk","boots"],[9.8,18.85,"upgrade"]],
    pillars:[[5.45,6.25],[10.5,5.4],[14.6,9.55],[17.55,7.6],[6.5,13.0],[8.7,16.05]],
    crates:[[3.7,8.35],[11.28,7.72],[19.3,5.5],[4.85,19.12],[9.55,11.35]],
    lamps:[[6.4,4.5],[9.7,6.3],[14.3,5.9],[17.75,8.7],[7.5,11.65],[6.4,16],[9.8,18.02],[15.9,15.47]],
    landmarks:[[8.2,8.83,Math.PI,"receiver"],[11.75,5.02,-Math.PI/2,"bulk"],[19.76,8.6,-Math.PI/2,"pump"],[6.5,19.75,Math.PI,"panel"]]
  },
  {
    id:"nightward", name:"Verrükt", category:"Abandoned hospital", terrain:"5 sectors · Ward and open cloister",
    detail:"Cross the checkerboard lobby and tiled laundry, then defend an open cloister wrapped around a sunken planted court. Open the Garden Court for a new route.",
    annex:{room:[6,21,13,26],doors:[[7,20],[12,20]],terrain:"pavers",zones:[[8,23,11,24,"gravel"]],cuts:[],box:[9.5,25.45],gum:[6.4,4.3],cover:[[8.4,22.4],[11.4,24.65]]},
    stone:[.45,.57,.51], floor:[.29,.39,.37], fog:[.065,.10,.088], light:[.76,1,.86], style:"ward", stripe:[.33,.58,.52],
    start:[4.7,5.5,0], boxStart:[4.6,8.0], recovery:[3.1,4.0], traps:[[10.5,5.05],[16.55,16.1]],
    rooms:[[2,3,7,10],[9,3,19,7],[15,9,20,18],[4,12,13,19]],
    cuts:[[11,9,11,11]],
    voids:[[17,13,18,14]],
    zones:[[2,3,7,10,"checker"],[9,3,19,7,"ceramic"],[15,9,20,18,"ceramic"],[16,12,19,16,"pavers"],[4,12,13,19,"ceramic"]],
    horizon:[[.25,.35,.40],[.075,.13,.19]],
    links:[[8,5,0,750],[17,8,1,950],[14,15,0,1050],[6,11,1,850],[11,8,1,1000]],
    windows:[[1,7,2,7],[5,2,5,3],[3,11,3,10],[14,2,14,3],[20,5,19,5],[15,8,15,9],[21,14,20,14],[18,19,18,18],[3,16,4,16],[10,20,10,19]],
    stations:[[14.5,6.48,"box"],[19.1,12.2,"box"],[8.55,18.2,"box"],[19.3,17.5,"power"],[12.5,4.6,"perk","guard"],[18.9,10.45,"perk","hands"],[6.35,16.65,"perk","boots"],[12.7,18.2,"upgrade"]],
    pillars:[[6.33,7.28],[10.35,6.57],[16.18,5.7],[16.3,12.7],[18.45,16.35],[8.9,14.58],[10.45,17.1]],
    crates:[[2.55,9.52],[7.3,4.1],[17.6,3.55],[20.24,11.78],[5.15,18.77]],
    lamps:[[4.8,4.45],[4.5,8.8],[11.5,5.6],[16.5,5.25],[17.7,10.45],[17.2,15.15],[6.1,14.1],[10.2,18.25]],
    landmarks:[[5.1,10.82,Math.PI,"linen"],[18.35,7.8,Math.PI,"linen"],[20.82,15.78,-Math.PI/2,"linen"],[5.63,19.81,Math.PI,"tanks"]]
  },
  {
    id:"mirewatch", name:"Shi no Noma", category:"Swamp outpost", terrain:"5 sectors · Boardwalks and a shallow ford",
    detail:"Move between stilt huts on narrow timber bridges or wade through a flooded yard. Water slows both you and the horde. Open the Flooded Trestle for a new route.",
    annex:{room:[8,21,17,26],doors:[[9,20],[16,19]],terrain:"shallows",zones:[[8,21,9,26,"boardwalk"],[10,26,17,26,"boardwalk"],[16,20,17,25,"boardwalk"]],cuts:[[16,20,16,20]],box:[16.45,25.5],gum:[7.7,3.55],cover:[[11.9,23],[14.3,24.7]]},
    stone:[.38,.39,.24], floor:[.33,.26,.18], fog:[.085,.115,.073], light:[.85,1,.59], style:"marsh", stripe:[.60,.47,.23],
    start:[5.25,4.6,0], boxStart:[6.85,6.48], recovery:[3.4,3.8], traps:[[10.55,4.5],[16.49,9.67]],
    rooms:[[2,3,8,7],[12,2,19,6],[14,12,20,18],[3,13,10,19]],
    cuts:[[9,4,9,4],[11,4,11,4],[16,7,16,8],[16,10,16,11],[6,8,6,9],[6,11,6,12],[11,16,11,16],[13,16,13,16]],
    zones:[[2,3,8,7,"wood"],[2,5,8,7,"boardwalk"],[9,4,11,4,"boardwalk"],[12,2,19,6,"wood"],[16,7,16,11,"boardwalk"],[14,12,20,18,"wood"],[6,8,6,12,"boardwalk"],[3,13,10,19,"wood"],[4,14,9,17,"shallows"],[11,16,13,16,"boardwalk"]],
    horizon:[[.33,.43,.35],[.12,.22,.19]],
    links:[[10,4,0,750],[16,9,1,1100],[6,10,1,850],[12,16,0,1050]],
    windows:[[1,5,2,5],[5,2,5,3],[8,8,8,7],[14,1,14,2],[20,4,19,4],[13,7,13,6],[21,13,20,13],[18,19,18,18],[2,16,3,16],[7,20,7,19]],
    stations:[[14.45,4.9,"box"],[17.2,17.0,"box"],[4.5,18.5,"box"],[19.48,13.6,"power"],[17.85,3.5,"perk","hands"],[15.25,17.65,"perk","guard"],[4.2,14.55,"perk","boots"],[9.65,18.5,"upgrade"]],
    pillars:[[7.3,4.42],[4.85,6.9],[13.12,3.55],[17.05,5.5],[15.2,13.38],[18.57,15.2],[5.43,16.15],[8.6,17.1]],
    crates:[[2.6,7.3],[12.45,5.8],[19.42,6.3],[20.32,17.65],[3.7,19.33]],
    lamps:[[4.7,4.45],[7.5,6.45],[13.25,4.65],[18.2,4.15],[15.4,14.45],[19.3,16.8],[6.5,13.8],[8.55,18.15]],
    landmarks:[[2.22,5.97,Math.PI/2,"pump"],[13.9,2.2,0,"sluice"],[20.75,14.25,-Math.PI/2,"sluice"],[5.42,19.8,Math.PI,"sluice"]]
  },
  {
    id:"ironworks", name:"Der Raise", category:"Induction factory", terrain:"6 sectors · Catwalk and loading yard",
    detail:"Walk real steel grates over a coolant trench, circle the furnace on concrete, then head into the open gravel loading yard. Open the Scrap Loop for a new route.",
    annex:{room:[10,23,19,27],doors:[[11,22],[17,22]],terrain:"gravel",zones:[[12,24,14,26,"deck"]],cuts:[],box:[16.5,26.35],gum:[16.9,10.1],cover:[[11.65,25.55],[17.7,24.45]]},
    stone:[.52,.43,.33], floor:[.31,.29,.25], fog:[.12,.079,.047], light:[1,.70,.35], style:"works", stripe:[.84,.53,.12],
    start:[13.2,10.2,0], boxStart:[12.95,12.0], recovery:[10.8,10.1], traps:[[8.7,10.5],[16.14,13.2]],
    rooms:[[2,4,6,11],[8,2,17,7],[8,9,20,16],[3,13,6,20],[9,18,19,21]],
    cuts:[[8,19,8,19]],
    voids:[[12,13,14,14]],
    zones:[[2,4,6,11,"concrete"],[8,2,17,7,"deck"],[11,10,15,15,"grate"],[3,13,6,20,"concrete"],[9,18,19,21,"gravel"]],
    horizon:[[.31,.28,.23],[.12,.11,.12]],
    links:[[7,6,0,800],[7,10,0,950],[12,8,1,900],[5,12,1,750],[7,15,0,950],[15,17,1,1100],[7,19,0,1000]],
    windows:[[1,7,2,7],[4,3,4,4],[3,12,3,11],[9,1,9,2],[18,5,17,5],[16,8,16,9],[21,12,20,12],[12,17,12,16],[2,16,3,16],[6,21,6,20],[13,22,13,21],[20,19,19,19]],
    stations:[[11.4,3.6,"box"],[17.65,11.95,"box"],[4.6,18.65,"box"],[18.8,14.7,"power"],[11.85,13.15,"perk","guard"],[15.7,4.85,"perk","hands"],[9.95,19.0,"perk","boots"],[18.56,20.4,"upgrade"]],
    pillars:[[3.36,6.2],[5.8,9.5],[10.1,5.6],[15.0,6.68],[10.45,11.0],[15,11.66],[17.6,14.77],[13.25,19.85]],
    crates:[[2.6,10.72],[8.6,2.55],[17.27,3.42],[19.65,9.55],[3.6,16.48],[10.4,20.95]],
    lamps:[[4.6,5.4],[4.35,8.5],[10.5,3.7],[14.85,5.2],[9.55,10.8],[13.65,12.8],[18.12,13.8],[5.26,15.0],[12.5,19.6],[17.82,20.15]],
    landmarks:[[11.2,2.2,0,"press"],[20.77,14.2,-Math.PI/2,"press"],[14.6,16.76,Math.PI,"furnace"],[4.48,20.8,Math.PI,"pump"]]
  }
];

// --- Spacious arenas -------------------------------------------------------
// A 33-tile grid with rooms pushed out to the corners and long approaches
// between them. Un-carved grid costs nothing to render, so the extra travel
// distance adds no geometry; the chunked renderer only draws what is in view.
function spreadArena(cfg){
  const size=33,E=size-3;
  const rooms=[
    [12,12,20,20],       // centre hall
    [2,2,10,10],         // north-west
    [22,2,30,10],        // north-east
    [2,22,10,30],        // south-west
    [22,22,30,30]        // south-east
  ];
  const cuts=[
    [10,10,12,10],[12,10,12,12],   // north-west approach
    [20,10,22,10],[20,10,20,12],   // north-east approach
    [10,20,12,20],[10,20,10,22],   // south-west approach
    [20,20,22,20],[22,20,22,22]    // south-east approach
  ];
  const windows=[
    [1,4,2,4],[1,7,2,7],[4,1,4,2],[7,1,7,2],
    [25,1,25,2],[28,1,28,2],[31,4,30,4],[31,7,30,7],
    [1,25,2,25],[1,28,2,28],[4,31,4,30],[7,31,7,30],
    [25,31,25,30],[28,31,28,30],[31,25,30,25],[31,28,30,28]
  ];
  return {
    id:cfg.id,name:cfg.name,category:cfg.category,terrain:cfg.terrain,detail:cfg.detail,
    size,
    stone:cfg.stone,floor:cfg.floor,fog:cfg.fog,light:cfg.light,style:cfg.style,stripe:cfg.stripe,
    horizon:cfg.horizon,
    equipment:cfg.equipment||[],landmarks:cfg.landmarks||[],
    rooms,
    cuts,
    zones:[
      [12,12,20,20,cfg.zones[0]],
      [2,2,10,10,cfg.zones[1]],
      [22,2,30,10,cfg.zones[2]],
      [2,22,10,30,cfg.zones[3]],
      [22,22,30,30,cfg.zones[4]]
    ],
    voids:[],
    links:[[11,10,0,900],[10,21,1,900]],
    windows,
    stations:[
      [16.5,16.5,"box"],[4.5,4.5,"box"],[27.5,27.5,"box"],
      [27.5,4.5,"power"],[28.5,8.5,"upgrade"],
      [8.5,8.5,"perk","guard"],[3.5,27.5,"perk","boots"],[28.5,28.5,"perk","hands"]
    ],
    start:[16.5,17.0,0],
    boxStart:[16.5,18.6],
    recovery:[16.5,13.6],
    traps:[[14.5,14.5],[18.5,18.5]],
    pillars:[[13.4,13.4],[19.1,13.4],[13.4,19.1],[19.1,19.1]],
    crates:[[6.2,6.2],[27.2,6.2],[6.2,27.2],[27.2,27.2]].concat(cfg.cover||[]),
    lamps:[[16.5,16.5],[6.5,6.5],[27.5,6.5],[6.5,27.5],[27.5,27.5],[16.5,6.5],[16.5,27.5],[16.5,10.5],
      [5.5,4.5],[24.6,4.5],[5.5,24.6],[24.6,24.6],[16.5,14.2]]
  };
}

MAPS.push(
  spreadArena({
    id:"causeway",name:"Causeway Nine",category:"Freight dock",terrain:"5 sectors · Long spans",
    detail:"Four loading halls hang off a central concourse, far enough apart that crossing the floor is a decision. Two approaches are barred; the north-east and south-east spans always stay open.",
    style:"dock",stone:[.46,.46,.40],floor:[.34,.34,.30],fog:[.082,.094,.084],light:[.80,1,.86],stripe:[.62,.45,.18],
    horizon:[[.24,.32,.30],[.08,.14,.16]],
    zones:["deck","concrete","grate","checker","concrete"],
    cover:[[14.9,17.9],[18.1,17.9],[6.3,8.9],[24.6,6.6],[7.2,24.8],[24.6,25.0]],
    landmarks:[[9.2,10.74,Math.PI,"bulk"],[2.26,6.0,Math.PI/2,"pump"],[25.8,10.74,Math.PI,"panel"],[30.74,6.0,-Math.PI/2,"bulk"],[2.26,23.6,Math.PI/2,"panel"],[25.0,22.26,0,"pump"]]
  }),
  spreadArena({
    id:"kilnrow",name:"Kiln Row",category:"Brickworks",terrain:"5 sectors · Drying halls",
    detail:"A central drying floor ringed by four kiln rooms. The gaps between them are long empty runs where nothing blocks a line of fire — or a runner.",
    style:"works",stone:[.47,.35,.28],floor:[.33,.26,.23],fog:[.10,.068,.055],light:[1,.66,.44],stripe:[.55,.26,.14],
    horizon:[[.34,.24,.20],[.10,.09,.10]],
    zones:["concrete","grate","concrete","deck","concrete"],
    cover:[[14.9,17.9],[18.1,17.9],[6.3,8.9],[24.6,6.6],[7.2,24.8],[24.6,25.0]],
    landmarks:[[9.2,10.74,Math.PI,"press"],[2.26,6.0,Math.PI/2,"pump"],[25.8,10.74,Math.PI,"press"],[30.74,6.0,-Math.PI/2,"sluice"],[2.26,23.6,Math.PI/2,"sluice"],[25.0,22.26,0,"press"]]
  }),
  spreadArena({
    id:"beaconreach",name:"Beacon Reach",category:"Relay station",terrain:"5 sectors · Open spans",
    detail:"Four relay wings around a signal core, joined by narrow spans. Sound carries across the open floor, so a horde in one wing is heard in the next.",
    style:"relay",stone:[.40,.44,.44],floor:[.32,.35,.36],fog:[.070,.086,.092],light:[.74,.92,1],stripe:[.30,.52,.56],
    horizon:[[.20,.28,.34],[.07,.12,.16]],
    zones:["checker","deck","concrete","grate","deck"],
    cover:[[14.9,17.9],[18.1,17.9],[6.3,8.9],[24.6,6.6],[7.2,24.8],[24.6,25.0]],
    landmarks:[[9.2,10.74,Math.PI,"receiver"],[2.26,6.0,Math.PI/2,"bulk"],[25.8,10.74,Math.PI,"receiver"],[30.74,6.0,-Math.PI/2,"panel"],[2.26,23.6,Math.PI/2,"bulk"],[25.0,22.26,0,"receiver"]]
  }),
  spreadArena({
    id:"saltlab",name:"Salt Lab",category:"Research annex",terrain:"5 sectors · Test halls",
    detail:"Tiled test halls at the corners of a long central gallery. Clean sightlines, hard floors, and very little cover between the wings.",
    style:"lab",stone:[.52,.54,.50],floor:[.46,.49,.47],fog:[.10,.105,.10],light:[.92,1,.94],stripe:[.36,.46,.40],
    horizon:[[.30,.34,.33],[.10,.13,.13]],
    zones:["ceramic","checker","concrete","deck","ceramic"],
    cover:[[14.9,17.9],[18.1,17.9],[6.3,8.9],[24.6,6.6],[7.2,24.8],[24.6,25.0]],
    landmarks:[[9.2,10.74,Math.PI,"tanks"],[2.26,6.0,Math.PI/2,"panel"],[25.8,10.74,Math.PI,"tanks"],[30.74,6.0,-Math.PI/2,"panel"],[2.26,23.6,Math.PI/2,"tanks"],[25.0,22.26,0,"tanks"]]
  })
);

const TERRAIN={
  standard:{},
  concrete:{},
  deck:{},
  checker:{},
  ceramic:{},
  grate:{},
  wood:{},
  lunarDust:{outdoor:true},
  gravel:{outdoor:true},
  pavers:{outdoor:true},
  boardwalk:{outdoor:true},
  coastwalk:{outdoor:true},
  shallows:{outdoor:true,speed:.64}
};

function terrainAt(map,x,z){
  const tx=Math.floor(x),tz=Math.floor(z);
  if(tx<0||tz<0||tx>=map.size||tz>=map.size)return "standard";
  return map.terrain[tz*map.size+tx]||"standard";
}

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const gap = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
// Extra perk kiosks: only added where the arena has free floor next to its
// existing station line, so no map gains an unreachable or overlapping prop.
function addPerkKiosk(spec,id){
  if(spec.stations.some(([, ,type,key])=>type==="perk"&&key===id))return;
  const perks=spec.stations.filter(([, ,type])=>type==="perk");
  if(!perks.length)return;
  const [ax,az]=perks[0];
  for(const [dx,dz] of [[1.15,0],[-1.15,0],[0,1.15],[0,-1.15],[1.6,1.6],[-1.6,1.6]]){
    const x=ax+dx,z=az+dz;
    const crowded=spec.stations.some(([sx,sz])=>Math.hypot(sx-x,sz-z)<1.05)||
      spec.crates.some(([cx,cz])=>Math.hypot(cx-x,cz-z)<.8)||
      spec.pillars.some(([px,pz])=>Math.hypot(px-x,pz-z)<.8);
    if(crowded)continue;
    const onDoor=spec.links.some(([dx2,dz2])=>Math.hypot(dx2+.5-x,dz2+.5-z)<1.3);
    const onWindow=spec.windows.some(([wx,wz,ix,iz])=>Math.hypot(ix+.5-x,iz+.5-z)<1.1);
    const onStart=Math.hypot(spec.start[0]-x,spec.start[1]-z)<1.4;
    if(onDoor||onWindow||onStart)continue;
    const inside=spec.rooms.some(([x0,z0,x1,z1])=>x>x0+.4&&x<x1+.6&&z>z0+.4&&z<z1+.6);
    if(!inside)continue;
    spec.stations.push([x,z,"perk",id]);
    return;
  }
}
for(const spec of MAPS){
  addPerkKiosk(spec,"stamina");
  addPerkKiosk(spec,"engineer");
  addPerkKiosk(spec,"deadeye");
  addPerkKiosk(spec,"grit");
  addPerkKiosk(spec,"aegis");
}


function buildMap(spec) {
  const a=spec.annex;
  if(a){
    const [x0,z0,x1,z1]=a.room;
    spec={
      ...spec,
      rooms:[...spec.rooms,a.room],
      cuts:[...(spec.cuts||[]),...a.cuts],
      zones:[...(spec.zones||[]),[...a.room,a.terrain],...a.zones],
      links:[...spec.links,...a.doors.map(([x,z])=>[x,z,1,900])],
      windows:[...spec.windows,[x0-1,z1-1,x0,z1-1],[x1+1,z0+1,x1,z0+1]],
      crates:[...spec.crates,...a.cover],
      lamps:[...spec.lamps,[x0+1.5,z0+1.5],[x1-.4,z1-.4]],
      stations:[...spec.stations,[...a.box,"box"],[...a.gum,"gum"]]
    };
  }
  const size = spec.size||(a?29:23);
  const cells = new Uint8Array(size*size);
  const carve = rect => {
    const [x0,z0,x1,z1] = rect;
    for(let z=z0;z<=z1;z++) for(let x=x0;x<=x1;x++) cells[z*size+x]=1;
  };
  spec.rooms.concat(spec.cuts||[]).forEach(carve);
  const terrain=Array(size*size);
  const voids=new Set();
  for(const [x0,z0,x1,z1] of spec.voids||[]){
    for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){
      const index=z*size+x;
      cells[index]=0;
      voids.add(index);
    }
  }
  for(const [x0,z0,x1,z1,kind] of spec.zones||[]){
    for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){
      if(cells[z*size+x])terrain[z*size+x]=kind;
    }
  }
  const doorsAt=[];
  const doors = spec.links.map(([x,z,axis,cost])=>{
    const index=z*size+x;
    cells[index]=2;
    for(const [x0,z0,x1,z1,kind] of spec.zones||[]){
      if(x>=x0&&x<=x1&&z>=z0&&z<=z1)terrain[index]=kind;
    }
    return doorsAt[z*size+x]={type:"door",x:x+.5,z:z+.5,axis,cost,open:false};
  });
  const windows = spec.windows.map(([x,z,inX,inZ])=>{
    // A barricade faces the interior tile and doubles as a spawn point.
    const dx=x-inX,dz=z-inZ;
    const axis=dx?0:1;
    return {type:"window",x:inX+.5+dx*.48,z:inZ+.5+dz*.48,innerX:inX+.5-dx*.19,innerZ:inZ+.5-dz*.19,cellX:inX,cellZ:inZ,wallX:x,wallZ:z,axis,boards:3};
  });
  const obstacles=spec.pillars.map(([x,z])=>({x,z,r:.29})).concat(spec.crates.map(([x,z])=>({x,z,r:.37})),(spec.equipment||[]).map(([x,z,r])=>({x,z,r})));
  const devices=[
    [...spec.boxStart,"box"],
    [...spec.recovery,"perk","recovery"],
    ...spec.stations.filter(([, ,type])=>type!=="wall"),
    ...spec.traps.map(([x,z])=>[x,z,"trap"])
  ];
  if(a)obstacles.push({x:a.gum[0],z:a.gum[1],r:.32});
  // A resupply locker sits beside the reforge bench.
  const bench=devices.find(([, ,type])=>type==="upgrade");
  if(bench){
    const [bx,bz]=bench;
    let spot=null;
    // A vendor needs a clear 0.6 tile square beside the bench. Search a full
    // ring of offsets: the single diagonal fallback missed 8 of 11 arenas.
    for(const [dx,dz] of [[.95,0],[-.95,0],[0,.95],[0,-.95],
      [.72,.72],[-.72,.72],[.72,-.72],[-.72,-.72],
      [1.35,0],[-1.35,0],[0,1.35],[0,-1.35]]){
      const x=bx+dx,z=bz+dz;
      const clash=[...obstacles,...devices.map(([sx,sz])=>({x:sx,z:sz,r:.4}))]
        .some(o=>(x-o.x)**2+(z-o.z)**2<(o.r+.46)**2);
      const open=(px,pz)=>cells[Math.floor(pz)*size+Math.floor(px)]===1||cells[Math.floor(pz)*size+Math.floor(px)]===2;
      if(!clash&&open(x-.3,z-.3)&&open(x+.3,z-.3)&&open(x-.3,z+.3)&&open(x+.3,z+.3)){spot=[x,z];break;}
    }
    if(spot){
      devices.push([spot[0],spot[1],"vendor"]);
      obstacles.push({x:spot[0],z:spot[1],r:.26});
    }
  }
  const boxes=[];
  const stations=devices.map(([x,z,type,id])=>{
    const station={x,z,type,id};
    if(type==="box"){
      station.slot=boxes.length;
      boxes.push(station);
    }
    if(type==="trap"){station.activeUntil=0;station.readyAt=0;}
    return station;
  });
  const racks=placeWallRacks(spec,size,cells,windows,obstacles,stations,voids);
  stations.push(...racks);
  // Three intel caches per arena on quiet floor tiles, seeded by the arena id so
  // every run finds them in the same place. Reaching one logs a short report.
  const intel=[],occupied=[...stations,...obstacles,...doors];
  let seed=7;
  for(const ch of spec.id)seed=(seed*131+ch.charCodeAt(0))>>>0;
  const rng=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  for(let tries=0;tries<600&&intel.length<3;tries++){
    const x=1+Math.floor(rng()*(size-2)),z=1+Math.floor(rng()*(size-2));
    if(cells[z*size+x]!==1)continue;
    const px=x+.5,pz=z+.5;
    if(occupied.some(o=>Math.hypot(o.x-px,o.z-pz)<1.35))continue;
    if(intel.some(o=>Math.hypot(o.x-px,o.z-pz)<5.5))continue;
    if(Math.hypot(spec.start[0]-px,spec.start[1]-pz)<2.4)continue;
    if(!(cells[(z-1)*size+x]===1||cells[(z+1)*size+x]===1||cells[z*size+x-1]===1||cells[z*size+x+1]===1))continue;
    intel.push({x:px,z:pz,index:intel.length});
  }
  return {spec,size,cells,terrain,voids,doors,doorsAt,windows,stations,boxes,traps:stations.filter(station=>station.type==="trap"),obstacles,intel,interactables:[...doors,...windows,...stations]};
}

function placeWallRacks(spec,size,cells,windows,obstacles,stations,voids) {
  const racks=[];
  const sectors=spec.rooms.slice().sort((a,b)=>{
    const startDistance=([x0,z0,x1,z1])=>Math.hypot(
      Math.max(x0-spec.start[0],spec.start[0]-x1-1,0),
      Math.max(z0-spec.start[1],spec.start[1]-z1-1,0)
    );
    return startDistance(a)-startDistance(b);
  });
  sectors.forEach(([x0,z0,x1,z1],sector)=>{
    const candidates=[];
    for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){
      if(cells[z*size+x]!==1)continue;
      for(const [dx,dz] of [[0,-1],[-1,0],[0,1],[1,0]]){
        const wallCell=(z+dz)*size+x+dx;
        if(cells[wallCell]||voids.has(wallCell))continue;
        if(windows.some(w=>w.cellX===x&&w.cellZ===z&&w.wallX===x+dx&&w.wallZ===z+dz))continue;
        const rack={x:x+.5+dx*.425,z:z+.5+dz*.425,type:"wall",angle:Math.atan2(-dx,-dz),sector};
        const approach={x:x+.5-dx*.25,z:z+.5-dz*.25};
        if(obstacles.some(o=>gap(o,approach)<o.r+.34)||stations.some(station=>gap(station,rack)<1.12))continue;
        candidates.push(rack);
      }
    }
    const target=Math.floor((sector+1)*WALL_STOCK.length/sectors.length);
    while(racks.length<target&&candidates.length){
      const score=position=>{
        if(stations.some(station=>station.type==="box"&&gap(position,station)<1.6))return -1;
        const spread=racks.length?Math.min(...racks.map(rack=>gap(position,rack))):0;
        const fromStart=Math.hypot(position.x-spec.start[0],position.z-spec.start[1]);
        return spread+(sector===0?-fromStart*.48:0);
      };
      candidates.sort((a,b)=>score(b)-score(a));
      const rack=candidates.shift();
      if(racks.some(existing=>gap(existing,rack)<1.25))continue;
      [rack.id,rack.cost]=WALL_STOCK[racks.length];
      racks.push(rack);
    }
  });
  return racks;
}

function playerEyeHeight(player){
  return 1.53+(player.height||0)-.58*(player.slideAmount||0);
}
