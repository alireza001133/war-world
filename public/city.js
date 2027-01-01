// شهر سه‌بعدی ایزومتریک
(() => {
  if (!window.THREE) return;
  const T = THREE, wrap = document.getElementById('cityWrap');
  const R = new T.WebGLRenderer({antialias:true});
  R.setPixelRatio(Math.min(devicePixelRatio,1.75)); R.shadowMap.enabled = false;
  R.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;touch-action:none';
  wrap.prepend(R.domElement); document.getElementById('cityCanvas').style.display = 'none';
  const scene = new T.Scene(); scene.background = new T.Color('#132334');
  const cam = new T.OrthographicCamera(-1,1,1,-1,1,400);
  scene.add(new T.HemisphereLight(0xcfe6ff,0x5a4a30,.75));
  const sun = new T.DirectionalLight(0xffe2b0,.9); sun.position.set(30,50,15); sun.castShadow = true;
  Object.assign(sun.shadow.camera,{left:-45,right:45,top:45,bottom:-45}); sun.shadow.mapSize.set(1024,1024); scene.add(sun);
  const mats = {}, M = c => mats[c] || (mats[c] = new T.MeshLambertMaterial({color:c}));
  const bg = new T.BoxGeometry(1,1,1), cg = new T.CylinderGeometry(.5,.5,1,14), sg = new T.SphereGeometry(.5,14,8);
  function mesh(p,geo,col,w,h,d,x,y,z){const m=new T.Mesh(geo,M(col));m.scale.set(w,h,d);m.position.set(x,y+h/2,z);m.castShadow=m.receiveShadow=true;p.add(m);return m;}
  const box=(p,c,...a)=>mesh(p,bg,c,...a), cyl=(p,c,...a)=>mesh(p,cg,c,...a), ball=(p,c,...a)=>mesh(p,sg,c,...a);
  let world = new T.Group(), anim = [], sig = '', picks = [], placing = null;
  scene.add(world);
  const PLOTS = {government:[0,0],farm:[-14,-14],rig:[14,-14],mine:[-14,14],factory:[14,0],warehouse:[0,14],power:[-14,0],defense:[0,-14],port:[25,0],silo:[0,24]};
  const FA = {government:'ساختمان دولت',farm:'مزرعه',rig:'دکل نفت',mine:'معدن',factory:'کارخانه نظامی',warehouse:'انبار',power:'نیروگاه',defense:'پدافند'};
  function smoke(g,x,y,z,col){for(let i=0;i<4;i++){const s=ball(g,col,.6,.6,.6,x,y,z);s.castShadow=false;anim.push(t=>{const p=(t/2500+i/4)%1;s.position.set(x+p*1.5,y+p*4,z);s.scale.setScalar(.4+p*1.3*(1-p*.5));});}}
  const MODEL = {
    government(g){box(g,'#d8cfb8',5,2,4,0,0,0);box(g,'#c9bd9f',3,1.5,3,0,2,0);ball(g,'#e9b85c',2.4,2.4,2.4,0,2.4,0);for(let i=-2;i<=2;i++)cyl(g,'#fff',.3,2,.3,i,0,2.3);cyl(g,'#888',.1,3,.1,0,4,0);const f=box(g,'#d33',1.4,.8,.05,.7,6,0);anim.push(t=>f.rotation.y=Math.sin(t/300)*.3);},
    farm(g){for(let i=-3;i<=3;i++)box(g,i%2?'#d9b642':'#6fa23a',.7,.25,7,i,0,0);box(g,'#a8432f',2,1.5,2,2,0,-2);box(g,'#5b2a20',2.2,.4,2.2,2,1.5,-2);},
    rig(g){box(g,'#333',6,.15,6,0,0,0);for(const x of[-1,1])for(const z of[-1,1]){const l=box(g,'#c9772e',.2,5,.2,x*.6,0,z*.6);l.rotation.set(-z*.12,0,x*.12);}const arm=box(g,'#e9b85c',4,.3,.3,2,1.5,1.8);anim.push(t=>arm.rotation.z=Math.sin(t/400)*.3);cyl(g,'#777',2,2,2,-2,0,-2);},
    mine(g){for(const [x,z,s] of[[-1.5,-1,3],[1,0,2],[-.5,1.5,1.5]])ball(g,'#6e6257',s*1.4,s,s*1.4,x,-s*.3,z);box(g,'#222',1.2,1.2,.3,0,0,2.2);const cart=box(g,'#e9b85c',.8,.6,.6,0,0,3);anim.push(t=>cart.position.x=Math.sin(t/900)*2.5);},
    factory(g){box(g,'#66707c',6,2,4,0,0,0);for(let i=-2;i<=2;i+=2){const r=box(g,'#4a525c',1.4,1.4,4,i,1.3,0);r.rotation.z=.785;}for(const x of[-2,2]){cyl(g,'#a85438',.8,4,.8,x,0,-2);smoke(g,x,4,-2,'#9aa4ad');}box(g,'#e9b85c',2,1.3,.2,0,0,2.05);},
    warehouse(g){for(const z of[-1.6,1.6]){const h=cyl(g,'#7b8a6a',2.6,5,2.6,0,-1.3,z);h.rotation.z=Math.PI/2;h.position.y=.1;}for(let i=0;i<4;i++)box(g,'#a9804f',.8,.8,.8,3.2,0,-2+i*1.2);},
    power(g){for(const x of[-1.5,1.5]){cyl(g,'#cfd5da',2.4,3.5,2.4,x,0,-.5);smoke(g,x,3.5,-.5,'#eef4f8');}box(g,'#2f6fa8',5,1,1.5,0,0,2);},
    defense(g){cyl(g,'#56603f',5,.6,5,0,0,0);const t=new T.Group();g.add(t);box(t,'#6b774c',1.6,1,1.6,0,.6,0);for(const x of[-.5,.5]){const m=box(t,'#ddd',.35,.35,3,x,1.9,.3);m.rotation.x=-.6;}anim.push(n=>t.rotation.y=n/1400);const d=ball(g,'#9fb4c8',1.6,.4,1.6,2.6,2,-2);cyl(g,'#555',.2,2,.2,2.6,0,-2);anim.push(n=>{d.rotation.set(.8,n/500,0)});},
    port(g){box(g,'#59636d',8,.8,4,0,0,0);for(let i=-2;i<=2;i+=2){box(g,'#b68b53',1.2,1.1,1.2,i,.8,0);box(g,'#343a42',.2,3,.2,i,1.2,-1.2);}box(g,'#263b50',10,.15,3,0,-.1,3);},
    silo(g){cyl(g,'#9ca4ad',3,7,3,0,0,0);cyl(g,'#5d6874',3.3,.5,3,0,7,0);cyl(g,'#c7cbd0',.7,1.8,.7,0,7.8,0);box(g,'#b83240',.7,.3,.2,0,4,1.52);}
  };
  function mover(obj,path,speed,off){anim.push(t=>{const p=((t*speed/1e4+off)%1)*path.length,i=p|0,a=path[i],b=path[(i+1)%path.length],f=p-i;obj.position.set(a[0]+(b[0]-a[0])*f,obj.position.y,a[1]+(b[1]-a[1])*f);obj.rotation.y=Math.atan2(b[0]-a[0],b[1]-a[1]);});}
  function build(c){
    scene.remove(world);world=new T.Group();scene.add(world);anim=[];picks=[];
    box(world,'#52693f',76,1,70,0,-1,0);
    for(const v of[-7,7,-21,21]){box(world,'#2b3036',44,.06,2,0,0,v);box(world,'#2b3036',2,.07,44,v,0,0);}
    const cc=Number(visit?.cc||S.me.cc)||0;world.children[0].material=M(['#52693f','#8a7a52','#6e7f86','#7d5f45','#45705a','#93855f'][cc%6]);
    for(const k of Object.keys(PLOTS)){const [x,z]=(c.layout&&Array.isArray(c.layout[k])?c.layout[k]:PLOTS[k]);
      const n=c.buildings[k]||0,g=new T.Group();g.position.set(x,0,z);world.add(g);g.userData.k=k;picks.push(g);
      box(g,n?'#8b8d86':'#6d7f52',11,.1,11,0,0,0);
      if(!n)continue;
      MODEL[k](g);
      for(let i=1;i<Math.min(n,9);i++){const px=-4.5+(i-1)*1.3;box(g,'#b7a98a',1,.7+(i%3)*.4,1,px,0,4.6);box(g,'#394b5c',1.1,.15,1.1,px,.8+(i%3)*.4,4.6);}
      if(c.damage?.[k])for(let i=0;i<3;i++){const f=ball(g,'#ff6a1a',1,1,1,i*2-2,2,i-1);anim.push(t=>f.scale.setScalar(.7+Math.abs(Math.sin(t/90+i))*.7));smoke(g,i*2-2,2.5,i-1,'#222222');}
    }
    for(let i=0;i<40;i++){const x=(i*37%43)-21,z=i%2?-23:23;cyl(world,'#5a3d22',.25,.8,.25,x,0,z);ball(world,'#2f6b35',1.3,1.6,1.3,x,.6,z);}
    if(MOD.tent)for(let i=0;i<3;i++){const t=MOD.tent.clone();t.position.set(10+i*3.3,0,16.5);world.add(t);}
    extras(c);
    const ring=r=>[[-r,-r],[r,-r],[r,r],[-r,r]];
    for(let i=0;i<10;i++){const g=new T.Group();world.add(g);box(g,['#d9534f','#4a90d9','#eee','#e9b85c'][i%4],.7,.4,1.4,0,.2,0);box(g,'#223',.6,.3,.6,0,.6,-.1);mover(g,ring(i%2?7:21),i%2?.9:.45,i/10);}
    const people=Math.min(30,Math.ceil(c.population/40000));
    for(let i=0;i<people;i++){const g=new T.Group();world.add(g);cyl(g,c.riot?'#e46d72':['#fff','#6aa9df','#f0a'][i%3],.25,.55,.25,0,0,0);ball(g,'#e8b98f',.25,.25,.25,0,.55,0);mover(g,ring(i%2?5.8:8.3),.12+(i%5)*.02,i/people);}
    for(let i=0;i<Math.min(6,c.units.tank||0);i++){const g=new T.Group();world.add(g);if(MOD.tank)g.add(MOD.tank.clone());else{box(g,'#4d5a34',1.3,.5,1.9,0,.1,0);box(g,'#5f6e40',.8,.4,.9,0,.6,0);box(g,'#333',.18,.18,1.4,0,.7,1);}mover(g,ring(20.5),.2,i*.035);}
    for(let i=0;i<Math.min(24,Math.ceil((c.units.soldier||0)/20));i++)if(!put('soldier',11+(i%6)*.9,11+(i/6|0)*.9))cyl(world,'#3f4d2a',.35,.8,.35,11+(i%6)*.9,0,11+(i/6|0)*.9);
    for(let i=0;i<Math.min(3,c.units.fighter||0);i++){const g=new T.Group();world.add(g);g.position.y=10+i;if(MOD.jet)g.add(MOD.jet.clone());else{box(g,'#b9c4cf',.5,.4,2.6,0,0,0);box(g,'#8d99a6',3,.1,.8,0,.1,-.2);}mover(g,ring(17),.6,i*.08);}
  }
  const MOD={};
  function fit(o,len,turn,mat){o.traverse(m=>{if(m.isMesh){m.material=mat;m.castShadow=true;}});o.rotation.y=turn;
    const b=new T.Box3().setFromObject(o),z=b.getSize(new T.Vector3()),c=b.getCenter(new T.Vector3()),k=len/Math.max(z.x,z.z);
    o.position.set(-c.x,-b.min.y,-c.z);const w=new T.Group();w.add(o);w.scale.setScalar(k);const g=new T.Group();g.add(w);return g;}
  function ready(name,g){MOD[name]=g;sig='';if(S&&wrap.offsetParent)drawCity();}
  const fail=e=>console.warn('model',e);
  if(T.OBJLoader){const L=new T.OBJLoader();
    L.load('/models/tank.obj',o=>ready('tank',fit(o,2.6,Math.PI/2,new T.MeshLambertMaterial({color:'#6b7a45',side:T.DoubleSide}))),undefined,fail);
    L.load('/models/f15.obj',o=>ready('jet',fit(o,4,0,new T.MeshLambertMaterial({map:new T.TextureLoader().load('/models/f15.jpg'),side:T.DoubleSide}))),undefined,fail);}
  if(T.FBXLoader)new T.FBXLoader().load('/models/tent.fbx',o=>ready('tent',fit(o,3,0,new T.MeshLambertMaterial({color:'#8a8458',side:T.DoubleSide}))),undefined,fail);
  if(T.OBJLoader){const L=new T.OBJLoader(), tex=new T.TextureLoader().load('/models/pack.png');
    const skin=new T.MeshLambertMaterial({map:tex,side:T.DoubleSide}), flat=col=>new T.MeshLambertMaterial({color:col,side:T.DoubleSide});
    [['tower',1.8,skin],['hummer',2,skin],['heli',4,skin],['mortar',1.2,skin],['radio',1.6,skin],['tank2',2.4,skin],['crate',1,skin],['tent2',3,skin],
     ['base',11,flat('#8d8f68')],['silo',6,flat('#c9ccc4')],['ship',9,flat('#8796a5')],['harpoon',3,flat('#e8ecf0')],['rocket',3,flat('#d9573b')],['soldier',.7,flat('#56653a')]]
    .forEach(([n,len,mat])=>L.load(`/models/${n}.obj`,o=>{ if(n==='soldier'){o.traverse(m=>m.isMesh&&m.geometry.computeVertexNormals());const b=new T.Box3().setFromObject(o),h=b.max.y-b.min.y;o.traverse(m=>{if(m.isMesh){m.material=mat;}});o.scale.setScalar(1.3/h);o.position.y=-b.min.y*1.3/h;const g=new T.Group();g.add(o);ready(n,g);}else ready(n,fit(o,len,0,mat));},undefined,fail));}
  function put(name,x,z,turn=0,y=0,parent=world){if(!MOD[name])return null;const o=new T.Group();o.add(MOD[name].clone());o.position.set(x,y,z);o.rotation.y=turn;parent.add(o);return o;}
  function extras(c){
    const b=c.buildings;
    box(world,'#1f5f86',12,.1,68,31,0,0);
    for(let i=0;i<Math.min(3,c.units.ship||0);i++){const o=put('ship',31,-18+i*18,Math.PI/2);if(o)anim.push(t=>o.position.z=-18+i*18+Math.sin(t/3000+i)*5);}
    for(let i=0;i<Math.min(3,c.units.tank||0);i++)put('tank2',14+i*3.5,29);
    const dp=PLOTS.defense;
    if(b.defense&&dp){const [x,z]=dp;put('mortar',x-4,z-3);put('mortar',x+4,z-3);if(c.units.missile)put('harpoon',x-3,z+3,0,.8);if(c.units.ballistic)put('rocket',x+3,z+3,0,.8);}
    const h=c.units.fighter?put('heli',0,-28,0,6):null;if(h)anim.push(t=>{h.position.set(Math.cos(t/4000)*20,8,Math.sin(t/4000)*20);h.rotation.y=-t/4000;});
    for(const [k,d] of Object.entries(c.damage||{}))if(d>=60&&PLOTS[k]){const g=picks.find(p=>p.userData.k===k);if(!g)continue;g.scale.y=.3;for(let i=0;i<8;i++)box(g,'#3b3733',1+i%3,1+i%2,1.2,(i*7%9)-4,0,(i*5%9)-4).rotation.y=i;}
  }
  const look=new T.Vector3(); let zoom=26, ang=Math.PI/4;
  function place(){const w=wrap.clientWidth||1,h=wrap.clientHeight||1,a=w/h,z=zoom*(a<1?1/Math.sqrt(a):1);
    cam.left=-z*a;cam.right=z*a;cam.top=z;cam.bottom=-z;cam.updateProjectionMatrix();
    cam.position.set(look.x+Math.cos(ang)*60,55,look.z+Math.sin(ang)*60);cam.lookAt(look);R.setSize(w,h,false);}
  const info=document.createElement('div');
  info.style.cssText='position:absolute;bottom:8px;right:8px;left:8px;z-index:40;display:none;direction:rtl;background:#111f30ee;border:1px solid #e9b85c;border-radius:10px;padding:8px;color:#fff';
  const turn=document.createElement('button');turn.textContent='⟳';turn.style.cssText='position:absolute;left:8px;bottom:40px;font-size:22px;padding:6px 12px';
  turn.onclick=()=>{ang+=Math.PI/2;place();};wrap.append(info,turn);
  const pts=new Map();let moved=0,pinch=0;const ray=new T.Raycaster(),el=R.domElement;
  el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);if(pts.size===1)moved=0;pinch=0;};
  el.onpointermove=e=>{const o=pts.get(e.pointerId);if(!o)return;const dx=e.clientX-o[0],dy=e.clientY-o[1];pts.set(e.pointerId,[e.clientX,e.clientY]);moved+=Math.abs(dx)+Math.abs(dy);
    if(pts.size===2){const [a,b]=[...pts.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch&&zoom>=54&&pinch/d>1.005)return toMap();if(pinch)zoom=Math.max(9,Math.min(55,zoom*pinch/d));pinch=d;moved=99;}
    else{const k=2*zoom/el.clientHeight,u=dx*k,v=dy*k*1.4,cl=q=>Math.max(-32,Math.min(32,q));look.x=cl(look.x+u*Math.sin(ang)-v*Math.cos(ang));look.z=cl(look.z-u*Math.cos(ang)-v*Math.sin(ang));}place();};
  el.onpointercancel=e=>pts.delete(e.pointerId);
  el.onpointerup=e=>{pts.delete(e.pointerId);if(moved>8)return;const r=el.getBoundingClientRect();
    ray.setFromCamera({x:(e.clientX-r.left)/r.width*2-1,y:-(e.clientY-r.top)/r.height*2+1},cam);
    let o=ray.intersectObjects(picks,true)[0]?.object;while(o&&!o.userData.k)o=o.parent;
    if(cityMode==='road'){send({t:'road',id:'road-'+Date.now()%100000});cityMode='inspect';return;}
    if(placing){const p=ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),new T.Vector3());if(p)send({t:'place',k:placing,x:Math.round(p.x),z:Math.round(p.z)});placing=null;info.style.display='none';setTimeout(()=>send({t:'sync'}),600);return;}
    if(!o){info.style.display='none';return;}
    const k=o.userData.k,n=(visit||S.country).buildings[k]||0;info.style.display='block';
    if(visit){info.innerHTML=`<b>${FA[k]}</b> · سطح ${Number(n)} · آسیب ${Math.round(visit.damage[k]||0)}<br>${[['rocket','راکت'],['missile','کروز'],['ballistic','بالستیک'],['bomber','بمب‌افکن']].map(([u,t])=>`<button class="danger" data-u="${u}">${t} (${Number(S.country.units[u])||0})</button>`).join('')}`;
      info.querySelectorAll('[data-u]').forEach(q=>q.onclick=()=>{if(!(S.country.units[q.dataset.u]>0))return notify('از این نیرو نداری؛ از ارتش بخر');send({t:'attack',cc:visit.cc,k:q.dataset.u,n:1,target:k});info.style.display='none';notify('شلیک شد به '+FA[k]);});return;}
    info.innerHTML=`<b>${FA[k]}</b> · سطح ${Number(n)} ${S.country.damage?.[k]?'🔥 آسیب‌دیده':''}<br><button class="primary">${n?'ارتقا':'ساخت'}</button> <button>بستن</button>`;
    const [go,x]=info.querySelectorAll('button');go.onclick=()=>{send({t:n?'upgrade':'build',k});info.style.display='none';};x.onclick=()=>info.style.display='none';};
  let visit=null;
  const back=document.createElement('button');back.className='primary';back.style.cssText='position:absolute;top:44px;right:8px;z-index:41;display:none';
  const home=()=>{visit=null;sig='';back.style.display='none';buildbar.style.display='flex';info.style.display='none';};
  back.onclick=()=>{home();render();};wrap.append(back);
  const buildbar=document.createElement('div');buildbar.id='cityBuildBar';buildbar.style.cssText='position:absolute;left:8px;right:8px;top:8px;z-index:42;display:flex;gap:5px;overflow-x:auto;padding:5px;background:#090a0dcc;border:1px solid #73303b;border-radius:10px;backdrop-filter:blur(10px);direction:rtl';
  const buildItems=[['farm','🌾 مزرعه'],['rig','🛢 دکل'],['mine','⛏ معدن'],['factory','🏭 کارخانه'],['warehouse','📦 انبار'],['power','⚡ نیروگاه'],['defense','🛡 پدافند'],['government','🏛 دولت'],['port','⚓ بندر'],['silo','🚀 سیلو']];
  buildItems.forEach(([k,label])=>{const b=document.createElement('button');b.textContent=label;b.style.cssText='white-space:nowrap;flex:0 0 auto;padding:6px 9px;font-size:10px';b.onclick=()=>{if(visit)return notify('در شهر دیگر فقط امکان مشاهده وجود دارد');if(!(S.country.buildings[k]>0)){send({t:'build',k});notify('ساختمان ساخته شد؛ دوباره انتخابش کن و محل قرارگیری را روی زمین بزن.');return;}placing=k;info.style.display='none';notify('محل '+label+' را روی زمین انتخاب کن.');};buildbar.append(b);});wrap.append(buildbar);
  document.addEventListener('click',e=>{if(e.target.closest('[data-tab]'))home();},true);
  const own=window.renderCityPanel;window.renderCityPanel=()=>visit?panel(`<h2>شهر ${String(visit.name).replace(/[<>&]/g,'')}</h2><p class="muted">فقط ساختمان‌ها و خرابی‌ها دیده می‌شوند.</p>`):own();
  window.viewCity=cc=>{const got=e=>{let d;try{d=JSON.parse(e.data)}catch{return}if(d.t!=='city')return;ws.removeEventListener('message',got);
      visit={...d,units:{soldier:0,tank:0,fighter:0,ship:0,missile:0,rocket:0,ballistic:0}};sig='';look.set(0,0,0);back.textContent='↩ شهر خودم';back.style.display='block';buildbar.style.display='none';tab='city';render();};
    ws.addEventListener('message',got);send({t:'city',cc});};
  const toMap=()=>{home();tab='map';render();};
  window.drawCity=()=>{if(!S)return;const c=visit||S.country,s=JSON.stringify([visit?.cc,c.layout,c.buildings,c.damage,c.riot,Math.min(c.units.tank,6),Math.min(c.units.fighter,3),Math.ceil(Math.min(c.units.soldier,480)/20),c.units.ship,c.units.missile>0,c.units.rocket>0,c.units.ballistic>0,Math.min(30,Math.ceil(c.population/40000))]);if(s!==sig){sig=s;build(c);}place();};
  addEventListener('resize',place);
  let last;(function loop(t){requestAnimationFrame(loop);if(wrap.offsetParent&&S){if(S!==last||R.domElement.width<2){last=S;drawCity();}anim.forEach(f=>f(t||0));R.render(scene,cam);}})();
})();
