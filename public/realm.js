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
