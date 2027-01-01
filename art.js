// Графика: фон-картинка, персонажи, предметы и свет. Логика в game.js.
const bg = new Image(); bg.src = LEVEL.image;
let view = { a: 0 }, walkers = new WeakMap();
function buildScene() { view = { a: hero.a }; walkers = new WeakMap(); }

function box(g, x, y, w, h, r, fill, stroke) {
  g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = 1.5; g.stroke(); }
}
function oval(g, x, y, rx, ry, fill) { g.fillStyle = fill; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 6.29); g.fill(); }
function line(g, pts, color, w) { g.strokeStyle = color; g.lineWidth = w; g.lineCap = "round"; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke(); }

// шаг ног зависит от пройденного расстояния
function gait(o) {
  let w = walkers.get(o);
  if (!w) walkers.set(o, w = { x: o.x, y: o.y, p: 0, k: 0, a: o.a });
  const d = Math.hypot(o.x-w.x, o.y-w.y); w.x = o.x; w.y = o.y;
  w.p += d * .17; w.k += ((d > .05 ? 1 : 0) - w.k) * .15;
  w.a += Math.atan2(Math.sin(o.a-w.a), Math.cos(o.a-w.a)) * .2;
  return w;
}

// рисует кадр так, чтобы ноги стояли в точке персонажа
function sprite(g, img, x, y, h, flip) {
  const wd = img.width * h / img.height;
  g.save(); g.translate(x, y); oval(g, 0, 8, 17, 7, "#0008");
  if (flip) g.scale(-1, 1);
  g.imageSmoothingEnabled = false;
  g.drawImage(img, -wd / 2, 12 - h, wd, h);
  g.restore();
}

function drawHero(g) {
  const w = gait(hero); view.a = w.a;
  const c = Math.cos(w.a), walking = w.k > .4, step = Math.floor(w.p / 2.2) % 2;
  const front = Math.sin(w.a) > .7;
  // пока нет кадров со спины, при движении вверх виден боковой вид
  if (Math.abs(c) > .2) w.left = c < 0;
  const img = front ? SPR[walking && step ? "h3" : "h0"] : SPR[walking && step ? "h2" : "h1"];
  if (hitCd > .8) g.globalAlpha = .5;
  sprite(g, img, hero.x, hero.y, 68, !front && w.left);
  g.globalAlpha = 1;
}

function drawZombie(g, z) {
  const w = gait(z), c = Math.cos(w.a);
  if (Math.abs(c) > .2) w.right = c > 0;
  sprite(g, SPR["z" + (Math.floor(w.p / 1.8) % 4)], z.x, z.y, 68, w.right);
}

function drawItem(g, i, time) {
  g.save(); g.translate(i.x, i.y + (i.c === "K" ? Math.sin(time*3)*1.5 : 0));
  oval(g, 2, 7, 11, 5, "#0006");
  if (i.c === "F") { g.rotate(-.5); box(g,-12,-4,18,8,3,"#2a3032","#b4c0c2"); box(g,5,-6,8,12,2,"#596366","#dfe"); oval(g,13,0,2,5,"#fff3b0"); }
  if (i.c === "K") { g.rotate(-.25); box(g,-11,-7,22,15,3,"#e6eef0","#237d9a"); box(g,-11,-4,22,4,0,"#27b7d6"); box(g,-7,2,6,4,1,"#e0b83e"); }
  if (i.c === "M") { box(g,-10,-9,20,18,4,"#e8ece6","#7a2722"); box(g,-2,-6,4,12,0,"#d23c32"); box(g,-6,-2,12,4,0,"#d23c32"); }
  if (i.c === "N") { g.rotate(.2); box(g,-8,-11,16,22,1,"#ded6b8","#6d6547"); for (let y=-6;y<8;y+=4) line(g,[[-5,y],[5,y]],"#6d6547",1); }
  g.restore();
}

function glow(g, x, y, r, rgb, a) {
  const q = g.createRadialGradient(x,y,0,x,y,r);
  q.addColorStop(0, `rgba(${rgb},${a})`); q.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = q; g.fillRect(x-r, y-r, r*2, r*2);
}

function draw() {
  const time = performance.now() / 1000;
  const camx = hero.x - W / S / 2, camy = hero.y - H / S / 2;
  cx.fillStyle = "#0a1214"; cx.fillRect(0, 0, W, H);
  cx.save(); cx.scale(S, S); cx.translate(-camx, -camy);
  cx.imageSmoothingEnabled = false;
  cx.drawImage(bg, 0, 0, LEVEL.w, LEVEL.h);
  for (const i of items) drawItem(cx, i, time);
  // кто ниже на экране, тот ближе и рисуется поверх
  [hero, ...zombies].sort((p, q) => p.y - q.y).forEach(o => o === hero ? drawHero(cx) : drawZombie(cx, o));
  cx.restore();

  // темнота рисуется в уменьшенном размере, поэтому края света мягкие
  const hx = W/2, hy = H/2 - 18*S;
  dx.setTransform(LOW,0,0,LOW,0,0);
  dx.globalCompositeOperation = "source-over"; dx.clearRect(0,0,W,H);
  dx.fillStyle = "rgba(3,8,14,.82)"; dx.fillRect(0,0,W,H);
  dx.globalCompositeOperation = "destination-out";
  glow(dx, hx, hy, 125*S, "0,0,0", .92);
  if (has.on) {
    const g = dx.createRadialGradient(hx,hy,0,hx,hy,300*S);
    g.addColorStop(0,"#000"); g.addColorStop(.6,"rgba(0,0,0,.85)"); g.addColorStop(1,"rgba(0,0,0,0)");
    for (const [spread, alpha] of [[.68,.55],[.5,1]]) {
      dx.globalAlpha = alpha; dx.fillStyle = g; dx.beginPath(); dx.moveTo(hx,hy);
      for (let k = 0; k <= 90; k++) {
        const a = view.a - spread + spread*2*k/90; let d = 0;
        while (d < 300 && !wall(hero.x+Math.cos(a)*d, hero.y+Math.sin(a)*d)) d += 3;
        d += 30;
        dx.lineTo(hx+Math.cos(a)*d*S, hy+Math.sin(a)*d*S);
      }
      dx.closePath(); dx.fill();
    }
    dx.globalAlpha = 1;
  }
  cx.imageSmoothingEnabled = true; cx.drawImage(dark, 0, 0, W, H);

  // цветные огни поверх темноты
  cx.save(); cx.globalCompositeOperation = "lighter";
  if (has.on) glow(cx, hx+Math.cos(view.a)*70*S, hy+Math.sin(view.a)*70*S, 120*S, "255,190,100", .09);
  cx.scale(S,S); cx.translate(-camx,-camy);
  glow(cx, 1277, 300, 60, has.key ? "110,255,80" : "255,60,45", .35);
  for (const i of items) {
    const d = Math.hypot(hero.x-i.x, hero.y-i.y);
    if (d > 230 || !sees(hero, i)) continue;
    if (i.c !== "K") { glow(cx, i.x, i.y, 20, "200,220,255", .14); continue; }
    const p = Math.max(0, Math.sin(time*2.5));
    glow(cx, i.x, i.y, 26, "60,210,255", .18 + p*.25);
    if (p > .85) { line(cx, [[i.x+3,i.y-13],[i.x+3,i.y-3]], "#dff", 1.5); line(cx, [[i.x-2,i.y-8],[i.x+8,i.y-8]], "#dff", 1.5); }
  }
  for (const z of zombies) if (z.goal) { cx.globalCompositeOperation = "source-over"; cx.font = "900 22px system-ui"; cx.textAlign = "center"; cx.fillStyle = "#ff4d3d"; cx.fillText("!", z.x, z.y-22); }
  cx.restore();
  $("light").classList.toggle("on", has.on);
}
