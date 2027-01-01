// Вся графика игры. Логика и столкновения находятся в game.js.
const bg = document.createElement("canvas"), bx = bg.getContext("2d");
const BG = 2; // чёткость заготовки уровня
let view = { a: 0 }, walkers = new WeakMap();

const rnd = (x, y, n) => { const v = Math.sin(x * 127.1 + y * 311.7 + n * 74.7) * 43758.5453; return v - Math.floor(v); };
const wallAt = (x, y) => (LEVEL.map[y] || "")[x] === "#";
function box(g, x, y, w, h, r, fill, stroke) {
  g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = 1.5; g.stroke(); }
}
function oval(g, x, y, rx, ry, fill) { g.fillStyle = fill; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 6.29); g.fill(); }
function line(g, pts, color, w) { g.strokeStyle = color; g.lineWidth = w; g.lineCap = "round"; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke(); }

function floorTile(g, x, y) {
  const X = x * T, Y = y * T, corridor = y >= 6 && y <= 8;
  const v = rnd(x, y, 1) * 10;
  g.fillStyle = corridor ? `rgb(${82+v},${90+v},${86+v})` : `rgb(${96+v},${102+v},${92+v})`;
  g.fillRect(X, Y, T, T);
  g.strokeStyle = "#0003"; g.lineWidth = 1; g.strokeRect(X + .5, Y + .5, T - 1, T - 1);
  g.fillStyle = "#ffffff0d"; g.fillRect(X + 2, Y + 2, T - 4, 1);
  for (let i = 0; i < 7; i++) { g.fillStyle = i % 2 ? "#0002" : "#fff1"; g.fillRect(X + rnd(x,y,i+2) * 38, Y + rnd(x,y,i+12) * 38, 2, 2); }
  if (rnd(x,y,30) > .86) line(g, [[X+4, Y+rnd(x,y,31)*36], [X+14, Y+10+rnd(x,y,32)*20], [X+22, Y+8+rnd(x,y,33)*24], [X+35, Y+rnd(x,y,34)*38]], "#1c232288", 1);
  if (rnd(x,y,40) > .9) oval(g, X+20, Y+20, 8+rnd(x,y,41)*10, 5+rnd(x,y,42)*8, "#23201433");
  if (rnd(x,y,50) > .88) for (let i = 0; i < 2; i++) { g.save(); g.translate(X+10+i*15, Y+12+rnd(x,y,51+i)*18); g.rotate(rnd(x,y,53+i)*6); box(g,-5,-7,10,13,1,"#b9bdae99"); line(g,[[-3,-3],[3,-3]],"#0005",1); line(g,[[-3,0],[2,0]],"#0005",1); g.restore(); }
  else if (rnd(x,y,60) > .91) for (let i = 0; i < 6; i++) box(g, X+rnd(x,y,61+i)*32, Y+rnd(x,y,71+i)*32, 3+rnd(x,y,i)*5, 3+rnd(i,x,y)*4, 1, "#2e3734");
  if (corridor && y !== 7) { g.fillStyle = "#c9a93a66"; g.fillRect(X, y === 6 ? Y+31 : Y+6, T, 3); }
  if (corridor && y === 7 && x % 3 === 0) { g.fillStyle = "#d8ded844"; g.fillRect(X+8, Y+19, 22, 3); }
}

function wallTile(g, x, y) {
  const X = x * T, Y = y * T, m = 7, w = T - m * 2;
  const L = wallAt(x-1,y), R = wallAt(x+1,y), U = wallAt(x,y-1), D = wallAt(x,y+1);
  const parts = [[m, m, w, w]];
  if (L) parts.push([0, m, m+1, w]); if (R) parts.push([T-m-1, m, m+1, w]);
  if (U) parts.push([m, 0, w, m+1]); if (D) parts.push([m, T-m-1, w, m+1]);
  g.fillStyle = "#0006"; parts.forEach(([a,b,c,d]) => g.fillRect(X+a+4, Y+b+5, c, d));
  g.fillStyle = "#172523"; parts.forEach(([a,b,c,d]) => g.fillRect(X+a-2, Y+b-2, c+4, d+4));
  g.fillStyle = "#6f8a82"; parts.forEach(([a,b,c,d]) => g.fillRect(X+a, Y+b, c, d));
  g.fillStyle = "#86a298"; g.fillRect(X+m+4, Y+m+4, w-8, w-8);
  if (L || R) line(g, [[X+(L?0:m+4), Y+T/2], [X+(R?T:T-m-4), Y+T/2]], "#3f5751", 2);
  if (U || D) line(g, [[X+T/2, Y+(U?0:m+4)], [X+T/2, Y+(D?T:T-m-4)]], "#3f5751", 2);
  if (rnd(x,y,80) > .7) oval(g, X+14+rnd(x,y,81)*12, Y+14+rnd(x,y,82)*12, 5, 4, "#3a4a4499");
  if (rnd(x,y,83) > .85) line(g, [[X+12,Y+10],[X+20,Y+19],[X+17,Y+29]], "#1a2624", 1);
}

function decor(g) {
  // проёмы
  LEVEL.map.forEach((r, y) => [...r].forEach((c, x) => {
    if (c !== "." || !wallAt(x-1,y) || !wallAt(x+1,y)) return;
    const X = x*T, Y = y*T;
    box(g, X-4, Y+11, 7, 18, 2, "#b9a064", "#241f10"); box(g, X+T-3, Y+11, 7, 18, 2, "#b9a064", "#241f10");
    g.fillStyle = "#c9a93a55"; for (let i = 4; i < 36; i += 10) g.fillRect(X+i, Y+18, 6, 4);
  }));
  // кабели, трубы, каталка, терминалы — только декор, проходить не мешают
  const cable = (pts) => { line(g, pts, "#101614", 4); line(g, pts, "#5d2f2a", 2); };
  cable([[45,330],[110,318],[170,342],[240,322],[300,338]]);
  cable([[690,245],[760,262],[800,244],[905,258],[980,243]]);
  cable([[1060,55],[1040,90],[1075,130],[1050,190]]);
  for (const y of [209, 351]) { line(g, [[46,y],[108,y]], "#8a7558", 5); line(g, [[600,y],[730,y]], "#8a7558", 5); for (const x of [60,100,620,700]) box(g,x,y-5,6,10,1,"#453a2c"); }
  for (const [x,y] of [[5,0],[12,0],[24,9],[2,15],[15,9]]) { const X=x*T, Y=y*T; box(g,X+8,Y+9,24,22,3,"#1b2422","#93aaa2"); box(g,X+11,Y+12,18,11,2,"#2d7f72"); line(g,[[X+13,Y+16],[X+24,Y+16]],"#aef5dd",1); oval(g,X+27,Y+27,2,2,"#ff5a43"); }
  for (const [x,y] of [[9,6],[20,8],[12,12]]) { g.save(); g.translate(x*T,y*T+20); g.rotate(.3); box(g,-16,-10,34,20,4,"#3e4b49","#a5b5ae"); for (const a of [-14,14]) for (const b of [-12,12]) oval(g,a,b,3,3,"#111"); g.restore(); }
}

function furniture(g, c, x, y) {
  const X = x*T, Y = y*T;
  box(g, X+6, Y+6, 32, 34, 5, "#0006");
  if (c === "B") {
    box(g, X+5, Y+2, 30, 36, 4, "#4d5b59", "#b7c6c0"); box(g, X+8, Y+5, 24, 30, 3, "#c4cbc0");
    box(g, X+11, Y+7, 18, 9, 4, "#eef0e8", "#8d958c"); box(g, X+8, Y+19, 24, 16, 2, "#47707a");
    line(g, [[X+9,Y+23],[X+31,Y+21]], "#8fb5bb", 2); oval(g, X+24, Y+29, 5, 3, "#3a2e1e66");
  } else {
    box(g, X+3, Y+3, 34, 33, 3, "#56645f", "#a9bab3"); box(g, X+6, Y+6, 13, 26, 2, "#465350", "#222c2a"); box(g, X+21, Y+6, 13, 26, 2, "#465350", "#222c2a");
    box(g, X+15, Y+17, 2, 7, 1, "#d8c57a"); box(g, X+23, Y+17, 2, 7, 1, "#d8c57a");
    box(g, X+14, Y+9, 12, 9, 1, "#d9ded8"); line(g,[[X+20,Y+11],[X+20,Y+16]],"#c23b32",2); line(g,[[X+17,Y+13.5],[X+23,Y+13.5]],"#c23b32",2);
  }
}

function buildScene() {
  const cols = LEVEL.map[0].length, rows = LEVEL.map.length;
  bg.width = cols*T*BG; bg.height = rows*T*BG; bx.setTransform(BG,0,0,BG,0,0);
  LEVEL.map.forEach((r,y) => [...r].forEach((c,x) => floorTile(bx,x,y)));
  LEVEL.map.forEach((r,y) => [...r].forEach((c,x) => { if (c === "#") wallTile(bx,x,y); }));
  decor(bx);
  LEVEL.map.forEach((r,y) => [...r].forEach((c,x) => { if (c === "B" || c === "C") furniture(bx,c,x,y); }));
  view = { a: hero.a }; walkers = new WeakMap();
}

// шаг ног зависит от пройденного расстояния
function gait(o) {
  let w = walkers.get(o);
  if (!w) walkers.set(o, w = { x: o.x, y: o.y, p: 0, k: 0, a: o.a });
  const d = Math.hypot(o.x-w.x, o.y-w.y); w.x = o.x; w.y = o.y;
  w.p += d * .17; w.k += ((d > .05 ? 1 : 0) - w.k) * .15;
  w.a += Math.atan2(Math.sin(o.a-w.a), Math.cos(o.a-w.a)) * .2;
  return w;
}

function drawHero(g) {
  const w = gait(hero), s = Math.sin(w.p) * 8 * w.k;
  view.a = w.a;
  g.save(); g.translate(hero.x, hero.y);
  oval(g, 3, 5, 15, 14, "#0007"); g.rotate(w.a);
  oval(g, s, -7, 7, 4.5, "#151b22"); oval(g, -s, 7, 7, 4.5, "#151b22");
  box(g, -13, -8, 8, 16, 3, "#6b5b36", "#241d0e");
  oval(g, -1, 0, 8, 14, hitCd > .8 ? "#c0392f" : "#34496b");
  line(g, [[0,-11],[6-s*.4,-14],[11-s*.4,-11]], "#34496b", 6); oval(g, 12-s*.4, -10.5, 3, 3, "#d9ab86");
  line(g, [[0,11],[8,13],[13,7]], "#34496b", 6); oval(g, 13, 7, 3.2, 3.2, "#d9ab86");
  if (has.light) { box(g, 13, 4, 11, 6, 2, "#222", "#99a"); oval(g, 24, 7, 2, 3, has.on ? "#fff3b0" : "#555"); }
  oval(g, 1, 0, 8, 7.5, "#d9ab86"); oval(g, -.5, 0, 7.5, 7.8, "#1b1512"); oval(g, 6, 0, 2, 4, "#d9ab86");
  g.restore();
}

function drawZombie(g, z) {
  const w = gait(z), s = Math.sin(w.p) * 6 * w.k;
  g.save(); g.translate(z.x, z.y);
  oval(g, 3, 5, 15, 14, "#0007"); g.rotate(w.a);
  oval(g, s, -6, 7, 4.5, "#26241d"); oval(g, -s, 7, 7, 4.5, "#26241d");
  oval(g, -1, 0, 9, 14, "#87907c"); line(g, [[-5,-8],[1,-3],[-3,4]], "#4a4f42", 2);
  line(g, [[0,-11],[9,-12+s*.3],[17,-7+s*.3]], "#7f9a62", 5); line(g, [[0,11],[8,13-s*.3],[14,9-s*.3]], "#7f9a62", 5);
  oval(g, 5, 1, 7.5, 7, "#8ea36b"); oval(g, 3, -2, 4, 3, "#3b3a2c"); oval(g, 10, -2, 1.5, 1.5, "#ffd34d"); oval(g, 10, 3, 1.5, 1.5, "#ffd34d");
  g.restore();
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

function exitDoor(g) {
  LEVEL.map.forEach((r,y) => { const x = r.indexOf("L"); if (x < 0) return;
    const X = x*T, Y = y*T, c = has.key ? "#7ee04a" : "#e0483a";
    box(g, X+4, Y-4, 30, 48, 3, "#28302f", "#aab8b2"); box(g, X+9, Y+1, 20, 18, 2, "#3f4c4a"); box(g, X+9, Y+22, 20, 17, 2, "#3f4c4a");
    box(g, X-1, Y+13, 6, 14, 2, "#111", c); oval(g, X+2, Y+20, 2, 3, c);
  });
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
  cx.drawImage(bg, 0, 0, bg.width / BG, bg.height / BG);
  exitDoor(cx);
  for (const i of items) drawItem(cx, i, time);
  for (const z of zombies) drawZombie(cx, z);
  drawHero(cx);
  cx.restore();

  // темнота рисуется в уменьшенном размере, поэтому края света мягкие
  const hx = W/2, hy = H/2;
  dx.setTransform(LOW,0,0,LOW,0,0);
  dx.globalCompositeOperation = "source-over"; dx.clearRect(0,0,W,H);
  dx.fillStyle = "rgba(3,10,18,.89)"; dx.fillRect(0,0,W,H);
  dx.globalCompositeOperation = "destination-out";
  glow(dx, hx, hy, 125*S, "0,0,0", .92);
  if (has.on) {
    const g = dx.createRadialGradient(hx,hy,0,hx,hy,300*S);
    g.addColorStop(0,"#000"); g.addColorStop(.6,"rgba(0,0,0,.85)"); g.addColorStop(1,"rgba(0,0,0,0)");
    for (const [spread, alpha] of [[.68,.55],[.5,1]]) {
      dx.globalAlpha = alpha; dx.fillStyle = g; dx.beginPath(); dx.moveTo(hx,hy);
      for (let k = 0; k <= 90; k++) {
        const a = view.a - spread + spread*2*k/90; let d = 0;
        while (d < 300 && !solid(hero.x+Math.cos(a)*d, hero.y+Math.sin(a)*d)) d += 3;
        d += 18;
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
  LEVEL.map.forEach((r,y) => { const x = r.indexOf("L"); if (x >= 0) glow(cx, x*T+2, y*T+20, 55, has.key ? "110,255,80" : "255,60,45", .32); });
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
