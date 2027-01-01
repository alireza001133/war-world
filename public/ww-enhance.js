/* WAR WORLD mobile command layer — additive UI, uses existing game actions only. */
(() => {
  const $ = (s) => document.querySelector(s);
  const stage = $('#stage');
  if (!stage || stage.dataset.wwEnhanced) return;
  stage.dataset.wwEnhanced = '1';

  const controls = document.createElement('div');
  controls.className = 'ww-map-controls';
  controls.innerHTML = `
    <button type="button" data-map="in" aria-label="بزرگ‌نمایی">＋</button>
    <button type="button" data-map="out" aria-label="کوچک‌نمایی">−</button>
    <button type="button" data-map="reset" aria-label="نمای کامل">⌖</button>
    <button type="button" data-map="city" aria-label="شهر من">🏙</button>`;
  stage.appendChild(controls);

  const quick = document.createElement('div');
  quick.className = 'ww-quickbar';
  quick.innerHTML = `
    <button type="button" data-tab="city"><b>🏙</b><span>شهرسازی</span></button>
    <button type="button" data-tab="military"><b>🛡</b><span>فرماندهی ارتش</span></button>
    <button type="button" data-tab="economy"><b>🏭</b><span>توسعه کشور</span></button>
    <button type="button" data-tab="market"><b>⚖</b><span>بازار جهانی</span></button>`;
  stage.appendChild(quick);

  const zoom = (factor) => {
    if (!window.d3 || !window.wwZoom) return;
    const svg = d3.select('#mapSvg');
    if (factor === 'reset') svg.transition().duration(220).call(window.wwZoom.transform, d3.zoomIdentity);
    else svg.transition().duration(220).call(window.wwZoom.scaleBy, factor);
  };
  controls.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-map]'); if (!b) return;
    const a = b.dataset.map;
    if (a === 'city') { const n = document.querySelector('#nav [data-tab="city"]'); n?.click(); return; }
    if (a === 'in') zoom(1.35); else if (a === 'out') zoom(1 / 1.35); else zoom('reset');
  });
  quick.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-tab]'); if (!b) return;
    document.querySelector(`#nav [data-tab="${b.dataset.tab}"]`)?.click();
  });

  // Show a compact connection/state indicator without taking map space.
  const status = document.createElement('div');
  status.className = 'ww-live-status';
  status.innerHTML = '<i></i><span>مرکز فرماندهی آماده</span>';
  stage.appendChild(status);
  const update = () => {
    const online = document.querySelector('#online')?.textContent || '';
    const ok = online.includes('●') && !online.includes('قطع') && !online.includes('آفلاین');
    status.classList.toggle('is-online', ok);
    status.querySelector('span').textContent = ok ? online.replace('●','').trim() : 'در انتظار اتصال';
  };
  update(); setInterval(update, 2500);

  // Make panel transitions predictable on narrow screens and preserve scroll position.
  document.querySelector('#nav')?.addEventListener('click', () => {
    const panel = $('#panel'); if (panel) panel.scrollTop = 0;
  });
})();
