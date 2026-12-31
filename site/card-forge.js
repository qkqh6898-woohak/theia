(() => {
  const roles = { striker: '공격', vanguard: '수호', support: '지원', mage: '마법', ranger: '원거리' };
  const ranks = ['', 'R', 'SR', 'SSR'];
  const elementName = id => Core.ELN[id] || id;
  const extensions = /\.(png|apng|jpe?g|gif|webp|mp4|webm)$/i;
  const accepted = 'image/png,image/apng,image/jpeg,image/gif,image/webp,video/mp4,video/webm,.apng';
  const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
  const gallery = [...(window.TheiaCardAssets || []), ...(window.TheiaReviewedCardAssets || [])];
  const analysis = window.TheiaCardAnalysis;

  function toCard(result, asset) {
    const { skill } = result;
    const title = roles[result.role] || '원정대';
    return {
      ...asset, name: result.name, el: result.element, r: result.rarity, role: result.role,
      atk: result.atk, hp: result.hp, t1: title, t2: title,
      sk: skill.name, k: skill.type, p: skill.power, x: skill.extra, d: skill.description,
    };
  }

  const catalog = gallery.map(asset => toCard(analysis.local(asset), asset));
  window.TheiaAdventureCatalog = catalog;
  Core.registerAdventureCards(catalog);

  function openDatabase() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('theia-card-studio', 1);
      request.onupgradeneeded = () => request.result.createObjectStore('cards', { keyPath: 'id' });
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async function transact(mode, operation) {
    const db = await openDatabase();
    try {
      return await new Promise((resolve, reject) => {
        const transaction = db.transaction('cards', mode);
        const request = operation(transaction.objectStore('cards'));
        transaction.oncomplete = () => resolve(request.result);
        transaction.onabort = transaction.onerror = () => reject(transaction.error || request.error);
      });
    } finally {
      db.close();
    }
  }

  function attachMedia(record) {
    const { artBlob, motionBlob, skillBlob, standBlob, ...card } = record;
    card.art = URL.createObjectURL(artBlob);
    if (motionBlob) card.motion = URL.createObjectURL(motionBlob);
    if (skillBlob) card.skillMotion = URL.createObjectURL(skillBlob);
    if (standBlob) card.standArt = URL.createObjectURL(standBlob);
    return card;
  }

  let storageError = null;
  const ready = transact('readonly', store => store.getAll()).then(records => {
    Core.registerAdventureCards(records.map(attachMedia));
    setTimeout(addFigures, 1200, records.filter(lacksFigure));
  }).catch(error => { storageError = error; });

  // record.stand: 'alpha' | 'plain' (a standing figure is in standBlob) or 'card' (the picture gives none).
  // Cards saved before figures existed have no such field: they get their figure once, a little after the game has loaded.
  const makeFigure = (blob, moving) => window.TheiaCardStand ? TheiaCardStand.make(blob, moving) : Promise.resolve({ kind: 'card', why: 'error' });
  const lacksFigure = record => !record.stand || (record.stand !== 'card' && !record.standBlob);
  async function addFigures(records) {
    for (const { id, artBlob, motionBlob } of records) try {
      const { kind, blob, why } = await makeFigure(artBlob, Boolean(motionBlob));
      if (why === 'error') continue; // tried again on the next visit
      await transact('readwrite', store => { // the record is read again here: it may have changed or gone in the meantime
        const request = store.get(id);
        request.onsuccess = () => { if (request.result) store.put({ ...request.result, stand: kind, standBlob: blob || null }); };
        return request;
      });
      const card = Core.BY[id];
      if (card && blob) card.standArt = URL.createObjectURL(blob);
      await new Promise(resolve => setTimeout(resolve, 120));
    } catch (error) { console.warn('선 그림 저장 실패', error); }
  }

  function fileType(file) {
    const ext = file.name.match(extensions)?.[1].toLowerCase();
    return ({ png: 'image/png', apng: 'image/apng', jpg: 'image/jpeg', jpeg: 'image/jpeg',
      gif: 'image/gif', webp: 'image/webp', mp4: 'video/mp4', webm: 'video/webm' })[ext];
  }

  function mediaBlob(file) {
    const type = fileType(file);
    if (!type) throw Error('PNG, JPG, WebP, GIF, APNG, MP4, WebM 파일을 선택하세요.');
    const limit = type.startsWith('video/') ? 20 : 12;
    if (!file.size || file.size > limit * 1024 ** 2) throw Error(`파일 크기는 ${limit} MB 이하여야 합니다.`);
    return new Blob([file], { type });
  }

  function loadMedia(media, url, event) {
    return new Promise((resolve, reject) => {
      const finish = error => { clearTimeout(timer); error ? reject(error) : resolve(); };
      const timer = setTimeout(() => finish(Error('이미지나 영상을 읽는 시간이 초과됐습니다.')), 8000);
      media.addEventListener(event, () => finish(), { once: true });
      media.addEventListener('error', () => finish(Error('이 파일을 브라우저에서 재생할 수 없습니다.')), { once: true });
      media.src = url;
    });
  }

  async function inspectMedia(blob) {
    const url = URL.createObjectURL(blob);
    const video = blob.type.startsWith('video/');
    const media = video ? document.createElement('video') : new Image();
    try {
      if (video) {
        media.muted = true;
        media.playsInline = true;
        media.preload = 'auto';
      }
      await loadMedia(media, url, video ? 'loadeddata' : 'load');
      const width = video ? media.videoWidth : media.naturalWidth;
      const height = video ? media.videoHeight : media.naturalHeight;
      if (!width || !height) throw Error('카드 이미지 크기를 확인할 수 없습니다.');
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d', { willReadFrequently: true });
      const scale = Math.min(1, 480 / Math.max(width, height));
      canvas.width = Math.max(1, Math.round(width * scale));
      canvas.height = Math.max(1, Math.round(height * scale));
      context.drawImage(media, 0, 0, canvas.width, canvas.height);
      const artBlob = await new Promise(resolve => canvas.toBlob(resolve, 'image/webp', .86));
      if (!artBlob) throw Error('카드 미리보기 만들기에 실패했습니다.');
      canvas.width = canvas.height = 32;
      context.drawImage(media, 0, 0, 32, 32);
      const rgba = context.getImageData(0, 0, 32, 32).data;
      let warmth = 0, brightness = 0, saturation = 0, count = 0;
      for (let i = 0; i < rgba.length; i += 4) {
        if (rgba[i + 3] < 96) continue;
        const [r, g, b] = [rgba[i], rgba[i + 1], rgba[i + 2]];
        warmth += (r - b) / 255;
        brightness += (r * .2126 + g * .7152 + b * .0722) / 255;
        saturation += (Math.max(r, g, b) - Math.min(r, g, b)) / 255;
        count++;
      }
      const appearance = count ? { warmth: warmth / count, brightness: brightness / count,
        saturation: saturation / count } : undefined;
      canvas.width = Math.max(1, Math.round(width * Math.min(1, 256 / Math.max(width, height))));
      canvas.height = Math.max(1, Math.round(height * Math.min(1, 256 / Math.max(width, height))));
      context.drawImage(media, 0, 0, canvas.width, canvas.height);
      return { artBlob, appearance, thumbnail: canvas.toDataURL('image/jpeg', .74) };
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  async function isMotion(blob) {
    if (blob.type.startsWith('video/') || ['image/gif', 'image/apng'].includes(blob.type)) return true;
    if (blob.type !== 'image/webp' && blob.type !== 'image/png') return false;
    const buffer = await blob.arrayBuffer();
    const view = new DataView(buffer);
    const webp = blob.type === 'image/webp';
    for (let at = webp ? 12 : 8; at + 8 <= view.byteLength;) {
      const name = view.getUint32(webp ? at : at + 4);
      if (name === (webp ? 0x414e494d : 0x6163544c)) return true;
      if (!webp && name === 0x49444154) return false;
      const size = view.getUint32(webp ? at + 4 : at, webp);
      at += (webp ? 8 + size + (size % 2) : 12 + size);
    }
    return false;
  }

  let forge = null;
  function open() {
    if (forge?.open) return;
    const dialog = document.createElement('dialog');
    forge = dialog;
    dialog.className = 'card-forge g-frame';
    dialog.setAttribute('aria-labelledby', 'forge-heading');
    dialog.innerHTML = `
      <header class="g-head"><h2 id="forge-heading">카드 제작소</h2><small class="g-micro">모험 카드</small><button type="button" class="g-btn ghost icon" data-close aria-label="닫기"><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" fill="none" stroke="currentColor" stroke-width="1.6"/></svg></button></header>
      <div class="forge-workspace g-scroll">
        <section class="forge-preview" aria-label="카드 미리보기">
          <div class="forge-art"><span>카드 이미지 선택</span></div>
          <div class="forge-stats" hidden></div>
        </section>
        <form class="forge-form" id="forge-form">
          <label class="forge-drop g-corners"><strong>이미지나 영상 넣기</strong><small>PNG · JPG · GIF · WebP · APNG · MP4 · WebM</small><small class="forge-stand-note" role="status"></small><input type="file" name="art" accept="${accepted}"></label>
          <label class="forge-field"><span>카드 이름</span><input name="title" maxlength="32" placeholder="선택"></label>
          <label class="forge-field"><span>캐릭터 힌트</span><input name="tags" maxlength="160" placeholder="예: 얼음 마녀, 아군 보호"></label>
          <details><summary>스킬 연출 파일 추가</summary><label><span class="forge-optional">스킬 사용 순간에 재생합니다.</span><input type="file" name="skill" accept="${accepted}"></label></details>
        </form>
      </div>
      <footer class="forge-footer">
        <p class="forge-status" role="status"></p>
        <div class="forge-actions"><button type="submit" form="forge-form" class="g-btn" data-analyze disabled>능력치 추천</button><button type="button" class="g-btn primary" data-save disabled>카드 저장</button></div>
      </footer>`;
    document.body.append(dialog);
    const form = dialog.querySelector('form'), artInput = form.elements.art;
    const panel = dialog.querySelector('.forge-art'), stats = dialog.querySelector('.forge-stats');
    const status = dialog.querySelector('.forge-status'), recommend = dialog.querySelector('[data-analyze]');
    const save = dialog.querySelector('[data-save]');
    const drop = form.querySelector('.forge-drop');
    const idleMessage = '저장한 카드는 이 브라우저의 5인 편성에서 쓸 수 있습니다.';
    status.textContent = idleMessage;
    const note = form.querySelector('.forge-stand-note');
    const standMessage = '배경이 투명하거나 단색이면 전투에서 전신으로 서요.';
    note.textContent = standMessage;
    let revision = 0, file = null, draft = null, mediaURL = null;
    const revokePreview = () => { if (mediaURL) URL.revokeObjectURL(mediaURL); mediaURL = null; };
    const clearDraft = () => { draft = null; save.disabled = true; stats.hidden = true; delete panel.dataset.rarity; };
    const busy = value => { recommend.disabled = value || !file; save.disabled = value || !draft; };

    async function showFigure(chosen) { // which way this picture will stand in battle, with a small preview of the cut-out
      note.textContent = '전투에서 설 모습을 만드는 중이에요.';
      const { kind, blob } = await chosen.figure;
      if (file !== chosen || !dialog.open) return;
      note.textContent = kind === 'alpha' ? '투명 배경 그림이에요. 전투에서 전신으로 서요.'
        : kind === 'plain' ? '배경을 지웠어요. 전투에서 전신으로 서요.' : '이 그림은 전투에서 카드로 서요.';
      note.dataset.stand = kind;
      if (!blob) return;
      const figure = new Image(), url = URL.createObjectURL(blob);
      figure.className = 'forge-figure';
      figure.alt = '전투에서 설 모습';
      figure.onload = figure.onerror = () => URL.revokeObjectURL(url);
      figure.src = url;
      panel.append(figure);
    }

    function select(input) {
      if (!input) return;
      revision++;
      clearDraft();
      revokePreview();
      panel.textContent = '';
      note.textContent = standMessage;
      delete note.dataset.stand;
      try {
        const blob = mediaBlob(input);
        file = { blob, name: input.name };
        mediaURL = URL.createObjectURL(blob);
        const video = blob.type.startsWith('video/');
        const preview = document.createElement(video ? 'video' : 'img');
        if (video) {
          preview.controls = true;
          preview.muted = true;
          preview.loop = true;
          preview.playsInline = true;
          preview.autoplay = !motionPreference.matches;
        } else preview.alt = '선택한 카드 이미지';
        preview.src = mediaURL;
        panel.append(preview);
        status.textContent = input.name;
        file.figure = isMotion(blob).then(moving => makeFigure(blob, moving)).catch(() => ({ kind: 'card', why: 'error' }));
        showFigure(file);
      } catch (error) {
        file = null;
        panel.textContent = '카드 이미지 선택';
        status.textContent = error.message;
      }
      busy(false);
    }

    artInput.addEventListener('change', () => select(artInput.files[0]));
    drop.addEventListener('dragover', event => { event.preventDefault(); drop.classList.add('dragging'); });
    drop.addEventListener('dragleave', () => drop.classList.remove('dragging'));
    drop.addEventListener('drop', event => {
      event.preventDefault();
      drop.classList.remove('dragging');
      select(event.dataTransfer.files[0]);
    });
    for (const input of [form.elements.title, form.elements.tags]) input.addEventListener('input', () => {
      revision++;
      clearDraft();
      busy(false);
    });
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (!file || recommend.disabled) return;
      const token = ++revision;
      clearDraft();
      busy(true);
      status.textContent = '카드 이미지와 능력치 분석 중…';
      try {
        const selected = file;
        const [sample, animated] = await Promise.all([inspectMedia(selected.blob), isMotion(selected.blob)]);
        const title = form.elements.title.value.trim();
        const result = await analysis.analyze({
          appearance: sample.appearance, thumbnail: sample.thumbnail,
          name: title || selected.name.replace(extensions, ''),
          tags: form.elements.tags.value.split(/[,，;]+/).map(value => value.trim()).filter(Boolean),
        });
        if (token !== revision || !dialog.open) return;
        draft = { result, title, artBlob: sample.artBlob, motionBlob: animated ? selected.blob : null, figure: selected.figure };
        const name = document.createElement('strong');
        name.textContent = title || result.name;
        const make = (tag, className, ...children) => {
          const node = document.createElement(tag);
          if (className) node.className = className;
          node.append(...children);
          return node;
        };
        const meta = make('div', 'forge-chips',
          make('span', `g-chip r${result.rarity}`, ranks[result.rarity]),
          make('span', 'g-chip', elementName(result.element)),
          make('span', 'g-chip', roles[result.role] || result.role));
        const values = Core.statsForCard(toCard(result, {}));
        const attributes = make('ul', 'g-stats', ...[['레벨', 1], ['공격', values.atk], ['체력', values.hp]]
          .map(([label, value]) => make('li', 'g-stat', make('span', '', label), make('b', '', String(value)))));
        const skill = make('p', '', make('b', '', result.skill.name), result.skill.description);
        panel.dataset.rarity = String(result.rarity);
        stats.replaceChildren(name, meta, attributes, skill);
        stats.hidden = false;
        status.textContent = ({
          claude: 'Claude API 추천 완료', ollama: '로컬 AI 추천 완료',
          api: '테이아 기본 추천 완료', local: '브라우저 추천 완료',
        })[result.source] || '추천 완료';
      } catch (error) {
        if (token === revision) status.textContent = error.message || '카드 분석에 실패했습니다.';
      } finally {
        if (token === revision) busy(false);
      }
    });
    save.addEventListener('click', async () => {
      if (!draft || save.disabled) return;
      const pending = draft;
      busy(true);
      for (const input of form.querySelectorAll('input')) input.disabled = true;
      try {
        await ready;
        if (storageError) throw Error('이 브라우저에서는 카드 저장소를 열 수 없습니다.');
        const input = form.elements.skill.files[0];
        const skillBlob = input ? mediaBlob(input) : null;
        if (skillBlob) await inspectMedia(skillBlob);
        const figure = await pending.figure;
        const id = 'custom_' + crypto.randomUUID().replaceAll('-', '');
        const card = toCard({ ...pending.result, name: pending.title || pending.result.name }, { id });
        const record = { ...card, artBlob: pending.artBlob, motionBlob: pending.motionBlob, skillBlob,
          motionType: pending.motionBlob?.type, skillMotionType: skillBlob?.type,
          stand: figure.why === 'error' ? undefined : figure.kind, standBlob: figure.blob || null };
        await transact('readwrite', store => store.add(record));
        const playable = attachMedia(record);
        if (window.Shell?.addAdventureCard) Shell.addAdventureCard(playable);
        else Core.registerAdventureCards([playable]);
        status.textContent = `${card.name} 저장 완료. 모험의 5인 편성에서 선택하세요.`;
        clearDraft();
        form.reset();
        file = null;
        revokePreview();
        panel.textContent = '카드 이미지 선택';
        note.textContent = standMessage;
        delete note.dataset.stand;
      } catch (error) {
        status.textContent = error.name === 'QuotaExceededError' ? '이 브라우저의 저장 공간이 부족합니다.' : error.message;
      } finally {
        for (const input of form.querySelectorAll('input')) input.disabled = false;
        busy(false);
      }
    });
    dialog.querySelector('[data-close]').onclick = () => dialog.close();
    dialog.addEventListener('close', () => { revision++; revokePreview(); dialog.remove(); forge = null; }, { once: true });
    dialog.showModal();
  }

  window.TheiaCardForge = { open, ready, transact };
})();
