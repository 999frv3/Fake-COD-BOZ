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
  arc: {name:"Arc Lantern", type:"Prototype emitter", damage:425, mag:15, reserve:105, rate:.36, reload:1.95, spread:.014, splash:1.65, color:[.22,.47,.49], shape:"arc"}
};
const WALL_STOCK = [
  ["rivet",350],["spur",550],["marlin",650],["tern",780],["switch",850],["spark",950],["tide",1100],
  ["beacon",1250],["sledge",1350],["breach",1500],["north",1650],["sentinel",1900],["longshot",2200],["bulwark",2450]
];
const BOX_POOL = ["marlin","tern","breach","spur","switch","spark","tide","beacon","sledge","north","sentinel","longshot","bulwark","chain","chain","arc","cinder"];
const DROP_COLORS={ammo:[.43,.90,.55],double:[.97,.58,.24],impact:[.22,.81,.84],surge:[.92,.36,.33],repair:[.86,.76,.42]};
const TRAP_PRICE=1250;
const REVIVE_PRICE=500;
const BOX_PRICE=900;
const PERKS = {
  recovery:{name:"Last Breath", info:"Get back up once after a fatal hit", price:REVIVE_PRICE, color:[.29,.66,.63]},
  guard:{name:"Iron Lung", info:"Raise maximum health to 175", price:1800, color:[.7,.22,.21]},
  hands:{name:"Quickhands", info:"Reload 35% faster", price:1600, color:[.8,.57,.22]},
  boots:{name:"Fleet Step", info:"Move 15% faster", price:1400, color:[.24,.57,.48]}
};
const DIFFICULTIES = {
  relaxed:{name:"Relaxed", health:.80, hurt:.70, credits:750},
  standard:{name:"Standard", health:1, hurt:1, credits:500},
  hard:{name:"Hard", health:1.20, hurt:1.30, credits:500}
};
const GRAPHICS = {
  low:{name:"Low", scale:.50, width:640, pixelLimit:340000, details:0},
  medium:{name:"Medium", scale:.73, width:1000, pixelLimit:700000, details:1},
  high:{name:"High", scale:1, width:1560, pixelLimit:1450000, details:2},
  ultra:{name:"Ultra", scale:1.25, width:2300, pixelLimit:2550000, details:3}
};
const EFFECT_PRESETS={
  low:{lighting:"soft",rt:"off",sharpness:"off",shadows:"contact",aa:"off",volumetric:"off",ao:false,reflections:true},
  medium:{lighting:"balanced",rt:"off",sharpness:"soft",shadows:"contact",aa:"off",volumetric:"low",ao:true,reflections:true},
  high:{lighting:"balanced",rt:"off",sharpness:"soft",shadows:"projected",aa:"fxaa",volumetric:"low",ao:true,reflections:true},
  ultra:{lighting:"cinematic",rt:"off",sharpness:"soft",shadows:"projected",aa:"fxaa",volumetric:"high",ao:true,reflections:true}
};
const UPSCALE_PROFILES={quality:.77,balanced:.66,performance:.52,ultraPerformance:.40};
const UPSCALE_MODES={off:0,fsr1:1,fsr2:2,fsr3:3,xess:4,dlss:5};
const AA_MODES={
  off:{name:"Off"},fxaa:{name:"FXAA-style",edge:1},
  ssaa2:{name:"SSAA 2×",scale:Math.SQRT2,resolve:2},
  ssaa4:{name:"SSAA 4×",scale:2,resolve:4},
  fsaa:{name:"FSAA 4× · rotated supersampling",scale:2,resolve:5},
  msaa2:{name:"MSAA 2×",samples:2},
  msaa4:{name:"MSAA 4×",samples:4},
  msaa8:{name:"MSAA up to 8×",samples:8},
  csaa:{name:"CSAA-style · coverage approximation",samples:4,edge:2},
  eqaa:{name:"EQAA-style · edge quality approximation",samples:4,edge:3},
  taa:{name:"TAA · temporal anti-aliasing",temporal:true},
  taau:{name:"TAAU · temporal upscaling",temporal:true,upscale:true}
};
const OPTICS={
  reflex:{name:"Reflex",fov:1.04},
  combat:{name:"Combat optic",fov:.69},
  precision:{name:"Precision scope",fov:.46}
};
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
    id:"terminal", name:"Floodline Terminal", category:"Pump station", terrain:"3 sectors · Balanced sightlines",
    detail:"A rusting pump hall with two routes into the filter galleries.",
    stone:[.43,.38,.33], floor:[.34,.31,.28], fog:[.095,.075,.068], light:[1,.74,.54], style:"pump", stripe:[.56,.31,.15],
    start:[5.5,5.1,0], boxStart:[5.68,7.60], recovery:[4.07,4.42], traps:[[10.8,6.75],[13.45,12.84]],
    rooms:[[2,3,8,10],[10,3,19,10],[3,12,17,18]],
    links:[[9,6,0,850],[5,11,1,950],[14,11,1,1000]],
    windows:[[6,11,6,10],[1,6,2,6],[7,2,7,3],[20,5,19,5],[14,2,14,3],[19,11,19,10],[2,15,3,15],[11,19,11,18],[18,15,17,15]],
    stations:[[11.4,4.0,"box"],[13.3,16.6,"box"],[6.4,13.2,"box"],[18.05,8.35,"power"],[15.4,8.4,"perk","guard"],[4.15,14.0,"perk","boots"],[11.5,17.4,"perk","hands"],[16.0,16.0,"upgrade"]],
    pillars:[[3.6,4.5],[7.45,8.85],[12.65,5.6],[16.6,6.4],[5.1,16.6],[11.5,14.5]],
    crates:[[3.25,8.8],[7.4,8.9],[11.2,8.6],[17.2,3.6],[7.4,15.3],[14.6,15.6]],
    lamps:[[5.4,4.5],[5.5,8.75],[11.0,6.3],[15.2,4.2],[18.3,8.7],[5.5,13.1],[9.5,16.0],[15.5,14.8]]
  },
  {
    id:"vault", name:"Ember Vault", category:"Foundry", terrain:"4 sectors · Tight corridors",
    detail:"An enclosed casting plant with a central hall and close-quarters side rooms.",
    stone:[.45,.34,.30], floor:[.31,.25,.25], fog:[.11,.065,.058], light:[1,.62,.40], style:"foundry", stripe:[.53,.23,.16],
    start:[10.5,4.75,0], boxStart:[10.6,6.85], recovery:[8.73,4.40], traps:[[10.45,10.72],[16.05,6.7]],
    rooms:[[8,2,13,8],[3,4,6,12],[15,4,19,12],[7,10,14,19]],
    links:[[7,6,0,700],[14,6,0,950],[11,9,1,1000],[6,14,0,1000],[15,14,0,1000]],
    cuts:[[5,12,5,14],[5,14,6,14],[16,12,16,14],[15,14,16,14]],
    windows:[[9,1,9,2],[13,9,13,8],[2,8,3,8],[4,13,4,12],[20,8,19,8],[18,13,18,12],[11,20,11,19],[7,20,7,19],[15,18,14,18]],
    stations:[[4.4,5.35,"box"],[16.3,8.7,"box"],[8.8,14.3,"box"],[18.2,5.6,"power"],[4.6,10.4,"perk","guard"],[16.5,10.6,"perk","hands"],[12.2,13.8,"perk","boots"],[12.2,17.8,"upgrade"]],
    pillars:[[9.2,6.9],[12.25,7.4],[5.3,8.5],[17.1,7.6],[9.3,11.2],[12.9,15.5],[10.0,16.3]],
    crates:[[12.6,3.3],[4.7,7.1],[17.2,5.4],[18.0,11.4],[8.25,11.8],[11.0,18.4]],
    lamps:[[10.6,4.4],[10.6,7.4],[4.1,6.0],[5.3,11.3],[16.5,6.0],[18.2,10.0],[10.4,12.0],[9.0,17.7],[13.3,17.0]]
  },
  {
    id:"relay", name:"Saltglass Relay", category:"Coastal transmitter", terrain:"3 sectors · Long lanes",
    detail:"A cold relay bunker with a long concourse and a broad generator room.",
    stone:[.35,.42,.43], floor:[.27,.32,.34], fog:[.055,.088,.092], light:[.59,.86,1], style:"relay", stripe:[.25,.52,.51],
    start:[5.5,5.1,0], boxStart:[5.65,7.9], recovery:[3.95,4.75], traps:[[5.6,11.78],[15.65,15.83]],
    rooms:[[2,3,9,9],[3,11,17,13],[11,15,20,19]],
    links:[[5,10,1,750],[15,14,1,1150],[10,7,0,1200],[12,10,1,900]],
    cuts:[[11,7,12,9]],
    windows:[[5,2,5,3],[1,7,2,7],[9,10,9,9],[2,12,3,12],[9,14,9,13],[18,12,17,12],[13,20,13,19],[21,18,20,18],[18,14,18,15]],
    stations:[[8.4,12.45,"box"],[13.4,16.5,"box"],[11.65,8.25,"box"],[17.2,17.9,"power"],[12.05,12.3,"perk","hands"],[12.05,18.15,"perk","guard"],[19.45,15.95,"perk","boots"],[19.5,18.65,"upgrade"]],
    pillars:[[3.4,4.1],[8.0,6.8],[4.7,8.5],[7.3,12.8],[13.55,12.45],[13.0,16.0],[16.7,16.25]],
    crates:[[3.3,8.2],[8.0,8.15],[5.75,12.9],[11.3,11.55],[15.7,18.6],[18.8,15.65]],
    lamps:[[5.7,4.7],[5.5,7.5],[6.1,12.1],[11.95,9.0],[11.6,12.0],[16.25,12.0],[13.25,17.0],[18.35,17.25]]
  },
  {
    id:"drydock", name:"Drydock Nine", category:"Ship repair dock", terrain:"4 sectors · Open maintenance bays",
    detail:"Cross a wide service bay to reach the shipyard's pump controls.",
    stone:[.47,.48,.40], floor:[.36,.37,.31], fog:[.080,.096,.078], light:[.78,1,.84], style:"dock", stripe:[.65,.47,.16],
    start:[5.4,6.1,0], boxStart:[5.4,8.55], recovery:[3.52,5.1], traps:[[9.75,7.87],[18.6,14.1]],
    rooms:[[2,4,7,10],[9,3,19,10],[3,12,16,17],[18,12,21,19]],
    links:[[8,7,0,800],[5,11,1,950],[15,11,1,950],[17,15,0,1100],[19,11,1,1100]],
    windows:[[2,3,2,4],[1,8,2,8],[7,11,7,10],[12,2,12,3],[20,7,19,7],[10,11,10,10],[2,15,3,15],[10,18,10,17],[22,15,21,15],[20,20,20,19]],
    stations:[[10.4,4.1,"box"],[12.5,16.15,"box"],[19.2,13.25,"box"],[20.3,17.15,"power"],[17.85,4.2,"perk","hands"],[4.1,15.75,"perk","guard"],[18.7,18.2,"perk","boots"],[20.5,18.75,"upgrade"]],
    pillars:[[3.65,6.2],[6.9,8.55],[12.4,6.4],[16.4,6.65],[7.8,13.85],[13.1,15.45],[19.8,16.15]],
    crates:[[3.25,9.9],[9.6,8.4],[14.55,6.15],[17.6,8.85],[6.25,16.3],[18.5,15.5]],
    lamps:[[5.4,5.2],[5.5,8.65],[10.4,6.7],[14.7,6.75],[18.05,8.2],[6.5,13.85],[12.4,15.45],[19.5,13.7],[20.4,18.2]]
  },
  {
    id:"sable", name:"Sable Junction", category:"Rail station", terrain:"4 sectors · Long platforms",
    detail:"Fight across a shuttered platform and a narrow crossover between service rooms.",
    stone:[.47,.44,.40], floor:[.37,.34,.34], fog:[.095,.078,.087], light:[1,.78,.62], style:"rail", stripe:[.55,.36,.25],
    start:[10.5,4.85,0], boxStart:[10.55,6.95], recovery:[11.86,3.5], traps:[[10.60,9.60],[14.07,13.65]],
    rooms:[[8,3,13,7],[4,9,17,11],[2,13,8,18],[12,13,20,19]],
    cuts:[[9,15,11,15]],
    links:[[10,8,1,750],[6,12,1,850],[14,12,1,1000],[10,15,0,1050]],
    windows:[[7,5,8,5],[12,2,12,3],[13,8,13,7],[3,10,4,10],[18,10,17,10],[9,12,9,11],[1,15,2,15],[5,19,5,18],[21,15,20,15],[18,20,18,19]],
    stations:[[15.6,10.5,"box"],[4.55,17.2,"box"],[13.7,17.75,"box"],[19.35,17.4,"power"],[7.0,16.75,"perk","boots"],[12.65,13.9,"perk","guard"],[7.75,9.45,"perk","hands"],[18.5,18.35,"upgrade"]],
    pillars:[[9.15,5.7],[12.45,6.1],[6.6,10.6],[13.15,9.45],[4.8,15.45],[7.3,16.1],[15.5,15.0],[17.45,16.75]],
    crates:[[8.6,4.3],[12.7,7.4],[4.6,9.4],[16.2,11.3],[3.15,17.3],[17.8,13.75]],
    lamps:[[10.55,4.1],[10.6,6.8],[5.8,10.55],[10.4,10.5],[15.7,10.55],[4.9,14.9],[6.1,17.6],[14.3,14.4],[18.3,17.1]]
  },
  {
    id:"coldwater", name:"Coldwater Annex", category:"Refrigeration lab", terrain:"4 sectors · Perimeter loop",
    detail:"A cold storage complex with two routes into the experiment wing.",
    stone:[.40,.49,.50], floor:[.38,.43,.44], fog:[.071,.102,.119], light:[.65,.87,1], style:"lab", stripe:[.28,.48,.60],
    start:[16.5,5.15,0], boxStart:[16.64,7.38], recovery:[15.38,4.1], traps:[[16.64,11.78],[7.65,11.85]],
    rooms:[[14,3,20,9],[3,3,12,9],[4,11,11,18],[13,11,20,18]],
    links:[[13,6,0,850],[16,10,1,900],[12,15,0,1100],[7,10,1,850]],
    windows:[[18,2,18,3],[21,7,20,7],[14,10,14,9],[2,6,3,6],[10,2,10,3],[6,10,6,9],[3,15,4,15],[9,19,9,18],[21,15,20,15],[17,19,17,18]],
    stations:[[10.4,4.55,"box"],[7.65,16.65,"box"],[16.3,17.15,"box"],[19.4,16.5,"power"],[4.7,7.9,"perk","hands"],[5.65,13.5,"perk","boots"],[15.4,16.8,"perk","guard"],[18.95,17.9,"upgrade"]],
    pillars:[[15.4,6.6],[18.85,7.4],[5.45,5.7],[10.4,6.8],[6.8,15.3],[10.45,16.5],[16.4,13.25],[19.2,14.75]],
    crates:[[15.0,4.1],[20.25,8.85],[4.45,5.25],[11.15,8.3],[4.75,16.2],[14.1,12.65]],
    lamps:[[16.4,4.65],[16.55,8.0],[4.9,5.1],[9.5,5.85],[6.6,8.4],[6.6,12.35],[8.5,16.9],[15.75,12.65],[18.35,16.25]]
  }
];

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const gap = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);

function buildMap(spec) {
  const size = 23;
  const cells = new Uint8Array(size*size);
  const carve = rect => {
    const [x0,z0,x1,z1] = rect;
    for(let z=z0;z<=z1;z++) for(let x=x0;x<=x1;x++) cells[z*size+x]=1;
  };
  spec.rooms.concat(spec.cuts||[]).forEach(carve);
  const doorsAt=[];
  const doors = spec.links.map(([x,z,axis,cost])=>{
    cells[z*size+x]=2;
    return doorsAt[z*size+x]={type:"door",x:x+.5,z:z+.5,axis,cost,open:false};
  });
  const windows = spec.windows.map(([x,z,inX,inZ])=>{
    // A barricade faces the interior tile and doubles as a spawn point.
    const dx=x-inX,dz=z-inZ;
    const axis=dx?0:1;
    return {type:"window",x:inX+.5+dx*.48,z:inZ+.5+dz*.48,innerX:inX+.5-dx*.19,innerZ:inZ+.5-dz*.19,cellX:inX,cellZ:inZ,wallX:x,wallZ:z,axis,boards:3};
  });
  const obstacles=spec.pillars.map(([x,z])=>({x,z,r:.29})).concat(spec.crates.map(([x,z])=>({x,z,r:.37})));
  const devices=[
    [...spec.boxStart,"box"],
    [...spec.recovery,"perk","recovery"],
    ...spec.stations.filter(([, ,type])=>type!=="wall"),
    ...spec.traps.map(([x,z])=>[x,z,"trap"])
  ];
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
  const racks=placeWallRacks(spec,size,cells,windows,obstacles,stations);
  stations.push(...racks);
  return {spec,size,cells,doors,doorsAt,windows,stations,boxes,traps:stations.filter(station=>station.type==="trap"),obstacles,interactables:[...doors,...windows,...stations]};
}

function placeWallRacks(spec,size,cells,windows,obstacles,stations) {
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
        if(cells[(z+dz)*size+x+dx])continue;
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
