/* =========================================================
   반짝이는 새해 팝업 연하장 — 앱 로직
   상태 · 편집 UI · 3D 무대 · 드래그 · 미디어 · 저장/공유
   ========================================================= */
(function () {
  'use strict';

  const STORAGE_KEY = 'newyear-popup-card-v1';
  const PLACEHOLDER_THUMB =
    'data:image/svg+xml;charset=utf-8,' +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 232"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6ECDC"/><stop offset="1" stop-color="#EAD9BE"/></linearGradient></defs><rect width="360" height="232" fill="url(#g)"/><circle cx="180" cy="96" r="26" fill="#F3C25A" opacity=".55"/><path d="M0 170 L90 130 L170 166 L250 126 L360 170 V232 H0Z" fill="#C9A47A" opacity=".35"/></svg>`
    );

  const DECO_LABEL = (k) => (k === 'photo' ? '내 사진' : (window.DECO[k] ? window.DECO[k].name : k));
  const clampNum = (v, a, b) => Math.max(a, Math.min(b, v));
  const $ = (sel) => document.querySelector(sel);

  const el = {};
  let state = null;
  let mode = 'edit'; // edit | receiver-preview | receiver-link
  let selectedId = null;
  let activeTab = 'design';
  let activeCat = '전체';
  let decoSeq = 0;
  const thumbs = {};
  let saveTimer = null;
  let toastTimer = null;
  let voiceAudio = null;
  let recStream = null;
  let mediaRecorder = null;
  let recChunks = [];
  let recTimer = null;
  let recStartAt = 0;
  let lastRecSec = 0;
  let recording = false;
  let busyVideo = false;
  let busyPng = false;
  const fx = { ctx: null, w: 0, h: 0, dpr: 1, parts: [], raf: 0, last: 0 };

  const newDecoId = () => 'd' + ++decoSeq;

  /* ---------------- 상태 ---------------- */
  function makeDefaultState(presetId) {
    const p = window.PRESET_MAP[presetId] || window.PRESETS[0];
    return {
      v: 1,
      preset: p.id,
      recipient: '소중한 분께',
      sender: '하니쌤',
      title: p.title,
      message: p.message,
      textX: 50,
      textY: 24,
      lh: 1.6,
      size: 100,
      autoSize: true,
      decos: p.decos.map((d) => ({ id: newDecoId(), k: d.k, x: d.x, y: d.y, s: d.s })),
      photo: null,
      voice: null,
      fx: true,
      bgm: false,
      volume: 65,
    };
  }

  function normalizeState(s) {
    const def = makeDefaultState(s && s.preset);
    const out = {
      ...def,
      ...s,
      preset: s && window.PRESET_MAP[s.preset] ? s.preset : def.preset,
      decos: Array.isArray(s && s.decos) ? s.decos.map((d) => ({ id: d.id || newDecoId(), k: d.k, x: +d.x, y: +d.y, s: +d.s || 1 })) : def.decos,
      photo: s && s.photo ? { src: s.photo.src, posY: +s.photo.posY || 50, fit: s.photo.fit === 'contain' ? 'contain' : 'cover' } : null,
      voice: s && s.voice && s.voice.src ? { src: s.voice.src, vol: s.voice.vol == null ? 80 : +s.voice.vol } : null,
    };
    // 로드된 deco id와 새 id 시퀀스가 겹치지 않게
    out.decos.forEach((d) => {
      const m = /^d(\d+)$/.exec(d.id || '');
      if (m) decoSeq = Math.max(decoSeq, +m[1]);
    });
    return out;
  }

  /* ---------------- DOM 캐시 ---------------- */
  function cacheEls() {
    const ids = [
      'stage', 'sceneBg', 'fxCanvas', 'stageInner', 'cardText', 'cardPersp', 'cardRig', 'cardBase', 'decoLayer', 'cardCover',
      'txtRecipient', 'txtTitle', 'txtMessage', 'txtSender', 'covRecipient', 'covTitle', 'openCta', 'stageStatus',
      'receiverBar', 'rbTitle', 'btnRecvSound', 'btnExitReceiver', 'btnStartMine',
      'catChips', 'presetGrid', 'inRecipient', 'inSender', 'inTitle', 'inMessage', 'msgCount', 'quickRow',
      'chkAutoSize', 'rngSize', 'rngLh', 'valLh', 'rngX', 'valX', 'rngY', 'valY', 'btnResetType',
      'decoGrid', 'selDeco', 'selControls', 'selEmpty', 'rngDecoSize', 'valDecoSize', 'rngDecoX', 'valDecoX', 'rngDecoY', 'valDecoY',
      'btnDecoBack', 'btnDecoFront', 'btnDecoDelete',
      'inPhoto', 'btnAddPhoto', 'photoControls', 'photoPreview', 'rngPhotoPos', 'valPhotoPos', 'btnPhotoFit', 'btnRemovePhoto',
      'btnRec', 'recTime', 'recDot', 'inAudio', 'btnAddAudio', 'voiceControls', 'btnVoicePlay', 'rngVoiceVol', 'valVoiceVol', 'btnRemoveVoice', 'recHint',
      'btnNewCard', 'btnReplay', 'btnSound', 'btnReceiver', 'chkFx', 'rngVolume',
      'btnPng', 'btnVideo', 'btnLink', 'btnShare', 'btnPrivacy', 'btnClearStorage', 'toast', 'modal', 'btnModalClose', 'autosave', 'tabBody',
    ];
    ids.forEach((id) => {
      el[id] = document.getElementById(id);
    });
    el.tabs = [...document.querySelectorAll('.tab')];
    el.panels = [...document.querySelectorAll('.panel')];
  }

  /* ---------------- 렌더 ---------------- */
  function renderAll() {
    renderScene();
    renderDecos();
    renderText();
    renderControls();
    renderMediaUI();
    renderSelection();
    renderPresetSelection();
    updateUnit();
    resetParticles();
  }

  function renderScene() {
    const p = window.PRESET_MAP[state.preset];
    el.sceneBg.innerHTML = window.sceneSVG(p, 'sc');
    const st = el.stage.style;
    st.setProperty('--ink', p.ink);
    st.setProperty('--tshadow', p.shadow);
    st.setProperty('--accent', p.accent);
    st.setProperty('--paper', p.paper);
    st.setProperty('--paper-shade', p.paperShade);
    st.setProperty('--cover-a', p.coverA);
    st.setProperty('--cover-b', p.coverB);
    st.setProperty('--cover-ink', p.coverInk);
  }

  function renderDecos() {
    el.decoLayer.innerHTML = '';
    state.decos.forEach((d, i) => {
      const node = document.createElement('div');
      node.className = 'deco' + (d.id === selectedId ? ' is-selected' : '') + (d.k === 'photo' ? ' deco-photo' : '');
      node.dataset.id = d.id;
      node.style.setProperty('--x', d.x);
      node.style.setProperty('--y', d.y);
      node.style.setProperty('--s', d.s);
      node.style.setProperty('--dep', (0.9 + 0.22 * (d.y / 100)).toFixed(3));
      node.style.setProperty('--d', 420 + i * 75 + 'ms');
      node.style.zIndex = i;
      const inner = document.createElement('div');
      inner.className = 'deco-inner';
      if (d.k === 'photo') {
        const card = document.createElement('div');
        card.className = 'photo-card' + (state.photo && state.photo.fit === 'contain' ? ' is-contain' : '');
        card.style.setProperty('--photo-y', (state.photo ? state.photo.posY : 50) + '%');
        if (state.photo && state.photo.src) {
          const img = document.createElement('img');
          img.src = state.photo.src;
          img.alt = '카드에 넣은 사진';
          img.draggable = false;
          card.appendChild(img);
        } else {
          card.innerHTML = '<div class="photo-placeholder">사진을 추가해 보세요</div>';
        }
        inner.appendChild(card);
      } else {
        const def = window.DECO[d.k];
        inner.innerHTML = def ? `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">${def.svg('st-' + d.id)}</svg>` : '';
      }
      inner.addEventListener('pointerdown', (e) => onDecoPointerDown(e, d.id));
      node.appendChild(inner);
      el.decoLayer.appendChild(node);
    });
  }

  function renderText() {
    el.txtRecipient.textContent = state.recipient;
    el.txtTitle.textContent = state.title;
    el.txtMessage.textContent = state.message;
    el.txtSender.textContent = state.sender;
    el.covRecipient.textContent = state.recipient;
    el.covTitle.textContent = state.title;
    const st = el.cardText.style;
    st.setProperty('--tx', state.textX + '%');
    st.setProperty('--ty', state.textY + '%');
    st.setProperty('--lh', state.lh);
    st.setProperty('--fs', state.autoSize ? '1' : String(state.size / 100));
    el.msgCount.textContent = `${state.message.length} / 240`;
  }

  function renderControls() {
    el.inRecipient.value = state.recipient;
    el.inSender.value = state.sender;
    el.inTitle.value = state.title;
    el.inMessage.value = state.message;
    el.chkAutoSize.checked = state.autoSize;
    el.rngSize.disabled = state.autoSize;
    el.rngSize.value = state.size;
    el.rngLh.value = state.lh;
    el.valLh.textContent = String(+(+state.lh).toFixed(2));
    el.rngX.value = state.textX;
    el.valX.textContent = state.textX + '%';
    el.rngY.value = state.textY;
    el.valY.textContent = state.textY + '%';
    el.chkFx.checked = state.fx;
    el.rngVolume.value = state.volume;
    el.msgCount.textContent = `${state.message.length} / 240`;
  }

  function renderMediaUI() {
    const hasPhoto = !!(state.photo && state.photo.src);
    el.photoControls.hidden = !hasPhoto;
    if (hasPhoto) {
      el.photoPreview.src = state.photo.src;
      el.rngPhotoPos.value = state.photo.posY;
      el.valPhotoPos.textContent = state.photo.posY + '%';
      el.btnPhotoFit.textContent = state.photo.fit === 'contain' ? '액자 꽉 채우기' : '전체 사진 맞춤';
    }
    const hasVoice = !!(state.voice && state.voice.src);
    el.voiceControls.hidden = !hasVoice;
    if (hasVoice) {
      el.rngVoiceVol.value = state.voice.vol;
      el.valVoiceVol.textContent = state.voice.vol + '%';
    }
    updateVoiceButtons();
    updateRecvVoiceBtn();
  }

  function renderSelection() {
    const sel = el.selDeco;
    sel.innerHTML = '<option value="">장식 선택</option>';
    state.decos.forEach((d, i) => {
      const opt = document.createElement('option');
      opt.value = d.id;
      opt.textContent = `${i + 1}. ${DECO_LABEL(d.k)}`;
      sel.appendChild(opt);
    });
    const d = state.decos.find((x) => x.id === selectedId);
    [...el.decoLayer.querySelectorAll('.deco')].forEach((n) => n.classList.toggle('is-selected', n.dataset.id === selectedId));
    if (d) {
      sel.value = d.id;
      el.selControls.classList.remove('is-off');
      el.selEmpty.hidden = true;
      syncDecoSliders(d);
    } else {
      selectedId = null;
      sel.value = '';
      el.selControls.classList.add('is-off');
      el.selEmpty.hidden = false;
    }
  }

  function syncDecoSliders(d) {
    el.rngDecoSize.value = Math.round(d.s * 100);
    el.valDecoSize.textContent = Math.round(d.s * 100) + '%';
    el.rngDecoX.value = Math.round(d.x);
    el.valDecoX.textContent = Math.round(d.x) + '%';
    el.rngDecoY.value = Math.round(d.y);
    el.valDecoY.textContent = Math.round(d.y) + '%';
  }

  function renderPresetSelection() {
    [...el.presetGrid.querySelectorAll('.preset')].forEach((b) => b.classList.toggle('is-on', b.dataset.id === state.preset));
  }

  function selectDeco(id) {
    selectedId = id && state.decos.some((d) => d.id === id) ? id : null;
    renderSelection();
  }

  function updateUnit() {
    if (!el.cardBase) return;
    const w = el.cardBase.offsetWidth;
    if (!w) return;
    const unit = (w * (10.4 / 16)) / 100 * (window.DECO_SCALE || 1);
    el.decoLayer.style.setProperty('--u', unit.toFixed(3) + 'px');
  }

  /* ---------------- 프리셋 / 카테고리 ---------------- */
  function buildChips() {
    el.catChips.innerHTML = '';
    window.CATS.forEach((c) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip' + (c === activeCat ? ' is-on' : '');
      b.textContent = c;
      b.dataset.cat = c;
      b.addEventListener('click', () => {
        activeCat = c;
        [...el.catChips.children].forEach((x) => x.classList.toggle('is-on', x.dataset.cat === c));
        applyCatFilter();
      });
      el.catChips.appendChild(b);
    });
  }

  function applyCatFilter() {
    [...el.presetGrid.querySelectorAll('.preset')].forEach((b) => {
      const p = window.PRESET_MAP[b.dataset.id];
      b.style.display = activeCat === '전체' || p.cat === activeCat ? '' : 'none';
    });
  }

  function buildPresetGrid() {
    el.presetGrid.innerHTML = '';
    window.PRESETS.forEach((p) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'preset';
      b.dataset.id = p.id;
      b.innerHTML = `<span class="p-check" aria-hidden="true">✓</span><img alt="${p.name} 미리보기" src="${PLACEHOLDER_THUMB}" draggable="false" /><span class="p-name"></span><span class="p-desc"></span>`;
      b.querySelector('.p-name').textContent = p.name;
      b.querySelector('.p-desc').textContent = p.desc;
      b.addEventListener('click', () => selectPreset(p.id));
      el.presetGrid.appendChild(b);
    });
    applyCatFilter();
  }

  async function ensureThumbs() {
    const ids = window.PRESETS.map((p) => p.id);
    await Promise.all(
      ids.map(async (id) => {
        try {
          if (!thumbs[id]) thumbs[id] = await window.NYRenderer.renderThumb(id);
          const img = el.presetGrid.querySelector(`.preset[data-id="${id}"] img`);
          if (img) img.src = thumbs[id];
        } catch (e) {
          /* 썸네일 실패 시 기본 이미지 유지 */
        }
      })
    );
  }

  function selectPreset(id) {
    if (!window.PRESET_MAP[id]) return;
    const p = window.PRESET_MAP[id];
    state.preset = id;
    state.title = p.title;
    state.message = p.message;
    state.decos = p.decos.map((d) => ({ id: newDecoId(), k: d.k, x: d.x, y: d.y, s: d.s }));
    // 사진이 있으면 새 프리셋의 액자 자리에 넣기
    if (state.photo) {
      const frameIdx = state.decos.findIndex((d) => d.k === 'frame');
      if (frameIdx >= 0) state.decos[frameIdx].k = 'photo';
      else state.decos.push({ id: newDecoId(), k: 'photo', x: 50, y: 60, s: 1.35 });
    }
    selectedId = null;
    renderAll();
    saveLocal();
  }

  /* ---------------- 장식 그리드 ---------------- */
  function buildDecoGrid() {
    el.decoGrid.innerHTML = '';
    window.DECO_KEYS.forEach((k) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'deco-tile';
      b.title = window.DECO[k].name + ' 추가';
      b.innerHTML = `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">${window.DECO[k].svg('pal-' + k)}</svg><span></span>`;
      b.querySelector('span').textContent = window.DECO[k].name;
      b.addEventListener('click', () => addDeco(k));
      el.decoGrid.appendChild(b);
    });
  }

  function addDeco(k) {
    if (mode !== 'edit') return;
    const pres = window.PRESET_MAP[state.preset];
    const jitter = () => (Math.random() - 0.5) * 14;
    const d = {
      id: newDecoId(),
      k,
      x: Math.round(clampNum(50 + jitter(), 18, 82)),
      y: Math.round(clampNum(66 + jitter(), 30, 86)),
      s: 1.0,
    };
    state.decos.push(d);
    selectedId = d.id;
    renderDecos();
    renderSelection();
    saveLocal();
    toast(`'${DECO_LABEL(k)}' 장식을 추가했어요. 무대에서 끌어 옮겨 보세요!`);
  }

  function removeSelectedDeco() {
    if (!selectedId) return;
    const d = state.decos.find((x) => x.id === selectedId);
    if (!d) return;
    if (d.k === 'photo') {
      // 사진 장식 삭제 = 사진 없음과 같음
      state.photo = null;
      state.decos = state.decos.filter((x) => x.id !== selectedId);
      stopVoiceAudio();
      selectedId = null;
      renderDecos();
      renderSelection();
      renderMediaUI();
      saveLocal();
      toast('사진을 삭제했어요.');
      return;
    }
    state.decos = state.decos.filter((x) => x.id !== selectedId);
    selectedId = null;
    renderDecos();
    renderSelection();
    saveLocal();
  }

  function moveSelectedDeco(dir) {
    if (!selectedId) return;
    const i = state.decos.findIndex((x) => x.id === selectedId);
    if (i < 0) return;
    if (dir === 'front' && i < state.decos.length - 1) {
      [state.decos[i], state.decos[i + 1]] = [state.decos[i + 1], state.decos[i]];
    } else if (dir === 'back' && i > 0) {
      [state.decos[i], state.decos[i - 1]] = [state.decos[i - 1], state.decos[i]];
    }
    renderDecos();
    renderSelection();
    saveLocal();
  }

  /* ---------------- 무대 드래그 ---------------- */
  function onDecoPointerDown(e, id) {
    if (mode !== 'edit') return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    if (selectedId !== id) selectDeco(id);
    const d = state.decos.find((x) => x.id === id);
    if (!d) return;
    const baseRect = el.cardBase.getBoundingClientRect();
    if (!baseRect.width) return;
    const node = el.decoLayer.querySelector(`.deco[data-id="${id}"]`);
    const start = { x: e.clientX, y: e.clientY, ox: d.x, oy: d.y, moved: false };
    const onMove = (ev) => {
      const dx = ev.clientX - start.x;
      const dy = ev.clientY - start.y;
      if (Math.abs(dx) + Math.abs(dy) > 2) start.moved = true;
      const nx = clampNum(start.ox + (dx / baseRect.width) * 100, 3, 97);
      const ny = clampNum(start.oy + (dy / (baseRect.height * 0.82)) * 100, 3, 97);
      d.x = Math.round(nx * 10) / 10;
      d.y = Math.round(ny * 10) / 10;
      if (node) {
        node.style.setProperty('--x', d.x);
        node.style.setProperty('--y', d.y);
      }
      syncDecoSliders(d);
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      if (node) node.classList.remove('is-dragging');
      if (start.moved) saveLocal();
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    if (node) node.classList.add('is-dragging');
  }

  /* ---------------- 무대 상태(펼치기) ---------------- */
  let openTimer = null;

  function replayUnfold() {
    clearTimeout(openTimer);
    el.stage.classList.add('is-reset');
    el.stage.classList.remove('is-open', 'is-opening');
    el.stage.classList.add('is-closed');
    void el.stage.offsetWidth;
    requestAnimationFrame(() => {
      el.stage.classList.remove('is-reset');
      openTimer = setTimeout(() => {
        el.stage.classList.remove('is-closed');
        el.stage.classList.add('is-open');
      }, 320);
    });
  }

  function snapClosed() {
    clearTimeout(openTimer);
    el.stage.classList.add('is-reset');
    el.stage.classList.remove('is-open', 'is-opening');
    el.stage.classList.add('is-closed');
    void el.stage.offsetWidth;
    el.stage.classList.remove('is-reset');
  }

  function openFromReceiver() {
    if (mode === 'edit') return;
    if (!el.stage.classList.contains('is-closed')) return;
    el.stage.classList.remove('is-closed');
    el.stage.classList.add('is-open');
    if (state.bgm) {
      window.NewYearAudio.bgm.start(state.volume / 100).catch(() => {});
      updateSoundButtons();
    }
  }

  /* ---------------- 탭 ---------------- */
  function setTab(name) {
    activeTab = name;
    el.tabs.forEach((t) => {
      const on = t.dataset.tab === name;
      t.classList.toggle('is-on', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    el.panels.forEach((p) => p.classList.toggle('is-on', p.dataset.panel === name));
    el.tabBody.scrollTop = 0;
  }

  /* ---------------- 저장 ---------------- */
  function setAutosave(text, ok) {
    if (!el.autosave) return;
    el.autosave.textContent = text;
    el.autosave.classList.toggle('is-saved', !!ok);
  }

  function saveLocal(immediate) {
    clearTimeout(saveTimer);
    const doSave = () => {
      if (mode !== 'edit') return;
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ state, savedAt: Date.now() }));
        setAutosave('기기에 자동 저장됨 ✓', true);
      } catch (e) {
        try {
          const light = {
            ...state,
            photo: null,
            voice: null,
            decos: state.decos.filter((d) => d.k !== 'photo'),
          };
          localStorage.setItem(STORAGE_KEY, JSON.stringify({ state: light, savedAt: Date.now() }));
          setAutosave('저장됨 (사진·음성 제외)', true);
        } catch (e2) {
          setAutosave('저장 공간이 부족해요', false);
        }
      }
    };
    if (immediate) doSave();
    else saveTimer = setTimeout(doSave, 350);
  }

  function loadSavedOrDefault() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.state) {
          state = normalizeState(parsed.state);
          return true;
        }
      }
    } catch (e) {
      /* 손상된 저장 내용은 무시 */
    }
    state = makeDefaultState(window.PRESETS[0].id);
    return false;
  }

  function clearStorage() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) {
      /* 무시 */
    }
    stopVoiceAudio();
    window.NewYearAudio.bgm.stop();
    state = makeDefaultState(window.PRESETS[0].id);
    selectedId = null;
    renderAll();
    saveLocal(true);
    replayUnfold();
    updateSoundButtons();
    toast('기기에 저장된 내용을 지우고 새 카드로 시작해요.');
  }

  function newCard() {
    stopVoiceAudio();
    state = makeDefaultState(window.PRESETS[0].id);
    selectedId = null;
    renderAll();
    saveLocal(true);
    replayUnfold();
    toast('새 카드로 시작해요. 마음껏 꾸며 보세요!');
  }

  /* ---------------- 받는 사람 모드 ---------------- */
  function ensureRecvVoiceBtn() {
    if (el.btnRecvVoice) return;
    const b = document.createElement('button');
    b.type = 'button';
    b.id = 'btnRecvVoice';
    b.className = 'pill-btn';
    b.textContent = '음성 메시지 듣기';
    b.hidden = true;
    b.addEventListener('click', () => toggleVoicePlay());
    el.receiverBar.querySelector('.rb-actions').insertBefore(b, el.receiverBar.querySelector('.rb-actions').firstChild);
    el.btnRecvVoice = b;
  }

  function updateRecvVoiceBtn() {
    if (!el.btnRecvVoice) return;
    const show = mode !== 'edit' && !!(state.voice && state.voice.src);
    el.btnRecvVoice.hidden = !show;
    el.btnRecvVoice.textContent = voiceAudio && !voiceAudio.paused ? '■ 음성 멈추기' : '음성 메시지 듣기';
  }

  function updateSoundButtons() {
    const on = window.NewYearAudio.bgm.playing;
    el.btnSound.textContent = on ? '소리 끄기' : '소리 켜기';
    el.btnSound.setAttribute('aria-pressed', on ? 'true' : 'false');
    el.btnRecvSound.textContent = on ? '소리 끄기' : '소리 켜기';
    el.btnRecvSound.setAttribute('aria-pressed', on ? 'true' : 'false');
  }

  function enterReceiver(fromLink) {
    mode = fromLink ? 'receiver-link' : 'receiver-preview';
    document.body.classList.add('receiver');
    el.receiverBar.hidden = false;
    el.btnExitReceiver.hidden = fromLink;
    el.btnStartMine.hidden = !fromLink;
    el.rbTitle.textContent = fromLink ? '새해 인사가 도착했어요' : '받는 사람 화면 미리보기';
    ensureRecvVoiceBtn();
    snapClosed();
    renderAll();
    updateSoundButtons();
    updateRecvVoiceBtn();
    if (fromLink) document.title = `${state.title || '새해 인사'} · 반짝이는 새해 팝업 연하장`;
  }

  function exitReceiver() {
    if (mode === 'receiver-link') return;
    window.NewYearAudio.bgm.stop();
    stopVoiceAudio();
    mode = 'edit';
    document.body.classList.remove('receiver');
    el.receiverBar.hidden = true;
    updateSoundButtons();
    renderAll();
    replayUnfold();
  }

  function startMineFromLink() {
    try {
      history.replaceState(null, '', location.pathname + location.search);
    } catch (e) {
      /* 무시 */
    }
    window.NewYearAudio.bgm.stop();
    stopVoiceAudio();
    mode = 'edit';
    document.body.classList.remove('receiver');
    el.receiverBar.hidden = true;
    document.title = '반짝이는 새해 팝업 연하장 · 2027 NEW YEAR POP-UP CARD';
    loadSavedOrDefault();
    selectedId = null;
    renderAll();
    updateSoundButtons();
    replayUnfold();
    saveLocal();
  }

  /* ---------------- 공유 링크 ---------------- */
  function b64urlEncode(bytes) {
    let bin = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
  }
  function b64urlDecode(str) {
    let s = str.replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    const bin = atob(s);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  async function encodeShareState(s) {
    const slim = {
      v: 1,
      p: s.preset,
      r: s.recipient,
      s: s.sender,
      t: s.title,
      m: s.message,
      tx: s.textX,
      ty: s.textY,
      lh: s.lh,
      sz: s.size,
      au: s.autoSize ? 1 : 0,
      d: s.decos.filter((d) => d.k !== 'photo').map((d) => [d.k, +(+d.x).toFixed(1), +(+d.y).toFixed(1), +(+d.s).toFixed(2)]),
      fx: s.fx ? 1 : 0,
      bgm: s.bgm ? 1 : 0,
      vol: s.volume,
    };
    const json = JSON.stringify(slim);
    const bytes = new TextEncoder().encode(json);
    if (typeof CompressionStream !== 'undefined') {
      try {
        const cs = new CompressionStream('deflate-raw');
        const stream = new Blob([bytes]).stream().pipeThrough(cs);
        const buf = await new Response(stream).arrayBuffer();
        return 'z' + b64urlEncode(new Uint8Array(buf));
      } catch (e) {
        /* 압축 실패 시 평문 인코딩으로 */
      }
    }
    return 'j' + b64urlEncode(bytes);
  }

  async function decodeShareState(code) {
    const kind = code[0];
    const bytes = b64urlDecode(code.slice(1));
    let json;
    if (kind === 'z') {
      if (typeof DecompressionStream === 'undefined') throw new Error('decompress unsupported');
      const ds = new DecompressionStream('deflate-raw');
      const stream = new Blob([bytes]).stream().pipeThrough(ds);
      const buf = await new Response(stream).arrayBuffer();
      json = new TextDecoder().decode(buf);
    } else {
      json = new TextDecoder().decode(bytes);
    }
    const o = JSON.parse(json);
    const base = makeDefaultState(o.p && window.PRESET_MAP[o.p] ? o.p : window.PRESETS[0].id);
    return {
      ...base,
      recipient: o.r == null ? base.recipient : String(o.r),
      sender: o.s == null ? base.sender : String(o.s),
      title: o.t == null ? base.title : String(o.t),
      message: o.m == null ? base.message : String(o.m).slice(0, 240),
      textX: o.tx == null ? 50 : +o.tx,
      textY: o.ty == null ? 24 : +o.ty,
      lh: o.lh == null ? 1.6 : +o.lh,
      size: o.sz == null ? 100 : +o.sz,
      autoSize: o.au !== 0,
      decos: Array.isArray(o.d) ? o.d.filter((x) => Array.isArray(x) && window.DECO[x[0]]).map((x) => ({ id: newDecoId(), k: x[0], x: +x[1], y: +x[2], s: +x[3] || 1 })) : base.decos,
      photo: null,
      voice: null,
      fx: o.fx !== 0,
      bgm: !!o.bgm,
      volume: o.vol == null ? 65 : +o.vol,
    };
  }

  async function buildShareUrl() {
    const code = await encodeShareState(state);
    return `${location.origin}${location.pathname}${location.search}#card=${code}`;
  }

  async function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (e) {
        /* fallback */
      }
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      ta.setAttribute('readonly', '');
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) {
      return false;
    }
  }

  async function copyShareLink() {
    if (mode !== 'edit') return;
    const url = await buildShareUrl();
    const ok = await copyText(url);
    if (ok) {
      toast(
        state.photo || state.voice
          ? '공유 링크를 복사했어요! 링크를 받은 사람은 눌러서 입체 카드를 펼쳐 볼 수 있어요. (사진·음성은 링크에 담기지 않아요)'
          : '공유 링크를 복사했어요! 링크를 받은 사람은 눌러서 입체 카드를 펼쳐 볼 수 있어요.'
      );
    } else {
      toast('복사 권한이 없어 링크를 열 수 없어요. 브라우저 주소창에서 직접 복사해 주세요.');
    }
    window.NYApp._lastShareUrl = url;
    return url;
  }

  async function kakaoShare() {
    const url = await buildShareUrl();
    window.NYApp._lastShareUrl = url;
    const shareData = {
      title: state.title || '반짝이는 새해 팝업 연하장',
      text: `${state.sender || ''}님이 보낸 2027 새해 팝업 연하장이 도착했어요! 눌러서 펼쳐 보세요.`,
      url,
    };
    if (navigator.share) {
      try {
        await navigator.share(shareData);
        return;
      } catch (e) {
        if (e && e.name === 'AbortError') return;
      }
    }
    const ok = await copyText(url);
    toast(
      ok
        ? '링크를 복사했어요! 카카오톡에 붙여넣어 새해 인사를 보내 보세요.'
        : '이 브라우저에서는 자동 공유가 어려워요. 주소창의 링크를 복사해 카카오톡으로 보내 주세요.'
    );
  }

  /* ---------------- PNG 저장 ---------------- */
  function sanitizeFile(s) {
    return (s || '').replace(/[\\/:*?"<>|]/g, '').replace(/\s+/g, '_').slice(0, 24) || 'card';
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 1500);
  }

  async function savePng() {
    if (busyPng) return;
    if (mode !== 'edit') return;
    busyPng = true;
    const old = el.btnPng.textContent;
    el.btnPng.disabled = true;
    el.btnPng.textContent = '그리는 중…';
    try {
      const assets = await window.NYRenderer.prepare(state);
      const c = document.createElement('canvas');
      c.width = 1600;
      c.height = 1200;
      window.NYRenderer.drawCard(c, state, assets, { t: 12, animate: false });
      const blob = await new Promise((resolve, reject) => {
        c.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/png');
      });
      downloadBlob(blob, `2027_새해팝업연하장_${sanitizeFile(state.title)}.png`);
      toast('고화질 이미지(PNG)로 저장했어요!');
    } catch (e) {
      toast('이미지 저장에 실패했어요. 잠시 후 다시 시도해 주세요.');
    } finally {
      busyPng = false;
      el.btnPng.disabled = false;
      el.btnPng.textContent = old;
    }
  }

  /* ---------------- 동영상 저장 ---------------- */
  function pickVideoMime() {
    if (typeof MediaRecorder === 'undefined') return '';
    const list = ['video/mp4;codecs=avc1.42E01E', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
    for (const m of list) {
      try {
        if (MediaRecorder.isTypeSupported(m)) return m;
      } catch (e) {
        /* 무시 */
      }
    }
    return '';
  }

  function showStageStatus(text) {
    if (!text) {
      el.stageStatus.hidden = true;
      el.stageStatus.textContent = '';
      return;
    }
    el.stageStatus.hidden = false;
    el.stageStatus.textContent = text;
  }

  async function saveVideo() {
    if (busyVideo || mode !== 'edit') return;
    if (typeof MediaRecorder === 'undefined' || !HTMLCanvasElement.prototype.captureStream) {
      toast('이 브라우저에서는 동영상 저장이 어려워요. "이미지 저장(PNG)"을 이용해 주세요.');
      return;
    }
    const mime = pickVideoMime();
    if (!mime) {
      toast('이 브라우저에서는 동영상 저장이 어려워요. "이미지 저장(PNG)"을 이용해 주세요.');
      return;
    }
    busyVideo = true;
    stopVoiceAudio();
    const old = el.btnVideo.textContent;
    el.btnVideo.disabled = true;
    el.btnVideo.textContent = '만드는 중…';
    const DUR = 5.8;
    let audioCtx = null;
    let audioEl = null;
    try {
      const assets = await window.NYRenderer.prepare(state);
      const c = document.createElement('canvas');
      c.width = 1280;
      c.height = 960;
      window.NYRenderer.drawCard(c, state, assets, { t: 0, animate: true });
      const stream = c.captureStream(30);

      // 음성 메시지가 있으면 영상에 함께 담기 (가능한 경우)
      if (state.voice && state.voice.src) {
        try {
          const AC = window.AudioContext || window.webkitAudioContext;
          audioCtx = new AC();
          const dest = audioCtx.createMediaStreamDestination();
          audioEl = new Audio(state.voice.src);
          audioEl.crossOrigin = 'anonymous';
          const srcNode = audioCtx.createMediaElementSource(audioEl);
          const g = audioCtx.createGain();
          g.gain.value = state.voice.vol / 100;
          srcNode.connect(g);
          g.connect(dest);
          dest.stream.getAudioTracks().forEach((t) => stream.addTrack(t));
        } catch (e) {
          audioCtx = null;
          audioEl = null;
        }
      }

      const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 6000000 });
      recChunks = [];
      rec.ondataavailable = (ev) => {
        if (ev.data && ev.data.size) recChunks.push(ev.data);
      };
      const finished = new Promise((resolve) => {
        rec.onstop = () => resolve(new Blob(recChunks, { type: mime.split(';')[0] }));
      });
      rec.start(100);
      const t0 = performance.now();
      let voiceStarted = false;

      await new Promise((resolve) => {
        const step = () => {
          const t = (performance.now() - t0) / 1000;
          window.NYRenderer.drawCard(c, state, assets, { t, animate: true });
          showStageStatus(`새해 연하장 영상 만드는 중… ${Math.min(DUR, t).toFixed(1)} / ${DUR.toFixed(1)}초`);
          if (audioEl && !voiceStarted && t > 1.1) {
            voiceStarted = true;
            try {
              if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
              audioEl.play().catch(() => {});
            } catch (e) {
              /* 무시 */
            }
          }
          if (t < DUR) requestAnimationFrame(step);
          else resolve();
        };
        requestAnimationFrame(step);
      });
      rec.stop();
      const blob = await finished;
      const ext = mime.includes('mp4') ? 'mp4' : 'webm';
      downloadBlob(blob, `2027_새해팝업연하장_${sanitizeFile(state.title)}.${ext}`);
      toast(`펼쳐지는 새해 연하장 영상(${ext.toUpperCase()})을 저장했어요!`);
    } catch (e) {
      toast('동영상 저장에 실패했어요. "이미지 저장(PNG)"을 이용해 주세요.');
    } finally {
      if (audioEl) {
        try {
          audioEl.pause();
        } catch (e) {
          /* 무시 */
        }
      }
      if (audioCtx) {
        try {
          audioCtx.close();
        } catch (e) {
          /* 무시 */
        }
      }
      showStageStatus('');
      busyVideo = false;
      el.btnVideo.disabled = false;
      el.btnVideo.textContent = old;
    }
  }

  /* ---------------- 사진 ---------------- */
  function shrinkImage(dataUrl, maxDim) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        try {
          const r = Math.min(1, maxDim / Math.max(img.width, img.height));
          const w = Math.max(1, Math.round(img.width * r));
          const h = Math.max(1, Math.round(img.height * r));
          const c = document.createElement('canvas');
          c.width = w;
          c.height = h;
          const ctx = c.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          resolve(c.toDataURL('image/jpeg', 0.86));
        } catch (e) {
          resolve(dataUrl);
        }
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    });
  }

  function syncPhotoDeco() {
    const idx = state.decos.findIndex((d) => d.k === 'photo');
    if (state.photo) {
      if (idx < 0) {
        const frameIdx = state.decos.findIndex((d) => d.k === 'frame');
        if (frameIdx >= 0) state.decos[frameIdx].k = 'photo';
        else state.decos.push({ id: newDecoId(), k: 'photo', x: 50, y: 60, s: 1.35 });
      }
    } else if (idx >= 0) {
      state.decos.splice(idx, 1);
    }
  }

  function handlePhotoFile(file) {
    if (!file) return;
    if (!/^image\//.test(file.type)) {
      toast('이미지 파일만 넣을 수 있어요.');
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      toast('25MB보다 큰 사진은 넣을 수 없어요. 조금 줄여서 다시 올려 주세요.');
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      const small = await shrinkImage(reader.result, 1100);
      state.photo = { src: small, posY: 50, fit: 'cover' };
      syncPhotoDeco();
      renderDecos();
      renderMediaUI();
      renderSelection();
      saveLocal(true);
      toast('사진을 카드 액자에 넣었어요. 무대에서 끌어 위치를 옮길 수 있어요!');
    };
    reader.readAsDataURL(file);
  }

  function removePhoto() {
    state.photo = null;
    const idx = state.decos.findIndex((d) => d.k === 'photo');
    if (idx >= 0) state.decos[idx].k = 'frame';
    if (selectedId && !state.decos.some((d) => d.id === selectedId)) selectedId = null;
    renderDecos();
    renderMediaUI();
    renderSelection();
    saveLocal(true);
    toast('사진을 삭제했어요.');
  }

  /* ---------------- 음성 ---------------- */
  function setRecHint(text, warn) {
    el.recHint.textContent = text;
    el.recHint.classList.toggle('is-warn', !!warn);
  }

  function stopVoiceAudio() {
    if (voiceAudio) {
      try {
        voiceAudio.pause();
      } catch (e) {
        /* 무시 */
      }
      voiceAudio = null;
    }
    updateVoiceButtons();
  }

  function updateVoiceButtons() {
    const playing = !!(voiceAudio && !voiceAudio.paused);
    if (el.btnVoicePlay) el.btnVoicePlay.textContent = playing ? '■ 멈추기' : '▶ 들어 보기';
    updateRecvVoiceBtn();
  }

  function toggleVoicePlay() {
    if (voiceAudio && !voiceAudio.paused) {
      voiceAudio.pause();
      voiceAudio = null;
      updateVoiceButtons();
      return;
    }
    if (!state.voice || !state.voice.src) {
      toast('아직 음성 메시지가 없어요.');
      return;
    }
    try {
      voiceAudio = new Audio(state.voice.src);
      voiceAudio.volume = (state.voice.vol == null ? 80 : state.voice.vol) / 100;
      voiceAudio.onended = () => {
        voiceAudio = null;
        updateVoiceButtons();
      };
      voiceAudio.onerror = () => {
        toast('음성을 재생할 수 없어요.');
        voiceAudio = null;
        updateVoiceButtons();
      };
      const pr = voiceAudio.play();
      if (pr && pr.catch) pr.catch(() => toast('음성을 재생할 수 없어요.'));
      updateVoiceButtons();
      setTimeout(updateVoiceButtons, 80);
    } catch (e) {
      toast('음성을 재생할 수 없어요.');
    }
  }

  function updateRecUI(on) {
    recording = on;
    el.btnRec.textContent = on ? '■ 녹음 정지' : '● 녹음 시작';
    el.btnRec.classList.toggle('solid', !on);
    el.recDot.classList.toggle('is-off', !on);
    if (!on) {
      el.recTime.textContent = '0:00 / 0:30';
      if (recTimer) {
        clearInterval(recTimer);
        recTimer = null;
      }
    }
  }

  async function toggleRecord() {
    if (recording) {
      stopRecording();
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') {
      setRecHint('이 브라우저에서는 마이크 녹음을 쓸 수 없어요. "음성 파일 추가"로 녹음한 파일을 올려 주세요.', true);
      return;
    }
    try {
      setRecHint('마이크 권한을 확인하고 있어요…', false);
      recStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recChunks = [];
      const candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
      let mime = '';
      for (const m of candidates) {
        try {
          if (MediaRecorder.isTypeSupported(m)) {
            mime = m;
            break;
          }
        } catch (e) {
          /* 무시 */
        }
      }
      mediaRecorder = mime ? new MediaRecorder(recStream, { mimeType: mime }) : new MediaRecorder(recStream);
      mediaRecorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size) recChunks.push(ev.data);
      };
      mediaRecorder.onstop = () => {
        const blob = new Blob(recChunks, { type: (mediaRecorder && mediaRecorder.mimeType) || 'audio/webm' });
        const dur = lastRecSec;
        if (recStream) {
          recStream.getTracks().forEach((t) => t.stop());
          recStream = null;
        }
        updateRecUI(false);
        mediaRecorder = null;
        if (!blob.size) {
          setRecHint('녹음된 소리가 없어요. 다시 시도해 주세요.', true);
          return;
        }
        const reader = new FileReader();
        reader.onload = () => {
          state.voice = { src: reader.result, vol: 80, dur };
          renderMediaUI();
          setRecHint('녹음 완료! "들어 보기"로 확인해 보세요.', false);
          saveLocal(true);
          toast('음성 메시지를 녹음했어요!');
        };
        reader.readAsDataURL(blob);
      };
      mediaRecorder.start();
      recStartAt = performance.now();
      lastRecSec = 0;
      updateRecUI(true);
      setRecHint('녹음 중이에요… 최대 30초까지 녹음됩니다.', false);
      recTimer = setInterval(() => {
        lastRecSec = Math.min(30, (performance.now() - recStartAt) / 1000);
        el.recTime.textContent = `0:${String(Math.floor(lastRecSec)).padStart(2, '0')} / 0:30`;
        if (lastRecSec >= 30 - 0.02) stopRecording();
      }, 100);
    } catch (err) {
      if (recStream) {
        try {
          recStream.getTracks().forEach((t) => t.stop());
        } catch (e) {
          /* 무시 */
        }
        recStream = null;
      }
      updateRecUI(false);
      const name = err && err.name;
      let msg = '마이크를 사용할 수 없어요. "음성 파일 추가"로 녹음한 파일을 올려 주세요.';
      if (name === 'NotAllowedError' || name === 'SecurityError') {
        msg = '마이크 권한이 거부되었어요. 주소창의 마이크 아이콘에서 "허용"으로 바꾸거나, "음성 파일 추가"로 녹음한 파일을 올려 주세요.';
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        msg = '마이크 장치를 찾을 수 없어요. 마이크를 연결하거나 "음성 파일 추가"로 녹음한 파일을 올려 주세요.';
      }
      setRecHint(msg, true);
    }
  }

  function stopRecording() {
    if (mediaRecorder && mediaRecorder.state === 'recording') {
      try {
        mediaRecorder.stop();
      } catch (e) {
        updateRecUI(false);
      }
    } else {
      updateRecUI(false);
    }
  }

  function handleAudioFile(file) {
    if (!file) return;
    if (!file.type || !/^audio\//.test(file.type)) {
      if (!/\.(mp3|wav|m4a|ogg|webm|aac)$/i.test(file.name || '')) {
        toast('음성(오디오) 파일만 넣을 수 있어요.');
        return;
      }
    }
    if (file.size > 20 * 1024 * 1024) {
      toast('20MB보다 큰 음성 파일은 넣을 수 없어요.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      state.voice = { src: reader.result, vol: 80, dur: 0 };
      renderMediaUI();
      setRecHint('음성 파일을 넣었어요. "들어 보기"로 확인해 보세요.', false);
      saveLocal(true);
      toast('음성 메시지를 넣었어요!');
    };
    reader.readAsDataURL(file);
  }

  /* ---------------- 꽃잎·금가루 FX ---------------- */
  function resizeFx() {
    if (!el.stage || !el.fxCanvas) return;
    const r = el.stage.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    el.fxCanvas.width = Math.round(r.width * dpr);
    el.fxCanvas.height = Math.round(r.height * dpr);
    fx.w = r.width;
    fx.h = r.height;
    fx.dpr = dpr;
    fx.ctx = el.fxCanvas.getContext('2d');
    fx.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function resetParticles() {
    const p = window.PRESET_MAP[state.preset];
    const cols = p.petals || ['#FFD76A', '#FF9A6B'];
    const w = fx.w || 800;
    const h = fx.h || 500;
    fx.parts = Array.from({ length: 44 }, (_, i) => ({
      x: Math.random() * w,
      y: Math.random() * h,
      size: 3.4 + Math.random() * 6.2,
      speed: 10 + Math.random() * 24,
      sway: 8 + Math.random() * 20,
      phase: Math.random() * 6.28,
      rot: Math.random() * 6.28,
      rotSpd: (Math.random() - 0.5) * 1.5,
      color: cols[i % cols.length],
      gold: i % 3 === 0,
    }));
  }

  function fxTick(now) {
    fx.raf = requestAnimationFrame(fxTick);
    if (!fx.ctx) return;
    const ctx = fx.ctx;
    ctx.clearRect(0, 0, fx.w, fx.h);
    if (!state.fx || document.hidden) {
      fx.last = now;
      return;
    }
    if (!fx.parts.length) resetParticles();
    const dt = Math.min(0.05, (now - (fx.last || now)) / 1000);
    fx.last = now;
    const t = now / 1000;
    for (const pt of fx.parts) {
      pt.y += pt.speed * dt;
      pt.x += Math.sin(t * 0.7 + pt.phase) * pt.sway * dt * 3.4;
      pt.rot += pt.rotSpd * dt;
      if (pt.y > fx.h + 18) {
        pt.y = -18;
        pt.x = Math.random() * fx.w;
      }
      if (pt.x < -24) pt.x = fx.w + 16;
      if (pt.x > fx.w + 24) pt.x = -16;
      if (pt.gold) {
        const tw = 0.32 + 0.68 * Math.abs(Math.sin(t * 1.9 + pt.phase));
        ctx.globalAlpha = tw * 0.9;
        ctx.fillStyle = '#FFE9A8';
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size * 0.3, 0, 6.283);
        ctx.fill();
        ctx.globalAlpha = tw * 0.28;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size * 0.95, 0, 6.283);
        ctx.fill();
      } else {
        ctx.save();
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.rot);
        ctx.globalAlpha = 0.78;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, pt.size, pt.size * 0.52, 0, 0, 6.283);
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.globalAlpha = 1;
  }

  /* ---------------- 토스트 / 모달 ---------------- */
  function toast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.remove('is-show'), 3400);
  }

  /* ---------------- 이벤트 바인딩 ---------------- */
  function bindEvents() {
    // 탭
    el.tabs.forEach((t) => t.addEventListener('click', () => setTab(t.dataset.tab)));

    // 메시지 입력
    const onMsgInput = () => {
      state.recipient = el.inRecipient.value;
      state.sender = el.inSender.value;
      state.title = el.inTitle.value;
      state.message = el.inMessage.value.slice(0, 240);
      if (el.inMessage.value.length > 240) el.inMessage.value = state.message;
      renderText();
      saveLocal();
    };
    [el.inRecipient, el.inSender, el.inTitle, el.inMessage].forEach((inp) => inp.addEventListener('input', onMsgInput));

    el.quickRow.addEventListener('click', (e) => {
      const b = e.target.closest('[data-quick]');
      if (!b) return;
      const q = window.QUICK_PHRASES[b.dataset.quick];
      if (!q) return;
      state.title = q.title;
      state.message = q.message;
      el.inTitle.value = q.title;
      el.inMessage.value = q.message;
      renderText();
      saveLocal();
      toast('추천 문구를 채워 넣었어요.');
    });

    // 글씨 조절
    el.chkAutoSize.addEventListener('change', () => {
      state.autoSize = el.chkAutoSize.checked;
      el.rngSize.disabled = state.autoSize;
      renderText();
      saveLocal();
    });
    el.rngSize.addEventListener('input', () => {
      state.size = +el.rngSize.value;
      renderText();
      saveLocal();
    });
    el.rngLh.addEventListener('input', () => {
      state.lh = +el.rngLh.value;
      el.valLh.textContent = String(+state.lh.toFixed(2));
      renderText();
      saveLocal();
    });
    el.rngX.addEventListener('input', () => {
      state.textX = +el.rngX.value;
      el.valX.textContent = state.textX + '%';
      renderText();
      saveLocal();
    });
    el.rngY.addEventListener('input', () => {
      state.textY = +el.rngY.value;
      el.valY.textContent = state.textY + '%';
      renderText();
      saveLocal();
    });
    el.btnResetType.addEventListener('click', () => {
      state.autoSize = true;
      state.size = 100;
      state.lh = 1.6;
      state.textX = 50;
      state.textY = 24;
      renderControls();
      renderText();
      saveLocal();
      toast('글씨 설정을 처음으로 되돌렸어요.');
    });

    // 장식 선택 편집
    el.selDeco.addEventListener('change', () => selectDeco(el.selDeco.value || null));
    el.rngDecoSize.addEventListener('input', () => {
      const d = state.decos.find((x) => x.id === selectedId);
      if (!d) return;
      d.s = +el.rngDecoSize.value / 100;
      el.valDecoSize.textContent = el.rngDecoSize.value + '%';
      const node = el.decoLayer.querySelector(`.deco[data-id="${d.id}"]`);
      if (node) node.style.setProperty('--s', d.s);
      saveLocal();
    });
    el.rngDecoX.addEventListener('input', () => {
      const d = state.decos.find((x) => x.id === selectedId);
      if (!d) return;
      d.x = +el.rngDecoX.value;
      el.valDecoX.textContent = el.rngDecoX.value + '%';
      const node = el.decoLayer.querySelector(`.deco[data-id="${d.id}"]`);
      if (node) node.style.setProperty('--x', d.x);
      saveLocal();
    });
    el.rngDecoY.addEventListener('input', () => {
      const d = state.decos.find((x) => x.id === selectedId);
      if (!d) return;
      d.y = +el.rngDecoY.value;
      el.valDecoY.textContent = el.rngDecoY.value + '%';
      const node = el.decoLayer.querySelector(`.deco[data-id="${d.id}"]`);
      if (node) node.style.setProperty('--y', d.y);
      saveLocal();
    });
    el.btnDecoFront.addEventListener('click', () => moveSelectedDeco('front'));
    el.btnDecoBack.addEventListener('click', () => moveSelectedDeco('back'));
    el.btnDecoDelete.addEventListener('click', removeSelectedDeco);

    // 무대 빈 곳 클릭 → 선택 해제
    el.stage.addEventListener('pointerdown', (e) => {
      if (mode === 'edit' && !e.target.closest('.deco')) selectDeco(null);
    });
    el.stage.addEventListener('click', () => {
      if (mode !== 'edit' && el.stage.classList.contains('is-closed')) openFromReceiver();
    });
    el.openCta.addEventListener('click', (e) => {
      e.stopPropagation();
      openFromReceiver();
    });

    // 미디어: 사진
    el.btnAddPhoto.addEventListener('click', () => el.inPhoto.click());
    el.inPhoto.addEventListener('change', () => {
      const f = el.inPhoto.files && el.inPhoto.files[0];
      el.inPhoto.value = '';
      handlePhotoFile(f);
    });
    el.rngPhotoPos.addEventListener('input', () => {
      if (!state.photo) return;
      state.photo.posY = +el.rngPhotoPos.value;
      el.valPhotoPos.textContent = state.photo.posY + '%';
      const card = el.decoLayer.querySelector('.deco-photo .photo-card');
      if (card) card.style.setProperty('--photo-y', state.photo.posY + '%');
      saveLocal();
    });
    el.btnPhotoFit.addEventListener('click', () => {
      if (!state.photo) return;
      state.photo.fit = state.photo.fit === 'contain' ? 'cover' : 'contain';
      const card = el.decoLayer.querySelector('.deco-photo .photo-card');
      if (card) card.classList.toggle('is-contain', state.photo.fit === 'contain');
      renderMediaUI();
      saveLocal();
      toast(state.photo.fit === 'contain' ? '사진 전체가 보이도록 맞췄어요.' : '액자를 꽉 채우도록 맞췄어요.');
    });
    el.btnRemovePhoto.addEventListener('click', removePhoto);

    // 미디어: 음성
    el.btnRec.addEventListener('click', toggleRecord);
    el.btnAddAudio.addEventListener('click', () => el.inAudio.click());
    el.inAudio.addEventListener('change', () => {
      const f = el.inAudio.files && el.inAudio.files[0];
      el.inAudio.value = '';
      handleAudioFile(f);
    });
    el.btnVoicePlay.addEventListener('click', toggleVoicePlay);
    el.rngVoiceVol.addEventListener('input', () => {
      if (!state.voice) return;
      state.voice.vol = +el.rngVoiceVol.value;
      el.valVoiceVol.textContent = state.voice.vol + '%';
      if (voiceAudio) voiceAudio.volume = state.voice.vol / 100;
      saveLocal();
    });
    el.btnRemoveVoice.addEventListener('click', () => {
      stopVoiceAudio();
      state.voice = null;
      renderMediaUI();
      saveLocal(true);
      toast('음성 메시지를 삭제했어요.');
    });

    // 무대 상단 버튼
    el.btnNewCard.addEventListener('click', newCard);
    el.btnReplay.addEventListener('click', () => {
      if (mode !== 'edit') return;
      replayUnfold();
    });
    el.btnSound.addEventListener('click', async () => {
      if (window.NewYearAudio.bgm.playing) {
        window.NewYearAudio.bgm.stop();
        state.bgm = false;
      } else {
        state.bgm = true;
        try {
          await window.NewYearAudio.bgm.start(state.volume / 100);
        } catch (e) {
          toast('소리를 낼 수 없어요. 브라우저 소리 설정을 확인해 주세요.');
        }
      }
      updateSoundButtons();
      saveLocal();
    });
    el.rngVolume.addEventListener('input', () => {
      state.volume = +el.rngVolume.value;
      window.NewYearAudio.bgm.setVolume(state.volume / 100);
      saveLocal();
    });
    el.chkFx.addEventListener('change', () => {
      state.fx = el.chkFx.checked;
      saveLocal();
    });
    el.btnReceiver.addEventListener('click', () => enterReceiver(false));

    // 받는 사람 모드 버튼
    el.btnRecvSound.addEventListener('click', async () => {
      if (window.NewYearAudio.bgm.playing) {
        window.NewYearAudio.bgm.stop();
      } else {
        try {
          await window.NewYearAudio.bgm.start(state.volume / 100);
        } catch (e) {
          /* 무시 */
        }
      }
      updateSoundButtons();
    });
    el.btnExitReceiver.addEventListener('click', exitReceiver);
    el.btnStartMine.addEventListener('click', startMineFromLink);

    // 저장 & 공유
    el.btnPng.addEventListener('click', savePng);
    el.btnVideo.addEventListener('click', saveVideo);
    el.btnLink.addEventListener('click', copyShareLink);
    el.btnShare.addEventListener('click', kakaoShare);

    // 개인정보 / 저장 삭제
    el.btnPrivacy.addEventListener('click', () => {
      el.modal.hidden = false;
    });
    el.btnModalClose.addEventListener('click', () => {
      el.modal.hidden = true;
    });
    el.modal.addEventListener('click', (e) => {
      if (e.target === el.modal) el.modal.hidden = true;
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !el.modal.hidden) el.modal.hidden = true;
      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && mode === 'edit' && document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName)) {
        return;
      }
    });
    el.btnClearStorage.addEventListener('click', clearStorage);

    // 리사이즈
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(() => {
        resizeFx();
        updateUnit();
      });
      ro.observe(el.stage);
      ro.observe(el.cardBase);
    }
    window.addEventListener('resize', () => {
      resizeFx();
      updateUnit();
    });

    // 해시 변경(같은 탭에서 링크 열기) 대응
    window.addEventListener('hashchange', async () => {
      if (mode === 'edit' && location.hash.startsWith('#card=')) {
        try {
          const st = await decodeShareState(location.hash.slice(6));
          state = st;
          selectedId = null;
          enterReceiver(true);
        } catch (e) {
          /* 무시 */
        }
      }
    });
  }

  /* ---------------- 초기화 ---------------- */
  async function init() {
    cacheEls();
    buildChips();
    buildPresetGrid();
    buildDecoGrid();
    bindEvents();

    const hash = location.hash;
    let fromLink = false;
    if (hash.startsWith('#card=')) {
      try {
        state = await decodeShareState(hash.slice(6));
        fromLink = true;
      } catch (e) {
        state = makeDefaultState(window.PRESETS[0].id);
        fromLink = false;
      }
    }
    if (!fromLink) {
      loadSavedOrDefault();
    }

    resizeFx();
    renderAll();
    updateSoundButtons();
    fx.raf = requestAnimationFrame(fxTick);

    if (fromLink) {
      enterReceiver(true);
      if (state.bgm) {
        // 브라우저 자동재생 제한 때문에 첫 탭/클릭에서 시작하도록 준비만 해 둠
      }
    } else {
      mode = 'edit';
      setTab('design');
      setTimeout(() => replayUnfold(), 480);
      setAutosave('기기에 자동 저장됨', true);
    }

    // 썸네일은 화면 렌더 후 백그라운드로 생성
    if (fromLink) {
      ensureThumbs();
    } else {
      setTimeout(ensureThumbs, 60);
    }

    // 테스트/디버그용 핸들
    window.NYApp = {
      getState: () => JSON.parse(JSON.stringify({ ...state, photo: state.photo ? { ...state.photo, src: 'data:…' } : null, voice: state.voice ? { vol: state.voice.vol } : null })),
      getRawState: () => state,
      getMode: () => mode,
      getShareUrl: () => buildShareUrl(),
      _lastShareUrl: null,
      replay: replayUnfold,
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
