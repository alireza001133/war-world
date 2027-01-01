// انیمیشن زندهٔ عملیات بر اساس S.flights سرور
(() => {
  if (typeof mapG === 'undefined') return;
  const g = mapG.append('g').style('pointer-events', 'none');
  const hud = document.createElement('div');
  hud.style.cssText = 'position:fixed;left:8px;right:8px;top:calc(110px + env(safe-area-inset-top,0px));z-index:30;pointer-events:none;direction:rtl;font-size:12px;color:#fff';
  document.body.appendChild(hud);
  const NAME = {missile:'موشک کروز',rocket:'راکت',ballistic:'بالستیک',fighter:'جنگنده',bomber:'بمب‌افکن',ship:'ناو',tank:'تانک',soldier:'پیاده‌نظام'};
  const SHAPE = {
    missile:'M12 0L6 3H-8L-12 6V-6L-8-3H6Z',
    fighter:'M13 0L2 2L-4 10H-7L-4 2L-9 2L-12 5V-5L-9-2L-4-2L-7-10H-4L2-2Z',
    bomber:'M11 0L4 3L-2 14H-7L-4 3H-11V-3H-4L-7-14H-2L4-3Z',
    ship:'M14 0L6 6H-12V-6H6ZM-6-2H3V2H-6Z',
    tank:'M-11-7H9V7H-11ZM0-2H16V2H0Z',
    soldier:'M8 0a3 3 0 1 0 .1 0ZM-2-6a3 3 0 1 0 .1 0ZM-2 6a3 3 0 1 0 .1 0Z'
  };
  const live = new Map(), done = new Set();
  let seen = null, offset = 0, centers = null;
  const center = cc => {
    if (!centers && geoFeatures.length) centers = new Map(geoFeatures.map(f => [String(f.id).padStart(3,'0'), geoPath.centroid(f)]));
    return centers && centers.get(cc);
  };
  function boom(x, y, s) {
    const e = g.append('g').attr('transform', `translate(${x},${y}) scale(${s})`);
    [['#fff',14],['#ffb020',28],['#e5484d',44]].forEach(([col,r],i) =>
      e.append('circle').attr('r',2).attr('fill',col).attr('opacity',.9)
        .transition().delay(i*90).duration(800).attr('r',r).attr('opacity',0));
    for (let i=0;i<14;i++) { const a=Math.random()*6.28, d=25+Math.random()*35;
      e.append('circle').attr('r',2.5).attr('fill','#ffd27a')
        .transition().duration(900).attr('cx',Math.cos(a)*d).attr('cy',Math.sin(a)*d).attr('opacity',0); }
    setTimeout(() => e.remove(), 1300);
  }
  function add(f) {
    if (['fighter','bomber'].includes(f.k) && (f.from===S.me.cc || f.cc===S.me.cc)) window.sfx?.('jet');
    let a = center(f.from), b = f.back && projection(f.back); if (f.ret && b) { const t = a; a = b; b = center(f.cc); } else b = (f.pt && projection(f.pt)) || (f.tk && window.bpos?.(f.cc, f.tk)) || center(f.cc); if (!a || !b) return;
    const route = f.k === 'ship' && window.seaPath?.(f.from, f.pt || d3.geoNaturalEarth1 && projection.invert(b));
    if (f.k === 'ship' && !route) return;
    if (f.ret && !f.back) a = center(f.from);
    if (route) { a = route[0]; b = route[route.length-1]; }
    const dx=b[0]-a[0], dy=b[1]-a[1], lift = {missile:.25,rocket:.15,ballistic:.8,fighter:.25,bomber:.2,ship:.15}[f.k] || .04;
    const c = [(a[0]+b[0])/2, Math.max(10, Math.min(a[1],b[1]) - Math.hypot(dx,dy)*lift)];
    g.raise();
    const root = g.append('g');
    const path = root.append('path').attr('d', route ? 'M' + route.join('L') : `M${a}Q${c} ${b}`).attr('fill','none')
      .attr('stroke', f.from===S.me.cc?'#e9b85c':'#e46d72').attr('stroke-dasharray','5 5').attr('vector-effect','non-scaling-stroke');
    const trail = root.append('g');
    const ring = root.append('circle').attr('cx',b[0]).attr('cy',b[1]).attr('fill','none').attr('stroke','#ff4d4f').attr('stroke-width',2).attr('vector-effect','non-scaling-stroke');
    const icon = root.append('g');
    icon.append('image').attr('href', window.SPR?.[f.k] || window.SPR?.soldier).attr('x',-18).attr('y',-18).attr('width',36).attr('height',36).attr('transform',`rotate(${{missile:-150,fighter:-145,bomber:-145,rocket:150,ballistic:150}[f.k]||0})`);
    live.set(f.id, {f, b, root, path, trail, ring, icon, puff:0});
  }
  function frame(t) {
    if (typeof S !== 'undefined' && S) {
      if (S !== seen) { seen = S; offset = S.now - Date.now(); }
      const now = Date.now() + offset;
      S.flights.forEach(f => { if (!live.has(f.id) && !done.has(f.id) && f.at > now) add(f); });
      const k = d3.zoomTransform(svg.node()).k;
      const box = svg.node().getBoundingClientRect().width || 1000;
      const s = Math.min(2.2, 700/box) / Math.pow(k,.7);
      const rows = [];
      for (const [id,o] of live) {
        const p = Math.min(1, Math.max(0,(now-o.f.start)/(o.f.at-o.f.start)));
        const len = o.path.node().getTotalLength();
        const pt = o.path.node().getPointAtLength(len*p), next = o.path.node().getPointAtLength(Math.min(len,len*p+1));
        const prev = o.path.node().getPointAtLength(Math.max(0,len*p-1));
        const ang = Math.atan2(next.y-prev.y, next.x-prev.x)*180/Math.PI;
        o.icon.attr('transform',`translate(${pt.x},${pt.y}) rotate(${['missile','rocket','ballistic','fighter','bomber'].includes(o.f.k)?ang:0}) scale(${s})`);
        o.ring.attr('r', (8 + (t/40)%18)*s).attr('opacity', 1-((t/40)%18)/18);
        if (t-o.puff > 90 && p < 1) { o.puff = t;
          o.trail.append('circle').attr('cx',pt.x).attr('cy',pt.y).attr('r',3*s)
            .attr('fill', ['missile','rocket','ballistic'].includes(o.f.k)?'#ff9f43':o.f.k==='ship'?'#8fd3ff':'#c9d4df')
            .transition().duration(1100).attr('r',7*s).attr('opacity',0).remove(); }
        const mine = o.f.from===S.me.cc, incoming = o.f.cc===S.me.cc;
        if (!o.f.ret && (mine || incoming)) rows.push(`<div style="background:${incoming?'#a3262ccc':'#111f30cc'};border-radius:8px;padding:5px 9px;margin-bottom:4px">${incoming?'⚠️ حمله به کشور تو':'اعزام به '+(countryNames[o.f.cc]||o.f.cc)} · ${NAME[o.f.k]||o.f.k} × ${Number(o.f.n)} · ${Math.max(0,Math.ceil((o.f.at-now)/1000))} ثانیه</div>`);
        if (p >= 1 && o.f.ret) { done.add(id); o.root.remove(); live.delete(id); continue; }
        if (p >= 1) {
          if (['fighter','bomber'].includes(o.f.k)) for (let i=1;i<6;i++) setTimeout(() => boom(o.b[0]+(Math.random()-.5)*30*s, o.b[1]+(Math.random()-.5)*20*s, s*.7), i*180);
          window.sfx?.('boom'); boom(o.b[0], o.b[1], s*({rocket:.8,ballistic:2.6}[o.f.k]||1.3));
          if (o.f.k==='bomber') g.append('image').attr('href','/models/bomb.png').attr('x',o.b[0]-12*s).attr('y',o.b[1]-60*s).attr('width',24*s).attr('height',14*s).transition().duration(700).attr('y',o.b[1]).remove(); done.add(id); o.root.remove(); live.delete(id);
          if (mine || incoming) { navigator.vibrate?.(200); notify('💥 ' + (NAME[o.f.k]||'نیرو') + ' به مقصد رسید'); setTimeout(() => send({t:'sync'}), 1500); }
        }
      }
      const html = rows.slice(0,3).join(''); if (hud.innerHTML !== html) hud.innerHTML = html;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
