const W=160,H=80,N=W*H;
const nb=i=>{const r=[];if(i%W)r.push(i-1);if(i%W<W-1)r.push(i+1);if(i>=W)r.push(i-W);if(i<N-W)r.push(i+W);return r};
const dist=(a,b)=>Math.hypot(a%W-b%W,(a/W|0)-(b/W|0));
const BOTS=['شاهین','طوفان','کوهستان','دریادار','صحرا','رعد','آذرخش'];
const rle=a=>{const r=[];for(let i=0,j;i<N;i=j){for(j=i;j<N&&a[j]===a[i];j++);r.push(a[i],j-i)}return r};
export class Arena{
  constructor(){this.rooms=new Map();this.users=new Map()}
  accept(ws){ws.accept();const u={ws,name:'',room:null};this.users.set(ws,u);
    ws.addEventListener('message',e=>{try{this.on(u,JSON.parse(e.data))}catch(x){console.error('ARENA',x?.stack||x)}});
    const bye=()=>{this.leave(u);this.users.delete(ws)};ws.addEventListener('close',bye);ws.addEventListener('error',bye);}
  tx(u,o){try{u.ws.send(JSON.stringify(o))}catch{}}
  list(){const l=[...this.rooms.values()].map(r=>({id:r.id,name:r.name,size:r.size,n:r.users.length,live:!!r.g}));for(const u of this.users.values())if(!u.room)this.tx(u,{t:'rooms',l})}
  lobby(r){for(const u of r.users)this.tx(u,{t:'room',id:r.id,size:r.size,host:u===r.users[0],names:r.users.map(x=>x.name)})}
  leave(u){const r=u.room;if(!r)return;u.room=null;r.users=r.users.filter(x=>x!==u);if(r.g){const p=r.g.pl[u.k];if(p)p.bot=true}if(!r.users.length){clearInterval(r.timer);this.rooms.delete(r.id)}else if(!r.g)this.lobby(r);this.list()}
  on(u,d){
    if(d.t==='hello'){u.name=String(d.name||'').replace(/[<>&]/g,'').trim().slice(0,16)||'بازیکن';return this.list()}
    if(!u.name)return;
    let r=u.room;
    if(d.t==='create'&&!r){if(this.rooms.size>=20)return this.tx(u,{t:'msg',m:'اتاق‌ها پر است'});const size=Math.max(2,Math.min(8,d.size|0));r={id:Math.random().toString(36).slice(2,7),size,name:(size===2?'دوئل ':'اتاق ')+u.name,users:[u],g:null};u.room=r;this.rooms.set(r.id,r);this.lobby(r);return this.list()}
    if(d.t==='join'&&!r){r=this.rooms.get(String(d.id));if(!r||r.g||r.users.length>=r.size)return this.tx(u,{t:'msg',m:'این اتاق پر است یا شروع شده'});r.users.push(u);u.room=r;this.lobby(r);return this.list()}
    if(!r)return;
    if(d.t==='leave'){this.leave(u);return this.list()}
    if(d.t==='start'&&u===r.users[0]&&!r.g)return this.start(r,String(d.map||''),!!d.bots);
    const g=r.g;if(!g||g.over)return;const k=u.k,p=g.pl[k],i=d.i|0;if(!p||!p.n||i<0||i>=N)return;
    const say=m=>this.tx(u,{t:'msg',m});
    if(d.t==='tap'){if(!g.land[i]||g.own[i]===k)return;const share=Math.max(.05,Math.min(.9,+d.share||.3));if(g.own.some((o,j)=>o===g.own[i]&&g.land[j]&&nb(j).some(x=>g.own[x]===k)))this.attack(g,k,g.own[i],share);else if(!this.sail(g,k,i,share))say('راه دریایی نیست، یا ۱۰۰ طلا و نیرو نداری')}
    if(d.t==='missile'){if(p.gold<150)return say('موشک ۱۵۰ طلا می‌خواهد');p.gold-=150;g.shots.push({a:p.cap,b:i,by:k,k:0})}
    if(d.t==='build'){const c={government:0,warehouse:200,defense:150}[d.b];if(!c)return;if(g.own[i]!==k)return say('فقط روی خاک خودت');if(p.gold<c)return say('طلا کم است');if(g.blds.some(b=>dist(b.i,i)<4))return say('خیلی نزدیک ساختمان دیگر');p.gold-=c;g.blds.push({t:d.b,i})}
  }
  start(r,map,bots){
    if(map.length!==N||/[^01]/.test(map))return;
    const land=[...map].map(Number),cells=land.map((v,i)=>v?i:-1).filter(i=>i>=0);if(cells.length<500)return;
    const total=bots?Math.max(r.size,4):r.users.length;if(total<2)return this.tx(r.users[0],{t:'msg',m:'حداقل دو نفر، یا ربات را روشن کن'});
    const g=r.g={land,own:new Array(N).fill(-1),pl:[],blds:[],atk:[],ships:[],shots:[],booms:[],left:r.size===2?600:1200,tick:0,over:null};
    for(let k=0;k<total;k++){const h=r.users[k];if(h)h.k=k;let best=cells[0],bd=-1;for(let t=0;t<60;t++){const c=cells[Math.random()*cells.length|0],m=Math.min(999,...g.pl.map(q=>dist(q.cap,c)));if(m>bd&&cells.filter(x=>dist(x,c)<3).length>12){bd=m;best=c}}
      g.pl.push({name:h?h.name:BOTS[k%7],bot:!h,cap:best,troops:300,gold:250,n:0});for(const i of cells)if(dist(i,best)<3)g.own[i]=k;g.blds.push({t:'government',i:best})}
    for(const u of r.users)this.tx(u,{t:'start',me:u.k,map});
    r.timer=setInterval(()=>this.tick(r),500);this.list();
  }
  attack(g,by,to,share){const p=g.pl[by],n=p.troops*share;if(n<10)return;p.troops-=n;const a=g.atk.find(a=>a.by===by&&a.to===to);a?a.pool+=n:g.atk.push({by,to,pool:n})}
  sail(g,by,dest,share){const p=g.pl[by];if(p.gold<100||p.troops<50||g.ships.filter(s=>s.by===by).length>=3)return false;
    const prev=new Array(N).fill(-2),q=[];for(let i=0;i<N;i++)if(g.own[i]===by)for(const j of nb(i))if(!g.land[j]&&prev[j]===-2){prev[j]=-1;q.push(j)}
    for(let h=0;h<q.length;h++){const i=q[h];if(nb(i).includes(dest)){const route=[];for(let c=i;c>=0;c=prev[c])route.unshift(c);const n=p.troops*share;p.gold-=100;p.troops-=n;g.ships.push({by,route,dest,n,k:0});return true}for(const j of nb(i))if(!g.land[j]&&prev[j]===-2){prev[j]=i;q.push(j)}}return false}
  tick(r){const g=r.g;g.tick++;g.left-=.5;g.booms=[];
    const mine=g.pl.map(()=>[]);for(let i=0;i<N;i++)if(g.own[i]>=0)mine[g.own[i]].push(i);
    const near=(i,o)=>g.blds.some(b=>b.t==='defense'&&g.own[b.i]===o&&dist(b.i,i)<8);
    g.pl.forEach((p,k)=>{p.n=mine[k].length;if(!p.n){p.troops=0;return}const c=g.blds.filter(b=>b.t==='warehouse'&&g.own[b.i]===k).length,max=500+p.n*10+c*600;p.troops=Math.min(max,p.troops+(8+p.n*.08+p.troops*.012)*(1-p.troops/max*.7));p.gold+=1+p.n*.006+c*2});
    for(const a of g.atk){const f=[];for(let i=0;i<N;i++)if(g.land[i]&&g.own[i]===a.to&&nb(i).some(j=>g.own[j]===a.by))f.push(i);
      let q=Math.min(f.length,3+Math.sqrt(a.pool)/3|0);const den=a.to<0?0:g.pl[a.to].troops/Math.max(1,g.pl[a.to].n);
      while(q-->0&&f.length){const i=f.splice(Math.random()*f.length|0,1)[0],cost=(1.5+den)*(a.to>=0&&near(i,a.to)?3:1);if(a.pool<cost){a.pool=0;break}a.pool-=cost;if(a.to>=0)g.pl[a.to].troops=Math.max(0,g.pl[a.to].troops-den*.7);g.own[i]=a.by}
      if(!f.length){g.pl[a.by].troops+=a.pool;a.pool=0}}
    g.atk=g.atk.filter(a=>a.pool>=1.5);
    for(const s of g.ships){s.k+=2;if(s.k>=s.route.length){s.done=1;const to=g.own[s.dest];if(to===s.by)g.pl[s.by].troops+=s.n;else{g.own[s.dest]=s.by;g.atk.push({by:s.by,to,pool:s.n})}}}
    g.ships=g.ships.filter(s=>!s.done);
    for(const m of g.shots){m.k+=.1;if(m.k>=1){const o=g.own[m.b];if(o>=0&&o!==m.by&&near(m.b,o)&&Math.random()<.7){g.booms.push([m.b,1]);continue}g.booms.push([m.b,3]);for(let i=0;i<N;i++)if(g.land[i]&&dist(i,m.b)<4){const x=g.own[i];if(x>=0)g.pl[x].troops*=.99;g.own[i]=-1}g.blds=g.blds.filter(b=>dist(b.i,m.b)>=4)}}
    g.shots=g.shots.filter(m=>m.k<1);
    if(g.tick%6===0)g.pl.forEach((p,k)=>{if(!p.bot||!p.n||Math.random()<.4)return;const t=new Set();for(const i of mine[k])for(const j of nb(i))if(g.land[j]&&g.own[j]!==k)t.add(g.own[j]);const l=[...t],to=l.includes(-1)?-1:l[Math.random()*l.length|0];if(to!==undefined){if(p.troops>250)this.attack(g,k,to,.4)}else{const c=g.land.map((v,i)=>v&&g.own[i]!==k?i:-1).filter(i=>i>=0);this.sail(g,k,c[Math.random()*c.length|0],.4)}if(p.gold>500){p.gold-=200;g.blds.push({t:Math.random()<.5?'defense':'warehouse',i:mine[k][Math.random()*p.n|0]})}});
    const land=g.land.reduce((a,b)=>a+b,0),top=g.pl.reduce((a,p,k)=>p.n>g.pl[a].n?k:a,0),alive=g.pl.filter(p=>p.n).length;
    if(g.left<=0||g.pl[top].n>land*.7||alive<2)g.over=g.pl[top].name;
    const msg={t:'s',own:rle(g.own),left:g.left,land,over:g.over,pl:g.pl.map(p=>[p.name,p.troops|0,p.gold|0,p.n]),b:g.blds.map(b=>[b.t,b.i]),sh:g.ships.map(s=>[s.route[Math.min(s.k|0,s.route.length-1)],s.by]),m:g.shots,x:g.booms};
    for(const u of r.users)this.tx(u,msg);
    if(g.over){clearInterval(r.timer);for(const u of r.users)u.room=null;this.rooms.delete(r.id);this.list()}
  }
}
