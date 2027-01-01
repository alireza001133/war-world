export const FAITHS=['آیین خورشید','آیین ماه','آیین کوهستان','آیین دریا','بی‌دین‌مداری'];
export const STRAITS={hormuz:['تنگه هرمز',['364','512']],suez:['کانال سوئز',['818']],bosphorus:['تنگه بسفر',['792']],malacca:['تنگه مالاکا',['458','360']],gibraltar:['جبل‌الطارق',['724','504']],panama:['کانال پاناما',['591']]};
const cl=(v,a=0,b=100)=>Math.max(a,Math.min(b,v));
export function init(c){c.policy||={petrol:50,bread:50,faith:Number(c.code)%4};c.native??=c.policy.faith;c.sanctions||=[];c.captured||={};c.resist||=0;return c}
const controls=(s,me,codes)=>codes.some(k=>{const x=s.countries[k];return x&&(x.ruler?x.ruler===me:k===me)});
export function tick(s,c,at=Date.now()){
  init(c);const m=Math.min(1440,(at-(c.rt||at))/60000);c.rt=at;if(m<=0)return;
  s.straits||={};for(const [id,by] of Object.entries(s.straits)){const x=s.countries[by];if(!x||(x.units.ship||0)<5||!controls(s,by,STRAITS[id][1]))delete s.straits[id]}
  const p=c.policy,size=c.population/850000,blocked=Object.values(s.straits).filter(b=>b!==c.code).length;
  c.gold=Math.max(0,c.gold+((p.petrol-50)*.12+(p.bread-50)*.06)*size*m);
  let d=-((p.petrol-50)+(p.bread-50)*1.5)*.0008-blocked*.005;
  if(p.faith!==c.native)d-=.03;
  if(c.ruler)d-=.02;
  c.satisfaction=cl(c.satisfaction+d*m);
  const port=c.buildings.port||0;c.partners=0;
  if(port){c.partners=Math.min(10,Object.values(s.countries).filter(x=>x!==c&&x.buildings.port&&!c.sanctions.includes(x.code)&&!x.sanctions?.includes(c.code)).length);
    c.tradeRate=Math.round(port*c.partners*.8*Math.max(.2,1-blocked*.12)*10)/10;c.gold+=c.tradeRate*m;}else c.tradeRate=0;
  c.gold+=(c.pacts||[]).filter(k=>!c.sanctions.includes(k)).length*m;
  if(c.ruler){const r=s.countries[c.ruler];if(!r){delete c.ruler;return}const t=Math.min(c.gold,3*size*m);c.gold-=t;r.gold+=t;c.resist=cl(c.resist+Math.max(0,60-c.satisfaction)*.004*m);}
}
export function capture(s,att,def){
  init(def);if(def.ruler===att.code)return;
  if(att.code===def.ruler)return;
  def.captured[att.code]=(def.captured[att.code]||0)+25;
  if(def.captured[att.code]>=100){def.ruler=att.code;def.captured={};def.resist=0;def.occ=[];return `${att.name} کشور ${def.name} را تصرف کرد`}
  return `${att.name} یک استان از ${def.name} گرفت (${def.captured[att.code]}٪)`;
}
export function act(s,c,d,news){
  init(c);
  if(d.t==='policy'){const x=s.countries[String(d.cc||c.code)];if(!x||(x===c?!!c.ruler:x.ruler!==c.code))return 'اختیار این کشور دست تو نیست';init(x);
    for(const k of ['petrol','bread']){const v=cl(Math.round(Number(d[k])));if(!Number.isFinite(v))continue;const up=v-x.policy[k];if(up>0)x.satisfaction=cl(x.satisfaction-up*.25);x.policy[k]=v}
    const f=Number(d.faith);if(FAITHS[f]&&f!==x.policy.faith){x.policy.faith=f;x.satisfaction=cl(x.satisfaction-12)}
    const t=Number(d.tax);if(Number.isFinite(t))x.tax=cl(Math.floor(t),0,35);return}
  if(d.t==='resist'){if(!c.ruler)return 'کشورت آزاد است';if(c.gold<100||(c.units.soldier||0)<10)return '۱۰۰ طلا و ۱۰ سرباز لازم است';c.gold-=100;c.units.soldier-=10;c.resist=cl(c.resist+10+(100-c.satisfaction)*.1);return}
  if(d.t==='uprising'){if(!c.ruler||c.resist<100)return 'مقاومت باید به ۱۰۰ برسد';delete c.ruler;c.resist=0;c.captured={};c.satisfaction=70;c.shieldUntil=Date.now()+30*60000;news(`قیام ${c.name} پیروز شد و کشور آزاد شد`);return}
  if(d.t==='sanction'){const x=String(d.cc);if(c.ruler||x===c.code||!s.countries[x])return 'امکان تحریم نیست';c.sanctions=c.sanctions.includes(x)?c.sanctions.filter(v=>v!==x):[...c.sanctions,x];news(`${c.name} ${c.sanctions.includes(x)?'تحریم کرد':'تحریم را برداشت از'} ${s.countries[x].name}`);return}
  if(d.t==='strait'){const q=STRAITS[d.id];s.straits||={};if(!q||c.ruler)return 'امکان‌پذیر نیست';
    if(s.straits[d.id]){if(s.straits[d.id]!==c.code&&!controls(s,c.code,q[1]))return 'اختیارش دست تو نیست';delete s.straits[d.id];news(`${q[0]} باز شد`);return}
    if(!controls(s,c.code,q[1])||(c.units.ship||0)<5)return 'باید ساحلش دستت باشد و حداقل ۵ ناو داشته باشی';s.straits[d.id]=c.code;news(`${c.name} ${q[0]} را بست`);return}
}

const uid=()=>crypto.randomUUID().slice(0,8);
export function sync(c){
  c.sites||=[];
  for(const k of new Set([...Object.keys(c.buildings),...c.sites.map(x=>x.k)])){
    let diff=(c.buildings[k]||0)-c.sites.filter(x=>x.k===k).reduce((a,x)=>a+x.l,0);
    for(const x of c.sites.filter(x=>x.k===k)){if(!diff)break;const n=Math.max(0,x.l+diff);diff-=n-x.l;x.l=n}
    if(diff>0)c.sites.push({id:uid(),k,l:diff,p:null});
  }
  c.sites=c.sites.filter(x=>x.l>0);return c.sites;
}
const okPt=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&Math.abs(p[0])<=180&&Math.abs(p[1])<=90;
const pay=(c,cost)=>{if(Object.entries(cost).some(([r,v])=>(c[r]||0)<v))return false;for(const [r,v] of Object.entries(cost))c[r]-=v;return true};
export function siteAct(c,d,B){
  sync(c);const x=c.sites.find(v=>v.id===d.id);
  if(d.t==='site_new'){const b=B[d.k];if(!b||!okPt(d.p))return 'نامعتبر است';if(c.sites.filter(v=>v.k===d.k).length>=5)return 'از هر نوع حداکثر ۵ تا';if(!pay(c,b.cost))return 'منابع کافی نیست';c.sites.push({id:uid(),k:d.k,l:1,p:d.p});c.buildings[d.k]=(c.buildings[d.k]||0)+1;return}
  if(d.t==='site_up'){if(!x||x.l>=15)return 'حداکثر سطح ۱۵';if(!pay(c,Object.fromEntries(Object.entries(B[x.k].cost).map(([r,v])=>[r,Math.ceil(v*(x.l+1)*.4)]))))return 'منابع کافی نیست';x.l++;c.buildings[x.k]++;return}
  if(d.t==='site_move'){if(!x||!okPt(d.p))return 'نامعتبر است';x.p=d.p;return}
  if(d.t==='road2'){if(!okPt(d.a)||!okPt(d.b))return 'نامعتبر است';c.lines||=[];if(c.lines.length>=30||!pay(c,{gold:80}))return 'برای جاده ۸۰ طلا لازم است';c.lines.push([d.a,d.b]);c.roads.push('r'+uid());return}
  if(d.t==='calm'){if(c.satisfaction>=45)return 'اعتراضی نیست';if(d.how==='talk'){if(!pay(c,{gold:150}))return '۱۵۰ طلا لازم است';c.satisfaction+=10}else{if((c.units.soldier||0)<20)return '۲۰ سرباز لازم است';c.units.soldier-=5;c.satisfaction+=18;c.backlash=Date.now()+300000}}
}
// [شانس رهگیری، سطح خرابی هر اصابت]
export const WEAPONS={rocket:[.5,.5],missile:[.35,1],ballistic:[.15,3],fighter:[.3,.34],bomber:[.45,2]};
export function strike(def,f,att){
  sync(def);let [chance,power]=WEAPONS[f.k];const T=att?.tech||{},jet=['fighter','bomber'].includes(f.k);if(jet)chance*=1-.1*(T.jet||0);else power*=1+.15*(T.missile||0);chance*=1+.1*(def.tech?.defense||0);
  const x=def.sites.find(v=>v.id===f.site)||def.sites.find(v=>v.k===f.tk)||def.sites[Math.random()*def.sites.length|0];
  if(!x)return {left:f.n,text:'هدفی نبود'};
  const cover=def.sites.filter(v=>v.k==='defense'&&(!v.p||!x.p||Math.hypot(v.p[0]-x.p[0],v.p[1]-x.p[1])<=2+v.l*.3)).reduce((a,v)=>a+v.l,0);
  let stopped=0;for(let i=0;i<f.n;i++){const has=(def.units.shield||0)>0;if(Math.random()<chance*Math.min(1,cover/10)*(has?1:.5)){stopped++;if(has)def.units.shield--}}
  const before=x.l,total=(x.h||0)+(f.n-stopped)*power,lost=Math.min(before,Math.floor(total+.05));
  x.h=Math.max(0,total-lost);x.l-=lost;def.buildings[x.k]=Math.max(0,(def.buildings[x.k]||0)-lost);
  if(x.k==='government'&&lost)def.satisfaction=Math.max(0,def.satisfaction-5*lost);
  sync(def);
  return {left:f.n-stopped,text:`${stopped} رهگیری شد، ${lost} سطح نابود شد (${Math.round(lost/before*100)}٪ خرابی)${x.l?'':'، ساختمان کاملاً ویران شد'}`};
}
export function record(c,at=Date.now()){
  sync(c);if(c.backlash&&at>c.backlash){c.satisfaction=Math.max(0,c.satisfaction-22);delete c.backlash}
  c.hist||=[];if(at-(c.histAt||0)<60000)return;c.histAt=at;
  c.hist=[...c.hist,[Math.round(c.satisfaction),Math.round(c.population),Math.round(c.gold),c.policy?.petrol??50,Math.round(c.resist||0)]].slice(-30);
}

const H=3600000,pick=a=>a[Math.random()*a.length|0];
export const score=c=>c.sites?.reduce((a,x)=>a+x.l*10,0)+Math.round(c.population/100000)+Math.round(c.gold/100)+Object.values(c.units).reduce((a,b)=>a+b,0)/10|0;
export function world(s,online,news,at=Date.now()){
  const all=Object.values(s.countries),bots=all.filter(c=>c.isBot),live=all.filter(c=>c.owner&&online.has(c.owner));
  // ربات فقط به بازیکن آنلاین و بدون سپر حمله می‌کند
  for(const t of live){
    if(bots.length&&(t.shieldUntil||0)<at&&at-(t.raidAt||at-6e5)>6e5&&Math.random()<.25){t.raidAt=at;const a=pick(bots);if((t.truce?.[a.code]||0)<at)s.flights.push({id:crypto.randomUUID(),by:a.code,from:a.code,cc:t.code,k:pick(['rocket','missile','fighter']),n:2+(Math.random()*4|0),start:at,at:at+60000})}
    t.raidAt||=at;
    if(at-(t.eventAt||0)>H&&Math.random()<.05){t.eventAt=at;const [msg,fn]=pick([
      ['خشک‌سالی: نیمی از غذا از بین رفت',c=>c.food*=.5],['زلزله: یک سطح از یک ساختمان ریخت',c=>{const x=pick(sync(c));if(x){x.l--;c.buildings[x.k]--;sync(c)}}],
      ['جهش قیمت نفت: ۳۰۰ طلا درآمد',c=>c.gold+=300],['تلاش برای کودتا: رضایت پایین آمد',c=>c.satisfaction=Math.max(0,c.satisfaction-(c.satisfaction<50?20:5))]]);fn(t);news(`${t.name} — ${msg}`)}
  }
  if(bots.length>1&&Math.random()<.04){const a=pick(bots),b=pick(bots);if(a!==b&&!a.ruler){if(a.alliance&&a.alliance===b.alliance)return;const m=capture(s,a,b);if(m)news(m)}}
  if(bots.length>1&&Math.random()<.02){const a=pick(bots),b=pick(bots);if(a!==b&&!a.alliance&&!b.alliance){const id=crypto.randomUUID();s.alliances[id]={id,name:'پیمان '+a.name.slice(0,12),leader:a.code,members:[a.code,b.code],createdAt:at,description:''};a.alliance=b.alliance=id;news(`${a.name} و ${b.name} متحد شدند`)}}
  if(at-s.season.startedAt>7*24*H){const top=all.filter(c=>c.owner).sort((a,b)=>score(b)-score(a))[0];if(top){top.gold+=2000;news(`${top.name} قهرمان فصل ${s.season.number} شد (۲۰۰۰ طلا جایزه)`)}s.season={number:s.season.number+1,startedAt:at}}
}

export function hide(view,c,at=Date.now()){return view.map(v=>v.code===c.code||(c.intel?.[v.code]||0)>at?v:{...v,sites:v.sites.filter(x=>x.k!=='defense'&&x.k!=='silo')})}
export function report(att,def,text){for(const [c,o,inc] of [[att,def,false],[def,att,true]])if(c.owner)c.reports=[{at:Date.now(),vs:o.code,name:o.name,text,inc},...(c.reports||[])].slice(0,10)}
export function extra(s,c,d,news,at=Date.now()){
  const x=s.countries[String(d.cc)];
  if(d.t==='research'){if(!['missile','defense','jet'].includes(d.k))return 'نامعتبر است';c.tech||={};const l=c.tech[d.k]||0,cost=500*(l+1);if(l>=5)return 'حداکثر سطح';if(c.gold<cost)return `${cost} طلا لازم است`;c.gold-=cost;c.tech[d.k]=l+1;return}
  if(d.t==='daily'){if(at-(c.dailyAt||0)<24*H)return 'فردا دوباره بیا';c.streak=at-(c.dailyAt||0)<48*H?Math.min(7,(c.streak||0)+1):1;c.dailyAt=at;c.gold+=150*c.streak;c.oil+=40*c.streak;return}
  if(d.t==='aid'){const r=d.k==='soldier'?'soldier':'gold',n=Math.floor(Number(d.n));if(!x||x===c||!c.alliance||x.alliance!==c.alliance)return 'فقط به هم‌پیمان';if(c.ruler||!(n>0)||n>(r==='gold'?c.gold:c.units.soldier||0))return 'موجودی کافی نیست';if(r==='gold'){c.gold-=n;x.gold+=n}else{c.units.soldier-=n;x.units.soldier=(x.units.soldier||0)+n}news(`${c.name} به ${x.name} کمک فرستاد`);return}
  const sign=(a,b,kind,gold)=>{if(a.gold<gold)return 'طلای پیشنهاددهنده کافی نیست';a.gold-=gold;b.gold+=gold;for(const [p,q] of [[a,b],[b,a]]){if(kind==='peace')(p.truce||={})[q.code]=at+24*H;else p.pacts=[...new Set([...(p.pacts||[]),q.code])]}news(`${a.name} و ${b.name} ${kind==='peace'?'آتش‌بس':'قرارداد تجاری'} امضا کردند`)};
  if(d.t==='offer'){const kind=d.k==='trade'?'trade':'peace',gold=Math.max(0,Math.floor(Number(d.n)||0));if(!x||x===c||gold>c.gold)return 'پیشنهاد نامعتبر است';
    if(x.isBot)return kind==='trade'||gold>=200||score(c)>score(x)?sign(c,x,kind,gold):'نپذیرفت؛ طلای بیشتری پیشنهاد بده';
    x.offers=[...(x.offers||[]).filter(o=>o.from!==c.code),{from:c.code,name:c.name,kind,gold}].slice(-8);return}
  if(d.t==='answer'){const o=(c.offers||[]).find(o=>o.from===d.cc);if(!o||!x)return 'پیشنهادی نیست';c.offers=c.offers.filter(v=>v!==o);if(d.yes)return sign(x,c,o.kind,o.gold)}
}
