const T = 40, $ = id => document.getElementById(id);
const cv = $("c"), cx = cv.getContext("2d");
const dark = document.createElement("canvas"), dx = dark.getContext("2d");
let W, H, S, map, hero, zombies, items, has, running = false, hitCd = 0, msg = "", msgT = 0;
const keys = {}, joy = { x: 0, y: 0, id: null, sx: 0, sy: 0 };

function resize() {
  const d = devicePixelRatio || 1;
  W = innerWidth; H = innerHeight;
  cv.width = dark.width = W * d; cv.height = dark.height = H * d;
  cx.setTransform(d, 0, 0, d, 0, 0); dx.setTransform(d, 0, 0, d, 0, 0);
  S = Math.max(.8, Math.min(W, H) / (T * 10));
}
addEventListener("resize", resize);

function reset() {
  map = LEVEL.map.map(r => r.split(""));
  zombies = []; items = []; has = { light: false, on: false, key: false };
  map.forEach((r, y) => r.forEach((c, x) => {
    const px = (x + .5) * T, py = (y + .5) * T;
    if (c === "P") hero = { x: px, y: py, a: 0, hp: 100, r: 12 };
    else if (c === "Z") zombies.push({ x: px, y: py, a: Math.random() * 6, r: 13, t: 0, goal: null });
    else if ("FKMN".includes(c)) items.push({ x: px, y: py, c });
    else return;
    map[y][x] = ".";
  }));
  $("light").hidden = true; msg = ""; hitCd = 0;
}

const cell = (x, y) => (map[Math.floor(y / T)] || [])[Math.floor(x / T)] || "#";
const solid = (x, y) => "#BCL".includes(cell(x, y));
const free = (x, y, r) => ![[-r,-r],[r,-r],[-r,r],[r,r]].some(([a, b]) => solid(x + a, y + b));
function move(o, mx, my) {
  if (free(o.x + mx, o.y, o.r)) o.x += mx;
  if (free(o.x, o.y + my, o.r)) o.y += my;
}
function sees(a, b) {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 10);
  for (let i = 1; i < n; i++)
    if (solid(a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n)) return false;
  return true;
}
function say(t) { msg = t; msgT = 3; }

function show(title, text, button, then) {
  running = false; joy.id = null; joy.x = joy.y = 0; $("stick").hidden = true;
  for (const k in keys) delete keys[k];
  $("title").textContent = title; $("text").textContent = text; $("next").textContent = button;
  $("box").hidden = false;
  $("next").onclick = () => { $("box").hidden = true; then ? then() : running = true; };
}

function update(dt) {
  let mx = joy.x + (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0);
  let my = joy.y + (keys.ArrowDown || keys.KeyS ? 1 : 0) - (keys.ArrowUp || keys.KeyW ? 1 : 0);
  let len = Math.hypot(mx, my);
  if (len > 1) { mx /= len; my /= len; len = 1; }
  if (keys.ShiftLeft) { mx *= .45; my *= .45; len *= .45; }
  if (len > .05) { hero.a = Math.atan2(my, mx); move(hero, mx * 120 * dt, my * 120 * dt); }
  const loud = len > .75;

  for (const z of zombies) {
    const d = Math.hypot(hero.x - z.x, hero.y - z.y);
    const range = has.on ? 230 : 110;
    if ((d < range || (loud && d < 150)) && sees(z, hero)) z.goal = { x: hero.x, y: hero.y };
    let sp = 28;
    if (z.goal) {
      z.a = Math.atan2(z.goal.y - z.y, z.goal.x - z.x); sp = 72;
      if (Math.hypot(z.goal.x - z.x, z.goal.y - z.y) < 8) z.goal = null;
    } else if ((z.t -= dt) < 0) { z.t = 2 + Math.random() * 3; z.a = Math.random() * 6.28; }
    const ox = z.x, oy = z.y;
    move(z, Math.cos(z.a) * sp * dt, Math.sin(z.a) * sp * dt);
    if (Math.hypot(z.x - ox, z.y - oy) < sp * dt * .2) { z.goal = null; z.a = Math.random() * 6.28; }
    if (d < 28 && hitCd <= 0) {
      hero.hp -= 25; hitCd = 1.2; say("Вас схватили! Бегите!");
      if (hero.hp <= 0) show("Вы не выжили", "Двигайтесь тише и выключайте фонарь рядом с заражёнными.", "Начать заново", start);
    }
  }
  hitCd -= dt; msgT -= dt;

  items = items.filter(i => {
    if (Math.hypot(hero.x - i.x, hero.y - i.y) > 24) return true;
    if (i.c === "F") { has.light = has.on = true; $("light").hidden = false; say("Фонарь найден. Кнопка 🔦 включает и выключает его."); }
    if (i.c === "K") { has.key = true; say("Ключ-карта! Теперь к выходу."); }
    if (i.c === "M") { if (hero.hp >= 100) return true; hero.hp = Math.min(100, hero.hp + 50); say("Вы перевязали раны."); }
    if (i.c === "N") { if (i.read) return true; i.read = true; show("Записка", LEVEL.notes.N, "Закрыть"); }
    return i.c === "N";
  });

  const ax = hero.x + Math.cos(hero.a) * 18, ay = hero.y + Math.sin(hero.a) * 18;
  if (cell(ax, ay) === "L") {
    if (has.key) show("Глава 1 пройдена", "Дверь открылась. Впереди мёртвый город…\n\nПродолжение следует.", "Играть снова", start);
    else say("Заперто. Нужна ключ-карта.");
  }
  $("hp").style.width = Math.max(0, hero.hp) + "%";
  $("goal").textContent = msgT > 0 ? msg : !has.light ? "Найдите фонарь" : !has.key ? "Найдите ключ-карту" : "Доберитесь до выхода справа";
}

function circle(g, x, y, r, color) { g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, 6.29); g.fill(); }

function draw() {
  const camx = hero.x - W / S / 2, camy = hero.y - H / S / 2;
  cx.fillStyle = "#000"; cx.fillRect(0, 0, W, H);
  cx.save(); cx.scale(S, S); cx.translate(-camx, -camy);
  map.forEach((r, y) => r.forEach((c, x) => {
    const X = x * T, Y = y * T;
    cx.fillStyle = c === "#" ? "#2b3a38" : (x + y) % 2 ? "#59645f" : "#535e59";
    cx.fillRect(X, Y, T + 1, T + 1);
    if (c === "#") { cx.fillStyle = "#3d504c"; cx.fillRect(X, Y, T, 6); }
    if (c === "B") { cx.fillStyle = "#222"; cx.fillRect(X+5, Y+2, 30, 36); cx.fillStyle = "#a9b3ad"; cx.fillRect(X+8, Y+5, 24, 30); cx.fillStyle = "#e3e8e4"; cx.fillRect(X+11, Y+8, 18, 8); }
    if (c === "C") { cx.fillStyle = "#394441"; cx.fillRect(X+4, Y+4, 32, 32); cx.fillStyle = "#1d2423"; cx.fillRect(X+19, Y+6, 2, 28); }
    if (c === "L") { cx.fillStyle = has.key ? "#7dbb2b" : "#b5362a"; cx.fillRect(X, Y+2, T, T-4); }
  }));
  cx.textAlign = "center"; cx.textBaseline = "middle"; cx.font = "22px system-ui";
  for (const i of items) cx.fillText({ F: "🔦", K: "💳", M: "🩹", N: "📄" }[i.c], i.x, i.y);
  for (const z of zombies) {
    circle(cx, z.x, z.y, 13, "#5d7a3a");
    circle(cx, z.x + Math.cos(z.a) * 7, z.y + Math.sin(z.a) * 7, 6, "#8ea366");
    if (z.goal) { cx.fillStyle = "#ff4d3d"; cx.fillText("!", z.x, z.y - 24); }
  }
  circle(cx, hero.x, hero.y, 12, hitCd > .8 ? "#ff4d3d" : "#1f2a3a");
  circle(cx, hero.x + Math.cos(hero.a) * 4, hero.y + Math.sin(hero.a) * 4, 7, "#111");
  cx.restore();

  // темнота и свет
  const hx = W / 2, hy = H / 2;
  dx.globalCompositeOperation = "source-over"; dx.clearRect(0, 0, W, H);
  dx.fillStyle = "rgba(0,4,8,.95)"; dx.fillRect(0, 0, W, H);
  dx.globalCompositeOperation = "destination-out";
  const glow = (r) => { const g = dx.createRadialGradient(hx, hy, 0, hx, hy, r); g.addColorStop(0, "#000"); g.addColorStop(.6, "rgba(0,0,0,.8)"); g.addColorStop(1, "transparent"); return g; };
  dx.fillStyle = glow(100 * S); dx.beginPath(); dx.arc(hx, hy, 100 * S, 0, 6.29); dx.fill();
  if (has.on) {
    dx.fillStyle = glow(280 * S); dx.beginPath(); dx.moveTo(hx, hy);
    for (let k = -20; k <= 20; k++) {
      const a = hero.a + k * .03; let d = 0;
      while (d < 280 && !solid(hero.x + Math.cos(a) * d, hero.y + Math.sin(a) * d)) d += 6;
      d += 14;
      dx.lineTo(hx + Math.cos(a) * d * S, hy + Math.sin(a) * d * S);
    }
    dx.closePath(); dx.fill();
  }
  cx.drawImage(dark, 0, 0, W, H);
}

let last = 0;
function loop(t) {
  const dt = Math.min(.05, (t - last) / 1000); last = t;
  if (running) update(dt);
  draw(); requestAnimationFrame(loop);
}

function start() {
  reset();
  show("Глава 1. Пробуждение", "Вы открываете глаза в палате. Вокруг тишина и разруха. Сколько вы спали?\n\nТелефон: ведите пальцем по экрану. Слабый наклон — тихий шаг.\nКомпьютер: WASD или стрелки, Shift — тихо, F — фонарь.", "Встать");
}

const toggle = () => { if (has.light && running) has.on = !has.on; };
$("light").onclick = toggle;
addEventListener("keydown", e => { keys[e.code] = true; if (e.code === "KeyF" && !e.repeat) toggle(); });
addEventListener("keyup", e => keys[e.code] = false);

cv.addEventListener("pointerdown", e => {
  if (!running || joy.id !== null) return;
  joy.id = e.pointerId; joy.sx = e.clientX; joy.sy = e.clientY;
  Object.assign($("stick").style, { left: joy.sx + "px", top: joy.sy + "px" });
  $("stick").firstChild.style.transform = ""; $("stick").hidden = false;
});
addEventListener("pointermove", e => {
  if (e.pointerId !== joy.id) return;
  let x = (e.clientX - joy.sx) / 50, y = (e.clientY - joy.sy) / 50;
  const l = Math.max(1, Math.hypot(x, y)); joy.x = x / l; joy.y = y / l;
  $("stick").firstChild.style.transform = `translate(${joy.x * 40}px,${joy.y * 40}px)`;
});
const end = e => { if (e.pointerId === joy.id) { joy.id = null; joy.x = joy.y = 0; $("stick").hidden = true; } };
addEventListener("pointerup", end); addEventListener("pointercancel", end);

resize(); start(); requestAnimationFrame(loop);
