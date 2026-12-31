// Web build only: registers sw.js and offers "홈 화면에 추가" in the settings window (window.TheiaInstall, used by ui.js).
(() => {
  const sw = navigator.serviceWorker, local = /^(localhost|127(\.\d+){3}|\[::1\])$|\.localhost$/.test(location.hostname);
  const flag = () => { try { return localStorage.getItem('theia-sw') === '1'; } catch (e) { return false; } };
  const on = !local || /[?&]sw=1\b/.test(location.search) || flag(); // a developer's preview must not get sticky files

  async function start() {
    const first = !sw.controller, reg = await sw.register('/sw.js', { updateViaCache: 'none' });
    if (first) {
      await sw.ready;
      const urls = performance.getEntriesByType('resource').map(r => r.name).filter(u => u.startsWith(location.origin + '/assets/'));
      reg.active?.postMessage({ t: 'keep', urls });
    }
    // an installed game can stay open in the background for days: look for a new version when it comes back
    let last = Date.now();
    document.addEventListener('visibilitychange', () => { if (document.hidden || Date.now() - last < 18e5) return; last = Date.now(); reg.update().catch(() => { }); });
  }
  async function stop() {
    for (const r of await sw.getRegistrations()) if (/\/sw\.js$/.test((r.active || r.waiting || r.installing)?.scriptURL || '')) await r.unregister();
    for (const k of await caches.keys()) if (k.startsWith('theia-')) await caches.delete(k);
  }
  if (sw && window.isSecureContext) {
    if (on && !sw.controller) performance.setResourceTimingBufferSize?.(600);
    const go = () => (on ? start() : stop()).catch(() => { });
    document.readyState === 'complete' ? go() : addEventListener('load', go);
  }

  // ---- home screen ----
  let ask = null; const $ = s => document.querySelector(s), ua = () => navigator.userAgent;
  const inside = () => navigator.standalone === true || ['fullscreen', 'standalone', 'minimal-ui'].some(m => matchMedia(`(display-mode: ${m})`).matches);
  const ios = () => (/iPhone|iPad|iPod/.test(ua()) || /Macintosh/.test(ua()) && navigator.maxTouchPoints > 1) && /Version\/[\d.]+.*Safari\//.test(ua()) && !/KAKAOTALK|NAVER|Instagram|FBA[NV]|Line\//i.test(ua());
  const how = () => /TheiaApp\//.test(ua()) || inside() ? '' : ask ? 'ask' : ios() ? 'steps' : '';
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; mount(); });
  addEventListener('appinstalled', () => { ask = null; $('#sinst')?.remove(); });

  const pic = (d, css = '') => `<svg class="icon" style="${css}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path style="fill:none" d="${d}"/></svg>`;
  const PLUS = 'M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM12 8v8M8 12h8', SHARE = 'M12 15V3M8 6.5 12 3l4 3.5M8 10H5v11h14V10h-3';
  function mount(root = $('#modal')) {
    const foot = root?.querySelector('.dlg-set:not(.dlg-inst) .dlg-foot'); if (!foot || !how() || $('#sinst')) return;
    const b = document.createElement('button'); b.type = 'button'; b.id = 'sinst'; b.className = 'g-btn ghost'; b.innerHTML = pic(PLUS) + '홈 화면에 추가';
    foot.insertBefore(b, foot.querySelector('#sget') || foot.querySelector('#sok'));
    b.onclick = async () => {
      Sound.play('click'); if (how() === 'steps') return steps(root);
      const e = ask; ask = null; b.remove(); // the browser lets a question be asked once; it sends a new one when it may be asked again
      try { await e.prompt(); if ((await e.userChoice).outcome === 'accepted') Shell.toast('홈 화면에 추가했어요.'); } catch (err) { }
    };
  }
  const IN = 'display:inline-block;width:20px;height:20px;margin:0 2px;vertical-align:-3px'; // the dialog's own rules expect icons in buttons
  function steps(modal) { // Safari on iPhone and iPad has no install question: show where its own button is
    modal.innerHTML = `<div class="g-frame dlg dlg-set dlg-inst" role="dialog" aria-modal="true" aria-label="홈 화면에 추가"><header class="g-head dlg-head"><h2>홈 화면에 추가</h2><span class="g-micro">Home Screen</span><button type="button" class="g-btn ghost icon rw-x" aria-label="닫기">×</button></header>
      <section class="g-panel flat"><h3>1. ${pic(SHARE, IN)} 공유 버튼</h3><p>사파리의 공유 버튼을 눌러요. 보이지 않으면 ⋯ 버튼 안에 있어요.</p></section>
      <section class="g-panel flat"><h3>2. ${pic(PLUS, IN)} 홈 화면에 추가</h3><p>목록을 내려 ‘홈 화면에 추가’를 누르고 ‘추가’를 눌러요.</p></section>
      <footer class="dlg-foot"><small style="color:inherit">홈 화면에서 열면 저장이 따로 시작돼요. 설정의 ‘저장 옮기기’로 가져올 수 있어요.</small><button type="button" class="g-btn primary" id="iok">닫기</button></footer></div>`;
    modal.querySelector('.rw-x').onclick = modal.querySelector('#iok').onclick = () => { Sound.play('click'); modal.hidden = true; modal.innerHTML = ''; };
  }
  window.TheiaInstall = { how, mount };
})();
