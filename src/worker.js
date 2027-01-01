import * as realm from './realm.js';
const VERSION = '2.8.0';
const COUNTRY_RE = /^\d{3}$/;
const NAME_RE = /^[\p{L}\p{N}_ -]{3,20}$/u;
const BUILDINGS = {
  farm: {name:'مزرعه', cost:{gold:180}, workers:8, produces:{food:34}, max:30},
  rig: {name:'دکل نفت', cost:{gold:260}, workers:7, produces:{oil:20}, max:25},
  mine: {name:'معدن', cost:{gold:320}, workers:10, produces:{gold:17}, max:20},
  factory: {name:'کارخانه نظامی', cost:{gold:450,oil:40}, workers:14, produces:{}, max:15},
  warehouse: {name:'انبار', cost:{gold:220}, workers:2, produces:{}, max:20},
  power: {name:'نیروگاه', cost:{gold:350,oil:20}, workers:6, produces:{electricity:28}, max:20},
  defense: {name:'پدافند', cost:{gold:300,oil:25}, workers:2, produces:{}, max:15},
  port: {name:'بندر', cost:{gold:400}, workers:8, produces:{}, max:10},
  silo: {name:'سیلو موشک', cost:{gold:600,oil:50}, workers:4, produces:{}, max:10},
  government: {name:'ساختمان دولت', cost:{gold:500}, workers:5, produces:{}, max:5}
};
const UNITS = {
  soldier:{name:'سرباز',cost:{gold:8,food:4},upkeep:{gold:.12,food:.35},power:1},
  tank:{name:'تانک',cost:{gold:90,oil:18},upkeep:{gold:1.2,oil:.35},power:7},
  fighter:{name:'جنگنده',cost:{gold:160,oil:35},upkeep:{gold:2,oil:.65},power:12},
  ship:{name:'ناو',cost:{gold:220,oil:55},upkeep:{gold:2.4,oil:.8},power:15},
  bomber:{name:'بمب‌افکن',cost:{gold:250,oil:60},upkeep:{gold:2.8,oil:.9},power:18},
  missile:{name:'موشک',cost:{gold:130,oil:45},upkeep:{gold:0,oil:0},power:20},
  rocket:{name:'راکت کوتاه‌برد',cost:{gold:50,oil:15},upkeep:{gold:0,oil:0},power:8},
  ballistic:{name:'موشک بالستیک',cost:{gold:420,oil:150},upkeep:{gold:0,oil:0},power:60},
  shield:{name:'رهگیر پدافند',cost:{gold:75,oil:20},upkeep:{gold:.2,oil:.1},power:0}
};
const RESOURCES = ['gold','oil','food','electricity'];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const num=(v,d=0)=>Number.isFinite(Number(v))?Number(v):d;
const now=()=>Date.now();
const blankCountry=(code,name='کشور ربات')=>({code,name,owner:null,isBot:true,gold:900,oil:500,food:1000,electricity:500,population:1200000,satisfaction:72,tax:12,workers:0,soldiers:0,units:{soldier:250,tank:12,fighter:4,ship:2,bomber:1,missile:5,shield:8},buildings:{farm:5,rig:2,mine:2,factory:1,warehouse:2,power:2,defense:1,government:1},roads:[],damage:{},shieldUntil:0,lastTick:now(),createdAt:now(),alliance:null,government:'دولت ملی'});
const newCountry=(code,name,owner)=>({...blankCountry(code,name),owner,isBot:false,gold:650,oil:280,food:700,electricity:350,population:850000,units:{soldier:100,tank:3,fighter:1,ship:0,bomber:0,missile:2,shield:4},buildings:{farm:3,rig:1,mine:1,factory:1,warehouse:1,power:1,defense:1,government:1},roads:['main']});
const safePlayer=p=>{const {salt,passHash,token,...v}=p;return v};
function totalWorkers(c){return Object.entries(c.buildings).reduce((s,[k,n])=>s+(BUILDINGS[k]?.workers||0)*n,0);}
function armyPower(c){return Object.entries(c.units).reduce((s,[k,n])=>s+(UNITS[k]?.power||0)*n,0);}
function tick(c,at=now()){
  const mins=clamp((at-(c.lastTick||at))/60000,0,60*24*7); if(mins<=0)return;
  c.lastTick=at;
  const pop=c.population||0, labor=Math.max(0,1-Math.max(0,totalWorkers(c)-pop*.0008)/(Math.max(1,pop*.0008)));
  const roadFactor=(c.roads?.length||0)>0?1:.55;
  let food=0,oil=0,gold=0,power=0;
  for(const [k,count] of Object.entries(c.buildings||{})){
    const b=BUILDINGS[k]; if(!b)continue;
    const health=1-(c.damage?.[k]||0)/Math.max(1,count*100);
    const factor=(c.damage?.[k]||0)>=60?0:Math.max(.15,health)*roadFactor*labor;
    for(const [r,v] of Object.entries(b.produces||{})){
      if(r==='food')food+=v*count*factor;
      if(r==='oil')oil+=v*count*factor;
      if(r==='gold')gold+=v*count*factor;
      if(r==='electricity')power+=v*count*factor;
    }
  }
  const workers=totalWorkers(c), army=Object.entries(c.units||{}).reduce((s,[k,n])=>s+n*(UNITS[k]?.upkeep?.food||0),0);
  const goldUpkeep=Object.entries(c.units||{}).reduce((s,[k,n])=>s+n*(UNITS[k]?.upkeep?.gold||0),0);
  const oilUpkeep=Object.entries(c.units||{}).reduce((s,[k,n])=>s+n*(UNITS[k]?.upkeep?.oil||0),0);
  const taxIncome=(pop/10000)*(c.tax||12)*.018;
  c.food=Math.max(0,c.food+(food-pop*.000012-army)*mins);
  c.oil=Math.max(0,c.oil+(oil-oilUpkeep)*mins);
  c.gold=Math.max(0,c.gold+(gold+taxIncome-goldUpkeep-workers*.006)*mins);
  c.electricity=Math.max(0,c.electricity+(power-pop*.000006)*mins);
  const shortage=(c.food<=0?13:0)+(c.electricity<=0?9:0);
  const taxPenalty=Math.max(0,(c.tax-15)*.23);
  const damagePenalty=(Object.values(c.damage||{}).reduce((a,b)=>a+b,0)>0?1.5:0);
  const satisfactionDelta=(c.food>0&&c.electricity>0?.025:-.06)-taxPenalty*.01-damagePenalty*.002-shortage*.003;
  c.satisfaction=clamp(c.satisfaction+satisfactionDelta*mins,0,100);
  const growth=(c.satisfaction>45&&c.food>0&&c.electricity>0?1:-.7)*pop*.00000045*mins;
  c.population=Math.max(10000,Math.floor(pop+growth));
  c.workers=workers;
  if(c.satisfaction<18 && !c.riot){c.riot=true;c.riotUntil=at+15*60000;}
  if(c.riot&&at>(c.riotUntil||0))c.riot=false;
  if(c.riot){c.gold=Math.max(0,c.gold-2*mins);}
}
function debit(c,cost){for(const [r,v] of Object.entries(cost))if((c[r]||0)<v)return false;for(const [r,v] of Object.entries(cost))c[r]-=v;return true;}
function credit(c,cost){for(const [r,v] of Object.entries(cost))c[r]=(c[r]||0)+v;}
function makeNews(s,text,type='world'){s.news.unshift({id:crypto.randomUUID(),text,type,at:now()});s.news=s.news.slice(0,80);}
function responseError(ws,msg){try{ws.send(JSON.stringify({t:'err',m:msg}));}catch{}}
async function passwordHash(pass,salt){const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(pass),'PBKDF2',false,['deriveBits']);const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:new TextEncoder().encode(salt),iterations:100000},key,256);return [...new Uint8Array(bits)].map(x=>x.toString(16).padStart(2,'0')).join('');}

export default {async fetch(req,env){const url=new URL(req.url);if(url.pathname==='/health')return Response.json({ok:true,version:VERSION,service:'WAR WORLD'});const m=url.pathname.match(/^\/ws\/([1-3])$/);if(m)return env.WORLD.get(env.WORLD.idFromName(m[1])).fetch(req);if(url.pathname==='/')return env.ASSETS?.fetch(req)||new Response('WAR WORLD');return new Response('Not found',{status:404});}};

export class World {
  constructor(ctx,env){this.ctx=ctx;this.env=env;this.socks=new Map();this.queue=Promise.resolve();this.s=null;ctx.blockConcurrencyWhile(async()=>{this.s=await ctx.storage.get('world')||await ctx.storage.get('s')||{players:{},countries:{},flights:[],news:[],chat:[],market:[],alliances:{},messages:[],missions:{},reports:[],nextId:1000,prices:{gold:1,oil:3,food:.5},season:{number:1,startedAt:now()}};this.s.players||={};this.s.countries||={};this.s.flights||=[];this.s.news||=[];this.s.chat||=[];this.s.market||=[];this.s.alliances||={};this.s.messages||=[];this.s.missions||={};this.s.reports||=[];this.s.prices||={gold:1,oil:3,food:.5};this.s.season||={number:1,startedAt:now()};this.s.nextId||=1000;for(const [code,bot] of Object.entries(this.s.bots||{})){if(COUNTRY_RE.test(code)&&!this.s.countries[code])this.s.countries[code]={...blankCountry(code),...bot,code,isBot:true,owner:null};}});}
  async fetch(req){if(req.headers.get('Upgrade')!=='websocket')return new Response('WebSocket required',{status:426});const pair=new WebSocketPair(),client=pair[0],server=pair[1];server.accept();this.socks.set(server,{key:null,lastChat:0,admin:false});server.addEventListener('message',e=>{this.queue=this.queue.then(()=>this.message(server,e.data)).catch(err=>{console.error('WORLD_MESSAGE_ERROR',err?.stack||err);responseError(server,'خطای داخلی؛ دوباره تلاش کن');});});server.addEventListener('close',()=>this.socks.delete(server));server.addEventListener('error',()=>this.socks.delete(server));return new Response(null,{status:101,webSocket:client});}
  getPlayer(ws){const c=this.socks.get(ws);return c?.key?this.s.players[c.key]:null;}
  country(code){return this.s.countries[code]||null;}
  worldView(){return Object.values(this.s.countries).map(c=>({code:c.code,name:c.name,owner:c.owner,ownerName:c.owner?(this.s.players[c.owner]?.name||c.owner):null,bot:c.isBot,b:c.buildings,d:c.damage,cr:c.craters||[],oc:c.occ||[],ruler:c.ruler||null,policy:c.policy,sites:realm.sync(c),captured:c.captured||{},score:realm.score(c),lines:c.lines||[],population:c.population,satisfaction:c.satisfaction,alliance:c.alliance,power:Math.round(armyPower(c)),gold:Math.floor(c.gold),oil:Math.floor(c.oil),food:Math.floor(c.food)}));}
  snapshot(ws){const conn=this.socks.get(ws),p=this.getPlayer(ws);if(!p)return;const c=this.country(p.cc);tick(c);realm.tick(this.s,c);const state={t:'state',version:VERSION,me:{...safePlayer(p),token:p.token},country:c,world:realm.hide(this.worldView(),c),flights:this.s.flights,news:this.s.news.slice(0,30),chat:this.s.chat.slice(-60),market:this.s.market.slice(-60),alliances:this.s.alliances,fleets:this.s.fleets||[],straits:this.s.straits||{},prices:this.s.prices,ph:this.s.ph,now:now(),missions:this.s.missions[p.cc]||[],inbox:this.s.messages.filter(m=>m.to===p.cc).slice(-40),nextRewardAt:(p.rewardAt||0)+3*60*60*1000,...(conn?.admin?{reports:this.s.reports}:{}),season:this.s.season,online:[...this.socks.values()].filter(x=>x.key).length};try{ws.send(JSON.stringify(state));}catch{this.socks.delete(ws);}}
  async save(broadcast=true){await this.ctx.storage.put('world',this.s);if(broadcast)for(const ws of this.socks.keys())this.snapshot(ws);}
  async initCountries(list){if(!Array.isArray(list))return;for(const item of list.slice(0,260)){const code=String(item?.code||'');if(!COUNTRY_RE.test(code)||code==='010')continue;if(!this.s.countries[code])this.s.countries[code]=blankCountry(code,String(item.name||'کشور ربات').slice(0,48));}}
  async message(ws,raw){if(typeof raw!=='string'||raw.length>12000)return responseError(ws,'درخواست بیش از حد بزرگ است');let d;try{d=JSON.parse(raw);}catch{return responseError(ws,'فرمت درخواست نامعتبر است');}const conn=this.socks.get(ws);if(!conn)return;
    if(!conn.key&&(d.t==='guest'||d.t==='sync'||d.t==='city')){ // مهمان: فقط تماشا، بدون ذخیره
      if(d.t==='city'){const t=this.country(String(d.cc));if(!t)return responseError(ws,'کشور نامعتبر است');return ws.send(JSON.stringify({t:'city',cc:t.code,name:t.name,buildings:t.buildings,damage:t.damage||{},population:t.population,layout:t.layout||null}));}
      const me={name:'مهمان',cc:'000',blocked:[]},country={code:'000',name:'مهمان',population:0,satisfaction:0,tax:0,workers:0,soldiers:0,gold:0,oil:0,food:0,electricity:0,units:{},buildings:{},roads:[],damage:{},shieldUntil:0};
      return ws.send(JSON.stringify({t:'state',guest:true,me,country,world:this.worldView(),flights:this.s.flights,news:this.s.news.slice(0,30),chat:[],market:[],alliances:{},prices:this.s.prices,ph:this.s.ph,now:now(),missions:[],inbox:[],reports:[]}));}
    if(d.t==='auth'){
      const name=String(d.name||'').trim().slice(0,20),pass=String(d.pass||''),key='@'+name; if(!NAME_RE.test(name))return responseError(ws,'نام کاربری باید ۳ تا ۲۰ نویسه باشد');
      let p=this.s.players[key];
      if(p){if(p.banned)return responseError(ws,'این حساب مسدود شده است');if(!(d.token&&d.token===p.token)){let valid=false;if(p.passHash)valid=(await passwordHash(pass,p.salt))===p.passHash;else if(p.hash){const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(pass),'PBKDF2',false,['deriveBits']);const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:new TextEncoder().encode(p.salt),iterations:100000},key,256);const legacy=[...new Uint8Array(bits)].map(x=>x.toString(16).padStart(2,'0')).join('');valid=legacy===p.hash;if(valid){p.passHash=await passwordHash(pass,p.salt);delete p.hash;}}if(!valid)return responseError(ws,'نام کاربری یا رمز اشتباه است');}if(!this.s.countries[p.cc]){const old=blankCountry(p.cc,p.name);for(const r of ['gold','oil','food'])if(Number.isFinite(p[r]))old[r]=p[r];old.buildings={farm:p.farm||1,rig:p.rig||1,mine:1,factory:p.fac||1,warehouse:1,power:1,defense:p.ad||1,government:1};old.units={soldier:p.soldier||0,tank:0,fighter:0,ship:0,bomber:0,missile:p.missile||0,shield:0};old.owner=key;old.isBot=false;this.s.countries[p.cc]=old;}}
      else{if(pass.length<8)return responseError(ws,'رمز عبور باید حداقل ۸ نویسه باشد');const code=String(d.cc||'');if(!COUNTRY_RE.test(code)||code==='010')return responseError(ws,'کشور معتبری انتخاب کن');const country=this.country(code);if(!country||country.owner)return responseError(ws,'این کشور در دسترس نیست؛ کشور دیگری انتخاب کن');const salt=crypto.randomUUID();p=this.s.players[key]={id:++this.s.nextId,name,cc:code,salt,passHash:await passwordHash(pass,salt),token:'',createdAt:now(),lastSeen:now(),premium:false,mutedUntil:0,blocked:[]};country.owner=key;country.isBot=false;country.name=String(d.countryName||country.name).slice(0,48);makeNews(this.s,`${name} کنترل ${country.name} را به دست گرفت`,'diplomacy');}
      if(!(d.token&&d.token===p.token))p.token=crypto.randomUUID();p.lastSeen=now();conn.key=key;
      // D1 account mirror: create its table lazily and never block gameplay if D1 is temporarily unavailable.
      if(this.env.DB){
        try{
          await this.env.DB.prepare(`CREATE TABLE IF NOT EXISTS ww_accounts (
            username_key TEXT PRIMARY KEY,
            username TEXT NOT NULL,
            country_code TEXT NOT NULL,
            password_salt TEXT NOT NULL,
            password_hash TEXT NOT NULL,
            created_at INTEGER NOT NULL,
            last_seen INTEGER NOT NULL
          )`).run();
          await this.env.DB.prepare(`INSERT INTO ww_accounts
            (username_key,username,country_code,password_salt,password_hash,created_at,last_seen)
            VALUES(?,?,?,?,?,?,?)
            ON CONFLICT(username_key) DO UPDATE SET
              country_code=excluded.country_code,
              password_salt=excluded.password_salt,
              password_hash=excluded.password_hash,
              last_seen=excluded.last_seen`)
            .bind(key,p.name,p.cc,p.salt,p.passHash||'',p.createdAt||now(),p.lastSeen).run();
        }catch(err){console.error('D1_ACCOUNT_MIRROR_ERROR',err?.stack||err);}
      }
      await this.updateMissions(this.country(p.cc));await this.ctx.storage.setAlarm(now()+60000);return this.save();
    }
    if(d.t==='countries'){await this.initCountries(d.items);return this.save(false);}
    const p=this.getPlayer(ws);if(!p)return responseError(ws,'ابتدا وارد حساب شو');p.lastSeen=now();const c=this.country(p.cc);tick(c);realm.tick(this.s,c);const n=Math.floor(num(d.n,1));
    if(c.ruler&&['attack','anchor','market_sell'].includes(d.t))return responseError(ws,'کشورت اشغال است؛ اول قیام کن');
    this.market();if(!(await this.ctx.storage.getAlarm()))await this.arm();
    if(d.t==='sync')return this.snapshot(ws);
    if(['policy','resist','uprising','sanction','strait'].includes(d.t)){const e=realm.act(this.s,c,d,t=>makeNews(this.s,t,'diplomacy'));if(e)return responseError(ws,e);return this.save();}
    if(['site_new','site_up','site_move','road2','calm'].includes(d.t)){const e=realm.siteAct(c,d,BUILDINGS);if(e)return responseError(ws,e);return this.save();}
    if(['research','daily','aid','offer','answer'].includes(d.t)){const e=realm.extra(this.s,c,d,t=>makeNews(this.s,t,'diplomacy'));if(e)return responseError(ws,e);return this.save();}
    if(d.t==='build'){
      const k=String(d.k),b=BUILDINGS[k];if(!b)return responseError(ws,'ساختمان نامعتبر است');if((c.buildings[k]||0)>=b.max)return responseError(ws,'به حداکثر سطح این ساختمان رسیده‌ای');if(!debit(c,b.cost))return responseError(ws,'منابع کافی نیست');c.buildings[k]=(c.buildings[k]||0)+1;makeNews(this.s,`${c.name}: ${b.name} جدید ساخته شد`,'economy');
    } else if(d.t==='upgrade'){
      const k=String(d.k),b=BUILDINGS[k];if(!b||!c.buildings[k])return responseError(ws,'ساختمان پیدا نشد');if(c.buildings[k]>=b.max)return responseError(ws,'به حداکثر سطح رسیده‌ای');const cost={gold:Math.ceil((b.cost.gold||100)*(c.buildings[k]+1)*.65),...(b.cost.oil?{oil:Math.ceil(b.cost.oil*(c.buildings[k]+1)*.5)}:{})};if(!debit(c,cost))return responseError(ws,'منابع کافی نیست');c.buildings[k]++;
    } else if(d.t==='tax'){
      c.tax=clamp(Math.floor(num(d.value,12)),0,35);
    } else if(d.t==='recruit'){
      const k=String(d.k),u=UNITS[k];if(!u||!Number.isInteger(n)||n<1||n>5000)return responseError(ws,'تعداد یا نوع نیرو نامعتبر است');if(['tank','fighter','ship','bomber','missile','rocket','ballistic'].includes(k)&&!c.buildings.factory)return responseError(ws,'ابتدا کارخانه نظامی بساز');if(['tank','fighter','ship','bomber','missile','rocket','ballistic'].includes(k)&&(c.damage?.factory||0)>=60)return responseError(ws,'کارخانه نظامی ویران است؛ اول تعمیرش کن');if(!debit(c,Object.fromEntries(Object.entries(u.cost).map(([r,v])=>[r,v*n]))))return responseError(ws,'منابع کافی نیست');c.units[k]=(c.units[k]||0)+n;
    } else if(d.t==='attack'){
      const target=this.country(String(d.cc)),kind=String(d.k||'soldier');if(!target||target.code===c.code)return responseError(ws,'هدف نامعتبر است');if(!['soldier','missile','rocket','ballistic','tank','fighter','ship','bomber'].includes(kind))return responseError(ws,'نوع عملیات نامعتبر است');if(!Number.isInteger(n)||n<1||n>2000||n>(c.units[kind]||0))return responseError(ws,'نیروی کافی یا تعداد معتبر نیست');if((c.truce?.[target.code]||0)>now())return responseError(ws,'با این کشور آتش‌بس داری');if(target.ruler===c.code)return responseError(ws,'این کشور مال خودت است');if(['missile','ballistic'].includes(kind)&&(!c.buildings.silo||n>c.buildings.silo*10))return responseError(ws,'سیلو بساز؛ هر سطح ۱۰ موشک در هر شلیک');if(target.shieldUntil>now())return responseError(ws,'این کشور سپر دفاعی فعال دارد');c.units[kind]-=n;const site=realm.sync(target).find(x=>x.id===d.site);if(site){d.target=site.k;d.pt=site.p;}const pt=Array.isArray(d.pt)&&d.pt.length===2&&d.pt.every(Number.isFinite)&&Math.abs(d.pt[0])<=180&&Math.abs(d.pt[1])<=90?d.pt:undefined;const duration=kind==='rocket'?10000:kind==='ballistic'?35000:kind==='missile'?18000:kind==='fighter'||kind==='bomber'?30000:kind==='ship'?60000:45000;this.s.flights.push({id:crypto.randomUUID(),by:p.cc,from:p.cc,cc:target.code,k:kind,n,pt,tk:BUILDINGS[d.target]?String(d.target):undefined,site:site?.id,start:now(),at:now()+duration});makeNews(this.s,`${c.name} عملیات ${UNITS[kind].name} علیه ${target.name} آغاز کرد`,'war');await this.arm();
    } else if(d.t==='anchor'){
      const pt=d.pt,q=Math.floor(num(d.n));if(!Array.isArray(pt)||pt.length!==2||!pt.every(Number.isFinite)||Math.abs(pt[0])>180||Math.abs(pt[1])>90)return responseError(ws,'نقطه نامعتبر است');if(q<1||q>(c.units.ship||0))return responseError(ws,'ناو کافی نداری');this.s.fleets||=[];if(this.s.fleets.filter(x=>x.from===c.code).length>=5)return responseError(ws,'حداکثر ۵ ناوگان');c.units.ship-=q;this.s.fleets.push({id:crypto.randomUUID(),from:c.code,p:pt,n:q,start:now(),at:now()+30000});
    } else if(d.t==='recall'){
      const i=(this.s.fleets||[]).findIndex(x=>x.id===d.id&&x.from===c.code);if(i<0)return responseError(ws,'ناوگان پیدا نشد');c.units.ship=(c.units.ship||0)+this.s.fleets[i].n;this.s.fleets.splice(i,1);
    } else if(d.t==='liberate'){
      const i=(c.occ||[]).findIndex(x=>x.id===d.id);if(i<0)return responseError(ws,'منطقه‌ای پیدا نشد');if((c.units.soldier||0)<20)return responseError(ws,'برای بازپس‌گیری ۲۰ سرباز لازم است');c.units.soldier-=20;c.occ.splice(i,1);
    } else if(d.t==='rebuild'){
      const i=(c.craters||[]).findIndex(x=>x.id===d.id);if(i<0)return responseError(ws,'خرابی پیدا نشد');if(c.gold<60)return responseError(ws,'برای بازسازی ۶۰ طلا لازم است');c.gold-=60;c.craters.splice(i,1);
    } else if(d.t==='repair'){
      const k=String(d.k);const damage=c.damage[k]||0;if(!damage)return responseError(ws,'خسارتی برای تعمیر وجود ندارد');const cost=Math.ceil(damage*.8);if(c.gold<cost)return responseError(ws,'طلای کافی برای تعمیر نداری');c.gold-=cost;delete c.damage[k];
    } else if(d.t==='road'){
      if(c.gold<80)return responseError(ws,'برای ساخت جاده ۸۰ طلا لازم است');const id=String(d.id||'road-'+(c.roads.length+1)).slice(0,32);if(c.roads.includes(id))return responseError(ws,'این مسیر قبلاً ساخته شده');c.gold-=80;c.roads.push(id);
    } else if(d.t==='market_sell'){
      const r=String(d.resource),amount=Math.floor(num(d.amount)),price=num(d.price);if(!['oil','food'].includes(r)||amount<1||amount>100000||price<=0||price>100000)return responseError(ws,'اطلاعات سفارش نامعتبر است');if(c[r]<amount)return responseError(ws,'موجودی کافی نیست');c[r]-=amount;this.s.market.unshift({id:crypto.randomUUID(),owner:p.cc,ownerName:p.name,resource:r,amount,remaining:amount,price,at:now()});this.s.market=this.s.market.slice(0,500);this.s.prices[r]=clamp((this.s.prices[r]||1)*.995,.05,10000);
    } else if(d.t==='market_buy'){
      const order=this.s.market.find(x=>x.id===d.id&&x.remaining>0);if(!order||order.owner===p.cc)return responseError(ws,'سفارش در دسترس نیست');const amount=Math.floor(num(d.amount));if(amount<1||amount>order.remaining)return responseError(ws,'مقدار نامعتبر است');const total=amount*order.price;if(c.gold<total)return responseError(ws,'طلای کافی برای خرید نداری');const seller=this.country(order.owner);if(!seller)return responseError(ws,'فروشنده پیدا نشد');c.gold-=total;seller.gold+=total;c[order.resource]+=amount;seller[order.resource]+=0;order.remaining-=amount;this.s.prices[order.resource]=clamp((this.s.prices[order.resource]||order.price)*1.003,.05,10000);if(!order.remaining)order.status='filled';
    } else if(d.t==='market_cancel'){
      const order=this.s.market.find(x=>x.id===d.id&&x.owner===p.cc&&x.remaining>0);if(!order)return responseError(ws,'سفارش پیدا نشد');c[order.resource]+=order.remaining;order.remaining=0;order.status='cancelled';
    } else if(d.t==='alliance_create'){
      const name=String(d.name||'').trim().slice(0,24);if(name.length<3)return responseError(ws,'نام اتحاد کوتاه است');if(c.alliance)return responseError(ws,'ابتدا از اتحاد فعلی خارج شو');const id=crypto.randomUUID();this.s.alliances[id]={id,name,leader:p.cc,members:[p.cc],createdAt:now(),description:String(d.description||'').slice(0,120)};c.alliance=id;makeNews(this.s,`اتحاد «${name}» تأسیس شد`,'diplomacy');
    } else if(d.t==='alliance_join'){
      const a=this.s.alliances[String(d.id)];if(!a||c.alliance)return responseError(ws,'امکان عضویت وجود ندارد');if(a.members.length>=30)return responseError(ws,'ظرفیت اتحاد تکمیل است');a.members.push(p.cc);c.alliance=a.id;
    } else if(d.t==='alliance_leave'){
      const a=this.s.alliances[c.alliance];if(!a)return responseError(ws,'عضو اتحادی نیستی');a.members=a.members.filter(x=>x!==c.code);c.alliance=null;if(!a.members.length)delete this.s.alliances[a.id];else if(a.leader===c.code)a.leader=a.members[0];
    } else if(d.t==='chat'){
      const text=String(d.text||'').trim().slice(0,400),channel=String(d.channel||'global');if(!text)return;if(now()-conn.lastChat<900)return responseError(ws,'کمی صبر کن');if(p.mutedUntil>now())return responseError(ws,'حساب تو موقتاً از چت محروم است');conn.lastChat=now();if(!['global','alliance'].includes(channel))return responseError(ws,'کانال نامعتبر است');if(channel==='alliance'&&!c.alliance)return responseError(ws,'عضو اتحاد نیستی');this.s.chat.push({id:crypto.randomUUID(),name:p.name,cc:c.code,alliance:c.alliance,channel,text,at:now()});this.s.chat=this.s.chat.slice(-150);
    } else if(d.t==='mission_claim'){
      const list=this.s.missions[c.code]||[];const m=list.find(x=>x.id===d.id&&!x.claimed);if(!m||m.progress<m.goal)return responseError(ws,'مأموریت هنوز کامل نشده');credit(c,m.reward);m.claimed=true;
    } else if(d.t==='reward'){
      const ready=(p.rewardAt||0)+3*60*60*1000;if(now()<ready)return responseError(ws,'جعبه رایگان هنوز آماده نیست');const pool=[{gold:120},{oil:45},{food:100},{gold:60,food:50},{oil:25,food:70}];const reward=pool[Math.floor(Math.random()*pool.length)];credit(c,reward);p.rewardAt=now();makeNews(this.s,`${p.name} جعبه رایگان دریافت کرد`,'economy');this.s.messages.push({to:c.code,from:'جعبه پاداش',text:'پاداش تو: '+Object.entries(reward).map(([k,v])=>`${v} ${k}`).join('، '),at:now()});
    } else if(d.t==='shield'){
      if(!debit(c,{gold:250,oil:40}))return responseError(ws,'برای سپر ۲۵۰ طلا و ۴۰ نفت لازم است');c.shieldUntil=now()+30*60000;
    } else if(d.t==='city'){const t=this.country(String(d.cc));if(!t)return responseError(ws,'کشور نامعتبر است');ws.send(JSON.stringify({t:'city',cc:t.code,name:t.name,buildings:t.buildings,damage:t.damage||{},population:t.population,layout:t.layout||null}));
      } else if(d.t==='sys_sell'){const r=d.resource==='food'?'food':'oil',q=Math.floor(num(d.amount));if(q<1||q>(c[r]||0))return responseError(ws,'موجودی کافی نیست');const l=this.s.ph[this.s.ph.length-1];c[r]-=q;c.gold+=Math.floor(q*(r==='oil'?l.o:l.f));
      } else if(d.t==='place'){const k=String(d.k),x=Math.round(num(d.x)),z=Math.round(num(d.z));if(!BUILDINGS[k]||!c.buildings[k])return responseError(ws,'اول این ساختمان را بساز');if(Math.abs(x)>26||Math.abs(z)>26)return responseError(ws,'خارج از محدوده');c.layout||={};if(Object.entries(c.layout).some(([o,p])=>o!==k&&Math.abs(p[0]-x)<11&&Math.abs(p[1]-z)<11))return responseError(ws,'اینجا جا نیست');c.layout[k]=[x,z];
      } else if(d.t==='spy'){
      const target=this.country(String(d.cc));if(!target||target.code===c.code)return responseError(ws,'هدف نامعتبر است');if(!debit(c,{gold:180,oil:25}))return responseError(ws,'منابع کافی نیست');const success=Math.random()<.68;if(success)(c.intel||={})[target.code]=now()+3600000;this.s.messages.push({to:c.code,from:'اطلاعات',text:success?`گزارش اطلاعاتی ${target.name}: جمعیت ${Math.floor(target.population).toLocaleString('fa-IR')}، قدرت نظامی ${Math.round(armyPower(target))}، رضایت ${Math.round(target.satisfaction)}٪`:`عملیات اطلاعاتی در ${target.name} شناسایی شد و شکست خورد.`,at:now()});
    } else if(d.t==='private'){
      const to=this.s.players['@'+String(d.to||'')];const text=String(d.text||'').trim().slice(0,400);if(!to||!text)return responseError(ws,'بازیکن یا پیام معتبر نیست');this.s.messages.push({to:to.cc,from:p.name,text,at:now()});this.s.messages=this.s.messages.slice(-500);
    } else if(d.t==='admin_auth'){
      if(!this.env.ADMIN_KEY||String(d.key||'')!==this.env.ADMIN_KEY)return responseError(ws,'کلید مدیریت نامعتبر است');conn.admin=true;return ws.send(JSON.stringify({t:'admin_ok',stats:{players:Object.keys(this.s.players).length,countries:Object.keys(this.s.countries).length,orders:this.s.market.length,news:this.s.news.length,reports:this.s.reports.length},reports:this.s.reports}));
    } else if(d.t==='admin_grant'){
      if(!conn.admin)return responseError(ws,'دسترسی مدیر لازم است');const target=this.s.players['@'+String(d.name||'')];const resource=String(d.resource);const amount=num(d.amount);if(!target||!['gold','oil','food'].includes(resource)||amount<=0||amount>10000000)return responseError(ws,'درخواست مدیریت نامعتبر است');this.country(target.cc)[resource]+=amount;makeNews(this.s,`مدیر به ${target.name} مقدار ${amount} ${resource} اضافه کرد`,'admin');
    } else if(d.t==='admin_mute'){
      if(!conn.admin)return responseError(ws,'دسترسی مدیر لازم است');const target=this.s.players['@'+String(d.name||'')];if(!target)return responseError(ws,'بازیکن پیدا نشد');target.mutedUntil=now()+clamp(num(d.minutes,10),1,10080)*60000;
    } else if(d.t==='report'){
      const target=this.s.players['@'+String(d.name||'')];const reason=String(d.reason||'').trim().slice(0,240);if(!target||target.cc===p.cc||!reason)return responseError(ws,'گزارش نامعتبر است');this.s.reports.push({id:crypto.randomUUID(),from:p.name,target:target.name,targetCc:target.cc,reason,at:now(),status:'open'});this.s.reports=this.s.reports.slice(-300);
    } else if(d.t==='admin_ban'||d.t==='admin_unban'){
      if(!conn.admin)return responseError(ws,'دسترسی مدیر لازم است');const target=this.s.players['@'+String(d.name||'')];if(!target)return responseError(ws,'بازیکن پیدا نشد');target.banned=d.t==='admin_ban';
    } else if(d.t==='admin_remove'){
      if(!conn.admin)return responseError(ws,'دسترسی مدیر لازم است');const target=this.s.players['@'+String(d.name||'')],resource=String(d.resource),amount=num(d.amount);if(!target||!['gold','oil','food'].includes(resource)||amount<=0)return responseError(ws,'درخواست نامعتبر است');const tc=this.country(target.cc);tc[resource]=Math.max(0,tc[resource]-amount);
    } else if(d.t==='admin_announce'){
      if(!conn.admin)return responseError(ws,'دسترسی مدیر لازم است');const text=String(d.text||'').trim().slice(0,300);if(!text)return responseError(ws,'متن اعلان خالی است');makeNews(this.s,'📢 اعلان مدیریت: '+text,'admin');
    } else if(d.t==='admin_report'){
      if(!conn.admin)return responseError(ws,'دسترسی مدیر لازم است');const report=this.s.reports.find(x=>x.id===d.id);if(!report)return responseError(ws,'گزارش پیدا نشد');report.status='reviewed';
    } else return responseError(ws,'فرمان ناشناخته است');
    await this.updateMissions(c);for(const mission of (this.s.missions[c.code]||[])){if(mission.claimed||mission.expires<now())continue;if(d.t==='build'&&mission.kind==='build')mission.progress=Math.min(mission.goal,mission.progress+1);if(d.t==='recruit'&&mission.kind==='recruit')mission.progress=Math.min(mission.goal,mission.progress+n);if((d.t==='market_buy'||d.t==='market_sell')&&mission.kind==='trade')mission.progress=Math.min(mission.goal,mission.progress+1);}await this.save();
  }
  async updateMissions(c){let list=this.s.missions[c.code];if(!list||list.every(x=>x.expires<now())){list=this.s.missions[c.code]=[{id:crypto.randomUUID(),title:'اقتصاد را توسعه بده',kind:'build',goal:1,progress:0,reward:{gold:120,food:80},claimed:false,expires:now()+86400000},{id:crypto.randomUUID(),title:'نیروی دفاعی جذب کن',kind:'recruit',goal:20,progress:0,reward:{gold:100,oil:40},claimed:false,expires:now()+86400000},{id:crypto.randomUUID(),title:'در بازار معامله کن',kind:'trade',goal:1,progress:0,reward:{gold:150},claimed:false,expires:now()+86400000}];}}
  market(){const h=this.s.ph||=[{o:3,f:1}];if(now()-(this.s.phAt||0)<30000)return;this.s.phAt=now();const l=h[h.length-1],step=(v,base)=>Math.round(clamp(v*(1+(Math.random()-.5)*.2)+(base-v)*.08,base*.4,base*2.2)*100)/100;h.push({o:step(l.o,3),f:step(l.f,1)});if(h.length>40)h.shift();}
  async arm(){await this.ctx.storage.setAlarm(this.s.flights.length?Math.min(now()+60000,...this.s.flights.map(f=>f.at)):now()+60000);}
  async alarm(){const due=this.s.flights.filter(f=>f.at<=now());this.s.flights=this.s.flights.filter(f=>f.at>now());for(const f of due){const attacker=this.country(f.from),defender=this.country(f.cc);if(!attacker||!defender)continue;tick(attacker);tick(defender);const attackPower=f.n*(UNITS[f.k]?.power||1),defensePower=armyPower(defender)*.32+(defender.buildings.defense||0)*100+(defender.buildings.government||0)*25;let intercepted=0,damage=0;
      if(f.ret){attacker.units[f.k]=(attacker.units[f.k]||0)+f.n;continue;}
      if(realm.WEAPONS[f.k]){const r=realm.strike(defender,f,attacker);realm.report(attacker,defender,`${UNITS[f.k].name}: ${r.text}`);if(defender.owner&&![...this.socks.values()].some(x=>x.key===defender.owner))defender.shieldUntil=now()+3*3600000;if(['fighter','bomber'].includes(f.k)&&r.left>0&&!attacker.isBot)this.s.flights.push({id:crypto.randomUUID(),by:f.by,from:f.cc,cc:f.from,k:f.k,n:r.left,back:f.pt,ret:true,start:now(),at:now()+20000});if(f.pt)defender.craters=[...(defender.craters||[]),{id:f.id,p:f.pt,s:1}].slice(-25);makeNews(this.s,`${defender.name}: ${UNITS[f.k].name} از ${attacker.name}؛ ${r.text}`,'war');continue;}
      if(['fighter','bomber'].includes(f.k)){intercepted=Math.min(defender.units.shield||0,Math.floor(f.n*.4));defender.units.shield=(defender.units.shield||0)-intercepted;const left=f.n-intercepted;damage=left*(f.k==='bomber'?3:1);const keys=f.tk?[f.tk]:['factory','rig','farm','power','warehouse'];for(let i=0;i<Math.min(left,20);i++){const k=keys[i%keys.length];if((defender.buildings[k]||0)>0)defender.damage[k]=(defender.damage[k]||0)+(f.k==='bomber'?18:7);}
        if(left>0&&!attacker.isBot)this.s.flights.push({id:crypto.randomUUID(),by:f.by,from:f.cc,cc:f.from,k:f.k,n:left,pt:undefined,back:f.pt,ret:true,start:now(),at:now()+20000});}
      else if(['missile','rocket','ballistic','bomber'].includes(f.k)){const defense=Math.min(defender.units.shield||0,Math.ceil(f.n*({rocket:.8,ballistic:.35}[f.k]||.65)));defender.units.shield-=defense;intercepted=defense;damage=Math.max(0,f.n-defense);const keys=f.tk?[f.tk]:['factory','rig','farm','power','warehouse'];for(let i=0;i<damage;i++){const k=keys[i%keys.length];if((defender.buildings[k]||0)>0)defender.damage[k]=(defender.damage[k]||0)+Math.ceil(({rocket:3,ballistic:30}[f.k]||8)+Math.random()*({rocket:5,ballistic:15}[f.k]||12));}}
      else if(attackPower>defensePower){const loss=Math.min(defender.units.soldier||0,Math.ceil(f.n*.3));defender.units.soldier-=loss;const loot=Math.min(defender.gold*.12,attackPower*1.5);defender.gold-=loot;attacker.gold+=loot;if(!attacker.isBot)attacker.units[f.k]=(attacker.units[f.k]||0)+f.n-Math.ceil(f.n*.3);damage=Math.max(1,Math.floor((attackPower-defensePower)/25));const k='factory';defender.damage[k]=(defender.damage[k]||0)+damage;}
      else{damage=Math.max(1,Math.floor(f.n*.08));attacker.units[f.k]=(attacker.units[f.k]||0)+Math.floor(f.n*.15);}
      if(f.pt&&(damage>0))defender.craters=[...(defender.craters||[]),{id:f.id,p:f.pt,s:Math.min(3,1+Math.floor(damage/5))}].slice(-25);
      if(f.pt&&['soldier','tank'].includes(f.k)&&attackPower>defensePower)defender.occ=[...(defender.occ||[]),{id:f.id,by:attacker.code,p:f.pt,r:Math.min(60,10+Math.sqrt(attackPower)),at:now()}].slice(-12);
      if(['soldier','tank'].includes(f.k)&&attackPower>defensePower){const msg=realm.capture(this.s,attacker,defender);if(msg)makeNews(this.s,msg,'war');}
      makeNews(this.s,`${defender.name}: عملیات ${UNITS[f.k].name} از ${attacker.name} پایان یافت؛ ${intercepted} رهگیری و ${damage} خسارت ثبت شد`,'war');}
    // ربات‌ها: جنگ بین خودشان و بازسازی
    const bots=Object.values(this.s.countries).filter(x=>x.isBot);
    for(let i=0;i<3&&bots.length>1&&this.s.flights.length<8;i++){const a=bots[Math.random()*bots.length|0],t=bots[Math.random()*bots.length|0];if(a===t)continue;const k=['rocket','missile','fighter','tank'][Math.random()*4|0];this.s.flights.push({id:crypto.randomUUID(),by:a.code,from:a.code,cc:t.code,k,n:1+(Math.random()*3|0),tk:['factory','farm','power','rig','warehouse'][Math.random()*5|0],start:now(),at:now()+25000+Math.random()*30000});}
    for(const x of bots)if(x.occ?.length&&Math.random()<.1)x.occ.shift();
    for(const x of bots)if(x.craters?.length&&Math.random()<.2)x.craters.shift();
    for(const x of bots)for(const k in x.damage||{})x.damage[k]=Math.max(0,x.damage[k]-2);
    // Persistent AI upkeep and country recovery.
    for(const country of Object.values(this.s.countries)){tick(country);realm.tick(this.s,country);realm.record(country);if(country.isBot&&Math.random()<.05)for(const k of ['government','defense','factory'])if(!country.buildings[k])country.buildings[k]=1;if(country.isBot&&country.gold>1200&&country.buildings.farm<12&&Math.random()<.12){country.gold-=180;country.buildings.farm++;}if(country.isBot&&country.satisfaction<35&&country.tax>8)country.tax=Math.max(8,country.tax-1);if(country.shieldUntil<now())country.shieldUntil=0;}
    realm.world(this.s,new Set([...this.socks.values()].map(x=>x.key)),t=>makeNews(this.s,t,'world'));
    await this.arm();await this.save();
  }
}
