const LOW = .3, $ = id => document.getElementById(id);
const cv = $("c"), cx = cv.getContext("2d");
const dark = document.createElement("canvas"), dx = dark.getContext("2d");
let W, H, S, hero, zombies, items, has, running = false, hitCd = 0, msg = "", msgT = 0;
const keys = {}, joy = { x: 0, y: 0, id: null, sx: 0, sy: 0 };

function resize() {
  const d = devicePixelRatio || 1;
  W = innerWidth; H = innerHeight;
  cv.width = W * d; cv.height = H * d;
  dark.width = Math.ceil(W * LOW); dark.height = Math.ceil(H * LOW);
  cx.setTransform(d, 0, 0, d, 0, 0);
  S = Math.max(.75, Math.min(W, H) / 430);
}
addEventListener("resize", resize);

function reset() {
  has = { light: false, on: false, key: false };
  hero = { x: LEVEL.hero[0], y: LEVEL.hero[1], a: 0, hp: 100, r: 11 };
  zombies = LEVEL.zombies.map(([x, y]) => ({ x, y, a: Math.random() * 6, r: 11, t: 0, goal: null }));
  items = LEVEL.items.map(([c, x, y]) => ({ c, x, y }));
  $("light").hidden = true; msg = ""; hitCd = 0;
  buildScene();
}

const inside = (x, y, [x0, y0, x1, y1]) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
const wall = (x, y) => !LEVEL.walk.some(r => inside(x, y, r));          // стены закрывают свет и обзор
const solid = (x, y) => wall(x, y) || LEVEL.block.some(r => inside(x, y, r)); // мебель мешает только ходить
const free = (x, y, r) => ![[-r,-r/2],[r,-r/2],[-r,r/2],[r,r/2]].some(([a, b]) => solid(x + a, y + b));
function move(o, mx, my) {
  if (free(o.x + mx, o.y, o.r)) o.x += mx;
  if (free(o.x, o.y + my, o.r)) o.y += my;
}
function sees(a, b) {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 10);
  for (let i = 1; i < n; i++)
    if (wall(a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n)) return false;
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
  if (len > .05) { hero.a = Math.atan2(my, mx); move(hero, mx * 150 * dt, my * 150 * dt); }
  const loud = len > .75;

  for (const z of zombies) {
    const d = Math.hypot(hero.x - z.x, hero.y - z.y);
    const range = has.on ? 290 : 140;
    if ((d < range || (loud && d < 190)) && sees(z, hero)) z.goal = { x: hero.x, y: hero.y };
    let sp = 34;
    if (z.goal) {
      z.a = Math.atan2(z.goal.y - z.y, z.goal.x - z.x); sp = 90;
      if (Math.hypot(z.goal.x - z.x, z.goal.y - z.y) < 8) z.goal = null;
    } else if ((z.t -= dt) < 0) { z.t = 2 + Math.random() * 3; z.a = Math.random() * 6.28; }
    const ox = z.x, oy = z.y;
    move(z, Math.cos(z.a) * sp * dt, Math.sin(z.a) * sp * dt);
    if (Math.hypot(z.x - ox, z.y - oy) < sp * dt * .2) { z.goal = null; z.a = Math.random() * 6.28; }
    if (d < 30 && hitCd <= 0) {
      hero.hp -= 25; hitCd = 1.2; say("Вас схватили! Бегите!");
      if (hero.hp <= 0) show("Вы не выжили", "Двигайтесь тише и выключайте фонарь рядом с заражёнными.", "Начать заново", start);
    }
  }
  hitCd -= dt; msgT -= dt;

  items = items.filter(i => {
    if (Math.hypot(hero.x - i.x, hero.y - i.y) > 30) return true;
    if (i.c === "F") { has.light = has.on = true; $("light").hidden = false; say("Фонарь найден. Кнопка 🔦 включает и выключает его."); }
    if (i.c === "K") { has.key = true; say("Ключ-карта! Теперь к выходу."); }
    if (i.c === "M") { if (hero.hp >= 100) return true; hero.hp = Math.min(100, hero.hp + 50); say("Вы перевязали раны."); }
    if (i.c === "N") { if (i.read) return true; i.read = true; show("Записка", LEVEL.notes.N, "Закрыть"); }
    return i.c === "N";
  });

  if (inside(hero.x, hero.y, LEVEL.exit)) {
    if (has.key) show("Глава 1 пройдена", "Дверь открылась. Впереди мёртвый город…\n\nПродолжение следует.", "Играть снова", start);
    else say("Заперто. Нужна ключ-карта.");
  }
  $("hp").style.width = Math.max(0, hero.hp) + "%";
  $("goal").textContent = msgT > 0 ? msg : !has.light ? "Найдите фонарь" : !has.key ? "Найдите ключ-карту" : "Доберитесь до выхода справа";
}

let last = 0;
function loop(t) {
  const dt = Math.min(.05, (t - last) / 1000); last = t;
  if (running) update(dt);
  draw(); requestAnimationFrame(loop);
}

let introTimer;
function start() {
  reset();
  running = false; $("box").hidden = true; $("hud").hidden = true;
  const intro = $("intro");
  intro.hidden = true; void intro.offsetWidth; intro.hidden = false; // анимация заново
  clearTimeout(introTimer);
  introTimer = setTimeout(() => {
    intro.hidden = true; $("hud").hidden = false; running = true;
    say(matchMedia("(pointer: coarse)").matches
      ? "Ведите пальцем, чтобы идти. Слабый наклон: тихий шаг."
      : "WASD или стрелки: идти. Shift: тихо. F: фонарь.");
    msgT = 6;
  }, 4200);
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
