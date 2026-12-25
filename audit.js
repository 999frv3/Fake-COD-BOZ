let playwright;
for (const id of [process.env.PLAYWRIGHT_PATH, 'playwright', '/opt/freecode-tools/node_modules/playwright']) {
  if (!id) continue;
  try { playwright = require(id); break; } catch {}
}
if (!playwright) throw new Error('Playwright not found; set PLAYWRIGHT_PATH to the module directory');
const { chromium } = playwright;
const fails = [];
function check(n, ok, d = '') { console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}${d ? ' :: ' + d : ''}`); if (!ok) fails.push(n + ' ' + d); }
(async () => {
  const launch = { args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox'] };
  if (process.env.CHROMIUM_PATH) launch.executablePath = process.env.CHROMIUM_PATH;
  const b = await chromium.launch(launch);
  const page = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  await page.goto('http://127.0.0.1:3000/', { waitUntil: 'load' });
  await page.waitForTimeout(300);
  await page.click('[data-action="maps"]'); await page.waitForTimeout(200);
  await page.click('[data-action="start"]'); await page.waitForTimeout(800);

  // vendors on every arena
  const vendors = await page.evaluate(() => MAPS.map(m => ({ id: m.id, n: buildMap(m).stations.filter(s => s.type === 'vendor').length })));
  check('every arena has a resupply vendor', vendors.every(v => v.n > 0), 'missing: ' + vendors.filter(v => !v.n).map(v => v.id));

  // armour fully absorbs
  const armour = await page.evaluate(() => {
    const p = window.game.player; p.armor = 2; p.hp = 100; p.invulnerable = 0; p.lastHurt = -10;
    hurt(45, { x: p.x + 1, z: p.z });
    const a1 = { hp: p.hp, armor: p.armor };
    p.lastHurt = -10; hurt(45, { x: p.x + 1, z: p.z });
    return { a1, a2: { hp: p.hp, armor: p.armor } };
  });
  check('armour absorbs the whole hit', armour.a1.hp === 100 && armour.a1.armor === 1 && armour.a2.armor === 0, JSON.stringify(armour));

  // tactical fallthrough
  const tac = await page.evaluate(() => {
    const g = window.game, p = g.player; p.cool = 0; p.tacticalIndex = 0; p.tacticals = [0, 2];
    const before = g.tacticalFx.length; throwTactical();
    return { before, after: g.tacticalFx.length, index: p.tacticalIndex };
  });
  check('tactical key falls through to the stocked type', tac.after > tac.before && tac.index === 1, JSON.stringify(tac));

  // spending a streak must not leave unaffordable tiers flagged ready
  const streak = await page.evaluate(() => {
    const g = window.game, s = g.streaks;
    g.streakScore = 650; s.ready = [true, true, true]; s.turret = null;
    activateStreak();
    const clean = s.ready.every(ready => !ready);
    s.uavUntil = 0; s.package = null; s.turret = null;
    return { clean, score: g.streakScore, ready: s.ready };
  });
  check('spent streak clears every unaffordable tier', streak.clean, JSON.stringify(streak));

  // stun must stop the whole enemy update before the point-blank attack check
  const stun = await page.evaluate(() => {
    const g = window.game, p = g.player;
    g.enemies.length = 0;
    p.hp = 100; p.armor = 0; p.invulnerable = 0; p.lastHurt = -10;
    const e = { x: p.x + .5, z: p.z, kind: 'walker', hp: 100, hit: 0, attack: .9,
      sees: true, stunUntil: g.time + 3 };
    g.enemies.push(e);
    for (let i = 0; i < 5; i++) updateEnemies(.05);
    const result = { hp: p.hp, attack: e.attack };
    g.enemies.length = 0;
    return result;
  });
  check('flashbang freezes enemies completely', stun.hp === 100 && stun.attack < .9, JSON.stringify(stun));

  // the resupply bench must never overfill tacticals or swallow the credit message
  const bench = await page.evaluate(() => {
    const g = window.game, p = g.player;
    const old = { points: g.points, armor: p.armor, tacticals: p.tacticals.slice(), perks: { ...p.perks } };
    g.points = 1000; p.armor = 3; p.tacticals = [2, 1, 1, 1]; p.perks = {}; p.benchCool = 0;
    refillTacticals();
    const filled = { sum: p.tacticals.reduce((a, b) => a + b, 0), max: Math.max(...p.tacticals), points: g.points };
    g.points = 0; p.armor = 3; p.tacticals = [2, 1, 1, 1]; p.benchCool = 0; refillTacticals();
    const broke = { points: g.points, alert: g.alert };
    g.points = old.points; p.armor = old.armor; p.tacticals = old.tacticals; p.perks = old.perks;
    return { filled, broke };
  });
  check('vendor caps tacticals and reports a failed purchase',
    bench.filled.sum === 8 && bench.filled.max === 2 && bench.filled.points === 500 && bench.broke.points === 0 && /Need/.test(bench.broke.alert),
    JSON.stringify(bench));

  // ultimate pacing
  const ult = await page.evaluate(() => {
    const g = window.game, p = g.player; p.ult = 0; p.ultUntil = 0;
    combatCredits(100); return Math.round(p.ult * 10) / 10;
  });
  check('one kill gives a usable ultimate chunk', ult >= 5, 'got ' + ult + '%');

  // smoke breaks line of sight
  const smoke = await page.evaluate(() => {
    const g = window.game, p = g.player;
    g.tacticalFx.length = 0;
    g.tacticalFx.push({ id: 'smoke', x: p.x, z: p.z, start: g.time - 1, until: g.time + 6, radius: 2.9, burst: true });
    const inside = smokeAt(p.x, p.z);
    const outside = smokeAt(p.x + 9, p.z + 9);
    g.tacticalFx.length = 0;
    return { inside, outside };
  });
  check('smoke conceals inside the cloud only', smoke.inside === true && smoke.outside === false, JSON.stringify(smoke));

  // drop marker hidden when crate leaves view
  const marker = await page.evaluate(() => {
    const g = window.game, p = g.player, m = document.getElementById('box-marker');
    let dx = 0, dz = 4, found = false;
    for (let a = 0; a < Math.PI * 2 && !found; a += .2) {
      for (let d = 2; d <= 6; d += .5) {
        const x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d;
        if (visible(p.x, p.z, x, z)) { dx = x - p.x; dz = z - p.z; found = true; break; }
      }
    }
    g.streaks.package = { x: p.x + dx, z: p.z + dz, start: g.time, until: g.time + 30, weaponId: 'spark' };
    p.yaw = Math.atan2(dx, dz); p.pitch = 0; refreshHud(); const ahead = !m.hidden;
    p.yaw = Math.atan2(-dx, -dz); refreshHud(); const behind = !m.hidden;
    g.streaks.package = null; refreshHud(); const gone = !m.hidden;
    return { ahead, behind, gone, found };
  });
  check('drop marker hides behind the camera', marker.ahead === true && marker.behind === false && marker.gone === false, JSON.stringify(marker));

  // live gameplay still runs clean
  const live = await page.evaluate(async () => {
    const g = window.game; g.stage = 'fight'; g.queued = 30; g.nextSpawn = 0;
    await new Promise(r => setTimeout(r, 3000));
    return { round: g.round, enemies: g.enemies.length, kills: g.kills, alive: !g.ended, hp: Math.round(g.player.hp) };
  });
  check('game keeps running with enemies', live.enemies > 0 && live.round >= 1, JSON.stringify(live));
  check('no console/page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
  await b.close();
  console.log('\nfailures:', fails.length);
  process.exit(fails.length ? 1 : 0);
})();
