
(()=>{
'use strict'
const SKILLS=JSON.parse(document.getElementById('wheel').dataset.branches)
const R = { core: 78, sector: 205, sectorR: 62, area: 355, areaR: 40, leaf: 455, leafR: 5 };
const NS = "http://www.w3.org/2000/svg";
const svg = document.getElementById("wheel");
const el = (tag, attrs, parent = svg) => {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) {
    const v = String(attrs[k]);

    if (v.startsWith("var(")) e.style.setProperty(k, v); else e.setAttribute(k, v);
  }
  parent.appendChild(e); return e;
};
const pt = (r, a) => [r * Math.cos(a), r * Math.sin(a)];
const css = v => `var(${v})`;

const slots = SKILLS.reduce((n, s) => n + s.areas.reduce((m, a) => m + a.leaves.length, 0) + 1, 0);
const step = 2 * Math.PI / slots;
let slot = 0.5;
for (const s of SKILLS) {
  for (const a of s.areas) {
    a.leafAngles = a.leaves.map(() => -Math.PI / 2 + step * slot++);
    a.angle = (a.leafAngles[0] + a.leafAngles.at(-1)) / 2;
  }
  slot++;
  s.angle = (s.areas[0].leafAngles[0] + s.areas.at(-1).leafAngles.at(-1)) / 2;
}

const defs = el("defs", {});
SKILLS.forEach((s, i) => {
  const m = el("marker", { id: "arrow" + i, viewBox: "0 0 10 10", refX: 9, refY: 5,
    markerWidth: 7, markerHeight: 7, orient: "auto-start-reverse" }, defs);
  el("path", { d: "M0,0 L10,5 L0,10 z", fill: css(s.color) }, m);
});

[R.sector, R.area, R.leaf].forEach(r => el("circle", { r, class: "orbit-guide" }));

function arrow(g, r1, a1, r2, a2, i) {
  const [x1, y1] = pt(r1, a1), [x2, y2] = pt(r2, a2);
  el("line", { x1, y1, x2, y2, class: "link", stroke: css(SKILLS[i].color), "marker-end": `url(#arrow${i})` }, g);
}

function edgeArrow(g, rA, aA, radA, rB, aB, radB, i) {
  const [xa, ya] = pt(rA, aA), [xb, yb] = pt(rB, aB);
  const d = Math.hypot(xb - xa, yb - ya), ux = (xb - xa) / d, uy = (yb - ya) / d;
  const x1 = xa + ux * radA, y1 = ya + uy * radA, x2 = xb - ux * (radB + 2), y2 = yb - uy * (radB + 2);
  el("line", { x1, y1, x2, y2, class: "link", stroke: css(SKILLS[i].color), "marker-end": `url(#arrow${i})` }, g);
}
function wrap(textEl, label, maxChars, lineH) {
  const words = label.split(" "), lines = [];
  for (const w of words) {
    const last = lines.at(-1);
    if (last && (last + " " + w).length <= maxChars) lines[lines.length - 1] = last + " " + w; else lines.push(w);
  }
  lines.forEach((l, k) => el("tspan", { x: 0, dy: k === 0 ? -(lines.length - 1) * lineH / 2 : lineH }, textEl).textContent = l);
}

const branches = [];
SKILLS.forEach((s, i) => {
  const color = css(s.color);
  const g = el("g", { "data-branch": i });
  branches.push(g);
  edgeArrow(g, 0, s.angle, R.core, R.sector, s.angle, R.sectorR, i);
  s.areas.forEach(a => {
    edgeArrow(g, R.sector, s.angle, R.sectorR, R.area, a.angle, R.areaR, i);
    a.leafAngles.forEach(la => edgeArrow(g, R.area, a.angle, R.areaR, R.leaf, la, R.leafR, i));
  });

  const [sx, sy] = pt(R.sector, s.angle);
  const sn = el("g", { class: "node sector", role: "button", "aria-label": s.name, transform: `translate(${sx},${sy})`, tabindex: 0 }, g);
  el("title", {}, sn).textContent = s.name;
  el("circle", { r: R.sectorR, fill: color, "fill-opacity": .14, stroke: color }, sn);
  wrap(el("text", {}, sn), s.name, 12, 17);
  s.areas.forEach(a => {
    const [ax, ay] = pt(R.area, a.angle);
    const an = el("g", { class: "node area", transform: `translate(${ax},${ay})` }, g);
    el("title", {}, an).textContent = `${s.name} › ${a.name}`;
    el("circle", { r: R.areaR, fill: color, "fill-opacity": .10, stroke: color }, an);
    wrap(el("text", {}, an), a.name, 11, 13);
    a.leaves.forEach((leaf, k) => {
      const ang = a.leafAngles[k], deg = ang * 180 / Math.PI;
      const [lx, ly] = pt(R.leaf, ang);
      const ln = el("g", { class: "leaf" }, g);
      el("title", {}, ln).textContent = `${s.name} › ${a.name} › ${leaf}`;
      el("circle", { cx: lx, cy: ly, r: R.leafR, fill: color, stroke: css("--surface"), "stroke-width": 2 }, ln);

      const flip = Math.cos(ang) < 0;
      const t = el("text", { transform: `rotate(${flip ? deg + 180 : deg}) translate(${flip ? -(R.leaf + 12) : R.leaf + 12},0)`,
        style: `text-anchor:${flip ? "end" : "start"}` }, ln);
      t.textContent = leaf;
    });
  });
});

const core = el("g", { class: "node core", role:"button",tabindex:0,"aria-label":"Toggle wheel zoom","aria-pressed":"false" });
el("circle", { r: R.core, fill: css("--surface"), stroke: css("--ink"), "stroke-width": 2.5 }, core);
wrap(el("text", {}, core), "Robotics", 12, 18);


let selected=-1
const port=svg.parentElement
const sector=i=>branches[i].querySelector('.sector')
function highlight(i){
  branches.forEach((g,n)=>g.setAttribute('class',i<0?'':i===n?'on':'dim'))
}
function zoom(on,i=-1){
  port.classList.toggle('zoomed',on)
  core.setAttribute('aria-pressed',String(on))
  if(!on)return
  const a=i<0?0:SKILLS[i].angle
  const span=port.scrollWidth/1280
  const r=i<0?0:350
  port.scrollLeft=(port.scrollWidth-port.clientWidth)/2+r*Math.cos(a)*span
  port.scrollTop=(port.scrollHeight-port.clientHeight)/2+r*Math.sin(a)*span
}
function choose(i){
  selected=selected===i?-1:i
  branches.forEach((g,n)=>sector(n).setAttribute('aria-pressed',String(selected===n)))
  highlight(selected)
  if(port.clientWidth<720||port.classList.contains('zoomed'))zoom(selected>=0,selected)
}
function fit(){
  selected=-1
  branches.forEach((g,i)=>sector(i).setAttribute('aria-pressed','false'))
  highlight(-1)
  zoom(false)
}
branches.forEach((g,i)=>{
  sector(i).setAttribute('aria-pressed','false')
  g.onpointerenter=e=>{if(e.pointerType==='mouse')highlight(i)}
  g.onpointerleave=()=>highlight(selected)
  sector(i).onfocus=()=>highlight(i)
  sector(i).onblur=()=>highlight(selected)
  g.onclick=()=>choose(i)
  g.onkeydown=e=>{
    if(e.key==='Enter'||e.key===' '){e.preventDefault();choose(i)}
    if(e.key.startsWith('Arrow')){
       e.preventDefault()
       const n=(i+(['ArrowLeft','ArrowUp'].includes(e.key)?5:1))%6
       sector(n).focus({preventScroll:true})
       if(port.classList.contains('zoomed'))zoom(true,n)
    }
  }
})
core.onclick=()=>port.classList.contains('zoomed')?fit():zoom(true)
core.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();core.onclick()}}
svg.onclick=e=>{if(e.target===svg||e.target.classList.contains('orbit-guide'))fit()}
document.addEventListener('keydown',e=>{if(e.key==='Escape')fit()})
})()