(()=>{
const F=['آیین خورشید','آیین ماه','آیین کوهستان','آیین دریا','بی‌دین‌مداری'];
const ST={hormuz:'تنگه هرمز',suez:'کانال سوئز',bosphorus:'تنگه بسفر',malacca:'تنگه مالاکا',gibraltar:'جبل‌الطارق',panama:'کانال پاناما'};
const btn=document.createElement('button');btn.dataset.tab='people';btn.textContent='👥 مردم';
btn.onclick=()=>{tab='people';render()};document.querySelector('#nav').prepend(btn);
let dirty=false;
function people(){
  if(dirty&&document.querySelector('#pPetrol'))return;
  const me=S.country,v=S.world.find(x=>x.code===selected),ruled=v&&v.ruler===S.me.cc;
  const t=ruled?v:me,p=t.policy||{petrol:50,bread:50,faith:0},other=v&&v.code!==S.me.cc;
  const slider=(id,label,val,max)=>`<div>${label}: <b id="${id}V">${val}</b><input id="${id}" type="range" min="0" max="${max}" value="${val}" style="width:100%" oninput="document.getElementById('${id}V').textContent=this.value"></div>`;
  panel(`<h3>مردم ${esc(ruled?t.name:'کشور تو')}</h3>
  <p>جمعیت ${fmt(t.population)} · رضایت ${pct(t.satisfaction)} · دین ${F[p.faith]}</p>
  ${me.ruler?`<p class="red">کشورت اشغال شده. مقاومت: ${pct(me.resist)}</p><button onclick="send({t:'resist'})">تقویت مقاومت (۱۰۰ طلا، ۱۰ سرباز)</button> <button onclick="send({t:'uprising'})">قیام</button>`:''}
  ${slider('pPetrol','قیمت بنزین',p.petrol,100)}${slider('pBread','قیمت نان',p.bread,100)}${slider('pTax','مالیات',ruled?12:me.tax,35)}
  <p>دین رسمی <select id="pFaith" class="field">${F.map((n,i)=>`<option value="${i}" ${i===p.faith?'selected':''}>${n}</option>`).join('')}</select></p>
  <button class="primary" id="pSave">اعمال</button>
  <p class="small">۵۰ یعنی قیمت عادی. گرانی پول می‌آورد ولی مردم ناراضی می‌شوند.</p>
  <p>تجارت دریایی: ${me.tradeRate||0} طلا در دقیقه با ${fmt(me.partners)} کشور ${me.buildings.port?'':'(بندر بساز)'}</p>
  <button onclick="send({t:'build',k:'port'})">⚓ بندر (۴۰۰ طلا)</button> <button onclick="send({t:'build',k:'silo'})">🚀 سیلو موشک (۶۰۰ طلا، ۵۰ نفت)</button>
  ${other?`<p>${esc(v.name)}: پدافند سطح ${fmt(v.b.defense)}، ${fmt((v.b.defense||0)-(v.dh||0))} موشک تا نابودی</p><button onclick="send({t:'sanction',cc:'${v.code}'})">${(me.sanctions||[]).includes(v.code)?'برداشتن تحریم':'تحریم'}</button> <button id="pHit">موشک به پدافند</button>`:''}
  <h3>تنگه‌ها</h3>${Object.entries(ST).map(([k,n])=>`<button onclick="send({t:'strait',id:'${k}'})">${n}: ${S.straits?.[k]?'⛔ بسته':'باز'}</button>`).join(' ')}`);
  const $i=id=>document.getElementById(id);
  document.querySelectorAll('#pPetrol,#pBread,#pTax,#pFaith').forEach(e=>e.addEventListener('input',()=>dirty=true));
  $i('pSave').onclick=()=>{dirty=false;send({t:'policy',cc:t.code,petrol:+$i('pPetrol').value,bread:+$i('pBread').value,faith:+$i('pFaith').value,...(!ruled||$i('pTax').value!=12?{tax:+$i('pTax').value}:{})})};
  if($i('pHit'))$i('pHit').onclick=()=>{const n=Number(prompt('چند موشک؟',v.b.defense||1));if(n>0)send({t:'attack',cc:v.code,k:'missile',n,target:'defense'})};
}
const oldRender=render;render=function(){if(S&&tab==='people'){setActive();switchStage();people()}else{dirty=false;oldRender()}};
const oldPaint=paintMap;paintMap=function(){oldPaint();if(!S)return;mapG.selectAll('path.country').style('fill',d=>{const v=S.world.find(x=>x.code===String(d.id).padStart(3,'0'));return v?.ruler?(v.ruler===S.me.cc?'#1f7a5f':'#7a3b6b'):null})};
})();

(()=>{
const N={government:'دولت',factory:'کارخانه',farm:'مزرعه',rig:'نفت',mine:'معدن',warehouse:'انبار',power:'نیروگاه',defense:'پدافند',port:'بندر',silo:'سیلو'};
const I={government:'🏛',factory:'🏭',farm:'🌾',rig:'🛢',mine:'⛏',warehouse:'📦',power:'⚡',defense:'🛡',port:'⚓',silo:'🚀'};
const W={rocket:'راکت',missile:'کروز',ballistic:'بالستیک',fighter:'جنگنده',bomber:'بمب‌افکن'};
const st=document.createElement('style');st.textContent='#panel~* button,.rbar button{font-size:13px;padding:7px 10px}';document.head.appendChild(st);
const g=mapG.append('g'),box=(css)=>{const e=document.createElement('div');e.style.cssText='position:fixed;z-index:46;direction:rtl;color:#fff;background:#111f30f2;border-radius:10px;padding:6px;'+css;document.body.appendChild(e);return e};
const bar=box('left:6px;right:6px;top:calc(100px + env(safe-area-inset-top,0px));display:flex;gap:6px;overflow-x:auto;white-space:nowrap'),card=box('max-height:34vh;overflow:auto;left:8px;right:8px;bottom:calc(72px + env(safe-area-inset-bottom,0px));display:none');
bar.className='rbar';let mode=null;
const btn=(el,text,fn)=>{const b=document.createElement('button');b.textContent=text;b.onclick=fn;el.appendChild(b)};
const open=(title,list)=>{card.replaceChildren(Object.assign(document.createElement('div'),{textContent:title}));list.forEach(a=>btn(card,...a));btn(card,'✕',()=>card.style.display='none');card.style.display='block'};
const feat=code=>geoFeatures.find(f=>String(f.id).padStart(3,'0')===code);
const say=(o,m)=>{send(o);mode=null;card.style.display='none';if(m)notify(m)};
btn(bar,'🏗 ساخت',()=>open('چه چیزی؟',Object.keys(N).map(k=>[I[k]+N[k],()=>{mode={t:'site_new',k};card.style.display='none';notify('روی خاک خودت بزن')}])));
btn(bar,'🏘 ساختمان‌هام',()=>{const me=S.world.find(c=>c.code===S.me.cc);open('برای ارتقا یا جابه‌جایی بزن',(me.sites||[]).map(x=>[`${N[x.k]} · سطح ${x.l}`,()=>tap(me,x,true)]))});
btn(bar,'🛣 جاده',()=>{mode={t:'road2'};notify('نقطه‌ی شروع را بزن')});
svg.node().addEventListener('click',e=>{if(!mode||!S)return;e.stopPropagation();e.preventDefault();
  const p=projection.invert(d3.pointer(e,mapG.node())),f=feat(S.me.cc);if(!p||!f||!d3.geoContains(f,p))return notify('فقط داخل کشور خودت');
  if(mode.t==='road2'){if(!mode.a){mode.a=p;return notify('نقطه‌ی پایان را بزن')}return say({t:'road2',a:mode.a,b:p},'جاده ساخته شد')}
  say({...mode,p})},true);
function tap(c,x,mine){
  const title=`${I[x.k]} ${N[x.k]} · سطح ${x.l}`;
  if(mine)return open(title,[['ارتقا',()=>say({t:'site_up',id:x.id})],['جابه‌جایی',()=>{mode={t:'site_move',id:x.id};card.style.display='none';notify('جای جدید را بزن')}]]);
  open(title,Object.entries(W).map(([k,n])=>[`${n} (${S.country.units[k]||0})`,()=>{const q=Number(prompt('چند تا؟',x.l));if(q>0)say({t:'attack',cc:c.code,k,n:q,site:x.id},'عملیات آغاز شد')}]));
}
const SP=k=>({port:SPR.ship,silo:SPR.ballistic}[k]||SPR[k]);
const main=f=>{let q=f.geometry;if(q.type==='MultiPolygon')q={type:'Polygon',coordinates:q.coordinates.reduce((a,b)=>d3.geoArea({type:'Polygon',coordinates:b})>d3.geoArea({type:'Polygon',coordinates:a})?b:a)};return q};
function draw(){
  g.selectAll('*').remove();const m=mapG.node().getScreenCTM();if(!S||!m)return;g.raise();const u=1/m.a;
  const el=(tag,attrs,par=g)=>{const e=par.append(tag);for(const k in attrs)e.attr(k,attrs[k]);return e};
  const label=(x,y,s,size,color='#fff')=>el('text',{x,y,'text-anchor':'middle','font-size':size*u,'font-weight':800,fill:color,stroke:'#000','stroke-width':3*u,'paint-order':'stroke'}).text(s).style('pointer-events','none');
  const icon=(p,href,lvl,fn,size=38)=>{const e=el('g',{});el('circle',{cx:p[0],cy:p[1],r:size*.52*u,fill:'#0b1626cc',stroke:'#e9b85c','stroke-width':1.5*u},e);el('image',{href,x:p[0]-size*.5*u,y:p[1]-size*.5*u,width:size*u,height:size*u},e);
    el('circle',{cx:p[0]+size*.42*u,cy:p[1]+size*.34*u,r:9*u,fill:'#e9b85c'},e);el('text',{x:p[0]+size*.42*u,y:p[1]+size*.34*u+4*u,'text-anchor':'middle','font-size':12*u,'font-weight':900,fill:'#111'},e).text(lvl);
    e.style('cursor','pointer').on('click',ev=>{if(mode)return;ev.stopPropagation();fn()});return e};
  for(const c of S.world){const f=feat(c.code);if(!f)continue;const mine=c.code===S.me.cc,shape=main(f),mid=geoPath.centroid(shape),[[x0,y0],[x1,y1]]=geoPath.bounds(shape),wide=(x1-x0)/u;
    const focus=mine||c.code===selected;
    if(focus){
      for(const l of c.lines||[]){const a=projection(l[0]),b=projection(l[1]);el('line',{x1:a[0],y1:a[1],x2:b[0],y2:b[1],stroke:'#222','stroke-width':6*u,'stroke-linecap':'round'});el('line',{x1:a[0],y1:a[1],x2:b[0],y2:b[1],stroke:'#e9d08a','stroke-width':2*u,'stroke-dasharray':`${5*u} ${4*u}`})}
      const list=c.sites||[];
      if(wide<130){if(list.length)icon(mid,SPR.government,list.length,()=>home(c.code))}
      else{const cols=Math.ceil(Math.sqrt(list.length||1));list.forEach((x,i)=>{const p=x.p?projection(x.p):[mid[0]+(i%cols-(cols-1)/2)*46*u,mid[1]+(Math.floor(i/cols)-(cols-1)/2)*60*u];
        if(x.k==='defense'&&x.p&&mine){const e=projection([x.p[0],x.p[1]+2+x.l*.3]);el('circle',{cx:p[0],cy:p[1],r:Math.hypot(e[0]-p[0],e[1]-p[1]),fill:'#4aa8ff22',stroke:'#4aa8ff','stroke-width':u}).style('pointer-events','none')}
        icon(p,SP(x.k),x.l,()=>tap(c,x,mine),30);if(wide>260)label(p[0],p[1]+27*u,N[x.k],10)})}
    }
    if(c.satisfaction<45&&(mine||!c.bot)){const level=c.satisfaction<18?2:c.satisfaction<30?1:0,color=['#ffd23f','#ff8c1a','#ff2d2d'][level],p=wide<130?[mid[0],mid[1]-38*u]:[mid[0]-135*u,mid[1]];
      const ring=el('circle',{cx:p[0],cy:p[1],r:20*u,fill:color+'55',stroke:color,'stroke-width':3*u});el('animate',{attributeName:'r',values:`${18*u};${38*u};${18*u}`,dur:'1.2s',repeatCount:'indefinite'},ring);
      for(let i=0;i<=level*2;i++)el('image',{href:SPR.soldier,x:p[0]+(i%3-1)*14*u-12*u,y:p[1]+Math.floor(i/3)*12*u-16*u,width:24*u,height:24*u}).style('pointer-events','none');
      if(level===2)label(p[0]+22*u,p[1]-14*u,'🔥',26);
      label(p[0],p[1]-30*u,['ناراضی','اعتراض','شورش!'][level],15,color);
      if(mine)ring.style('cursor','pointer').on('click',ev=>{ev.stopPropagation();unrest()})}
  }
}
const unrest=()=>open('اعتراض مردم',[['گفت‌وگو (۱۵۰ طلا)',()=>say({t:'calm',how:'talk'})],['سرکوب (۵ سرباز، بعداً بدتر)',()=>say({t:'calm',how:'force'})],['تغییر قیمت‌ها',()=>{tab='people';render()}]]);
function home(code){const f=feat(code);if(!f)return;const [[a,b],[c,d]]=geoPath.bounds(main(f)),k=Math.max(1,Math.min(30,.85*Math.min(1000/(c-a),560/(d-b))));const z=d3.zoom().scaleExtent([1,30]).on('zoom',e=>mapG.attr('transform',e.transform));svg.call(z);svg.call(z.transform,d3.zoomIdentity.translate(500-k*(a+c)/2,280-k*(b+d)/2).scale(k))}
btn(bar,'🎯 خانه',()=>home(S.me.cc));
let raf;new MutationObserver(()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(draw)}).observe(mapG.node(),{attributes:true,attributeFilter:['transform']});
const MAIN=['map','people','military','economy','more'];let all=false,first=true;
const nav=document.querySelector('#nav'),tgl=document.createElement('button');tgl.textContent='☰ همه';tgl.onclick=()=>{all=!all;menu()};
const menu=()=>{nav.querySelectorAll('button[data-tab]').forEach(e=>e.style.display=all||MAIN.includes(e.dataset.tab)||e.dataset.tab===tab?'':'none');MAIN.slice().reverse().forEach(k=>{const e=nav.querySelector(`[data-tab="${k}"]`);if(e)nav.prepend(e)});nav.appendChild(tgl);tgl.style.display=''};
const spark=(name,v)=>{if(v.length<2)return `<div>${name}: هنوز داده کم است</div>`;const lo=Math.min(...v),r=Math.max(...v)-lo||1;return `<div>${name}: ${fmt(v[v.length-1])}<svg viewBox="0 0 100 30" style="width:100%;height:40px" preserveAspectRatio="none"><polyline fill="none" stroke="#2ee6a6" stroke-width="1.5" points="${v.map((y,i)=>`${i*100/(v.length-1)},${28-(y-lo)/r*26}`).join(' ')}"/></svg></div>`};
const old=render;render=function(){if(tab==='city')tab='map';old();if(!S)return;
  menu();bar.style.top=document.querySelector('#stage').getBoundingClientRect().top+48+'px';if(first){first=false;setTimeout(()=>home(S.me.cc),300)}
  document.querySelector('[data-tab="city"]')?.remove();bar.style.display=tab==='map'?'flex':'none';if(tab!=='map')card.style.display='none';
  if(tab==='people'&&!document.querySelector('#charts')){const h=S.country.hist||[];document.querySelector('#panel').insertAdjacentHTML('beforeend','<div id="charts"><h3>نمودارها</h3>'+['رضایت','جمعیت','خزانه','قیمت بنزین','مقاومت'].map((n,i)=>spark(n,h.map(r=>r[i]))).join('')+'</div>')}
  draw()};
})();

(()=>{
let seen=new Set(),ac;
addEventListener('pointerdown',()=>{ac||=new AudioContext()},{once:true});
const siren=()=>{if(!ac)return;const o=ac.createOscillator(),v=ac.createGain(),t=ac.currentTime;v.gain.value=.15;o.connect(v).connect(ac.destination);for(let i=0;i<4;i++){o.frequency.setValueAtTime(500,t+i*.6);o.frequency.linearRampToValueAtTime(950,t+i*.6+.4)}o.start(t);o.stop(t+2.4)};
const old=render;render=function(){old();if(!S)return;
  for(const f of S.flights)if(f.cc===S.me.cc&&!f.ret&&f.from!==S.me.cc&&!seen.has(f.id)){seen.add(f.id);siren();notify('🚨 حمله در راه است!')}
  mapG.selectAll('g.prov').remove();
  for(const c of S.world){const steps=Math.max(0,...Object.values(c.captured||{}))/25,f=geoFeatures.find(x=>String(x.id).padStart(3,'0')===c.code);if(!steps||!f)continue;
    const [[a,b],[x,y]]=geoPath.bounds(f),w=(x-a)/2,h=(y-b)/2,g=mapG.insert('g','g').attr('class','prov').style('pointer-events','none');
    g.append('clipPath').attr('id','cp'+c.code).append('path').attr('d',geoPath(f));
    for(let i=0;i<4;i++)g.append('rect').attr('clip-path',`url(#cp${c.code})`).attr('x',a+(i%2)*w).attr('y',b+(i>>1)*h).attr('width',w).attr('height',h).attr('fill',i<steps?'#d0455a99':'none').attr('stroke','#fff6').attr('vector-effect','non-scaling-stroke');
    g.raise()}
  if(tab==='map'&&!document.querySelector('#extra')){
    const me=S.country,have=k=>(me.sites||[]).some(s=>s.k===k&&s.p);
    const steps=[['یک ساختمان را روی نقشه بچین',(me.sites||[]).some(s=>s.p)],['پدافند را جاگذاری کن',have('defense')],['سیلو موشک بساز',!!me.buildings.silo],['بندر بساز تا تجارت شروع شود',!!me.buildings.port]];
    const top=S.world.filter(c=>!c.bot).sort((a,b)=>b.score-a.score).slice(0,10);
    document.querySelector('#panel').insertAdjacentHTML('beforeend','<div id="extra">'+(steps.every(s=>s[1])?'':'<h3>شروع کار</h3>'+steps.map(s=>`<div>${s[1]?'✅':'⬜'} ${s[0]}</div>`).join(''))+`<h3>رتبه‌بندی · فصل ${fmt(S.season.number)}</h3>`+top.map((c,i)=>`<div>${fmt(i+1)}. ${esc(c.name)} — ${fmt(c.score)}</div>`).join('')+'</div>')}
};
})();

(()=>{
let ac;const ctx=()=>{ac||=new AudioContext();ac.resume();return ac};addEventListener('pointerdown',ctx);
const noise=(dur,from,to,vol)=>{if(!ac)return;const b=ac.createBuffer(1,ac.sampleRate*dur,ac.sampleRate),a=b.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain(),t=ac.currentTime;s.buffer=b;f.type='lowpass';f.frequency.setValueAtTime(from,t);f.frequency.exponentialRampToValueAtTime(to,t+dur);g.gain.setValueAtTime(.01,t);g.gain.linearRampToValueAtTime(vol,t+.05);g.gain.exponentialRampToValueAtTime(.01,t+dur);s.connect(f).connect(g).connect(ac.destination);s.start()};
const beep=(hz,at)=>{if(!ac)return;const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=hz;g.gain.value=.1;o.connect(g).connect(ac.destination);o.start(ac.currentTime+at);o.stop(ac.currentTime+at+.12)};
let last={};window.sfx=k=>{const t=Date.now();if(t-(last[k]||0)<400)return;last[k]=t;if(k==='boom')noise(1.4,900,40,.8);else if(k==='jet')noise(2.5,3000,200,.35);else{beep(440,0);beep(660,.13)}};
const oldSend=send;send=o=>{if(['site_new','site_up','build','upgrade','research'].includes(o.t))sfx('build');oldSend(o)};
const b=document.createElement('button');b.dataset.tab='more';b.textContent='🧪 علم و صلح';b.onclick=()=>{tab='more';render()};document.querySelector('#nav').prepend(b);
const btn=(text,o)=>`<button onclick='send(${JSON.stringify(o)})'>${text}</button>`;
window.revenge=cc=>{selected=cc;tab='map';render()};
const old=render;render=function(){old();if(!S||tab!=='more'||document.activeElement?.closest?.('#panel select,#panel input'))return;
  const me=S.country,others=S.world.filter(c=>c.code!==S.me.cc),cur=document.querySelector('#to')?.value||(selected!==S.me.cc?selected:others[0]?.code);
  panel(`<h3>جایزه‌ی روزانه</h3>${btn('دریافت (روز پشت‌سرهم: '+(me.streak||0)+')',{t:'daily'})}
  <h3>تحقیقات</h3>${[['missile','موشک قوی‌تر'],['defense','پدافند دقیق‌تر'],['jet','جنگنده‌ی مقاوم‌تر']].map(([k,n])=>btn(`${n} · سطح ${me.tech?.[k]||0} (${500*((me.tech?.[k]||0)+1)} طلا)`,{t:'research',k})).join(' ')}
  <h3>دیپلماسی</h3><select id="to" class="field">${others.map(c=>`<option value="${c.code}" ${c.code===cur?'selected':''}>${esc(c.name)}</option>`).join('')}</select><input id="amt" class="field" type="number" min="0" value="200" placeholder="مقدار">
  <div id="dip"></div>${(me.offers||[]).map(o=>`<p>${esc(o.name)}: ${o.kind==='peace'?'آتش‌بس':'تجارت'} + ${fmt(o.gold)} طلا ${btn('قبول',{t:'answer',cc:o.from,yes:true})} ${btn('رد',{t:'answer',cc:o.from})}</p>`).join('')}
  <h3>گزارش نبرد</h3>${(me.reports||[]).map(r=>`<p>${r.inc?'🔴 حمله از':'🟢 حمله به'} ${esc(r.name)}: ${esc(r.text)} ${r.inc?`<button onclick="revenge('${r.vs}')">تلافی</button>`:''}</p>`).join('')||'هنوز نبردی نبوده'}`);
  [['پیشنهاد آتش‌بس','offer','peace'],['قرارداد تجاری','offer','trade'],['ارسال طلا','aid','gold'],['ارسال سرباز','aid','soldier'],['جاسوسی (۱۸۰ طلا، ۲۵ نفت)','spy']].forEach(([n,t,k])=>{const e=document.createElement('button');e.textContent=n;e.onclick=()=>send({t,k,cc:document.querySelector('#to').value,n:+document.querySelector('#amt').value});document.querySelector('#dip').appendChild(e)});
};
})();
