/* =========================================================
   반짝이는 새해 팝업 연하장 — 배경 장면 16종 & 카드 프리셋
   sceneSVG(preset, uid): viewBox 0 0 800 560 배경 일러스트
   ========================================================= */
(function (global) {
  'use strict';

  const CATS = ['전체', '해돋이·산수', '전통·복', '새해 동물', '겨울·빛', '사진·편지'];

  function cloudPuff(x, y, s, fill, op) {
    return `<g transform="translate(${x} ${y}) scale(${s})" opacity="${op}" fill="${fill}">
      <ellipse cx="-26" cy="6" rx="30" ry="12"/><ellipse cx="0" cy="-4" rx="34" ry="18"/>
      <ellipse cx="30" cy="4" rx="28" ry="13"/><rect x="-44" y="4" width="94" height="14" rx="7"/>
    </g>`;
  }
  function starDot(x, y, r, c, op) {
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" opacity="${op}"/>`;
  }
  function sparkle(x, y, r, c, op) {
    return `<path d="M${x} ${y - r} L${x + r * 0.28} ${y - r * 0.28} L${x + r} ${y} L${x + r * 0.28} ${y + r * 0.28} L${x} ${y + r} L${x - r * 0.28} ${y + r * 0.28} L${x - r} ${y} L${x - r * 0.28} ${y - r * 0.28} Z" fill="${c}" opacity="${op}"/>`;
  }
  function swirl(x, y, s, c, o) {
    return `<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round" opacity="${o}">
      <path d="M-34 18 q0 -22 22 -22 q22 0 22 22 q0 20 -22 20"/>
      <path d="M-12 18 q0 -13 13 -13 q13 0 13 13 q0 11 -13 11"/>
      <path d="M10 30 q20 0 26 -12 q4 -12 -8 -14"/>
    </g>`;
  }
  function petalShape(x, y, rot, s, fill, op) {
    return `<ellipse cx="${x}" cy="${y}" rx="${7 * s}" ry="${4 * s}" fill="${fill}" opacity="${op}" transform="rotate(${rot} ${x} ${y})"/>`;
  }
  /* 곡선 소나무 실루엣: 밑동(x,y)에서 위로 자라는 한지 그림풍 소나무 (구름 같은 잎 뭉치) */
  function pineSil(x, y, s, fill) {
    return `<g transform="translate(${x} ${y}) scale(${s})">
      <g fill="none" stroke="${fill}" stroke-linecap="round">
        <path d="M0 0 C -3 -30 -11 -62 -3 -92 C 1 -106 5 -116 8 -124" stroke-width="10"/>
        <path d="M-2 -64 C -14 -66 -24 -72 -34 -84" stroke-width="5.5"/>
        <path d="M3 -94 C 13 -94 22 -98 30 -108" stroke-width="5"/>
      </g>
      ${cloudPuff(-38, -88, 0.46, fill, 1)}
      ${cloudPuff(32, -112, 0.44, fill, 1)}
      ${cloudPuff(4, -128, 0.64, fill, 1)}
    </g>`;
  }
  /* 곡선 기와지붕 집 실루엣 (cx 중심, baseY 밑동, w 폭, h 높이) */
  function hanokSil(cx, baseY, w, h, fill, opts) {
    opts = opts || {};
    const hw = w / 2;
    const topY = baseY - h;
    const roofBase = baseY - h * 0.34;
    const eaveY = roofBase - h * 0.03;
    const slopeH = eaveY - topY;
    const roofTop = `M${(cx - hw).toFixed(1)} ${eaveY.toFixed(1)} ` +
      `C${(cx - hw * 0.76).toFixed(1)} ${(eaveY - slopeH * 0.1).toFixed(1)} ${(cx - hw * 0.5).toFixed(1)} ${(topY + slopeH * 0.44).toFixed(1)} ${(cx - hw * 0.24).toFixed(1)} ${topY.toFixed(1)} ` +
      `Q${cx.toFixed(1)} ${(topY + h * 0.015).toFixed(1)} ${(cx + hw * 0.24).toFixed(1)} ${topY.toFixed(1)} ` +
      `C${(cx + hw * 0.5).toFixed(1)} ${(topY + slopeH * 0.44).toFixed(1)} ${(cx + hw * 0.76).toFixed(1)} ${(eaveY - slopeH * 0.1).toFixed(1)} ${(cx + hw).toFixed(1)} ${eaveY.toFixed(1)}`;
    const roof = `${roofTop} ` +
      `Q${(cx + hw * 0.55).toFixed(1)} ${(roofBase + h * 0.09).toFixed(1)} ${cx.toFixed(1)} ${(roofBase + h * 0.09).toFixed(1)} ` +
      `Q${(cx - hw * 0.55).toFixed(1)} ${(roofBase + h * 0.09).toFixed(1)} ${(cx - hw).toFixed(1)} ${eaveY.toFixed(1)} Z`;
    const wall = `<rect x="${(cx - hw * 0.66).toFixed(1)}" y="${(roofBase - h * 0.04).toFixed(1)}" width="${(hw * 1.32).toFixed(1)}" height="${(baseY - roofBase + h * 0.04 + 2).toFixed(1)}" rx="${(h * 0.05).toFixed(1)}" fill="${fill}"/>`;
    return `<g opacity="${opts.op == null ? 1 : opts.op}">
      ${wall}
      <path d="${roof}" fill="${fill}"/>
      ${opts.snow ? `<path d="${roofTop}" fill="none" stroke="${opts.snow}" stroke-width="${opts.snowW || Math.max(3, h * 0.06)}" stroke-linecap="round" stroke-linejoin="round" opacity="${opts.snowOp == null ? 0.9 : opts.snowOp}"/>` : ''}
    </g>`;
  }
  /* 기와집 벽의 둥근 불빛 창 */
  function hanokLights(cx, baseY, w, h, n, color, op) {
    const roofBase = baseY - h * 0.34;
    const wallH = baseY - roofBase;
    const ww = Math.min(w * 0.13, wallH * 1.05);
    const wh = wallH * 0.52;
    const gap = ww * 0.75;
    const total = n * ww + (n - 1) * gap;
    let s = '';
    for (let i = 0; i < n; i++) {
      const x = cx - total / 2 + i * (ww + gap);
      const y = roofBase + (wallH - wh) * 0.58;
      s += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${ww.toFixed(1)}" height="${wh.toFixed(1)}" rx="${(ww * 0.2).toFixed(1)}" fill="${color}" opacity="${op == null ? 0.72 : op}"/>`;
    }
    return s;
  }
  /* 겹겹이 둥근 모란 실루엣 */
  function peonySil(cx, cy, r, fill, core, op) {
    return `<g transform="translate(${cx} ${cy})" opacity="${op == null ? 0.34 : op}">
      <g fill="${fill}">
        <circle cx="${(-r * 0.48).toFixed(1)}" cy="${(r * 0.12).toFixed(1)}" r="${(r * 0.52).toFixed(1)}"/>
        <circle cx="${(r * 0.48).toFixed(1)}" cy="${(r * 0.12).toFixed(1)}" r="${(r * 0.52).toFixed(1)}"/>
        <circle cx="0" cy="${(-r * 0.42).toFixed(1)}" r="${(r * 0.56).toFixed(1)}"/>
        <circle cx="${(-r * 0.3).toFixed(1)}" cy="${(r * 0.52).toFixed(1)}" r="${(r * 0.46).toFixed(1)}"/>
        <circle cx="${(r * 0.3).toFixed(1)}" cy="${(r * 0.52).toFixed(1)}" r="${(r * 0.46).toFixed(1)}"/>
      </g>
      ${core ? `<circle cx="0" cy="${(r * 0.05).toFixed(1)}" r="${(r * 0.36).toFixed(1)}" fill="${core}"/>` : ''}
    </g>`;
  }
  function poi(x, c, o) {
    return `<g opacity="${o}"><circle cx="${x}" cy="0" r="2.2" fill="${c}"/><circle cx="${x + 22}" cy="16" r="2.2" fill="${c}"/><circle cx="${x - 24}" cy="16" r="2.2" fill="${c}"/></g>`;
  }

  /* ---------------- 장면별 아트 ---------------- */
  const SCENE = {
    /* 1. 붉은 해돋이 */
    sunrise(u) {
      return `<defs>
        <linearGradient id="${u}sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#232F60"/><stop offset=".34" stop-color="#6E3E6B"/><stop offset=".6" stop-color="#D2735E"/><stop offset=".8" stop-color="#F5B676"/><stop offset="1" stop-color="#FBE0A8"/></linearGradient>
        <radialGradient id="${u}glow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#FFF2BE" stop-opacity=".95"/><stop offset=".32" stop-color="#FFD073" stop-opacity=".75"/><stop offset="1" stop-color="#FF9A5A" stop-opacity="0"/></radialGradient>
        <linearGradient id="${u}m1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9A4E70"/><stop offset="1" stop-color="#6B3A62"/></linearGradient>
        <linearGradient id="${u}m2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5B3A68"/><stop offset="1" stop-color="#392C56"/></linearGradient>
        <linearGradient id="${u}m3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2E3558"/><stop offset="1" stop-color="#1B2340"/></linearGradient>
        <linearGradient id="${u}mist" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FFE7B8" stop-opacity="0"/><stop offset=".5" stop-color="#FFE7B8" stop-opacity=".38"/><stop offset="1" stop-color="#FFE7B8" stop-opacity="0"/></linearGradient>
      </defs>
      <rect width="800" height="560" fill="url(#${u}sky)"/>
      ${starDot(90, 60, 2, '#FFF4D3', 0.7)}${starDot(210, 36, 1.4, '#FFF4D3', 0.6)}${starDot(640, 46, 2, '#FFF4D3', 0.7)}${starDot(730, 96, 1.5, '#FFF4D3', 0.55)}${sparkle(560, 70, 6, '#FFF4D3', 0.7)}${sparkle(140, 120, 5, '#FFE9A8', 0.6)}
      <circle cx="400" cy="368" r="240" fill="url(#${u}glow)"/>
      <circle cx="400" cy="368" r="82" fill="#FFE9A8"/>
      <circle cx="400" cy="368" r="82" fill="none" stroke="#FFF7DC" stroke-width="3" opacity=".8"/>
      <path d="M236 352 q44 -18 104 -6 q52 10 114 4 q42 -4 96 6 q-24 14 -74 12 q-88 -2 -152 0 q-56 2 -88 -16 z" fill="#FFD595" opacity=".45"/>
      <path d="M112 390 q30 -12 74 -4 q30 6 54 0 q28 8 0 16 q-64 6 -128 -2 z" fill="#FFC98A" opacity=".4"/>
      <path d="M540 380 q40 -14 96 -2 q30 8 62 4 q0 12 -58 14 q-70 2 -100 -16 z" fill="#FFC98A" opacity=".38"/>
      <!-- 겹겹이 부드러운 곡선 능선 -->
      <path d="M0 424 C 64 402 128 386 200 396 C 268 406 322 424 398 426 C 470 428 520 396 596 388 C 668 380 736 404 800 412 L800 560 L0 560 Z" fill="url(#${u}m1)" opacity=".9"/>
      <path d="M0 462 C 74 444 146 436 214 446 C 288 456 348 458 424 450 C 502 442 566 438 640 450 C 708 460 756 452 800 448 L800 560 L0 560 Z" fill="url(#${u}m2)"/>
      <path d="M0 500 C 90 486 172 480 258 490 C 346 500 420 492 506 490 C 596 488 692 502 800 492 L800 560 L0 560 Z" fill="url(#${u}m3)"/>
      <path d="M0 424 C 64 402 128 386 200 396 C 268 406 322 424 398 426 C 470 428 520 396 596 388 C 668 380 736 404 800 412" fill="none" stroke="#F7D096" stroke-width="2.4" opacity=".38" stroke-linecap="round"/>
      <path d="M0 462 C 74 444 146 436 214 446 C 288 456 348 458 424 450 C 502 442 566 438 640 450 C 708 460 756 452 800 448" fill="none" stroke="#F3C27A" stroke-width="2" opacity=".25" stroke-linecap="round"/>
      <!-- 안개 띠 -->
      <path d="M0 470 C 130 458 260 466 400 462 C 540 458 660 468 800 458 L800 486 C 660 496 540 486 400 490 C 260 494 130 484 0 494 Z" fill="url(#${u}mist)" opacity=".55"/>
      <!-- 곡선 소나무 실루엣 -->
      ${pineSil(54, 486, 0.96, '#131A30')}${pineSil(108, 492, 0.58, '#1B2440')}
      ${pineSil(744, 492, 1.02, '#10162A')}${pineSil(690, 492, 0.62, '#18203A')}
      <path d="M250 250 q8 -8 16 0 q8 -8 16 0 M310 220 q6 -6 12 0 q6 -6 12 0 M560 230 q6 -6 12 0 q6 -6 12 0" fill="none" stroke="#2B2338" stroke-width="2" stroke-linecap="round" opacity=".65"/>`;
    },

    /* 2. 복주머니 (전통·복) */
    luckybag(u) {
      return `<defs>
        <linearGradient id="${u}bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FDF4E6"/><stop offset=".55" stop-color="#F7E2CB"/><stop offset="1" stop-color="#EFC8B2"/></linearGradient>
        <radialGradient id="${u}halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#FFE5A8" stop-opacity=".8"/><stop offset="1" stop-color="#FFE5A8" stop-opacity="0"/></radialGradient>
        <linearGradient id="${u}red" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C5303A"/><stop offset="1" stop-color="#8E1A26"/></linearGradient>
      </defs>
      <rect width="800" height="560" fill="url(#${u}bg)"/>
      <circle cx="400" cy="150" r="230" fill="url(#${u}halo)"/>
      <g opacity=".75">
        <path d="M0 0 H800 V34 H0 Z" fill="url(#${u}red)"/>
        <path d="M0 42 H800" stroke="#D9A43C" stroke-width="3" opacity=".6"/>
        <path d="M0 52 H800" stroke="#D9A43C" stroke-width="1.2" opacity=".5"/>
      </g>
      ${[[46, 120, 1.1, '#D9A43C', 0.3], [742, 150, 1.0, '#C5303A', 0.22], [88, 408, 0.9, '#C5303A', 0.2], [712, 430, 1.1, '#D9A43C', 0.28]].map((a) => swirl(a[0], a[1], a[2], a[3], a[4])).join('')}
      <g opacity=".35" fill="none" stroke="#D9A43C" stroke-width="2">
        <circle cx="130" cy="250" r="36"/><circle cx="130" cy="250" r="46" stroke-dasharray="4 9"/>
        <circle cx="670" cy="300" r="42"/><circle cx="670" cy="300" r="54" stroke-dasharray="4 9"/>
      </g>
      ${[160, 250, 400, 556, 650].map((x, i) => `<g opacity=".8"><line x1="${x}" y1="0" x2="${x}" y2="${52 + (i % 3) * 24}" stroke="#C5303A" stroke-width="2"/><circle cx="${x}" cy="${66 + (i % 3) * 24}" r="${9 + (i % 2) * 3}" fill="#E9B84A" stroke="#B47F20" stroke-width="1.5"/></g>`).join('')}
      <path d="M0 500 Q 200 452 400 486 Q 600 520 800 468 L 800 560 L 0 560 Z" fill="#C5303A" opacity=".9"/>
      <path d="M0 516 Q 200 470 400 502 Q 600 534 800 486 L 800 560 L 0 560 Z" fill="#9E1F2C"/>
      <path d="M0 500 Q 200 452 400 486 Q 600 520 800 468" fill="none" stroke="#E9B84A" stroke-width="3" opacity=".7"/>
      <g fill="#E9B84A" opacity=".55"><circle cx="90" cy="520" r="4"/><circle cx="210" cy="506" r="4"/><circle cx="330" cy="510" r="4"/><circle cx="470" cy="520" r="4"/><circle cx="600" cy="516" r="4"/><circle cx="720" cy="500" r="4"/></g>`;
    },

    /* 3. 아기양 (새해 동물) */
    sheep(u) {
      return `<defs>
        <linearGradient id="${u}bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D7E9F7"/><stop offset=".55" stop-color="#EEF3EC"/><stop offset="1" stop-color="#F9EFDC"/></linearGradient>
        <linearGradient id="${u}h1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C6DEBB"/><stop offset="1" stop-color="#9CC49D"/></linearGradient>
        <linearGradient id="${u}h2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#A8CFA6"/><stop offset="1" stop-color="#7FAE86"/></linearGradient>
        <radialGradient id="${u}sun" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#FFF3C4"/><stop offset=".6" stop-color="#FFE39A" stop-opacity=".8"/><stop offset="1" stop-color="#FFE39A" stop-opacity="0"/></radialGradient>
      </defs>
      <rect width="800" height="560" fill="url(#${u}bg)"/>
      <circle cx="634" cy="104" r="140" fill="url(#${u}sun)"/><circle cx="634" cy="104" r="42" fill="#FFF0B8"/>
      ${cloudPuff(150, 96, 1.15, '#FFFFFF', 0.92)}${cloudPuff(470, 62, 0.7, '#FFFFFF', 0.8)}${cloudPuff(710, 196, 0.8, '#FFFFFF', 0.75)}${cloudPuff(80, 232, 0.65, '#FFFFFF', 0.65)}
      ${sparkle(300, 120, 7, '#FFF6D2', 0.9)}${sparkle(760, 60, 6, '#FFF6D2', 0.85)}${sparkle(54, 150, 5, '#FFF6D2', 0.8)}${starDot(390, 96, 3, '#FFF6D2', 0.9)}${starDot(560, 150, 2.4, '#FFF6D2', 0.8)}
      <path d="M0 430 Q 150 340 320 404 Q 470 462 620 394 Q 720 352 800 400 L 800 560 L 0 560 Z" fill="url(#${u}h1)"/>
      <path d="M0 486 Q 190 420 380 470 Q 560 516 800 440 L 800 560 L 0 560 Z" fill="url(#${u}h2)"/>
      <g opacity=".85">
        ${[[120, 470], [220, 496], [330, 446], [520, 486], [640, 468], [730, 496]].map((p) => `<g transform="translate(${p[0]} ${p[1]})"><circle cx="0" cy="0" r="5" fill="#FFF6E4"/><circle cx="0" cy="0" r="2" fill="#F3C25A"/><path d="M0 5 v10" stroke="#6E9C6A" stroke-width="2"/></g>`).join('')}
      </g>
      <path d="M0 560 Q 120 520 260 560 Z" fill="#6F9E7C" opacity=".5"/>`;
    },

    /* 4. 까치 (새해 동물/한지) */
    magpie(u) {
      return `<defs>
        <linearGradient id="${u}bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FCF5E6"/><stop offset=".6" stop-color="#F6E9D0"/><stop offset="1" stop-color="#EFDCBC"/></linearGradient>
        <radialGradient id="${u}sun" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#FFE7AE" stop-opacity=".9"/><stop offset="1" stop-color="#FFE7AE" stop-opacity="0"/></radialGradient>
      </defs>
      <rect width="800" height="560" fill="url(#${u}bg)"/>
      <circle cx="656" cy="164" r="190" fill="url(#${u}sun)"/><circle cx="656" cy="164" r="62" fill="#F9D98E" opacity=".55"/>
      <g opacity=".22" fill="#B98A4C">${Array.from({ length: 38 }, (_, i) => `<circle cx="${(i * 137) % 780 + 10}" cy="${(i * 89) % 540 + 8}" r="${1.2 + (i % 3) * 0.6}"/>`).join('')}</g>
      ${swirl(96, 420, 0.95, '#B98A4C', 0.3)}${swirl(716, 452, 0.95, '#B98A4C', 0.3)}
      <g transform="translate(34 388)">
        <path d="M0 96 C 80 70, 150 44, 240 30" fill="none" stroke="#5A3E2B" stroke-width="11" stroke-linecap="round"/>
        <path d="M120 58 C 152 84, 178 100, 212 108" fill="none" stroke="#5A3E2B" stroke-width="6" stroke-linecap="round"/>
        <g stroke="#2F5E44" stroke-width="2.2" stroke-linecap="round" opacity=".62" fill="none">
          ${Array.from({ length: 9 }, (_, i) => {
            const bx = 30 + i * 24, by = 84 - i * 5.4;
            let ns = '';
            for (let k = 0; k < 5; k++) {
              const a = ((18 + k * 36) * Math.PI) / 180;
              const ax = bx + Math.cos(a) * 21, ay = by + Math.sin(a) * 21;
              const mx = (bx + ax) / 2 + (k - 2) * 1.4, my = (by + ay) / 2 - 3;
              ns += `<path d="M${bx.toFixed(1)} ${by.toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${ax.toFixed(1)} ${ay.toFixed(1)}" opacity=".55"/>`;
            }
            return ns;
          }).join('')}
        </g>
        <circle cx="150" cy="86" r="15" fill="#F4A04A" stroke="#B9421A" stroke-width="1.6"/><path d="M150 73 q8 -7 14 0 q-7 4 -14 0 z" fill="#4E7A46"/>
        <circle cx="242" cy="34" r="12" fill="#F07A3A" stroke="#B9421A" stroke-width="1.5"/><path d="M242 24 q7 -6 12 0 q-6 4 -12 0 z" fill="#4E7A46"/>
      </g>
      <g opacity=".75" fill="none" stroke="#3F3A4E" stroke-width="2.4" stroke-linecap="round">
        <path d="M206 150 q7 -8 14 0 q7 -8 14 0"/><path d="M256 182 q6 -7 12 0 q6 -7 12 0"/><path d="M560 148 q6 -7 12 0 q6 -7 12 0"/>
      </g>
      <path d="M0 508 Q 210 462 420 496 Q 610 526 800 478 L 800 560 L 0 560 Z" fill="#E2CBA4" opacity=".8"/>
      <path d="M0 532 Q 220 492 440 520 Q 630 544 800 508 L 800 560 L 0 560 Z" fill="#D4B98C" opacity=".8"/>`;
    },

    /* 5. 청사초롱 달빛 (겨울·빛) */
    lantern(u) {
      return `<defs>
        <linearGradient id="${u}bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#141C3C"/><stop offset=".5" stop-color="#24325C"/><stop offset="1" stop-color="#3B4670"/></linearGradient>
        <radialGradient id="${u}moon" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#FFF8DC" stop-opacity=".95"/><stop offset=".32" stop-color="#FFE9A8" stop-opacity=".55"/><stop offset="1" stop-color="#FFE9A8" stop-opacity="0"/></radialGradient>
      </defs>
      <rect width="800" height="560" fill="url(#${u}bg)"/>
      <circle cx="648" cy="150" r="165" fill="url(#${u}moon)"/>
      <circle cx="648" cy="150" r="52" fill="#FFF3C9"/><circle cx="648" cy="150" r="52" fill="none" stroke="#FFF9E4" stroke-width="2" opacity=".7"/>
      <g fill="#E8C36A" opacity=".35"><circle cx="635" cy="139" r="9"/><circle cx="663" cy="161" r="10"/><circle cx="655" cy="130" r="5"/></g>
      ${Array.from({ length: 26 }, (_, i) => starDot((i * 173 + 37) % 780 + 10, (i * 71 + 23) % 250 + 16, 1 + (i % 3) * 0.6, '#FFF4D3', 0.5 + (i % 4) * 0.12)).join('')}
      ${cloudPuff(118, 196, 1.0, '#5C6A99', 0.5)}${cloudPuff(738, 228, 0.8, '#5C6A99', 0.42)}
      <g>
        <path d="M0 420 Q 90 380 190 396 Q 300 376 400 400 Q 510 378 620 398 Q 720 384 800 410 L 800 560 L 0 560 Z" fill="#161E3E"/>
        <!-- 곡선 기와집 실루엣 -->
        ${hanokSil(128, 468, 168, 62, '#0F1632')}${hanokLights(128, 468, 168, 62, 3, '#F3C25A', 0.78)}
        ${hanokSil(666, 474, 182, 66, '#0F1632')}${hanokLights(666, 474, 182, 66, 3, '#F3C25A', 0.72)}
        ${hanokSil(392, 480, 118, 44, '#101836')}${hanokLights(392, 480, 118, 44, 2, '#F3C25A', 0.58)}
        <path d="M0 500 C 120 486 240 492 400 494 C 560 496 690 484 800 492 L800 560 L0 560 Z" fill="#0F1632" opacity=".92"/>
        <!-- 초롱 불빛 -->
        <g opacity=".85">
          <circle cx="300" cy="430" r="6" fill="#FFB26B"/><circle cx="300" cy="430" r="20" fill="#FFB26B" opacity=".18"/>
          <circle cx="498" cy="438" r="6" fill="#FFB26B"/><circle cx="498" cy="438" r="20" fill="#FFB26B" opacity=".18"/>
        </g>
      </g>`;
    },

    /* 6. 떡국 (전통·복) */
    ricecake(u) {
      return `<defs>
        <linearGradient id="${u}bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF8EC"/><stop offset=".6" stop-color="#FBECD3"/><stop offset="1" stop-color="#F4DAB4"/></linearGradient>
        <linearGradient id="${u}tbl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D6A976"/><stop offset="1" stop-color="#B5864F"/></linearGradient>
        <radialGradient id="${u}warm" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#FFF1C4" stop-opacity=".85"/><stop offset="1" stop-color="#FFF1C4" stop-opacity="0"/></radialGradient>
      </defs>
      <rect width="800" height="560" fill="url(#${u}bg)"/>
      <circle cx="400" cy="270" r="270" fill="url(#${u}warm)"/>
      <g opacity=".3" stroke="#C9985A" stroke-width="2" fill="none">
        <rect x="42" y="42" width="716" height="476" rx="18" stroke-dasharray="10 8"/>
        <path d="M58 62 h30 v30 h-30 z M712 62 h30 v30 h-30 z M58 468 h30 v30 h-30 z M712 468 h30 v30 h-30 z"/>
      </g>
      <rect x="0" y="452" width="800" height="108" fill="url(#${u}tbl)"/>
      <path d="M0 452 H800" stroke="#F1D3A4" stroke-width="4" opacity=".7"/>
      <g fill="none" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round" opacity=".65">
        <path d="M250 236 q-22 26 4 50 q22 20 -2 44"/><path d="M352 196 q-26 30 4 58 q24 22 -4 50"/><path d="M470 214 q-22 26 4 50 q22 20 -2 44"/><path d="M560 250 q-18 22 4 42"/>
      </g>
      <g opacity=".5" fill="#C9985A"><circle cx="690" cy="120" r="4"/><circle cx="712" cy="150" r="2.6"/><circle cx="100" cy="380" r="3.4"/><circle cx="132" cy="404" r="2.2"/></g>
      ${swirl(80, 120, 0.8, '#D9A43C', 0.3)}${swirl(700, 390, 0.8, '#C5303A', 0.18)}`;
    },

    /* 7. 연날리기 (해돋이·산수) */
    kite(u) {
      return `<defs>
        <linearGradient id="${u}bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#A9D4F0"/><stop offset=".55" stop-color="#D9EDF8"/><stop offset="1" stop-color="#F6F4E2"/></linearGradient>
        <linearGradient id="${u}h1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#B8D8B4"/><stop offset="1" stop-color="#8DBA97"/></linearGradient>
        <radialGradient id="${u}sun" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#FFF6CE"/><stop offset=".55" stop-color="#FFE39A" stop-opacity=".8"/><stop offset="1" stop-color="#FFE39A" stop-opacity="0"/></radialGradient>
      </defs>
      <rect width="800" height="560" fill="url(#${u}bg)"/>
      <circle cx="124" cy="108" r="130" fill="url(#${u}sun)"/><circle cx="124" cy="108" r="38" fill="#FFF1BE"/>
      ${cloudPuff(560, 110, 1.15, '#FFFFFF', 0.9)}${cloudPuff(300, 220, 0.75, '#FFFFFF', 0.75)}${cloudPuff(700, 260, 0.65, '#FFFFFF', 0.7)}${cloudPuff(90, 330, 0.8, '#FFFFFF', 0.7)}
      <g opacity=".8">
        <g transform="translate(640 150) rotate(14)"><path d="M0 -26 L26 -12 L18 20 L0 36 L-18 20 L-26 -12 Z" fill="#FFFDF6" stroke="#C99A45" stroke-width="2"/><circle cx="0" cy="-2" r="9" fill="#D9463B"/><path d="M0 -2 h9 a9 9 0 0 1 -9 9 z" fill="#3E68AE"/></g>
        <g transform="translate(470 64) rotate(-10)"><path d="M0 -18 L18 -8 L12 14 L0 25 L-12 14 L-18 -8 Z" fill="#FBE7C4" stroke="#C99A45" stroke-width="1.6"/><path d="M0 -8 q4 -8 8 -2 q-4 4 -8 2 q-4 -8 -8 -2 q4 4 8 2" fill="none" stroke="#D9463B" stroke-width="1.6"/></g>
      </g>
      <path d="M0 452 Q 170 388 340 436 Q 500 480 640 424 Q 730 392 800 430 L 800 560 L 0 560 Z" fill="url(#${u}h1)"/>
      <path d="M0 508 Q 210 460 420 494 Q 620 524 800 474 L 800 560 L 0 560 Z" fill="#6F9E82"/>
      <path d="M0 508 Q 210 460 420 494 Q 620 524 800 474" fill="none" stroke="#E8F2D8" stroke-width="2" opacity=".5"/>
      <g opacity=".6" stroke="#FFFFFF" stroke-width="2" fill="none"><path d="M340 436 q100 30 300 -12"/></g>`;
    },

    /* 8. 매화 (겨울·빛) */
    plum(u) {
      return `<defs>
        <linearGradient id="${u}bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FCF3EF"/><stop offset=".55" stop-color="#F8E4E6"/><stop offset="1" stop-color="#F3D3DA"/></linearGradient>
        <radialGradient id="${u}sun" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#FFF0CF" stop-opacity=".9"/><stop offset="1" stop-color="#FFF0CF" stop-opacity="0"/></radialGradient>
      </defs>
      <rect width="800" height="560" fill="url(#${u}bg)"/>
      <circle cx="590" cy="140" r="200" fill="url(#${u}sun)"/><circle cx="590" cy="140" r="66" fill="#F9D9A8" opacity=".55"/>
      <path d="M800 24 C 700 60, 640 96, 560 148 C 510 182, 470 222, 420 244" fill="none" stroke="#5C3A3A" stroke-width="12" stroke-linecap="round"/>
      <path d="M650 92 C 610 140, 594 184, 588 238" fill="none" stroke="#5C3A3A" stroke-width="7" stroke-linecap="round"/>
      <path d="M520 172 C 478 164, 442 148, 412 122" fill="none" stroke="#5C3A3A" stroke-width="6" stroke-linecap="round"/>
      <path d="M712 52 C 730 84, 742 112, 740 148" fill="none" stroke="#5C3A3A" stroke-width="5" stroke-linecap="round"/>
      <g>
        ${[[600, 128, 30, '#F9B7CB'], [672, 82, 34, '#FFF2F6'], [540, 186, 26, '#F9B7CB'], [468, 206, 28, '#FFF2F6'], [730, 150, 24, '#F9B7CB'], [642, 210, 22, '#FFF2F6'], [430, 130, 20, '#F9B7CB']].map((b) => {
          const [cx, cy, r, c] = b;
          let s = '';
          for (let i = 0; i < 5; i++) {
            const a = ((i * 72 - 90) * Math.PI) / 180;
            s += `<circle cx="${(cx + Math.cos(a) * r * 0.55).toFixed(1)}" cy="${(cy + Math.sin(a) * r * 0.55).toFixed(1)}" r="${(r * 0.52).toFixed(1)}" fill="${c}" stroke="#E58AAB" stroke-width="1.2" opacity=".95"/>`;
          }
          s += `<circle cx="${cx}" cy="${cy}" r="${(r * 0.26).toFixed(1)}" fill="#F6C453"/>`;
          return s;
        }).join('')}
      </g>
      <g>${[[90, 120, -20, 1.2, '#F7A8C2', 0.8], [180, 380, 30, 1.0, '#FBC4D6', 0.75], [260, 80, 14, 0.9, '#F7A8C2', 0.7], [120, 470, 44, 1.1, '#FBC4D6', 0.65], [350, 420, -32, 1.0, '#F7A8C2', 0.7], [700, 400, 24, 1.2, '#FBC4D6', 0.65], [752, 480, -18, 0.9, '#F7A8C2', 0.6], [230, 250, 60, 0.9, '#FBC4D6', 0.6], [60, 300, 10, 0.8, '#F7A8C2', 0.6]].map((p) => petalShape(p[0], p[1], p[2], p[3], p[4], p[5])).join('')}</g>
      <path d="M0 520 Q 200 476 400 504 Q 600 530 800 486 L 800 560 L 0 560 Z" fill="#EDBFCB" opacity=".55"/>`;
    },

    /* 9. 불꽃 (겨울·빛) */
    fireworks(u) {
      const burst = (cx, cy, r, cols) => {
        let s = '';
        for (let i = 0; i < 20; i++) {
          const a = (i * 18 * Math.PI) / 180;
          const r2 = i % 2 ? r * 0.82 : r;
          const x1 = cx + Math.cos(a) * r * 0.18, y1 = cy + Math.sin(a) * r * 0.18;
          const x2 = cx + Math.cos(a) * r2, y2 = cy + Math.sin(a) * r2;
          const c = cols[i % cols.length];
          s += `<line x1="${x1.toFixed(0)}" y1="${y1.toFixed(0)}" x2="${x2.toFixed(0)}" y2="${y2.toFixed(0)}" stroke="${c}" stroke-width="${i % 2 ? 2 : 3}" stroke-linecap="round" opacity=".92"/>`;
          s += `<circle cx="${x2.toFixed(0)}" cy="${y2.toFixed(0)}" r="${i % 2 ? 3 : 4.4}" fill="${c}"/>`;
        }
        s += `<circle cx="${cx}" cy="${cy}" r="${r * 0.14}" fill="#FFF6D2"/>`;
        return s;
      };
      return `<defs>
        <linearGradient id="${u}bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0B1230"/><stop offset=".55" stop-color="#22285A"/><stop offset="1" stop-color="#4C3260"/></linearGradient>
        <radialGradient id="${u}hz" cx="50%" cy="100%" r="70%"><stop offset="0" stop-color="#F09A6B" stop-opacity=".5"/><stop offset="1" stop-color="#F09A6B" stop-opacity="0"/></radialGradient>
      </defs>
      <rect width="800" height="560" fill="url(#${u}bg)"/>
      <rect y="360" width="800" height="200" fill="url(#${u}hz)"/>
      ${Array.from({ length: 46 }, (_, i) => starDot((i * 157 + 29) % 790 + 5, (i * 67 + 19) % 380 + 10, 0.8 + (i % 4) * 0.7, '#FFF4D3', 0.45 + (i % 3) * 0.18)).join('')}
      <g opacity=".3">${burst(180, 150, 110, ['#FFD76A', '#FF9A6B'])}</g>
      ${burst(690, 130, 108, ['#FFD76A', '#FF8A6B', '#FFB3D1'])}
      ${burst(150, 330, 86, ['#9CD3F7', '#FFD76A', '#FFB3D1'])}
      ${burst(682, 392, 78, ['#FFD76A', '#FF8A6B', '#9CD3F7'])}
      ${burst(240, 118, 62, ['#9CD3F7', '#FFB3D1', '#FFD76A'])}
      <!-- 달빛 아래 부드러운 마을 능선 -->
      <path d="M0 480 C 80 462 160 456 244 466 C 330 476 402 480 486 470 C 570 460 690 464 800 474 L800 560 L0 560 Z" fill="#0A0F26" opacity=".94"/>
      <path d="M0 518 C 120 498 240 508 360 516 C 484 524 630 506 800 514 L800 560 L0 560 Z" fill="#080C20"/>
      <!-- 곡선 기와지붕 마을 실루엣 -->
      ${hanokSil(118, 468, 128, 46, '#060A1C')}${hanokLights(118, 468, 128, 46, 3, '#F3C25A', 0.74)}
      ${hanokSil(256, 472, 96, 36, '#070C1F')}${hanokLights(256, 472, 96, 36, 2, '#F3C25A', 0.66)}
      ${hanokSil(628, 470, 138, 50, '#060A1C')}${hanokLights(628, 470, 138, 50, 3, '#F3C25A', 0.74)}
      ${hanokSil(726, 474, 92, 34, '#070C1F')}${hanokLights(726, 474, 92, 34, 2, '#F3C25A', 0.64)}`;
    },

    /* 10. 달빛 기와마을 겨울 */
    hanok(u) {
      return `<defs>
        <linearGradient id="${u}bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1F2A55"/><stop offset=".5" stop-color="#5A4E80"/><stop offset=".82" stop-color="#C08485"/><stop offset="1" stop-color="#E7B192"/></linearGradient>
        <radialGradient id="${u}moon" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#FFF7DA" stop-opacity=".9"/><stop offset=".4" stop-color="#FFE9A8" stop-opacity=".4"/><stop offset="1" stop-color="#FFE9A8" stop-opacity="0"/></radialGradient>
      </defs>
      <rect width="800" height="560" fill="url(#${u}bg)"/>
      <circle cx="646" cy="108" r="140" fill="url(#${u}moon)"/>
      <path d="M668 66 A 42 42 0 1 0 692 128 A 34 34 0 1 1 668 66 Z" fill="#FFF3C9"/>
      ${Array.from({ length: 22 }, (_, i) => starDot((i * 173 + 53) % 760 + 10, (i * 59 + 17) % 220 + 12, 0.9 + (i % 3) * 0.6, '#FFF4D3', 0.4 + (i % 3) * 0.15)).join('')}
      ${cloudPuff(150, 150, 1.0, '#8574A6', 0.4)}${cloudPuff(480, 206, 0.7, '#8574A6', 0.3)}
      <g fill="#1B2244">
        <path d="M0 400 Q 120 360 240 380 Q 360 400 480 372 Q 600 346 720 376 Q 760 386 800 372 L 800 560 L 0 560 Z"/>
      </g>
      <g>
        <!-- 눈 덮인 곡선 기와집 -->
        ${hanokSil(156, 452, 228, 78, '#2A3054', { snow: '#F4EFE6', snowW: 6, snowOp: 0.9 })}${hanokLights(156, 452, 228, 78, 2, '#F3B85A', 0.85)}
        ${hanokSil(622, 458, 244, 84, '#262C50', { snow: '#F4EFE6', snowW: 6, snowOp: 0.86 })}${hanokLights(622, 458, 244, 84, 2, '#F3B85A', 0.8)}
        ${hanokSil(376, 452, 118, 44, '#272E52', { snow: '#F4EFE6', snowW: 4.5, snowOp: 0.8 })}${hanokLights(376, 452, 118, 44, 1, '#F3B85A', 0.7)}
        <!-- 앞쪽 눈언덕 -->
        <path d="M0 488 C 120 472 240 480 400 488 C 560 496 690 476 800 484 L800 560 L0 560 Z" fill="#1B2244" opacity=".92"/>
      </g>
      <path d="M0 544 Q 200 514 400 534 Q 600 552 800 520 L 800 560 L 0 560 Z" fill="#E9EDF7" opacity=".85"/>`;
    },

    /* 11. 황금 부채와 학 */
    cranefan(u) {
      return `<defs>
        <linearGradient id="${u}bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FDF6E5"/><stop offset=".6" stop-color="#F7E8C7"/><stop offset="1" stop-color="#F0D79E"/></linearGradient>
        <radialGradient id="${u}sun" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#FFF1BE"/><stop offset=".55" stop-color="#F7CC6A" stop-opacity=".65"/><stop offset="1" stop-color="#F7CC6A" stop-opacity="0"/></radialGradient>
      </defs>
      <rect width="800" height="560" fill="url(#${u}bg)"/>
      <circle cx="400" cy="196" r="210" fill="url(#${u}sun)"/>
      <circle cx="400" cy="196" r="92" fill="#F4C65C" opacity=".85"/>
      <circle cx="400" cy="196" r="92" fill="none" stroke="#FFF3C4" stroke-width="3" opacity=".8"/>
      <g fill="none" stroke="#C99A45" stroke-width="2" opacity=".35"><circle cx="400" cy="196" r="130"/><circle cx="400" cy="196" r="172"/><circle cx="400" cy="196" r="214"/></g>
      ${swirl(110, 120, 0.95, '#3E5A9A', 0.28)}${swirl(690, 130, 0.95, '#3E5A9A', 0.28)}${swirl(120, 400, 1.0, '#C5303A', 0.2)}${swirl(690, 410, 1.0, '#C5303A', 0.2)}
      <path d="M0 448 Q 200 420 400 440 Q 600 460 800 430 L 800 560 L 0 560 Z" fill="#DDE6EF" opacity=".8"/>
      <g fill="none" stroke="#7FA3C9" stroke-width="2.5" opacity=".55"><path d="M0 482 Q 100 462 200 482 T 400 482 T 600 482 T 800 482"/><path d="M0 508 Q 100 488 200 508 T 400 508 T 600 508 T 800 508"/><path d="M0 534 Q 100 514 200 534 T 400 534 T 600 534 T 800 534"/></g>
      <g opacity=".8" fill="#2F3A57"><path d="M560 172 q7 -8 14 0 q7 -8 14 0 M300 120 q5 -6 10 0 q5 -6 10 0 M470 96 q5 -6 10 0 q5 -6 10 0" fill="none" stroke="#2F3A57" stroke-width="2.2" stroke-linecap="round"/></g>`;
    },

    /* 12. 사진 편지 */
    photoletter(u) {
      return `<defs>
        <linearGradient id="${u}bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FCF6EF"/><stop offset=".6" stop-color="#F8EAE3"/><stop offset="1" stop-color="#F1DBD3"/></linearGradient>
        <radialGradient id="${u}glow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".8"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/></radialGradient>
      </defs>
      <rect width="800" height="560" fill="url(#${u}bg)"/>
      <circle cx="400" cy="260" r="280" fill="url(#${u}glow)"/>
      <g opacity=".5" fill="none" stroke="#D9A9A0" stroke-width="2">
        <rect x="66" y="56" width="668" height="448" rx="10" stroke-dasharray="2 8"/>
      </g>
      <g opacity=".35">
        <path d="M44 90 L 122 44 L 156 72 L 78 118 Z" fill="#E88A9A"/><path d="M656 44 L 734 90 L 710 110 L 632 64 Z" fill="#7FB6D9"/>
        <path d="M44 470 L 122 516 L 156 488 L 78 442 Z" fill="#E9C77A"/><path d="M656 516 L 734 470 L 710 450 L 632 496 Z" fill="#9CC5A4"/>
      </g>
      <g opacity=".2" fill="none" stroke="#C57A7A" stroke-width="2"><path d="M60 520 Q 200 480 400 510 Q 600 540 740 490"/></g>
      <g opacity=".3" stroke="#D9A9A0" stroke-width="1.5" fill="none">
        <path d="M330 150 L 400 196 L 470 150"/><rect x="330" y="140" width="140" height="86" rx="6"/>
      </g>
      ${[[110, 250, 1.3, '#F3B5BE', 0.55], [700, 300, 1.1, '#F3B5BE', 0.5], [150, 400, 0.9, '#E9C77A', 0.5], [660, 420, 1.2, '#9CC5A4', 0.45]].map((p) => sparkle(p[0], p[1], p[2] * 9, p[3], p[4])).join('')}
      <path d="M0 520 Q 200 492 400 512 Q 600 532 800 500 L 800 560 L 0 560 Z" fill="#E8CFC6" opacity=".6"/>`;
    },

    /* 13. 윷놀이 */
    yut(u) {
      return `<defs>
        <linearGradient id="${u}bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F9E9CB"/><stop offset=".6" stop-color="#F4DDB6"/><stop offset="1" stop-color="#ECD09E"/></linearGradient>
        <radialGradient id="${u}glow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#FFF3CE" stop-opacity=".8"/><stop offset="1" stop-color="#FFF3CE" stop-opacity="0"/></radialGradient>
      </defs>
      <rect width="800" height="560" fill="url(#${u}bg)"/>
      <circle cx="400" cy="262" r="280" fill="url(#${u}glow)"/>
      <g opacity=".5" fill="none" stroke="#C99B5A" stroke-width="3">
        <circle cx="400" cy="276" r="176"/><circle cx="400" cy="276" r="112"/><circle cx="400" cy="276" r="52"/>
        <path d="M400 100 V 452 M224 276 H 576 M276 148 L 524 404 M524 148 L 276 404"/>
      </g>
      <g opacity=".55" fill="#C99B5A">${Array.from({ length: 16 }, (_, i) => { const a = (i * 22.5 * Math.PI) / 180; return `<circle cx="${(400 + Math.cos(a) * 144).toFixed(0)}" cy="${(276 + Math.sin(a) * 144).toFixed(0)}" r="7"/>`; }).join('')}</g>
      <g opacity=".65">
        <circle cx="710" cy="88" r="10" fill="#3E68AE"/><circle cx="744" cy="112" r="6" fill="#E9B44C"/><circle cx="684" cy="116" r="5" fill="#C5303A"/>
        <circle cx="90" cy="420" r="8" fill="#E9B44C"/><circle cx="126" cy="446" r="5" fill="#3E68AE"/><circle cx="716" cy="430" r="9" fill="#C5303A"/><circle cx="678" cy="460" r="5" fill="#E9B44C"/>
        <path d="M70 330 l4 10 10 4 -10 4 -4 10 -4 -10 -10 -4 10 -4 z" fill="#E9B44C"/>
        <path d="M730 320 l4 10 10 4 -10 4 -4 10 -4 -10 -10 -4 10 -4 z" fill="#C5303A"/>
      </g>
      <path d="M0 516 Q 200 486 400 508 Q 600 530 800 498 L 800 560 L 0 560 Z" fill="#D9B478" opacity=".8"/>`;
    },

    /* 14. 유자차 */
    citrontea(u) {
      return `<defs>
        <linearGradient id="${u}bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F9EFDC"/><stop offset=".6" stop-color="#F3E3C6"/><stop offset="1" stop-color="#EAD1AC"/></linearGradient>
        <linearGradient id="${u}win" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF8E0"/><stop offset="1" stop-color="#F7E2B8"/></linearGradient>
        <radialGradient id="${u}warm" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#FFE9A8" stop-opacity=".8"/><stop offset="1" stop-color="#FFE9A8" stop-opacity="0"/></radialGradient>
      </defs>
      <rect width="800" height="560" fill="url(#${u}bg)"/>
      <rect x="526" y="40" width="232" height="280" rx="10" fill="url(#${u}win)" stroke="#C99A6A" stroke-width="8" opacity=".8"/>
      <path d="M642 40 V 320 M526 170 H 758" stroke="#C99A6A" stroke-width="6" opacity=".65"/>
      <circle cx="400" cy="256" r="250" fill="url(#${u}warm)"/>
      <rect x="0" y="448" width="800" height="112" fill="#C99B6B" opacity=".55"/>
      <g opacity=".35" stroke="#8E6430" stroke-width="2"><path d="M0 470 H800 M0 508 H800 M120 448 V560 M300 448 V560 M480 448 V560 M660 448 V560"/></g>
      <g fill="none" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round" opacity=".6"><path d="M250 170 q-22 26 4 50 q22 20 -2 44"/><path d="M360 140 q-24 28 4 54 q22 22 -4 46"/><path d="M500 180 q-20 24 4 46"/></g>
      ${swirl(96, 130, 0.85, '#C5303A', 0.18)}${swirl(700, 388, 0.8, '#B47F20', 0.25)}
      ${[[160, 300, 1.0, '#F3C25A', 0.55], [640, 340, 0.9, '#F3C25A', 0.5], [220, 420, 0.7, '#D9832B', 0.4]].map((p) => sparkle(p[0], p[1], p[2] * 9, p[3], p[4])).join('')}`;
    },

    /* 15. 두루마리 편지 */
    scrollletter(u) {
      return `<defs>
        <linearGradient id="${u}bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F9F1E3"/><stop offset=".55" stop-color="#F5EAD4"/><stop offset="1" stop-color="#EFE0C1"/></linearGradient>
        <linearGradient id="${u}band" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2F3E6E"/><stop offset="1" stop-color="#3E5088"/></linearGradient>
      </defs>
      <rect width="800" height="560" fill="url(#${u}bg)"/>
      <rect y="0" width="800" height="46" fill="url(#${u}band)"/>
      <rect y="514" width="800" height="46" fill="url(#${u}band)"/>
      <path d="M0 52 H800 M0 508 H800" stroke="#D9A43C" stroke-width="2.5" opacity=".7"/>
      <g opacity=".55" fill="#D9A43C">${Array.from({ length: 10 }, (_, i) => `<circle cx="${40 + i * 84}" cy="24" r="4"/>`).join('')}${Array.from({ length: 10 }, (_, i) => `<circle cx="${40 + i * 84}" cy="536" r="4"/>`).join('')}</g>
      ${swirl(110, 130, 0.95, '#3E5A9A', 0.26)}${swirl(700, 150, 0.95, '#3E5A9A', 0.26)}${swirl(120, 420, 0.9, '#3E5A9A', 0.2)}${swirl(690, 430, 0.9, '#3E5A9A', 0.2)}
      <g fill="none" stroke="#9E8B6C" stroke-width="2" opacity=".28"><path d="M90 300 Q 190 264 290 298 T 500 300 T 710 288"/><path d="M150 346 Q 260 318 380 344 T 620 342"/></g>
      <g opacity=".35" fill="#F3E4C8" stroke="#C9B58C" stroke-width="2"><rect x="86" y="160" width="230" height="150" rx="6" transform="rotate(-5 86 160)"/></g>
      <rect x="600" y="376" width="58" height="58" rx="7" fill="#C5303A" opacity=".6" transform="rotate(8 629 405)"/>
      <text x="629" y="418" text-anchor="middle" font-size="34" fill="#FFE9A8" opacity=".7" font-family="'Noto Serif CJK KR', serif" font-weight="700" transform="rotate(8 629 405)">福</text>`;
    },

    /* 16. 모란 병풍 */
    peonyscreen(u) {
      return `<defs>
        <linearGradient id="${u}bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FBF3E8"/><stop offset=".6" stop-color="#F7E6DB"/><stop offset="1" stop-color="#F0D5C6"/></linearGradient>
        <radialGradient id="${u}sun" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#FFF0C0"/><stop offset=".6" stop-color="#F3C97A" stop-opacity=".55"/><stop offset="1" stop-color="#F3C97A" stop-opacity="0"/></radialGradient>
      </defs>
      <rect width="800" height="560" fill="url(#${u}bg)"/>
      <g>
        ${[0, 1, 2, 3].map((i) => `<rect x="${56 + i * 174}" y="46" width="166" height="430" rx="4" fill="${i % 2 ? '#F6E2D8' : '#FDF7EC'}" opacity="${i % 2 ? 0.8 : 0.75}" stroke="#D9B98A" stroke-width="3"/>`).join('')}
        <path d="M56 46 H 752 M56 476 H 752" stroke="#B98A4C" stroke-width="5" opacity=".8"/>
        ${[56, 230, 404, 578, 752].map((x) => `<path d="M${x} 46 V 476" stroke="#C9A26A" stroke-width="2" opacity=".6"/>`).join('')}
      </g>
      <circle cx="400" cy="196" r="190" fill="url(#${u}sun)"/><circle cx="400" cy="196" r="70" fill="#F3C56E" opacity=".65"/>
      <g>
        ${peonySil(140, 380, 34, '#E8A0B4', '#F6C6D4', 0.35)}${peonySil(200, 404, 26, '#E8A0B4', '#F6C6D4', 0.33)}${peonySil(660, 370, 36, '#E8A0B4', '#F6C6D4', 0.35)}${peonySil(604, 406, 24, '#E8A0B4', '#F6C6D4', 0.31)}${peonySil(420, 410, 30, '#E8A0B4', '#F6C6D4', 0.3)}
      </g>
      <g opacity=".4" fill="none" stroke="#5A8C5E" stroke-width="4" stroke-linecap="round"><path d="M140 414 q-4 26 6 48 M200 426 q4 16 14 26 M660 406 q4 24 -4 48 M604 428 q-2 14 -10 24"/></g>
      ${swirl(96, 100, 0.8, '#B98A4C', 0.35)}${swirl(700, 100, 0.8, '#B98A4C', 0.35)}
      <path d="M0 516 Q 200 490 400 508 Q 600 526 800 496 L 800 560 L 0 560 Z" fill="#E3C0B0" opacity=".7"/>`;
    },
  };

  /* ---------------- 16종 프리셋 ---------------- */
  const PRESETS = [
    {
      id: 'sunrise', name: '2027 붉은 해돋이', desc: '산맥 위로 떠오르는 붉은 해', cat: '해돋이·산수', scene: 'sunrise',
      bg: ['#232F60', '#D2735E', '#FBE0A8'], ink: '#FFF9EC', sub: 'rgba(255,249,236,.86)', shadow: '0 2px 14px rgba(20,18,40,.45)',
      accent: '#E85D3A', accent2: '#F3C25A', paper: '#FFF8EA', paperShade: '#EAD6B4', coverA: '#7A2A2C', coverB: '#341C34', coverInk: '#FFF3D4', petals: ['#FFD76A', '#FF9A6B', '#FFE9B0'],
      decos: [{ k: 'sun', x: 50, y: 44, s: 1.25 }, { k: 'cloud', x: 22, y: 42, s: 0.75 }, { k: 'cloud', x: 79, y: 46, s: 0.62 }, { k: 'pine', x: 19, y: 80, s: 0.95 }, { k: 'pine', x: 82, y: 84, s: 0.78 }, { k: 'star', x: 68, y: 40, s: 0.4 }, { k: 'ribbon', x: 50, y: 90, s: 0.5 }],
      title: '새해 복 많이 받으세요',
      message: '2027 정미년, 붉은 해처럼 힘차게 떠오르는 한 해 되시길 바랍니다.',
    },
    {
      id: 'luckybag', name: '복주머니 가득 한 해', desc: '복주머니와 금화, 붉은 매듭', cat: '전통·복', scene: 'luckybag',
      bg: ['#FDF4E6', '#F7E2CB', '#EFC8B2'], ink: '#5A2A1E', sub: 'rgba(90,42,30,.82)', shadow: '0 1px 8px rgba(255,250,240,.7)',
      accent: '#C9282F', accent2: '#E0A93A', paper: '#FFF9EE', paperShade: '#E8CFA8', coverA: '#B0252E', coverB: '#6E1422', coverInk: '#FFEFC8', petals: ['#E9B44C', '#F26A5A', '#FFE3A8'],
      decos: [{ k: 'luckybag', x: 50, y: 58, s: 1.35 }, { k: 'luckybag', x: 22, y: 76, s: 0.8 }, { k: 'coin', x: 78, y: 76, s: 0.85 }, { k: 'coin', x: 86, y: 56, s: 0.5 }, { k: 'ribbon', x: 28, y: 44, s: 0.58 }, { k: 'star', x: 64, y: 38, s: 0.4 }, { k: 'peony', x: 82, y: 40, s: 0.62 }],
      title: '복주머니 가득 한 해',
      message: '복주머니처럼 마음도 넉넉히 채워지는 2027년이 되시길 바랍니다.',
    },
    {
      id: 'sheep', name: '정미년 복슬복슬 양', desc: '2027 양의 해, 구름과 별', cat: '새해 동물', scene: 'sheep',
      bg: ['#D7E9F7', '#EEF3EC', '#F9EFDC'], ink: '#3A4A63', sub: 'rgba(58,74,99,.82)', shadow: '0 1px 8px rgba(255,255,255,.75)',
      accent: '#5A8C7A', accent2: '#F3C25A', paper: '#FFFDF6', paperShade: '#E6DCC4', coverA: '#4E7E76', coverB: '#2C4A55', coverInk: '#FFF8E6', petals: ['#FFFFFF', '#F3C25A', '#BFE0F5'],
      decos: [{ k: 'sheep', x: 50, y: 62, s: 1.45 }, { k: 'cloud', x: 22, y: 40, s: 0.8 }, { k: 'cloud', x: 80, y: 42, s: 0.66 }, { k: 'star', x: 74, y: 34, s: 0.42 }, { k: 'star', x: 24, y: 52, s: 0.36 }, { k: 'heart', x: 82, y: 74, s: 0.5 }, { k: 'sun', x: 70, y: 46, s: 0.44 }],
      title: '정미년, 복슬복슬 행복하세요',
      message: '2027 양의 해, 복슬복슬한 마음처럼 따뜻하고 포근한 한 해 보내세요.',
    },
    {
      id: 'magpie', name: '까치가 전하는 새소식', desc: '소나무와 까치, 감 한 알', cat: '새해 동물', scene: 'magpie',
      bg: ['#FCF5E6', '#F6E9D0', '#EFDCBC'], ink: '#4A3626', sub: 'rgba(74,54,38,.82)', shadow: '0 1px 8px rgba(255,252,240,.75)',
      accent: '#C5303A', accent2: '#E0A93A', paper: '#FFFAF0', paperShade: '#E9D2AC', coverA: '#8A2A30', coverB: '#4A2A24', coverInk: '#FFF3D8', petals: ['#F4A04A', '#D9463B', '#FFE3A8'],
      decos: [{ k: 'magpie', x: 52, y: 52, s: 1.4 }, { k: 'persimmon', x: 74, y: 80, s: 0.9 }, { k: 'pine', x: 20, y: 78, s: 0.95 }, { k: 'plum', x: 80, y: 40, s: 0.65 }, { k: 'star', x: 60, y: 34, s: 0.38 }, { k: 'bokseal', x: 27, y: 42, s: 0.52 }],
      title: '까치가 전하는 새해 소식',
      message: '까치가 전하는 새해 소식처럼, 기쁜 일과 좋은 소식만 가득한 2027년 되세요.',
    },
    {
      id: 'lantern', name: '청사초롱 달빛 마당', desc: '보름달 아래 청사초롱', cat: '겨울·빛', scene: 'lantern',
      bg: ['#141C3C', '#24325C', '#3B4670'], ink: '#FFF7E4', sub: 'rgba(255,247,228,.84)', shadow: '0 2px 14px rgba(8,10,30,.55)',
      accent: '#F6C453', accent2: '#9BC0F2', paper: '#FFF8EA', paperShade: '#E2CDA8', coverA: '#25335F', coverB: '#101731', coverInk: '#FFF2CE', petals: ['#FFE9A8', '#F6C453', '#BFD6FF'],
      decos: [{ k: 'lantern', x: 50, y: 54, s: 1.45 }, { k: 'lantern', x: 23, y: 72, s: 0.85 }, { k: 'fullmoon', x: 76, y: 36, s: 1.0 }, { k: 'cloud', x: 30, y: 36, s: 0.62 }, { k: 'star', x: 60, y: 34, s: 0.38 }, { k: 'hanok', x: 80, y: 84, s: 0.8 }],
      title: '달빛처럼 환한 새해',
      message: '청사초롱 불빛처럼 마음을 밝혀 주는 한 해, 2027년에도 평안하시길 바랍니다.',
    },
    {
      id: 'ricecake', name: '한 그릇 따뜻 떡국', desc: '김 모락모락 새해 떡국', cat: '전통·복', scene: 'ricecake',
      bg: ['#FFF8EC', '#FBECD3', '#F4DAB4'], ink: '#5A3A1E', sub: 'rgba(90,58,30,.82)', shadow: '0 1px 8px rgba(255,250,240,.8)',
      accent: '#C5303A', accent2: '#E0A93A', paper: '#FFFBF2', paperShade: '#E8D0A8', coverA: '#9A3A2A', coverB: '#4E2A1E', coverInk: '#FFF4DC', petals: ['#FFE9A8', '#F4A94E', '#FFF6E0'],
      decos: [{ k: 'ricecake', x: 50, y: 58, s: 1.4 }, { k: 'basket', x: 80, y: 80, s: 0.9 }, { k: 'tangerine', x: 22, y: 80, s: 0.82 }, { k: 'ribbon', x: 30, y: 42, s: 0.58 }, { k: 'bokseal', x: 72, y: 40, s: 0.52 }, { k: 'star', x: 50, y: 34, s: 0.38 }],
      title: '한 그릇 따뜻한 새해',
      message: '떡국 한 그릇처럼 따뜻하고 넉넉한 2027년 보내시길, 새해 복 많이 받으세요.',
    },
    {
      id: 'kite', name: '연날리며 소원 빌기', desc: '방패연과 가오리연, 새해 하늘', cat: '해돋이·산수', scene: 'kite',
      bg: ['#A9D4F0', '#D9EDF8', '#F6F4E2'], ink: '#2A4A6A', sub: 'rgba(42,74,106,.82)', shadow: '0 1px 8px rgba(255,255,255,.8)',
      accent: '#D9463B', accent2: '#3E68AE', paper: '#FFFDF5', paperShade: '#E3D9BC', coverA: '#3E5E8E', coverB: '#233A5E', coverInk: '#FFF8E6', petals: ['#FFFFFF', '#F3C25A', '#D9463B'],
      decos: [{ k: 'kite', x: 48, y: 54, s: 1.5 }, { k: 'kite', x: 79, y: 68, s: 0.82 }, { k: 'cloud', x: 22, y: 40, s: 0.85 }, { k: 'cloud', x: 72, y: 36, s: 0.66 }, { k: 'sun', x: 20, y: 36, s: 0.66 }, { k: 'star', x: 60, y: 34, s: 0.38 }],
      title: '소원을 담아 날려 보내요',
      message: '방패연처럼 높이높이, 2027년의 소원이 모두 하늘에 닿기를 바랍니다.',
    },
    {
      id: 'plum', name: '매화 꽃잎 흩날리는 날', desc: '매화 가지와 흩날리는 꽃잎', cat: '겨울·빛', scene: 'plum',
      bg: ['#FCF3EF', '#F8E4E6', '#F3D3DA'], ink: '#5A2E3A', sub: 'rgba(90,46,58,.82)', shadow: '0 1px 8px rgba(255,250,248,.8)',
      accent: '#D95C86', accent2: '#E9B44C', paper: '#FFFBF8', paperShade: '#EBD3D4', coverA: '#B04A6E', coverB: '#5E2A40', coverInk: '#FFF2F6', petals: ['#F9B7CB', '#FFF2F6', '#F7A8C2'],
      decos: [{ k: 'plum', x: 48, y: 52, s: 1.45 }, { k: 'peony', x: 78, y: 78, s: 0.82 }, { k: 'cloud', x: 24, y: 38, s: 0.68 }, { k: 'plum', x: 20, y: 80, s: 0.75 }, { k: 'heart', x: 82, y: 42, s: 0.46 }, { k: 'star', x: 58, y: 33, s: 0.38 }],
      title: '매화처럼 봄을 여는 새해',
      message: '눈 속에 피어난 매화처럼, 2027년에는 기쁜 소식이 먼저 피어나길 바랍니다.',
    },
    {
      id: 'fireworks', name: '별빛 반짝 새해 불꽃', desc: '밤하늘에 피어난 새해 불꽃', cat: '겨울·빛', scene: 'fireworks',
      bg: ['#0B1230', '#22285A', '#4C3260'], ink: '#FFF8EA', sub: 'rgba(255,248,234,.85)', shadow: '0 2px 20px rgba(4,6,24,.9), 0 0 8px rgba(4,6,24,.6)',
      accent: '#FF8A6B', accent2: '#FFD76A', paper: '#FFF9EE', paperShade: '#E2CDB0', coverA: '#1E2550', coverB: '#0B0F28', coverInk: '#FFF3D4', petals: ['#FFD76A', '#FF9A6B', '#FFB3D1'], inkShadow: '0 2px 18px rgba(4,6,24,.85), 0 0 8px rgba(4,6,24,.55)',
      decos: [{ k: 'firework', x: 50, y: 46, s: 1.4 }, { k: 'firework', x: 22, y: 66, s: 0.86 }, { k: 'firework', x: 78, y: 68, s: 0.82 }, { k: 'sparkler', x: 62, y: 82, s: 0.95 }, { k: 'star', x: 30, y: 36, s: 0.4 }, { k: 'star', x: 80, y: 38, s: 0.36 }, { k: 'cloud', x: 70, y: 86, s: 0.55 }],
      title: 'Happy New Year 2027',
      message: '새해의 밤하늘처럼 반짝이는 순간이 가득한 2027년을 응원합니다!',
    },
    {
      id: 'hanok', name: '달빛 기와마을 겨울', desc: '눈 덮인 한옥 지붕과 초승달', cat: '겨울·빛', scene: 'hanok',
      bg: ['#1F2A55', '#5A4E80', '#E7B192'], ink: '#FFF8EC', sub: 'rgba(255,248,236,.85)', shadow: '0 2px 14px rgba(22,18,40,.55)',
      accent: '#F3C25A', accent2: '#9BC0F2', paper: '#FFF9EF', paperShade: '#E4D0B4', coverA: '#3A3E6E', coverB: '#1A1D3C', coverInk: '#FFF3D8', petals: ['#FFFFFF', '#F3C25A', '#C7D6FF'],
      decos: [{ k: 'hanok', x: 50, y: 64, s: 1.5 }, { k: 'hanok', x: 21, y: 80, s: 0.9 }, { k: 'hanok', x: 81, y: 82, s: 0.85 }, { k: 'crescent', x: 76, y: 34, s: 0.95 }, { k: 'snowflake', x: 26, y: 38, s: 0.58 }, { k: 'snowflake', x: 60, y: 34, s: 0.4 }, { k: 'lamp', x: 46, y: 44, s: 0.64 }],
      title: '눈 내리는 새해, 평안하세요',
      message: '달빛 기와마을처럼 고요하고 따뜻한 새해. 2027년에도 건강하고 평안하시길 바랍니다.',
    },
    {
      id: 'cranefan', name: '황금 부채와 학', desc: '금빛 부채와 솟아오르는 학', cat: '새해 동물', scene: 'cranefan',
      bg: ['#FDF6E5', '#F7E8C7', '#F0D79E'], ink: '#4A3626', sub: 'rgba(74,54,38,.82)', shadow: '0 1px 8px rgba(255,252,240,.8)',
      accent: '#C5303A', accent2: '#B98A3C', paper: '#FFFBF2', paperShade: '#E7D2A8', coverA: '#9A7A2A', coverB: '#4E3A1E', coverInk: '#FFF6DC', petals: ['#F3C25A', '#F7E3AE', '#E9B44C'],
      decos: [{ k: 'fan', x: 50, y: 56, s: 1.55 }, { k: 'crane', x: 77, y: 44, s: 1.05 }, { k: 'crane', x: 23, y: 42, s: 0.78 }, { k: 'cloud', x: 22, y: 70, s: 0.78 }, { k: 'star', x: 60, y: 34, s: 0.4 }, { k: 'peony', x: 80, y: 82, s: 0.76 }],
      title: '부채처럼 활짝 펼쳐지는 새해',
      message: '황금 부채를 활짝 펴듯, 2027년의 좋은 일이 모두 활짝 펼쳐지길 바랍니다.',
    },
    {
      id: 'photoletter', name: '우리의 새해 사진 편지', desc: '우리 사진 한 장을 넣어 보내요', cat: '사진·편지', scene: 'photoletter',
      bg: ['#FCF6EF', '#F8EAE3', '#F1DBD3'], ink: '#5A3A3A', sub: 'rgba(90,58,58,.82)', shadow: '0 1px 8px rgba(255,252,248,.8)',
      accent: '#C5303A', accent2: '#E9B44C', paper: '#FFFCF6', paperShade: '#EBD6CC', coverA: '#A84A52', coverB: '#5E2A34', coverInk: '#FFF4E8', petals: ['#F3B5BE', '#FFF6E0', '#E9C77A'],
      decos: [{ k: 'frame', x: 50, y: 52, s: 1.55 }, { k: 'scroll', x: 80, y: 82, s: 0.9 }, { k: 'heart', x: 24, y: 40, s: 0.56 }, { k: 'plum', x: 20, y: 80, s: 0.78 }, { k: 'star', x: 76, y: 36, s: 0.38 }, { k: 'ribbon', x: 50, y: 86, s: 0.5 }],
      title: '우리의 새해, 사진 한 장',
      message: '함께한 순간을 담아 새해 인사를 전해요. 2027년에도 우리, 행복하자!',
    },
    {
      id: 'yut', name: '복이 팡팡 윷놀이', desc: '윷가락과 윷판, 새해의 설렘', cat: '전통·복', scene: 'yut',
      bg: ['#F9E9CB', '#F4DDB6', '#ECD09E'], ink: '#5A3A1E', sub: 'rgba(90,58,30,.82)', shadow: '0 1px 8px rgba(255,250,240,.8)',
      accent: '#C5303A', accent2: '#E0A93A', paper: '#FFFBF1', paperShade: '#E8D2AC', coverA: '#B0352A', coverB: '#5E2418', coverInk: '#FFF4DC', petals: ['#E9B44C', '#C5303A', '#FFF3D4'],
      decos: [{ k: 'yut', x: 48, y: 62, s: 1.45 }, { k: 'ribbon', x: 24, y: 44, s: 0.62 }, { k: 'coin', x: 79, y: 76, s: 0.8 }, { k: 'tangerine', x: 81, y: 52, s: 0.62 }, { k: 'star', x: 30, y: 36, s: 0.4 }, { k: 'bokseal', x: 70, y: 38, s: 0.56 }],
      title: '복이 팡팡! 새해 윷놀이',
      message: '윷가락이 힘차게 뒹구는 새해, 복과 웃음이 팡팡 터지는 2027년 되세요!',
    },
    {
      id: 'citrontea', name: '따뜻한 겨울 유자차', desc: '유자차 한 잔에 담은 따뜻한 새해', cat: '겨울·빛', scene: 'citrontea',
      bg: ['#F9EFDC', '#F3E3C6', '#EAD1AC'], ink: '#5A3A1E', sub: 'rgba(90,58,30,.82)', shadow: '0 1px 8px rgba(255,252,244,.85)',
      accent: '#D9832B', accent2: '#E9B44C', paper: '#FFFBF2', paperShade: '#E8D2AC', coverA: '#B0762A', coverB: '#5A3A1A', coverInk: '#FFF6E0', petals: ['#FFE9A8', '#F4A94E', '#FFF6E0'],
      decos: [{ k: 'teacup', x: 50, y: 60, s: 1.45 }, { k: 'tangerine', x: 24, y: 80, s: 0.85 }, { k: 'tangerine', x: 80, y: 78, s: 0.76 }, { k: 'plum', x: 78, y: 42, s: 0.74 }, { k: 'cloud', x: 24, y: 38, s: 0.68 }, { k: 'star', x: 56, y: 34, s: 0.38 }],
      title: '따뜻한 한 잔 같은 새해',
      message: '유자차 한 잔처럼 손끝까지 따뜻해지는 2027년 보내시길 바랍니다.',
    },
    {
      id: 'scrollletter', name: '소원 담은 두루마리', desc: '두루마리 편지에 적은 새해 소원', cat: '사진·편지', scene: 'scrollletter',
      bg: ['#F9F1E3', '#F5EAD4', '#EFE0C1'], ink: '#33354E', sub: 'rgba(51,53,78,.82)', shadow: '0 1px 8px rgba(255,252,244,.85)',
      accent: '#3E5A9A', accent2: '#C5303A', paper: '#FFFCF4', paperShade: '#E7D5B2', coverA: '#3A4C82', coverB: '#1C2750', coverInk: '#FFF4DC', petals: ['#FFE9A8', '#BFD0F0', '#F3C25A'],
      decos: [{ k: 'scroll', x: 50, y: 50, s: 1.55 }, { k: 'bokseal', x: 78, y: 76, s: 0.8 }, { k: 'plum', x: 22, y: 76, s: 0.85 }, { k: 'cloud', x: 72, y: 40, s: 0.68 }, { k: 'star', x: 28, y: 36, s: 0.38 }, { k: 'ribbon', x: 50, y: 88, s: 0.5 }],
      title: '소원을 담아 두루마리에',
      message: '두루마리 편지에 소원을 적듯, 2027년의 바람이 모두 이루어지길 바랍니다.',
    },
    {
      id: 'peonyscreen', name: '금빛 모란 병풍', desc: '병풍 위에 핀 모란과 금빛 해', cat: '전통·복', scene: 'peonyscreen',
      bg: ['#FBF3E8', '#F7E6DB', '#F0D5C6'], ink: '#5A2A2A', sub: 'rgba(90,42,42,.82)', shadow: '0 1px 8px rgba(255,252,246,.85)',
      accent: '#C5303A', accent2: '#D9A43C', paper: '#FFFBF3', paperShade: '#EAD3BC', coverA: '#A8343E', coverB: '#561E2C', coverInk: '#FFF4E0', petals: ['#F9A7B8', '#FFE9A8', '#F47C99'],
      decos: [{ k: 'peony', x: 46, y: 64, s: 1.45 }, { k: 'peony', x: 77, y: 80, s: 0.9 }, { k: 'fan', x: 24, y: 46, s: 0.72 }, { k: 'ribbon', x: 74, y: 44, s: 0.52 }, { k: 'fullmoon', x: 24, y: 34, s: 0.76 }, { k: 'star', x: 60, y: 34, s: 0.38 }],
      title: '모란처럼 넉넉한 새해',
      message: '금빛 모란 활짝 핀 병풍처럼, 2027년에도 화사하고 복스러운 일만 가득하세요.',
    },
  ];

  const PRESET_MAP = Object.fromEntries(PRESETS.map((p) => [p.id, p]));

  function sceneSVG(preset, uid) {
    const p = typeof preset === 'string' ? PRESET_MAP[preset] : preset;
    const fn = SCENE[p.scene] || SCENE.sunrise;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 560" preserveAspectRatio="xMidYMid slice" width="100%" height="100%">${fn(uid || 'sc')}</svg>`;
  }

  /* 추천 문구 */
  const QUICK = {
    warm: { title: '새해 복 많이 받으세요', message: '2027 정미년, 따뜻한 웃음과 좋은 일만 가득한 한 해가 되시길 진심으로 바랍니다.' },
    class: { title: '우리 반, 새해도 화이팅!', message: '얘들아, 2027년에도 함께 웃고 함께 배우며 반짝이는 한 해를 보내자! 새해 복 많이 받아 ♥' },
    teacher: { title: '선생님, 새해 복 많이 받으세요', message: '한 해 동안 따뜻하게 가르쳐 주셔서 감사합니다. 2027년에도 건강하시고 행복한 일만 가득하시길 바랍니다.' },
    family: { title: '우리 가족 새해에도 건강하세요', message: '새해에는 온 가족이 함께 웃는 일이 더 많기를 바라. 정미년 한 해, 복 많이 받고 건강하세요!' },
  };

  /* 팝업 장식 기본 스케일 (무대 CSS·PNG/동영상 렌더러 공통) */
  const DECO_SCALE = 1.3;

  global.CATS = CATS;
  global.PRESETS = PRESETS;
  global.PRESET_MAP = PRESET_MAP;
  global.DECO_SCALE = DECO_SCALE;
  global.sceneSVG = sceneSVG;
  global.QUICK_PHRASES = QUICK;
})(window);
