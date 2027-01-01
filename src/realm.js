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
