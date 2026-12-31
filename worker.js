import page from './index.html';
const BUILD={farm:200,rig:300,fac:400}, ARMY={soldier:[10,'food',5],missile:[150,'oil',50],ad:[200,'oil',40]};
const base=()=>({gold:600,oil:300,food:500,farm:2,rig:1,fac:1,soldier:50,missile:0,ad:1,t:Date.now()});
const tick=p=>{const m=(Date.now()-p.t)/60000;p.t=Date.now();p.gold+=(10+20*p.fac)*m;p.oil+=10*p.rig*m;p.food=Math.max(0,p.food+(10*p.farm-p.soldier*.05)*m)};
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
async function hash(pass,salt){const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(pass),'PBKDF2',false,['deriveBits']);
 return hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:new TextEncoder().encode(salt),iterations:100000},k,256))}

export default{fetch(req,env){const u=new URL(req.url),m=u.pathname.match(/^\/ws\/([123])$/);
 if(u.pathname==='/')return new Response(page,{headers:{'content-type':'text/html;charset=utf-8'}});
 return m?env.WORLD.get(env.WORLD.idFromName(m[1])).fetch(req):new Response('Not found',{status:404})}};

export class World{
 constructor(ctx){this.ctx=ctx;this.socks=new Map();
  ctx.blockConcurrencyWhile(async()=>{this.s=await ctx.storage.get('s')||{players:{},bots:{},flights:[],news:[],chat:[],next:1000}})}
 fetch(req){if(req.headers.get('Upgrade')!=='websocket')return new Response('ws only',{status:426});
  const [client,ws]=Object.values(new WebSocketPair());ws.accept();this.socks.set(ws,{name:null,last:0});
  ws.addEventListener('message',e=>this.msg(ws,e.data).catch(()=>this.err(ws,'خطا در درخواست')));
  ws.addEventListener('close',()=>this.socks.delete(ws));
  return new Response(null,{status:101,webSocket:client})}
 err(ws,m){ws.send(JSON.stringify({t:'err',m}))}
 who(cc){return Object.values(this.s.players).find(p=>p.cc===cc)}
 send(ws){const c=this.socks.get(ws),me=this.s.players[c?.name];if(!me)return;tick(me);
  const {salt,hash,token,...safe}=me;
  ws.send(JSON.stringify({t:'state',me:safe,token,now:Date.now(),
   world:Object.values(this.s.players).map(p=>({cc:p.cc,name:p.name,id:p.id})),
   flights:this.s.flights,news:this.s.news,chat:this.s.chat}))}
 async save(){await this.ctx.storage.put('s',this.s);for(const ws of this.socks.keys())try{this.send(ws)}catch{this.socks.delete(ws)}}
 async msg(ws,raw){if(raw.length>1000)return;const d=JSON.parse(raw),c=this.socks.get(ws),S=this.s;
  if(d.t==='auth'){const name=String(d.name||'').trim().slice(0,16),pass=String(d.pass||'');
   if(!/^[\p{L}\p{N}_]{3,16}$/u.test(name))return this.err(ws,'اسم باید ۳ تا ۱۶ حرف یا عدد باشد');
   const k='@'+name;let p=S.players[k];
   if(p){if(!(d.token&&d.token===p.token)&&await hash(pass,p.salt)!==p.hash)return this.err(ws,'رمز اشتباه است')}
   else{if(pass.length<6)return this.err(ws,'رمز حداقل ۶ حرف');
    const salt=crypto.randomUUID(),h=await hash(pass,salt),cc=String(d.cc||'');
    if(S.players[k])return this.err(ws,'این اسم گرفته شد');
    if(!/^\d{3}$/.test(cc)||this.who(cc))return this.err(ws,'یک کشور آزاد انتخاب کن');
    if(Object.keys(S.players).length>=150)return this.err(ws,'این سرور پر است');
    p=S.players[k]={...base(),...S.bots[cc],t:Date.now(),name,cc,salt,hash:h,id:++S.next,shield:Date.now()+600000};delete S.bots[cc]}
   p.token=crypto.randomUUID();c.name=k;return this.save()}
  const p=S.players[c.name];if(!p)return;tick(p);
  if(d.t==='sync')return this.send(ws);
  const n=Math.floor(Number(d.n)||1);if(n<1||n>1000)return this.err(ws,'تعداد نامعتبر');
  if(d.t==='build'&&Object.hasOwn(BUILD,d.k)){if(p.gold<BUILD[d.k])return this.err(ws,'طلا کافی نیست');p.gold-=BUILD[d.k];p[d.k]++}
  else if(d.t==='army'&&Object.hasOwn(ARMY,d.k)){const [g,r,a]=ARMY[d.k];
   if(d.k!=='soldier'&&!p.fac)return this.err(ws,'کارخانه نظامی لازم است');
   if(p.gold<g*n||p[r]<a*n)return this.err(ws,'منابع کافی نیست');p.gold-=g*n;p[r]-=a*n;p[d.k]+=n}
  else if(d.t==='attack'){const cc=String(d.cc),k=d.k==='missile'?'missile':'soldier',q=this.who(cc);
   if(!/^\d{3}$/.test(cc)||cc===p.cc)return;
   if(q?.shield>Date.now())return this.err(ws,'این کشور فعلاً تحت حمایت است');
   if(p[k]<n)return this.err(ws,'نیرو کافی نیست');p[k]-=n;p.shield=0;
   const at=Date.now()+(k==='missile'?30000:90000);
   S.flights.push({by:c.name,from:p.cc,cc,k,n,at,start:Date.now(),b:Object.hasOwn(BUILD,d.b)?d.b:'fac'});
   this.note(`${p.name} ${k==='missile'?'موشک شلیک کرد':'لشکر فرستاد'}: ${n} تا`);await this.arm()}
  else if(d.t==='chat'){const text=String(d.text||'').trim().slice(0,200);if(!text||Date.now()-c.last<1000)return;
   c.last=Date.now();S.chat.push({name:p.name,id:p.id,text});S.chat=S.chat.slice(-40)}
  else return;
  return this.save()}
 note(x){this.s.news.unshift(x);this.s.news.length=Math.min(this.s.news.length,20)}
 async arm(){if(this.s.flights.length)await this.ctx.storage.setAlarm(Math.min(...this.s.flights.map(f=>f.at)))}
 async alarm(){const S=this.s,due=S.flights.filter(f=>f.at<=Date.now());S.flights=S.flights.filter(f=>!due.includes(f));
  for(const f of due){const a=S.players[f.by],d=this.who(f.cc)||(S.bots[f.cc]??=base()),dn=d.name||'کشور ربات';tick(a);tick(d);
   if(f.k==='missile'){let hit=0,stop=0;for(let i=0;i<f.n;i++){if(d.ad>0&&Math.random()<.7){d.ad--;stop++}else if(d[f.b]>0){d[f.b]--;hit++}}
    this.note(`${dn}: ${stop} موشک رهگیری شد، ${hit} ساختمان نابود شد`)}
   else{const def=d.soldier*1.2;
    if(f.n>def){a.soldier+=f.n-Math.floor(def);d.soldier=0;for(const r of['gold','oil','food']){const x=d[r]*.3;d[r]-=x;a[r]+=x}
     this.note(`${a.name} بر ${dn} پیروز شد و غنیمت گرفت`)}
    else{d.soldier-=Math.floor(f.n/1.2);this.note(`${dn} حمله ${a.name} را دفع کرد`)}}}
  await this.arm();await this.save()}
}
