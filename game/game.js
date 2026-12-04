'use strict';

const canvas = document.getElementById('starMap');
const ctx = canvas.getContext('2d');
const fuelValue = document.getElementById('fuelValue');
const hullValue = document.getElementById('hullValue');
const dataValue = document.getElementById('dataValue');
const chartedValue = document.getElementById('chartedValue');
const systemName = document.getElementById('systemName');
const systemDetail = document.getElementById('systemDetail');
const targetName = document.getElementById('targetName');
const targetCost = document.getElementById('targetCost');
const expeditionLog = document.getElementById('expeditionLog');
const sceneBanner = document.getElementById('sceneBanner');

const WIN_CHARTED = 8;
const MAX_FUEL = 120;
const SYSTEM_NAMES = [
  'Aurora Reach', 'Cinder Vale', 'Miren Shoal', 'Glass Orchard', 'Tavern of Winds',
  'Ochre Lantern', 'Sable Reef', 'Kite Harbor', 'Violet Anvil', 'Pale Observatory',
  'Juniper Drift', 'Copper Psalm', 'Nadir Garden', 'Beacon Hollow', 'Last Meridian'
];
const PLANET_KINDS = [
  { kind: 'home beacon', color: '#7dd7ff', detail: 'Home beacon and safe harbor.', data: 0, hazard: 0 },
  { kind: 'volcanic world', color: '#ff8a5c', detail: 'Basalt plains and bright sulfur vents.', data: 5, hazard: 16 },
  { kind: 'ocean world', color: '#55b7ff', detail: 'Shallow seas hide luminous reef cities.', data: 4, hazard: 5 },
  { kind: 'crystal orchard', color: '#c792ff', detail: 'Crystal trees ring like struck glass.', data: 6, hazard: 8 },
  { kind: 'fuel depot', color: '#ffd76a', detail: 'Gold-ring depot with spare reaction mass.', data: 2, hazard: 2 },
  { kind: 'desert archive', color: '#e8b36a', detail: 'Buried archive domes under red dust.', data: 5, hazard: 10 },
  { kind: 'ice reef', color: '#b8f3ff', detail: 'Frozen waves hold ancient signal buoys.', data: 4, hazard: 12 },
  { kind: 'fuel depot', color: '#ffd76a', detail: 'A small depot tended by quiet machines.', data: 2, hazard: 3 },
  { kind: 'jungle ruin', color: '#71e59a', detail: 'Green ruins breathe warm mist at dawn.', data: 6, hazard: 13 },
  { kind: 'observatory', color: '#9db4ff', detail: 'A pale observatory tracks falling stars.', data: 5, hazard: 4 },
  { kind: 'gas giant', color: '#ffb3d9', detail: 'Storm bands hide floating sample platforms.', data: 4, hazard: 9 },
  { kind: 'mineral psalm', color: '#f2a65a', detail: 'Copper spires sing in the solar wind.', data: 5, hazard: 7 },
  { kind: 'garden world', color: '#8be28b', detail: 'Nadir gardens bloom under twin moons.', data: 6, hazard: 6 },
  { kind: 'fuel depot', color: '#ffd76a', detail: 'Beacon Hollow depot: fuel, charts, and shelter.', data: 2, hazard: 2 },
  { kind: 'edge beacon', color: '#ffffff', detail: 'The last meridian beacon marks deep space.', data: 7, hazard: 14 }
];

function seededRandom(seed) {
  let state = seed >>> 0;
  return function nextRandom() {
    state += 0x6D2B79F5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeSystems(seed) {
  const random = seededRandom(seed);
  const positions = [
    [105, 435], [145, 250], [610, 120], [255, 335], [365, 275],
    [250, 150], [560, 360], [520, 190], [430, 390], [330, 105],
    [475, 430], [300, 455], [190, 390], [665, 400], [705, 80]
  ];
  const systems = [];
  for (let i = 0; i < SYSTEM_NAMES.length; i += 1) {
    const jitterX = Math.round((random() - 0.5) * 10);
    const jitterY = Math.round((random() - 0.5) * 10);
    systems.push({
      id: i,
      name: SYSTEM_NAMES[i],
      x: positions[i][0] + jitterX,
      y: positions[i][1] + jitterY,
      radius: 13 + Math.round(random() * 8),
      kind: PLANET_KINDS[i].kind,
      color: PLANET_KINDS[i].color,
      detail: PLANET_KINDS[i].detail,
      data: PLANET_KINDS[i].data,
      hazard: PLANET_KINDS[i].hazard,
      depot: PLANET_KINDS[i].kind === 'fuel depot',
      scanned: i === 0,
      landed: false,
      refuels: 0
    });
  }
  return systems;
}

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '20261204');
let systems = makeSystems(seed);
let ship = { current: 0, target: 2, fuel: 90, hull: 100, data: 0, charted: new Set([0]), over: false, won: false };
let logLines = [];

function distanceBetween(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}

function jumpCost(from, to) {
  return Math.max(4, Math.ceil(distanceBetween(from, to) / 26));
}

function currentSystem() {
  return systems[ship.current];
}

function addLog(text) {
  logLines.unshift(text);
  logLines = logLines.slice(0, 8);
}

function chartSystem(system, reason) {
  if (!ship.charted.has(system.id)) {
    ship.charted.add(system.id);
    addLog(`${reason}: ${system.name} charted (${ship.charted.size}/${WIN_CHARTED}).`);
  }
  checkEnd();
}

function checkEnd() {
  if (ship.charted.size >= WIN_CHARTED) {
    ship.over = true;
    ship.won = true;
    addLog('Expedition complete: eight systems charted and the route home is safe.');
    return;
  }
  if (ship.hull <= 0) {
    ship.over = true;
    addLog('Hull failure: the cartographer drifts silent among the stars.');
    return;
  }
  if (ship.fuel <= 0 && !currentSystem().depot) {
    ship.over = true;
    addLog('Fuel exhausted away from a depot: the expedition ends here.');
  }
}

function jumpTo(system) {
  if (ship.over) return;
  if (system.id === ship.current) {
    addLog(`Holding orbit at ${system.name}.`);
    render();
    return;
  }
  const cost = jumpCost(currentSystem(), system);
  ship.target = system.id;
  if (ship.fuel < cost) {
    addLog(`Jump refused: ${system.name} needs ${cost} fuel, only ${ship.fuel} remains.`);
    render();
    return;
  }
  ship.fuel -= cost;
  ship.current = system.id;
  addLog(`Jumped to ${system.name} for ${cost} fuel. ${system.scanned ? system.detail : 'Unscanned signal ahead.'}`);
  checkEnd();
  render();
}

function scanCurrent() {
  if (ship.over) return;
  const system = currentSystem();
  if (ship.fuel < 3) {
    addLog('Scan failed: not enough fuel for a full sensor sweep.');
    render();
    return;
  }
  ship.fuel -= 3;
  if (!system.scanned) {
    system.scanned = true;
    ship.data += 2;
    addLog(`Scan answered: ${system.name} is a ${system.kind}. +2 data.`);
    chartSystem(system, 'Scan complete');
  } else {
    ship.data += 1;
    addLog(`Rescan of ${system.name} refined the chart. +1 data.`);
  }
  checkEnd();
  render();
}

function landCurrent() {
  if (ship.over) return;
  const system = currentSystem();
  const firstLanding = !system.landed;
  const found = firstLanding ? system.data : 1;
  ship.data += found;
  system.landed = true;
  if (!system.scanned) {
    system.scanned = true;
    addLog(`Blind landing at ${system.name}: ${system.detail}`);
  }
  const hazardRoll = (system.id * 37 + ship.data * 11 + ship.charted.size * 5) % 100;
  if (firstLanding && hazardRoll < system.hazard) {
    const damage = 6 + (hazardRoll % 9);
    ship.hull = Math.max(0, ship.hull - damage);
    addLog(`Landing hazard at ${system.name}: hull -${damage}, but +${found} data recovered.`);
  } else {
    addLog(`Landed at ${system.name}: +${found} data from ${system.kind} survey.`);
  }
  chartSystem(system, 'Landing survey');
  checkEnd();
  render();
}

function refuelCurrent() {
  if (ship.over) return;
  const system = currentSystem();
  if (!system.depot) {
    addLog(`No depot at ${system.name}: refuel needs a gold-ring station.`);
    render();
    return;
  }
  if (system.refuels >= 2) {
    addLog(`${system.name} depot is empty until the next supply run.`);
    render();
    return;
  }
  system.refuels += 1;
  ship.fuel = Math.min(MAX_FUEL, ship.fuel + 45);
  addLog(`Refueled at ${system.name}: fuel restored to ${ship.fuel}.`);
  render();
}

function resetGame(scene) {
  systems = makeSystems(seed);
  ship = { current: 0, target: 2, fuel: 90, hull: 100, data: 0, charted: new Set([0]), over: false, won: false };
  logLines = [];
  addLog('Expedition launched from Aurora Reach. Chart 8 systems.');
  if (scene === 'play') {
    ship.current = 4;
    ship.target = 8;
    ship.fuel = 58;
    ship.hull = 82;
    ship.data = 17;
    ship.charted = new Set([0, 1, 2, 3, 4]);
    [0, 1, 2, 3, 4, 8].forEach((id) => { systems[id].scanned = true; });
    systems[2].landed = true;
    systems[3].landed = true;
    logLines = [
      'Refueled at Tavern of Winds: fuel restored to 58.',
      'Scan answered: Violet Anvil is a jungle ruin. Route looks profitable.',
      'Landed at Glass Orchard: +6 data from crystal orchard survey.',
      'Jumped to Miren Shoal for 11 fuel. Shallow seas hide reef cities.',
      'Expedition launched from Aurora Reach. Chart 8 systems.'
    ];
  }
  if (scene === 'end') {
    ship.current = 13;
    ship.target = 14;
    ship.fuel = 44;
    ship.hull = 76;
    ship.data = 31;
    ship.charted = new Set([0, 1, 2, 3, 4, 7, 8, 13]);
    ship.over = true;
    ship.won = true;
    systems.forEach((system) => {
      if (ship.charted.has(system.id)) system.scanned = true;
    });
    logLines = [
      'Expedition complete: eight systems charted and the route home is safe.',
      'Landing survey: Beacon Hollow charted (8/8).',
      'Refueled at Kite Harbor: fuel restored to 69.',
      'Scan answered: Violet Anvil is a jungle ruin. +2 data.',
      'Landed at Glass Orchard: +6 data from crystal orchard survey.'
    ];
  }
  render();
}

function drawStarfield() {
  const gradient = ctx.createRadialGradient(190, 110, 30, 390, 270, 620);
  gradient.addColorStop(0, '#1c2c63');
  gradient.addColorStop(0.45, '#0a1230');
  gradient.addColorStop(1, '#040611');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const random = seededRandom(seed + 99);
  for (let i = 0; i < 190; i += 1) {
    const x = random() * canvas.width;
    const y = random() * canvas.height;
    const r = random() * 1.7 + 0.4;
    ctx.fillStyle = random() > 0.82 ? '#ffe98a' : '#dbe7ff';
    ctx.globalAlpha = 0.35 + random() * 0.65;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawRoutes() {
  const here = currentSystem();
  systems.forEach((system) => {
    if (system.id === here.id) return;
    const cost = jumpCost(here, system);
    const affordable = cost <= ship.fuel;
    ctx.strokeStyle = system.id === ship.target ? '#ffd76a' : (affordable ? 'rgba(125,215,255,0.34)' : 'rgba(255,120,120,0.22)');
    ctx.lineWidth = system.id === ship.target ? 3 : 1.4;
    ctx.beginPath();
    ctx.moveTo(here.x, here.y);
    ctx.lineTo(system.x, system.y);
    ctx.stroke();
  });
}

function drawSystem(system) {
  const isHere = system.id === ship.current;
  const isTarget = system.id === ship.target;
  const charted = ship.charted.has(system.id);
  if (system.depot) {
    ctx.strokeStyle = '#ffd76a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(system.x, system.y, system.radius + 9, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (isTarget && !isHere) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.arc(system.x, system.y, system.radius + 16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  const planet = ctx.createRadialGradient(system.x - 5, system.y - 6, 2, system.x, system.y, system.radius + 3);
  planet.addColorStop(0, '#ffffff');
  planet.addColorStop(0.35, system.color);
  planet.addColorStop(1, '#101a3d');
  ctx.fillStyle = planet;
  ctx.beginPath();
  ctx.arc(system.x, system.y, system.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = charted ? '#ffe98a' : '#7d9bdc';
  ctx.lineWidth = charted ? 3 : 1.5;
  ctx.stroke();
  ctx.fillStyle = '#eef4ff';
  ctx.font = '700 13px Arial';
  ctx.textAlign = 'center';
  ctx.fillText(system.name, system.x, system.y + system.radius + 22);
  ctx.font = '11px Arial';
  ctx.fillStyle = system.scanned ? '#b9ffd0' : '#aebfff';
  ctx.fillText(system.scanned ? system.kind : 'unscanned', system.x, system.y + system.radius + 37);
}

function drawShip() {
  const here = currentSystem();
  ctx.save();
  ctx.translate(here.x + 24, here.y - 24);
  ctx.rotate(-0.45);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#ffd76a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-12, -9);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, 9);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#55b7ff';
  ctx.beginPath();
  ctx.arc(4, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#fff3a6';
  ctx.font = '700 12px Arial';
  ctx.textAlign = 'center';
  ctx.fillText('SHIP', here.x + 24, here.y - 42);
}

function drawMap() {
  drawStarfield();
  drawRoutes();
  systems.forEach(drawSystem);
  drawShip();
}

function updatePanels() {
  const here = currentSystem();
  const target = systems[ship.target];
  fuelValue.textContent = String(ship.fuel);
  hullValue.textContent = String(ship.hull);
  dataValue.textContent = String(ship.data);
  chartedValue.textContent = `${ship.charted.size} / ${WIN_CHARTED}`;
  systemName.textContent = here.name;
  systemDetail.textContent = here.scanned ? `${here.kind}: ${here.detail}` : 'Unscanned system. Scan to chart it and reveal the planet.';
  targetName.textContent = target ? target.name : 'none';
  targetCost.textContent = target && target.id !== here.id ? `(${jumpCost(here, target)} fuel)` : '';
  expeditionLog.innerHTML = logLines.map((line) => `<li>${line}</li>`).join('');
  if (ship.won) {
    sceneBanner.hidden = false;
    sceneBanner.innerHTML = `<h2>Expedition Complete</h2><p>Eight systems charted. Data ${ship.data}, fuel ${ship.fuel}, hull ${ship.hull}.</p><p>The Starfall route is open for the next cartographer.</p>`;
  } else if (ship.over) {
    sceneBanner.hidden = false;
    sceneBanner.innerHTML = '<h2>Expedition Ended</h2><p>The chart remains unfinished. Restart and choose a safer route.</p>';
  } else if (window.location.hash === '') {
    sceneBanner.hidden = false;
    sceneBanner.innerHTML = '<h2>Chart the Starfall</h2><p>Click a star to jump, scan to chart, land for data, refuel at gold depots.</p><p>Goal: chart 8 systems.</p>';
  } else {
    sceneBanner.hidden = true;
    sceneBanner.innerHTML = '';
  }
}

function render() {
  drawMap();
  updatePanels();
}

canvas.addEventListener('click', (event) => {
  const rect = canvas.getBoundingClientRect();
  const x = (event.clientX - rect.left) * (canvas.width / rect.width);
  const y = (event.clientY - rect.top) * (canvas.height / rect.height);
  let best = null;
  let bestDistance = Infinity;
  systems.forEach((system) => {
    const d = Math.sqrt((system.x - x) ** 2 + (system.y - y) ** 2);
    if (d < bestDistance) {
      best = system;
      bestDistance = d;
    }
  });
  if (best && bestDistance <= 42) jumpTo(best);
});

document.getElementById('scanButton').addEventListener('click', scanCurrent);
document.getElementById('landButton').addEventListener('click', landCurrent);
document.getElementById('refuelButton').addEventListener('click', refuelCurrent);
document.getElementById('restartButton').addEventListener('click', () => resetGame('start'));
window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 's') scanCurrent();
  if (key === 'l') landCurrent();
  if (key === 'r') refuelCurrent();
});

const scene = window.location.hash === '#play' ? 'play' : (window.location.hash === '#end' ? 'end' : 'start');
resetGame(scene);
