/* =========================================================
   반짝이는 새해 팝업 연하장 — Canvas 렌더러
   · PNG 이미지 저장 (1600×1200)
   · 동영상 저장용 프레임 렌더러 (펼쳐지는 애니메이션 5.8초)
   · 디자인 탭 썸네일 생성
   ========================================================= */
(function (global) {
  'use strict';

  const SERIF = '"Noto Serif CJK KR", "Noto Serif KR", "Nanum Myeongjo", Georgia, serif';
  const SANS = '"Noto Sans KR", "Noto Sans CJK KR", "Malgun Gothic", sans-serif';

  const svgToDataURL = (svg) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  const loadImage = (src) =>
    new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('image load failed'));
      img.src = src;
    });

  function decoSVG(kind, uid) {
    const d = global.DECO[kind];
    if (!d) return '';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="220" height="220">${d.svg(uid || 'dx')}</svg>`;
  }

  function rr(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
  const easeOutBack = (t) => {
    const c = 1.55;
    t = clamp(t);
    return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
  };

  function wrapText(ctx, text, maxWidth) {
    const out = [];
    const paras = String(text || '').split('\n');
    for (const para of paras) {
      if (!para.length) {
        out.push('');
        continue;
      }
      let line = '';
      for (const ch of para) {
        const test = line + ch;
        if (ctx.measureText(test).width > maxWidth && line.length) {
          out.push(line);
          line = ch;
        } else {
          line = test;
        }
      }
      if (line.length) out.push(line);
    }
    return out.length ? out : [''];
  }

  /* ---------- 에셋 준비 ---------- */
  async function prepare(state) {
    const preset = global.PRESET_MAP[state.preset];
    const sceneSvg = global.sceneSVG(preset, 'ex').replace('width="100%" height="100%"', 'width="1600" height="1200"');
    const sceneImg = await loadImage(svgToDataURL(sceneSvg));
    const kinds = new Set((state.decos || []).map((d) => d.k).filter((k) => k !== 'photo'));
    const decoImgs = {};
    await Promise.all(
      [...kinds].map(async (k) => {
        try {
          const d = global.DECO[k];
          if (d) decoImgs[k] = await loadImage(svgToDataURL(decoSVG(k, 'x' + k)));
        } catch (e) {
          /* 장식 하나 로드 실패는 무시 */
        }
      })
    );
    let photoImg = null;
    if (state.photo && state.photo.src) {
      try {
        photoImg = await loadImage(state.photo.src);
      } catch (e) {
        photoImg = null;
      }
    }
    return { sceneImg, decoImgs, photoImg, preset };
  }

  /* ---------- 카드 기하 ---------- */
  function makeGeom(W, H, unfold) {
    const k = unfold == null ? 1 : unfold;
    const topY = lerp(H * 0.44, H * 0.588, k);
    const botY = lerp(H * 0.47, H * 0.888, k);
    const halfTop = lerp(W * 0.06, W * 0.255, k);
    const halfBot = lerp(W * 0.09, W * 0.335, k);
    const pt = (u, v) => {
      const y = lerp(topY, botY, v);
      const half = lerp(halfTop, halfBot, v);
      return { x: W / 2 + (u - 0.5) * 2 * half, y };
    };
    return { topY, botY, halfTop, halfBot, pt };
  }

  function basePath(ctx, W, H, g, v0 = 0, v1 = 1, u0 = 0, u1 = 1) {
    const a = g.pt(u0, v0), b = g.pt(u1, v0), c = g.pt(u1, v1), d = g.pt(u0, v1);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.lineTo(c.x, c.y);
    ctx.lineTo(d.x, d.y);
    ctx.closePath();
  }

  /* ---------- 텍스트 블록 ---------- */
  function measureTextBlock(ctx, state, W, p) {
    const scale = state.autoSize ? 1 : state.size / 100;
    let tSize = W * 0.047 * scale;
    const maxTitleW = W * 0.8;
    ctx.font = `700 ${tSize}px ${SERIF}`;
    let tLines = wrapText(ctx, state.title, maxTitleW);
    let guard = 0;
    while (tLines.length > 2 && tSize > W * 0.026 && guard++ < 12) {
      tSize *= 0.9;
      ctx.font = `700 ${tSize}px ${SERIF}`;
      tLines = wrapText(ctx, state.title, maxTitleW);
    }
    if (state.autoSize) {
      const widest = Math.max(...tLines.map((l) => ctx.measureText(l).width));
      if (widest > maxTitleW) {
        tSize *= maxTitleW / widest;
        ctx.font = `700 ${tSize}px ${SERIF}`;
        tLines = wrapText(ctx, state.title, maxTitleW);
      }
    }
    const mSize = W * 0.0205 * scale;
    ctx.font = `400 ${mSize}px ${SERIF}`;
    const maxMsgW = W * 0.7;
    const mLines = wrapText(ctx, state.message, maxMsgW);
    const smallSize = W * 0.0152;
    const lh = state.lh || 1.6;
    const titleLH = tSize * 1.22;
    const msgLH = mSize * lh;
    const gap1 = W * 0.011;
    const ornH = W * 0.03;
    const gap2 = W * 0.012;
    const smallH = smallSize * 1.45;
    const total = smallH + gap1 + tLines.length * titleLH + ornH + mLines.length * msgLH + gap2 + smallH;
    return { scale, tSize, mSize, smallSize, tLines, mLines, titleLH, msgLH, gap1, ornH, gap2, smallH, total };
  }

  function drawTextBlock(ctx, state, W, H, p, alpha, dy) {
    const L = measureTextBlock(ctx, state, W, p);
    const cx = (W * state.textX) / 100;
    const cy = (H * state.textY) / 100 + (dy || 0);
    let y = cy - L.total / 2;
    ctx.save();
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(10,8,20,.38)';
    ctx.shadowBlur = W * 0.013;
    ctx.shadowOffsetY = W * 0.002;
    ctx.fillStyle = p.ink;

    // To.
    ctx.font = `500 ${L.smallSize}px ${SANS}`;
    if ('letterSpacing' in ctx) ctx.letterSpacing = '1px';
    const toTxt = `To. ${state.recipient || ''}`.trim();
    ctx.fillText(toTxt, cx, y + L.smallH / 2, W * 0.86);
    y += L.smallH + L.gap1;

    // 제목
    ctx.font = `700 ${L.tSize}px ${SERIF}`;
    if ('letterSpacing' in ctx) ctx.letterSpacing = '-0.5px';
    for (const line of L.tLines) {
      ctx.fillText(line, cx, y + L.titleLH / 2, W * 0.86);
      y += L.titleLH;
    }

    // 장식선 ✦ ─── ✦
    ctx.shadowBlur = 0;
    ctx.strokeStyle = p.ink;
    ctx.fillStyle = p.ink;
    ctx.globalAlpha = (alpha == null ? 1 : alpha) * 0.75;
    const oy = y + L.ornH / 2;
    const half = W * 0.048;
    ctx.lineWidth = Math.max(1, W * 0.0012);
    ctx.beginPath();
    ctx.moveTo(cx - half, oy);
    ctx.lineTo(cx - W * 0.009, oy);
    ctx.moveTo(cx + W * 0.009, oy);
    ctx.lineTo(cx + half, oy);
    ctx.stroke();
    const dr = W * 0.0062;
    for (const sx of [-1, 1]) {
      const dx = cx + sx * W * 0.014;
      ctx.beginPath();
      ctx.moveTo(dx, oy - dr);
      ctx.lineTo(dx + dr, oy);
      ctx.lineTo(dx, oy + dr);
      ctx.lineTo(dx - dr, oy);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    ctx.shadowColor = 'rgba(10,8,20,.38)';
    ctx.shadowBlur = W * 0.013;
    ctx.shadowOffsetY = W * 0.002;
    y += L.ornH;

    // 메시지
    ctx.font = `400 ${L.mSize}px ${SERIF}`;
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    for (const line of L.mLines) {
      ctx.fillText(line, cx, y + L.msgLH / 2, W * 0.84);
      y += L.msgLH;
    }
    y += L.gap2;

    // From.
    ctx.font = `500 ${L.smallSize}px ${SANS}`;
    if ('letterSpacing' in ctx) ctx.letterSpacing = '1px';
    const fromTxt = `From. ${state.sender || ''}`.trim();
    ctx.fillText(fromTxt, cx, y + L.smallH / 2, W * 0.86);
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    ctx.restore();
  }

  /* ---------- 장식(사진 포함) ---------- */
  /* 바닥 그림자 + 종이 받침 탭 (팝업 장식이 종이 위에 서 있는 느낌) */
  function drawDecoGround(ctx, x, y, w, paper, paperShade) {
    // 부드러운 바닥 그림자
    ctx.save();
    ctx.translate(x, y + w * 0.015);
    ctx.scale(1, 0.3);
    const sg = ctx.createRadialGradient(0, 0, 0, 0, 0, w * 0.54);
    sg.addColorStop(0, 'rgba(46,28,10,.36)');
    sg.addColorStop(0.55, 'rgba(46,28,10,.17)');
    sg.addColorStop(1, 'rgba(46,28,10,0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(0, 0, w * 0.54, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // 아래쪽 종이 받침 탭
    const tw = w * 0.3, th = w * 0.085;
    ctx.save();
    ctx.translate(x, y + w * 0.025);
    const tg = ctx.createLinearGradient(0, -th, 0, th);
    tg.addColorStop(0, paper);
    tg.addColorStop(1, paperShade);
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.ellipse(0, 0, tw, th, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,86,40,.32)';
    ctx.lineWidth = Math.max(1, w * 0.009);
    ctx.stroke();
    ctx.restore();
  }

  function drawDecoItem(ctx, item, assets, state, W, H, g, pop, time) {
    const q = pop == null ? 1 : clamp(pop, 0, 1.2);
    if (q <= 0.01) return;
    const point = g.pt(item.x / 100, item.y / 100);
    const depth = 0.9 + 0.22 * (item.y / 100);
    const decoScale = global.DECO_SCALE || 1;
    const baseW = W * 0.67; // 근사 카드 하단 폭
    const w = (item.s || 1) * 0.143 * decoScale * baseW * depth;
    const bounce = easeOutBack(q);
    const alpha = clamp(q * 2.2);
    const paper = (assets.preset && assets.preset.paper) || '#FFF8EA';
    const paperShade = (assets.preset && assets.preset.paperShade) || '#EAD6B4';
    ctx.save();
    ctx.globalAlpha = alpha;

    if (item.k === 'photo') {
      const h = w * 1.08;
      const hh = h * (0.25 + 0.75 * bounce);
      const ww = w * (0.7 + 0.3 * bounce);
      const x = point.x - ww / 2;
      const y = point.y - hh;
      // 받침 그림자 + 종이 받침 탭
      drawDecoGround(ctx, point.x, point.y, ww * (0.62 + 0.38 * bounce), paper, paperShade);
      // 액자 테두리
      ctx.fillStyle = '#FFFDF8';
      rr(ctx, x, y, ww, hh, ww * 0.035);
      ctx.fill();
      ctx.strokeStyle = '#D9A845';
      ctx.lineWidth = Math.max(2, ww * 0.035);
      ctx.stroke();
      // 사진
      const pad = ww * 0.075;
      const ix = x + pad, iy = y + pad, iw = ww - pad * 2, ih = hh - pad * 2;
      ctx.save();
      rr(ctx, ix, iy, iw, ih, ww * 0.015);
      ctx.clip();
      if (assets.photoImg && state.photo) {
        const img = assets.photoImg;
        const fit = state.photo.fit === 'contain' ? 'contain' : 'cover';
        let dw, dh, dx, dy;
        if (fit === 'contain') {
          const r = Math.min(iw / img.width, ih / img.height);
          dw = img.width * r;
          dh = img.height * r;
          dx = ix + (iw - dw) / 2;
          dy = iy + (ih - dh) / 2;
        } else {
          const r = Math.max(iw / img.width, ih / img.height);
          dw = img.width * r;
          dh = img.height * r;
          dx = ix + (iw - dw) / 2;
          dy = iy + (ih - dh) * (state.photo.posY / 100);
        }
        ctx.fillStyle = '#EFE7DA';
        ctx.fillRect(ix, iy, iw, ih);
        ctx.drawImage(img, dx, dy, dw, dh);
      } else {
        ctx.fillStyle = '#EFE7DA';
        ctx.fillRect(ix, iy, iw, ih);
      }
      ctx.restore();
      // 와시테이프
      ctx.save();
      ctx.translate(x + ww * 0.1, y + hh * 0.02);
      ctx.rotate(-0.28);
      ctx.fillStyle = 'rgba(232,138,154,.85)';
      ctx.fillRect(-ww * 0.12, -hh * 0.035, ww * 0.26, hh * 0.075);
      ctx.restore();
      ctx.save();
      ctx.translate(x + ww * 0.9, y + hh * 0.02);
      ctx.rotate(0.26);
      ctx.fillStyle = 'rgba(127,182,217,.85)';
      ctx.fillRect(-ww * 0.14, -hh * 0.035, ww * 0.26, hh * 0.075);
      ctx.restore();
      ctx.restore();
      return;
    }

    const img = assets.decoImgs[item.k];
    if (!img) {
      ctx.restore();
      return;
    }
    // 바닥 그림자 + 종이 받침 탭
    drawDecoGround(ctx, point.x, point.y, w * (0.6 + 0.4 * bounce), paper, paperShade);
    // 팝업처럼 일어서는 스케일
    const sw = w * (0.62 + 0.38 * bounce);
    const sh = w * (0.18 + 0.82 * bounce);
    ctx.drawImage(img, point.x - sw / 2, point.y - sh, sw, sh);
    ctx.restore();
  }

  function drawDecos(ctx, state, assets, W, H, g, opts) {
    const items = state.decos || [];
    const sorted = items.map((d, i) => ({ d, i })).sort((a, b) => a.d.y - b.d.y || a.i - b.i);
    const t = opts.t;
    const animate = opts.animate;
    sorted.forEach(({ d, i }) => {
      let pop = 1;
      if (animate) {
        const start = 1.95 + (i % 12) * 0.085;
        pop = (t - start) / 0.62;
      }
      drawDecoItem(ctx, d, assets, state, W, H, g, pop, t);
    });
  }

  /* ---------- 꽃잎·금가루 ---------- */
  function drawPetals(ctx, state, p, W, H, t, alpha) {
    if (!state.fx) return;
    const cols = p.petals || ['#FFD76A', '#FF9A6B'];
    const n = 34;
    ctx.save();
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    for (let i = 0; i < n; i++) {
      const seed = i * 137.51;
      const bx = ((seed * 7.3) % 1) * W;
      const speed = W * (0.018 + ((i % 5) * 0.008));
      const x = (bx + t * speed) % (W + 60) - 30;
      const yBase = ((seed * 3.7) % 1) * H;
      const y = (yBase + t * H * (0.035 + (i % 3) * 0.012)) % (H + 40) - 20;
      const sw = Math.sin(t * 1.4 + i) * W * 0.014;
      const size = W * (0.004 + (i % 4) * 0.0018);
      const c = cols[i % cols.length];
      if (i % 3 === 0) {
        // 금가루 반짝임
        const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.8 + i));
        ctx.globalAlpha = (alpha == null ? 1 : alpha) * tw * 0.85;
        ctx.fillStyle = '#FFE9A8';
        ctx.beginPath();
        ctx.arc(x + sw, y, size * 0.55, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = (alpha == null ? 1 : alpha) * tw * 0.35;
        ctx.beginPath();
        ctx.arc(x + sw, y, size * 1.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = alpha == null ? 1 : alpha;
      } else {
        ctx.save();
        ctx.translate(x + sw, y);
        ctx.rotate(t * (0.5 + (i % 4) * 0.2) + i);
        ctx.fillStyle = c;
        ctx.globalAlpha = (alpha == null ? 1 : alpha) * 0.82;
        ctx.beginPath();
        ctx.ellipse(0, 0, size * 1.5, size * 0.85, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  /* ---------- 닫힌 표지 ---------- */
  function drawCover(ctx, state, p, W, H, flip) {
    const cw = W * 0.54;
    const ch = cw * 0.68;
    const left = W / 2 - cw / 2;
    const top = H * 0.175;
    const sx = Math.max(0.0001, Math.cos((flip || 0) * (Math.PI / 2)));
    ctx.save();
    ctx.translate(left, top);
    ctx.scale(sx, 1);
    ctx.shadowColor = 'rgba(12,10,28,.45)';
    ctx.shadowBlur = W * 0.035;
    ctx.shadowOffsetY = W * 0.014;
    const grad = ctx.createLinearGradient(0, 0, cw, ch);
    grad.addColorStop(0, p.coverA);
    grad.addColorStop(1, p.coverB);
    ctx.fillStyle = grad;
    rr(ctx, 0, 0, cw, ch, W * 0.012);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    // 종이 결
    ctx.save();
    rr(ctx, 0, 0, cw, ch, W * 0.012);
    ctx.clip();
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = 'rgba(255,255,255,.035)';
      ctx.fillRect(0, (i * ch) / 40 + ((i * 7) % 5), cw, 1.5);
    }
    const gl = ctx.createRadialGradient(cw * 0.5, ch * 0.28, 10, cw * 0.5, ch * 0.35, cw * 0.65);
    gl.addColorStop(0, 'rgba(255,220,150,.22)');
    gl.addColorStop(1, 'rgba(255,220,150,0)');
    ctx.fillStyle = gl;
    ctx.fillRect(0, 0, cw, ch);
    ctx.restore();
    // 금테 두 줄
    ctx.strokeStyle = 'rgba(243,201,112,.9)';
    ctx.lineWidth = Math.max(1.5, W * 0.0022);
    rr(ctx, cw * 0.05, ch * 0.05, cw * 0.9, ch * 0.9, W * 0.008);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(243,201,112,.45)';
    ctx.lineWidth = 1;
    rr(ctx, cw * 0.075, ch * 0.075, cw * 0.85, ch * 0.85, W * 0.006);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = p.coverInk || '#FFF3D4';
    ctx.font = `600 ${W * 0.0105}px ${SANS}`;
    if ('letterSpacing' in ctx) ctx.letterSpacing = '3px';
    ctx.fillText('2027 NEW YEAR POP-UP CARD', cw / 2, ch * 0.135);
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';

    // 해 돋는 원 엠블럼
    const ex = cw / 2, ey = ch * 0.36, er = cw * 0.085;
    ctx.strokeStyle = 'rgba(243,201,112,.85)';
    ctx.lineWidth = Math.max(1.5, W * 0.002);
    ctx.beginPath(); ctx.arc(ex, ey, er, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(243,201,112,.22)';
    ctx.beginPath(); ctx.arc(ex, ey, er * 0.92, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = p.coverInk || '#FFF3D4';
    ctx.font = `700 ${er * 0.86}px ${SERIF}`;
    ctx.fillText('2027', ex, ey + er * 0.04);
    ctx.font = `500 ${W * 0.011}px ${SERIF}`;
    if ('letterSpacing' in ctx) ctx.letterSpacing = '4px';
    ctx.fillText('정미년 · 양의 해', cw / 2, ch * 0.52);
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';

    ctx.font = `500 ${W * 0.016}px ${SANS}`;
    ctx.fillStyle = 'rgba(255,246,228,.9)';
    ctx.fillText(`To. ${state.recipient || ''}`.trim(), cw / 2, ch * 0.62, cw * 0.82);
    ctx.font = `700 ${W * 0.032}px ${SERIF}`;
    ctx.fillStyle = p.coverInk || '#FFF3D4';
    ctx.fillText(state.title || '', cw / 2, ch * 0.73, cw * 0.8);

    // 인장
    ctx.fillStyle = '#C5303A';
    ctx.beginPath(); ctx.arc(cw * 0.845, ch * 0.835, cw * 0.042, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,224,150,.8)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(cw * 0.845, ch * 0.835, cw * 0.034, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#FFE08A';
    ctx.font = `700 ${cw * 0.045}px ${SERIF}`;
    ctx.fillText('福', cw * 0.845, ch * 0.84);

    ctx.fillStyle = 'rgba(255,246,228,.75)';
    ctx.font = `500 ${W * 0.0115}px ${SANS}`;
    ctx.fillText('✦ 눌러서 열어보기 ✦', cw / 2, ch * 0.885);
    ctx.restore();
  }

  /* ---------- 메인 그리기 ---------- */
  function drawCard(canvas, state, assets, opts) {
    opts = opts || {};
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    const p = assets.preset || global.PRESET_MAP[state.preset];
    const t = opts.t == null ? 10 : opts.t;
    const animate = !!opts.animate;
    const thumb = !!opts.thumb;

    // 배경 장면
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(assets.sceneImg, 0, 0, W, H);
    // 은은한 비네트
    const vg = ctx.createRadialGradient(W / 2, H * 0.46, W * 0.2, W / 2, H * 0.5, W * 0.78);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(20,10,25,.22)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);

    // 타임라인
    let textA = 1, textDy = 0, unfold = 1, flip = null;
    if (animate) {
      textA = easeOut(clamp((t - 1.25) / 0.7));
      textDy = (1 - easeOut(clamp((t - 1.25) / 0.7))) * H * 0.025;
      const bp = clamp((t - 1.35) / 0.95);
      unfold = bp <= 0 ? 0 : easeOut(bp);
      if (t < 1.72) {
        const fp = clamp((t - 0.8) / 0.85);
        flip = fp;
      }
    }

    // 꽃잎·금가루 (배경 위)
    if (!thumb) drawPetals(ctx, state, p, W, H, t, animate ? clamp(t / 1.2) : 1);
    else drawPetals(ctx, state, p, W, H, 3, 0.6);

    const g = makeGeom(W, H, unfold);
    if (animate && t < 0.2) {
      // 아주 처음엔 배경만
    }

    // 카드 받침 그림자
    if (unfold > 0.02) {
      ctx.save();
      ctx.globalAlpha = unfold;
      const sh = ctx.createRadialGradient(W / 2, H * 0.885, W * 0.1, W / 2, H * 0.885, W * 0.48);
      sh.addColorStop(0, 'rgba(30,18,8,.34)');
      sh.addColorStop(1, 'rgba(30,18,8,0)');
      ctx.fillStyle = sh;
      ctx.beginPath();
      ctx.ellipse(W / 2, H * 0.885, W * 0.42, H * 0.085, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 카드 바닥(펼쳐지는 종이)
    if (unfold > 0.02) {
      ctx.save();
      ctx.globalAlpha = clamp(unfold * 1.8);
      // 바닥 그림자 두께
      basePath(ctx, W, H, g);
      ctx.fillStyle = 'rgba(120,86,40,.35)';
      ctx.translate(0, W * 0.006);
      ctx.fill();
      ctx.translate(0, -W * 0.006);
      // 종이 면
      const pg = ctx.createLinearGradient(0, g.topY, 0, g.botY);
      pg.addColorStop(0, p.paperShade);
      pg.addColorStop(0.4, p.paper);
      pg.addColorStop(1, p.paper);
      basePath(ctx, W, H, g);
      ctx.fillStyle = pg;
      ctx.fill();
      // 아래쪽 밝은 종이 두께
      basePath(ctx, W, H, g);
      ctx.strokeStyle = 'rgba(255,255,255,.55)';
      ctx.lineWidth = Math.max(1, W * 0.0016);
      ctx.stroke();
      // 내부 금테
      basePath(ctx, W, H, g, 0.045, 0.955, 0.04, 0.96);
      ctx.strokeStyle = p.accent;
      ctx.globalAlpha = clamp(unfold * 1.8) * 0.42;
      ctx.lineWidth = Math.max(1.2, W * 0.0018);
      ctx.stroke();
      // 세로 접힘 느낌의 음영
      ctx.globalAlpha = clamp(unfold * 1.8) * 0.09;
      ctx.fillStyle = '#5A3A1A';
      basePath(ctx, W, H, g, 0, 0.06, 0, 1);
      ctx.fill();
      basePath(ctx, W, H, g, 0.94, 1, 0, 1);
      ctx.fill();
      ctx.restore();

      // 장식들
      ctx.save();
      ctx.globalAlpha = unfold;
      drawDecos(ctx, state, assets, W, H, g, { t, animate });
      ctx.restore();
    }

    // 텍스트
    if (!thumb) {
      drawTextBlock(ctx, state, W, H, p, textA, textDy);
    }

    // 닫힌 표지(펼쳐지기 전)
    if (animate && flip !== null) {
      drawCover(ctx, state, p, W, H, flip);
    }

    // 반짝임 마무리
    if (animate && t > 3.6) {
      const k = clamp((t - 3.6) / 0.6);
      ctx.save();
      ctx.globalAlpha = (1 - k) * 0.35;
      const fg = ctx.createRadialGradient(W / 2, H / 2, W * 0.1, W / 2, H / 2, W * 0.75);
      fg.addColorStop(0, '#FFF6D8');
      fg.addColorStop(1, 'rgba(255,246,216,0)');
      ctx.fillStyle = fg;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
  }

  /* ---------- 썸네일 ---------- */
  async function renderThumb(presetId) {
    const p = global.PRESET_MAP[presetId];
    const state = {
      preset: presetId, recipient: '', sender: '', title: '', message: '',
      textX: 50, textY: 24, lh: 1.6, size: 100, autoSize: true,
      decos: p.decos.map((d, i) => ({ id: 't' + i, ...d })), photo: null, fx: true,
    };
    const assets = await prepare(state);
    const c = document.createElement('canvas');
    c.width = 360;
    c.height = 232;
    drawCard(c, state, assets, { t: 4, thumb: true, animate: false });
    return c.toDataURL('image/png');
  }

  global.NYRenderer = {
    svgToDataURL, loadImage, decoSVG, prepare, drawCard, drawCover, renderThumb, basePath, makeGeom,
    SERIF, SANS,
  };
})(window);
