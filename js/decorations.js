/* =========================================================
   반짝이는 새해 팝업 연하장 — 자체 제작 인라인 SVG 장식 32종
   각 함수는 viewBox="0 0 100 100" 안에 들어가는 SVG 조각을 반환.
   u: 문서 내 그라데이션 id 충돌을 막기 위한 인스턴스 접두어
   ========================================================= */
(function (global) {
  'use strict';

  const pol = (cx, cy, r, deg) => {
    const a = ((deg - 90) * Math.PI) / 180;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  };
  const f = (n) => Number(n.toFixed(1));
  const P = (pts) => pts.map((p) => f(p[0]) + ',' + f(p[1])).join(' ');

  /* 작은 흰 꽃잎(매화) 하나 */
  function blossom(cx, cy, r, fill, stroke, core) {
    let s = '';
    for (let i = 0; i < 5; i++) {
      const [x, y] = pol(cx, cy, r * 0.62, i * 72);
      s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r * 0.56)}" fill="${fill}" stroke="${stroke}" stroke-width="0.8"/>`;
    }
    s += `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r * 0.3)}" fill="${core}"/>`;
    return s;
  }

  function starPts(cx, cy, outer, inner, n) {
    const pts = [];
    for (let i = 0; i < n * 2; i++) {
      const r = i % 2 === 0 ? outer : inner;
      pts.push(pol(cx, cy, r, i * (360 / (n * 2))));
    }
    return P(pts);
  }

  const DECO = {
    /* 1. 해돋이 태양 */
    sun: {
      name: '해돋이 태양',
      svg(u) {
        let rays = '';
        for (let i = 0; i < 12; i++) {
          const a = i * 30;
          const [x1, y1] = pol(50, 47, 31, a - 7);
          const [x2, y2] = pol(50, 47, 31, a + 7);
          const [x3, y3] = pol(50, 47, 45, a);
          rays += `<polygon points="${P([[x1, y1], [x2, y2], [x3, y3]])}" fill="#F6B93B" opacity="${i % 2 ? 0.9 : 0.6}"/>`;
        }
        return `<defs><radialGradient id="${u}1" cx="38%" cy="32%" r="75%"><stop offset="0" stop-color="#FFF6C2"/><stop offset=".5" stop-color="#FFC94A"/><stop offset="1" stop-color="#ED6A3B"/></radialGradient></defs>
        ${rays}
        <circle cx="50" cy="47" r="27" fill="url(#${u}1)"/>
        <circle cx="50" cy="47" r="27" fill="none" stroke="#FFF3C4" stroke-width="1.2" opacity=".7"/>
        <ellipse cx="41" cy="37" rx="9" ry="5" fill="#fff" opacity=".45" transform="rotate(-32 41 37)"/>
        <ellipse cx="50" cy="93" rx="30" ry="4.5" fill="#5a2e12" opacity=".13"/>`;
      },
    },

    /* 2. 구름 */
    cloud: {
      name: '뭉게구름',
      svg(u) {
        return `<defs><linearGradient id="${u}1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#E6E0F1"/></linearGradient></defs>
        <ellipse cx="50" cy="90" rx="34" ry="5" fill="#2b2b3a" opacity=".1"/>
        <path d="M16 72 q-13 0 -11 -13 q2 -12 15 -11 q1 -18 20 -19 q16 -1 21 13 q15 -4 21 9 q6 14 -9 21 z" fill="url(#${u}1)" stroke="#D6CFE6" stroke-width="1.5" stroke-linejoin="round"/>
        <path d="M27 55 q5 -10 15 -10 q8 0 11 6" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".9"/>`;
      },
    },

    /* 3. 소나무 */
    pine: {
      name: '소나무',
      svg(u) {
        return `<defs>
          <linearGradient id="${u}1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2F7A55"/><stop offset="1" stop-color="#14503A"/></linearGradient>
          <linearGradient id="${u}2" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#A9744A"/><stop offset="1" stop-color="#6E4528"/></linearGradient>
        </defs>
        <ellipse cx="50" cy="93" rx="22" ry="4" fill="#3a2a1a" opacity=".16"/>
        <rect x="45" y="70" width="10" height="22" rx="3" fill="url(#${u}2)"/>
        <path d="M50 6 L70 34 L58 34 L78 58 L60 58 L86 82 L14 82 L40 58 L22 58 L42 34 L30 34 Z" fill="url(#${u}1)" stroke="#0F3F2D" stroke-width="1.4" stroke-linejoin="round"/>
        <path d="M50 12 L64 32 L54 32" fill="none" stroke="#7BC49A" stroke-width="2" stroke-linecap="round" opacity=".55"/>
        <circle cx="34" cy="74" r="2.6" fill="#F6C453"/><circle cx="65" cy="50" r="2.4" fill="#F6C453"/><circle cx="59" cy="72" r="2.2" fill="#F6D97A"/>
        <circle cx="42" cy="46" r="2" fill="#FFF1D0"/><circle cx="70" cy="76" r="2" fill="#FFF1D0"/>`;
      },
    },

    /* 4. 매화 */
    plum: {
      name: '매화 가지',
      svg(u) {
        return `<defs><linearGradient id="${u}1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FBD3E0"/><stop offset="1" stop-color="#F393B4"/></linearGradient></defs>
        <ellipse cx="50" cy="93" rx="30" ry="4" fill="#5a2e3a" opacity=".1"/>
        <path d="M10 88 C 28 76, 36 62, 46 48 C 54 37, 66 26, 90 12" fill="none" stroke="#5C3A2E" stroke-width="4.2" stroke-linecap="round"/>
        <path d="M44 52 C 52 56, 60 64, 68 76" fill="none" stroke="#5C3A2E" stroke-width="2.8" stroke-linecap="round"/>
        <path d="M62 32 C 70 34, 78 40, 82 46" fill="none" stroke="#5C3A2E" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M28 72 C 24 64, 22 58, 24 50" fill="none" stroke="#5C3A2E" stroke-width="2.2" stroke-linecap="round"/>
        ${blossom(36, 56, 11, `url(#${u}1)`, '#D95C86', '#F8D26A')}
        ${blossom(62, 34, 12, '#FFF3F7', '#E58AAB', '#F6C453')}
        ${blossom(78, 48, 9.5, `url(#${u}1)`, '#D95C86', '#F8D26A')}
        ${blossom(50, 70, 9, '#FFF3F7', '#E58AAB', '#F6C453')}
        ${blossom(24, 40, 8, `url(#${u}1)`, '#D95C86', '#F8D26A')}
        <circle cx="70" cy="20" r="3.4" fill="#F58FB0"/><circle cx="84" cy="30" r="2.8" fill="#FBB7CC"/><circle cx="16" cy="76" r="3" fill="#F58FB0"/>`;
      },
    },

    /* 5. 복주머니 */
    luckybag: {
      name: '복주머니',
      svg(u) {
        return `<defs>
          <radialGradient id="${u}1" cx="35%" cy="28%" r="85%"><stop offset="0" stop-color="#F2644B"/><stop offset=".55" stop-color="#C9282F"/><stop offset="1" stop-color="#8C1826"/></radialGradient>
          <linearGradient id="${u}2" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FFE08A"/><stop offset="1" stop-color="#D99B2B"/></linearGradient>
        </defs>
        <ellipse cx="50" cy="94" rx="27" ry="4.5" fill="#5a1218" opacity=".18"/>
        <path d="M34 18 q6 -10 16 -10 q10 0 16 10 l-4 10 q-12 4 -24 0 z" fill="#A81E2A"/>
        <path d="M26 44 q0 -14 10 -19 q14 -6 28 0 q10 5 10 19 q6 30 -8 40 q-16 8 -32 0 q-14 -10 -8 -40 z" fill="url(#${u}1)" stroke="#7A1020" stroke-width="1.4"/>
        <path d="M33 36 q17 6 34 0" fill="none" stroke="url(#${u}2)" stroke-width="4" stroke-linecap="round"/>
        <path d="M50 36 q-8 -12 -13 -4 q3 6 13 4 q8 -12 13 -4 q-3 6 -13 4" fill="none" stroke="#FFD76A" stroke-width="2.4" stroke-linecap="round"/>
        <text x="50" y="70" text-anchor="middle" font-size="26" font-weight="900" fill="#FFD76A" font-family="'Noto Serif CJK KR', Georgia, serif">福</text>
        <path d="M30 86 q4 8 9 6 M70 86 q-4 8 -9 6" fill="none" stroke="#FFD76A" stroke-width="2" stroke-linecap="round"/>
        <ellipse cx="36" cy="50" rx="5" ry="9" fill="#fff" opacity=".16" transform="rotate(24 36 50)"/>`;
      },
    },

    /* 6. 2027 아기양 */
    sheep: {
      name: '2027 아기양',
      svg(u) {
        return `<defs>
          <radialGradient id="${u}1" cx="40%" cy="30%" r="80%"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#EDE2CE"/></radialGradient>
          <linearGradient id="${u}2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6E6CE"/><stop offset="1" stop-color="#D9BE9C"/></linearGradient>
        </defs>
        <ellipse cx="50" cy="93" rx="30" ry="4.5" fill="#4a3a24" opacity=".14"/>
        <path d="M30 44 q-6 -2 -7 5 q4 4 8 1 M70 44 q6 -2 7 5 q-4 4 -8 1" fill="#E3C9A8" stroke="#B99870" stroke-width="1.2"/>
        <g fill="url(#${u}1)" stroke="#D8C9B2" stroke-width="1.1">
          <circle cx="28" cy="52" r="12"/><circle cx="40" cy="42" r="13"/><circle cx="55" cy="40" r="13"/>
          <circle cx="68" cy="48" r="12"/><circle cx="73" cy="62" r="11"/><circle cx="60" cy="70" r="13"/>
          <circle cx="44" cy="71" r="13"/><circle cx="30" cy="64" r="11"/>
        </g>
        <rect x="48" y="76" width="5" height="12" rx="2.4" fill="#C9A67C"/>
        <rect x="57" y="76" width="5" height="12" rx="2.4" fill="#C9A67C"/>
        <ellipse cx="42" cy="60" rx="17" ry="15" fill="url(#${u}2)" stroke="#B99870" stroke-width="1.3"/>
        <path d="M32 47 q-9 -7 -12 1 q6 5 12 1 M58 47 q9 -7 12 1 q-6 5 -12 1" fill="#E8CFAE" stroke="#B99870" stroke-width="1.3"/>
        <g fill="#4A3A2C"><circle cx="36" cy="58" r="2.1"/><circle cx="49" cy="58" r="2.1"/></g>
        <circle cx="36.7" cy="57.2" r="0.7" fill="#fff"/><circle cx="49.7" cy="57.2" r="0.7" fill="#fff"/>
        <ellipse cx="30" cy="64" rx="4" ry="2.4" fill="#F6A9A0" opacity=".65"/><ellipse cx="55" cy="64" rx="4" ry="2.4" fill="#F6A9A0" opacity=".65"/>
        <ellipse cx="42.5" cy="64" rx="2.6" ry="1.8" fill="#F3A6A0"/>
        <path d="M42.5 66 q0 3 -3 4 M42.5 66 q0 3 3 4" fill="none" stroke="#9C7A58" stroke-width="1.3" stroke-linecap="round"/>
        <circle cx="42" cy="82" r="4.2" fill="#F6C453" stroke="#C9922A" stroke-width="1.2"/><circle cx="42" cy="83" r="1.3" fill="#B27B1E"/>`;
      },
    },

    /* 7. 까치 */
    magpie: {
      name: '복을 부르는 까치',
      svg(u) {
        return `<defs>
          <linearGradient id="${u}1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3C476E"/><stop offset="1" stop-color="#141A30"/></linearGradient>
          <linearGradient id="${u}2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#DCE2F0"/></linearGradient>
        </defs>
        <ellipse cx="50" cy="94" rx="28" ry="4" fill="#1b1b2a" opacity=".12"/>
        <path d="M14 88 C 30 82, 54 80, 86 86" fill="none" stroke="#6B4A30" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M22 84 q-7 -5 -11 -2" fill="none" stroke="#6B4A30" stroke-width="2" stroke-linecap="round"/>
        <path d="M28 62 Q 20 82 12 86 Q 30 86 40 70 Z" fill="url(#${u}1)" stroke="#10152A" stroke-width="1.2"/>
        <path d="M36 64 Q 32 84 26 92 Q 42 84 46 68 Z" fill="#2B3558" stroke="#10152A" stroke-width="1.2"/>
        <ellipse cx="54" cy="56" rx="24" ry="17" fill="url(#${u}1)" stroke="#0F1428" stroke-width="1.3" transform="rotate(-12 54 56)"/>
        <ellipse cx="53" cy="62" rx="15" ry="10" fill="url(#${u}2)" transform="rotate(-12 53 62)"/>
        <path d="M58 46 q14 -6 22 4 q-10 10 -22 4 z" fill="#232C4E" stroke="#0F1428" stroke-width="1.2"/>
        <path d="M58 46 q12 0 19 6" fill="none" stroke="#8FA1CC" stroke-width="1.6" opacity=".6"/>
        <circle cx="76" cy="38" r="12" fill="url(#${u}1)" stroke="#0F1428" stroke-width="1.3"/>
        <path d="M70 27 q4 -8 9 -3 q3 4 -2 7" fill="#232C4E" stroke="#0F1428" stroke-width="1.1"/>
        <polygon points="87,36 99,40 87,44" fill="#F2A33A" stroke="#B9741E" stroke-width="0.8"/>
        <circle cx="80" cy="35" r="2.6" fill="#fff"/><circle cx="80.6" cy="35" r="1.3" fill="#111"/>
        <path d="M46 72 l-2 10 M56 73 l1 10" stroke="#4A3524" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M40 70 q20 8 34 -2" fill="none" stroke="#F3E3C8" stroke-width="0" />`;
      },
    },

    /* 8. 학 */
    crane: {
      name: '솟아오르는 학',
      svg(u) {
        return `<defs>
          <linearGradient id="${u}1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#E6E9F2"/></linearGradient>
        </defs>
        <ellipse cx="50" cy="93" rx="24" ry="3.5" fill="#2a2a3a" opacity=".1"/>
        <path d="M18 52 Q 34 30 60 34 Q 74 36 82 26" fill="none" stroke="#F3F5FA" stroke-width="7" stroke-linecap="round"/>
        <path d="M18 52 Q 34 30 60 34 Q 74 36 82 26" fill="none" stroke="#D5DAE8" stroke-width="1.2" stroke-linecap="round" opacity=".7"/>
        <path d="M20 52 Q 30 64 46 62 Q 62 60 72 46 Q 58 54 46 52 Q 34 50 26 44 Z" fill="url(#${u}1)" stroke="#C3C9DA" stroke-width="1.3"/>
        <path d="M46 52 q14 2 24 -8 q-2 10 -12 16 q-8 4 -16 0 z" fill="#2A3350"/>
        <path d="M58 58 q6 10 2 20 M62 58 q8 8 8 18" fill="none" stroke="#3A3F55" stroke-width="2" stroke-linecap="round"/>
        <path d="M28 50 q-8 8 -18 6 q8 4 14 4 q8 -2 12 -8 z" fill="#2A3350"/>
        <circle cx="83" cy="25" r="6.5" fill="#FFFFFF" stroke="#C3C9DA" stroke-width="1.2"/>
        <circle cx="85" cy="21" r="3" fill="#D9433A"/>
        <polygon points="88,24 99,26 88,30" fill="#E3B14C" stroke="#A87A1E" stroke-width="0.7"/>
        <circle cx="85" cy="25" r="1.2" fill="#222"/>
        <path d="M26 84 q18 6 42 0 q-6 7 -21 7 q-15 0 -21 -7 z" fill="#9FB9D6" opacity=".55"/>`;
      },
    },

    /* 9. 청사초롱 */
    lantern: {
      name: '청사초롱',
      svg(u) {
        return `<defs>
          <linearGradient id="${u}1" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3C6CB4"/><stop offset=".5" stop-color="#6EA3E0"/><stop offset="1" stop-color="#2A4E8C"/></linearGradient>
          <radialGradient id="${u}2" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#FFE9A8" stop-opacity=".85"/><stop offset="1" stop-color="#FFE9A8" stop-opacity="0"/></radialGradient>
        </defs>
        <circle cx="50" cy="52" r="46" fill="url(#${u}2)"/>
        <path d="M50 4 L50 16" stroke="#B98A32" stroke-width="2.4" stroke-linecap="round"/>
        <rect x="32" y="14" width="36" height="9" rx="3" fill="#C5303A" stroke="#7E1620" stroke-width="1.2"/>
        <rect x="30" y="22" width="40" height="7" rx="2.5" fill="#E9B84A" stroke="#A97A1E" stroke-width="1"/>
        <rect x="27" y="28" width="46" height="42" rx="12" fill="url(#${u}1)" stroke="#1D3A6E" stroke-width="1.5"/>
        <path d="M36 30 q-3 20 0 38 M50 29 v40 M64 30 q3 20 0 38" fill="none" stroke="#1D3A6E" stroke-width="1.1" opacity=".45"/>
        <rect x="27" y="28" width="46" height="9" rx="4" fill="#C5303A" opacity=".92"/>
        <rect x="30" y="69" width="40" height="7" rx="2.5" fill="#E9B84A" stroke="#A97A1E" stroke-width="1"/>
        <path d="M38 78 v10 M44 78 v12 M50 78 v14 M56 78 v12 M62 78 v10" stroke="#C5303A" stroke-width="2.2" stroke-linecap="round"/>
        <circle cx="50" cy="55" r="8" fill="#FFE9A8" opacity=".5"/>
        <ellipse cx="50" cy="93" rx="24" ry="3.5" fill="#000" opacity=".14"/>`;
      },
    },

    /* 10. 방패연 */
    kite: {
      name: '방패연',
      svg(u) {
        return `<defs>
          <linearGradient id="${u}1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFDF7"/><stop offset="1" stop-color="#F1E3C4"/></linearGradient>
        </defs>
        <ellipse cx="50" cy="94" rx="22" ry="3.5" fill="#2a2a3a" opacity=".1"/>
        <path d="M50 6 Q 78 12 82 34 Q 82 62 50 82 Q 18 62 18 34 Q 22 12 50 6 Z" fill="url(#${u}1)" stroke="#B8863B" stroke-width="2"/>
        <path d="M50 8 V 80 M20 34 H 80" stroke="#B8863B" stroke-width="1.4" opacity=".8"/>
        <circle cx="50" cy="36" r="15" fill="#F7E6C2" stroke="#C99A45" stroke-width="1.4"/>
        <path d="M50 22 A 14 14 0 0 1 50 50 Z" fill="#D9463B"/>
        <path d="M50 50 A 14 14 0 0 1 50 22 Z" fill="#3E68AE"/>
        <circle cx="50" cy="36" r="5" fill="#F7E6C2"/>
        <path d="M36 62 q14 8 28 0" fill="none" stroke="#D9463B" stroke-width="2" opacity=".7"/>
        <path d="M50 82 q-4 6 2 10 q6 -4 0 -10 M52 92 q4 2 2 6" fill="none" stroke="#B8863B" stroke-width="1.8" stroke-linecap="round"/>
        <polygon points="42,84 47,86 44,90" fill="#E9B44C"/><polygon points="54,89 59,91 56,95" fill="#D9463B"/>`;
      },
    },

    /* 11. 떡국 */
    ricecake: {
      name: '따뜻한 떡국',
      svg(u) {
        return `<defs>
          <linearGradient id="${u}1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#DCE6F2"/></linearGradient>
          <radialGradient id="${u}2" cx="50%" cy="40%" r="65%"><stop offset="0" stop-color="#FBE7B8"/><stop offset="1" stop-color="#E5B45C"/></radialGradient>
        </defs>
        <ellipse cx="50" cy="89" rx="36" ry="6" fill="#3a2a12" opacity=".15"/>
        <path d="M36 20 q-6 8 2 14 q6 5 0 11 M52 16 q-7 9 1 15 q6 5 0 11 M66 22 q-5 7 2 12" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" opacity=".78"/>
        <path d="M12 54 Q 50 64 88 54 Q 84 82 50 86 Q 16 82 12 54 Z" fill="url(#${u}1)" stroke="#9FB1C8" stroke-width="1.5"/>
        <ellipse cx="50" cy="54" rx="38" ry="10" fill="url(#${u}2)" stroke="#C29236" stroke-width="1.4"/>
        <path d="M20 57 q30 10 60 0" fill="none" stroke="#3E68AE" stroke-width="3" stroke-linecap="round" opacity=".55" stroke-dasharray="2 5"/>
        <g fill="#FFFDF5" stroke="#D8C7A4" stroke-width="1">
          <ellipse cx="36" cy="52" rx="9" ry="4" transform="rotate(-18 36 52)"/>
          <ellipse cx="52" cy="55" rx="9" ry="4" transform="rotate(12 52 55)"/>
          <ellipse cx="64" cy="50" rx="7" ry="3.6" transform="rotate(20 64 50)"/>
        </g>
        <path d="M40 55 q10 3 20 0" fill="none" stroke="#F1D06A" stroke-width="3" stroke-linecap="round"/>
        <circle cx="56" cy="48" r="1.8" fill="#4E8C4A"/><circle cx="44" cy="48" r="1.6" fill="#4E8C4A"/><circle cx="66" cy="54" r="1.6" fill="#4E8C4A"/>
        <path d="M24 70 q26 10 52 0" fill="none" stroke="#7A93B5" stroke-width="1.3" opacity=".6"/>`;
      },
    },

    /* 12. 복조리 */
    basket: {
      name: '복조리',
      svg(u) {
        return `<defs>
          <linearGradient id="${u}1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#EBCB92"/><stop offset="1" stop-color="#B98A4C"/></linearGradient>
          <linearGradient id="${u}2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE9A8"/><stop offset="1" stop-color="#E0A93A"/></linearGradient>
        </defs>
        <ellipse cx="50" cy="93" rx="33" ry="4.5" fill="#3a2a12" opacity=".15"/>
        <path d="M26 48 Q 50 4 74 48" fill="none" stroke="#A9793F" stroke-width="4.2" stroke-linecap="round"/>
        <path d="M26 48 Q 50 10 74 48" fill="none" stroke="#E3BE82" stroke-width="1.4" stroke-linecap="round" opacity=".8"/>
        <g fill="url(#${u}2)" stroke="#B47F20" stroke-width="1.2">
          <circle cx="34" cy="46" r="8"/><circle cx="50" cy="40" r="8.5"/><circle cx="66" cy="46" r="8"/>
        </g>
        <circle cx="34" cy="46" r="2.6" fill="#FFF3C4"/><circle cx="50" cy="40" r="2.8" fill="#FFF3C4"/><circle cx="66" cy="46" r="2.6" fill="#FFF3C4"/>
        <path d="M14 52 Q 50 62 86 52 L 78 84 Q 50 94 22 84 Z" fill="url(#${u}1)" stroke="#8E6430" stroke-width="1.6"/>
        <path d="M17 60 q33 10 66 0 M19 68 q31 10 62 0 M21 76 q29 9 58 0 M45 54 v36 M58 56 v32 M33 56 v32" fill="none" stroke="#8E6430" stroke-width="1.3" opacity=".55"/>
        <path d="M14 52 Q 50 62 86 52" fill="none" stroke="#F8E3B2" stroke-width="3.4" stroke-linecap="round"/>
        <path d="M60 58 q10 -4 16 2 q-8 8 -16 -2 z" fill="#D9463B"/><circle cx="68" cy="59" r="2.2" fill="#F6C453"/>`;
      },
    },

    /* 13. 귤 */
    tangerine: {
      name: '새콤달콤 귤',
      svg(u) {
        return `<defs><radialGradient id="${u}1" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#FFD08A"/><stop offset=".55" stop-color="#FA9A3C"/><stop offset="1" stop-color="#DD6A20"/></radialGradient></defs>
        <ellipse cx="50" cy="92" rx="29" ry="4.5" fill="#5a2e12" opacity=".14"/>
        <circle cx="50" cy="56" r="32" fill="url(#${u}1)" stroke="#C25A18" stroke-width="1.5"/>
        <path d="M50 24 q2 -12 12 -14 q-2 10 -10 15" fill="#3F7F4B" stroke="#2A5A34" stroke-width="1.2"/>
        <path d="M50 24 q-10 -8 -17 -4 q6 8 16 7" fill="#5A9C5E" stroke="#2A5A34" stroke-width="1.1"/>
        <circle cx="50" cy="25" r="3.2" fill="#6B4A22"/>
        <ellipse cx="38" cy="42" rx="10" ry="6" fill="#fff" opacity=".35" transform="rotate(-32 38 42)"/>
        <g fill="#C25A18" opacity=".35"><circle cx="60" cy="50" r="1.1"/><circle cx="66" cy="60" r="1.1"/><circle cx="56" cy="66" r="1.1"/><circle cx="44" cy="62" r="1.1"/><circle cx="70" cy="48" r="1"/></g>`;
      },
    },

    /* 14. 감 */
    persimmon: {
      name: '홍시 감',
      svg(u) {
        return `<defs><radialGradient id="${u}1" cx="38%" cy="30%" r="80%"><stop offset="0" stop-color="#FFC27A"/><stop offset=".55" stop-color="#F47A32"/><stop offset="1" stop-color="#C9451A"/></radialGradient></defs>
        <ellipse cx="50" cy="92" rx="30" ry="4.5" fill="#5a2e12" opacity=".14"/>
        <path d="M18 58 q0 -26 32 -26 q32 0 32 26 q0 24 -32 24 q-32 0 -32 -24 z" fill="url(#${u}1)" stroke="#B03C16" stroke-width="1.5"/>
        <path d="M50 32 q-4 -12 2 -16" fill="none" stroke="#6B4A22" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M50 36 q-12 -7 -21 -2 q7 7 19 6 q6 0 10 -4 q12 -5 20 0 q-7 7 -19 6 q-5 0 -9 -6 z" fill="#5A8C45" stroke="#3A6230" stroke-width="1.2"/>
        <ellipse cx="36" cy="50" rx="10" ry="6" fill="#fff" opacity=".32" transform="rotate(-30 36 50)"/>
        <path d="M32 74 q18 6 36 0" fill="none" stroke="#B03C16" stroke-width="1.4" opacity=".4"/>`;
      },
    },

    /* 15. 금화 */
    coin: {
      name: '반짝 금화',
      svg(u) {
        return `<defs>
          <radialGradient id="${u}1" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#FFF2B8"/><stop offset=".5" stop-color="#F5C648"/><stop offset="1" stop-color="#C48A1E"/></radialGradient>
        </defs>
        <ellipse cx="50" cy="93" rx="28" ry="4" fill="#5a3c10" opacity=".14"/>
        <circle cx="50" cy="52" r="36" fill="url(#${u}1)" stroke="#A8751A" stroke-width="2"/>
        <circle cx="50" cy="52" r="29" fill="none" stroke="#B8831E" stroke-width="1.5"/>
        <rect x="41" y="43" width="18" height="18" rx="2.5" fill="#FFF6D2" stroke="#A8751A" stroke-width="2"/>
        <text x="50" y="33" text-anchor="middle" font-size="10" font-weight="800" fill="#9A6A14" font-family="'Noto Serif CJK KR', serif">福</text>
        <ellipse cx="36" cy="34" rx="10" ry="4.5" fill="#fff" opacity=".5" transform="rotate(-35 36 34)"/>
        <path d="M74 16 l2.6 6.4 6.4 2.6 -6.4 2.6 -2.6 6.4 -2.6 -6.4 -6.4 -2.6 6.4 -2.6 z" fill="#FFE9A8" stroke="#D9A43C" stroke-width="0.8"/>
        <path d="M14 70 l1.8 4.4 4.4 1.8 -4.4 1.8 -1.8 4.4 -1.8 -4.4 -4.4 -1.8 4.4 -1.8 z" fill="#FFE9A8"/>`;
      },
    },

    /* 16. 붉은 리본 */
    ribbon: {
      name: '붉은 리본',
      svg(u) {
        return `<defs><linearGradient id="${u}1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F2615A"/><stop offset=".6" stop-color="#D22B36"/><stop offset="1" stop-color="#9A1626"/></linearGradient></defs>
        <ellipse cx="50" cy="93" rx="27" ry="4" fill="#5a1218" opacity=".14"/>
        <path d="M50 46 Q 12 14 8 38 Q 5 62 44 58 Z" fill="url(#${u}1)" stroke="#8C1220" stroke-width="1.4"/>
        <path d="M50 46 Q 88 14 92 38 Q 95 62 56 58 Z" fill="url(#${u}1)" stroke="#8C1220" stroke-width="1.4"/>
        <path d="M46 56 Q 32 70 20 92 Q 38 84 50 66 Z" fill="#B81F2C" stroke="#8C1220" stroke-width="1.3"/>
        <path d="M54 56 Q 68 70 80 92 Q 62 84 50 66 Z" fill="#B81F2C" stroke="#8C1220" stroke-width="1.3"/>
        <rect x="41" y="42" width="18" height="18" rx="6" fill="#E4404A" stroke="#8C1220" stroke-width="1.4"/>
        <path d="M22 34 q10 -6 22 8 M78 34 q-10 -6 -22 8" fill="none" stroke="#FFC9B8" stroke-width="2" stroke-linecap="round" opacity=".6"/>`;
      },
    },

    /* 17. 한옥 기와 */
    hanok: {
      name: '한옥 기와',
      svg(u) {
        return `<defs>
          <linearGradient id="${u}1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4E5A72"/><stop offset="1" stop-color="#232C42"/></linearGradient>
          <linearGradient id="${u}2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8A5A38"/><stop offset="1" stop-color="#5C3A22"/></linearGradient>
        </defs>
        <ellipse cx="50" cy="93" rx="36" ry="4" fill="#1b1b2a" opacity=".16"/>
        <rect x="20" y="70" width="60" height="14" fill="url(#${u}2)"/>
        <path d="M30 70 v14 M42 70 v14 M54 70 v14 M66 70 v14" stroke="#3F2714" stroke-width="2" opacity=".5"/>
        <path d="M4 68 Q 16 60 26 48 Q 50 30 74 48 Q 84 60 96 68 Q 82 66 74 62 Q 50 52 26 62 Q 18 66 4 68 Z" fill="url(#${u}1)" stroke="#141B2C" stroke-width="1.6"/>
        <path d="M26 48 Q 50 30 74 48" fill="none" stroke="#8E9AB5" stroke-width="2" opacity=".65"/>
        <path d="M32 54 L 34 64 M42 46 L 43 58 M52 44 L 52 56 M62 46 L 61 58 M70 53 L 68 63" stroke="#7C88A4" stroke-width="1.8" opacity=".65" stroke-linecap="round"/>
        <path d="M14 64 Q 22 56 30 46 Q 50 32 70 46 Q 78 56 86 64" fill="none" stroke="#FFFFFF" stroke-width="3.2" opacity=".85" stroke-linecap="round"/>
        <circle cx="50" cy="36" r="3.4" fill="#D9B25F"/>
        <path d="M48 70 q2 -4 4 0 q2 4 4 0" fill="none" stroke="#D9B25F" stroke-width="1.8"/>`;
      },
    },

    /* 18. 보름달 */
    fullmoon: {
      name: '보름달',
      svg(u) {
        return `<defs>
          <radialGradient id="${u}1" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#FFF6CF"/><stop offset=".55" stop-color="#FBE29A"/><stop offset="1" stop-color="#F3CB68"/></radialGradient>
          <radialGradient id="${u}2" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#FFE9A8" stop-opacity=".55"/><stop offset="1" stop-color="#FFE9A8" stop-opacity="0"/></radialGradient>
        </defs>
        <circle cx="50" cy="50" r="48" fill="url(#${u}2)"/>
        <circle cx="50" cy="50" r="32" fill="url(#${u}1)" stroke="#E6B94E" stroke-width="1.4"/>
        <g fill="#E8C36A" opacity=".45"><circle cx="40" cy="42" r="6"/><circle cx="62" cy="34" r="4"/><circle cx="58" cy="60" r="7"/><circle cx="36" cy="62" r="3.4"/></g>
        <circle cx="50" cy="50" r="32" fill="none" stroke="#FFF9E0" stroke-width="1.2" opacity=".6"/>
        <path d="M16 20 l1.8 4.4 4.4 1.8 -4.4 1.8 -1.8 4.4 -1.8 -4.4 -4.4 -1.8 4.4 -1.8 z" fill="#FFE9A8"/>
        <path d="M82 70 l1.6 4 4 1.6 -4 1.6 -1.6 4 -1.6 -4 -4 -1.6 4 -1.6 z" fill="#FFE9A8"/>
        <circle cx="76" cy="18" r="1.8" fill="#FFE9A8"/><circle cx="20" cy="76" r="1.6" fill="#FFE9A8"/>`;
      },
    },

    /* 19. 초승달 */
    crescent: {
      name: '초승달',
      svg(u) {
        return `<defs><linearGradient id="${u}1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF3BC"/><stop offset="1" stop-color="#EFC255"/></linearGradient></defs>
        <ellipse cx="50" cy="93" rx="22" ry="3.5" fill="#2a2a44" opacity=".12"/>
        <path d="M64 12 A 38 38 0 1 0 86 62 A 30 30 0 1 1 64 12 Z" fill="url(#${u}1)" stroke="#D9A93C" stroke-width="1.5"/>
        <path d="M78 24 l2.2 5.4 5.4 2.2 -5.4 2.2 -2.2 5.4 -2.2 -5.4 -5.4 -2.2 5.4 -2.2 z" fill="#FFE9A8"/>
        <path d="M80 62 l1.6 4 4 1.6 -4 1.6 -1.6 4 -1.6 -4 -4 -1.6 4 -1.6 z" fill="#FFE9A8"/>
        <circle cx="70" cy="82" r="1.8" fill="#FFE9A8"/>`;
      },
    },

    /* 20. 불꽃 */
    firework: {
      name: '새해 불꽃',
      svg(u) {
        const cols = ['#FFD76A', '#FF8A6B', '#7FC8F8', '#FFB3D1'];
        let s = `<ellipse cx="50" cy="94" rx="20" ry="3" fill="#000" opacity=".14"/>`;
        for (let i = 0; i < 18; i++) {
          const a = i * 20;
          const c = cols[i % cols.length];
          const [x1, y1] = pol(50, 48, 12, a);
          const [x2, y2] = pol(50, 48, i % 2 ? 34 : 42, a);
          s += `<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" stroke="${c}" stroke-width="${i % 2 ? 1.8 : 2.6}" stroke-linecap="round"/>`;
          s += `<circle cx="${f(x2)}" cy="${f(y2)}" r="${i % 2 ? 1.6 : 2.4}" fill="${c}"/>`;
          const [x3, y3] = pol(50, 48, 46, a + 10);
          s += `<circle cx="${f(x3)}" cy="${f(y3)}" r="1.3" fill="${c}" opacity=".8"/>`;
        }
        s += `<circle cx="50" cy="48" r="7" fill="#FFF3C4"/><circle cx="50" cy="48" r="11" fill="none" stroke="#FFF3C4" stroke-width="1.4" opacity=".7"/>`;
        return s;
      },
    },

    /* 21. 금별 */
    star: {
      name: '금빛 별',
      svg(u) {
        return `<defs><linearGradient id="${u}1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF6C2"/><stop offset=".55" stop-color="#F8CA4E"/><stop offset="1" stop-color="#D99A28"/></linearGradient></defs>
        <ellipse cx="50" cy="93" rx="18" ry="3" fill="#5a3c10" opacity=".12"/>
        <polygon points="${starPts(50, 48, 40, 17, 5)}" fill="url(#${u}1)" stroke="#C08A1E" stroke-width="1.6" stroke-linejoin="round"/>
        <polygon points="${starPts(50, 48, 22, 9, 5)}" fill="#FFF3C4" opacity=".55"/>
        <path d="M80 14 l2.2 5.4 5.4 2.2 -5.4 2.2 -2.2 5.4 -2.2 -5.4 -5.4 -2.2 5.4 -2.2 z" fill="#FFF6C2" stroke="#D9A43C" stroke-width="0.8"/>`;
      },
    },

    /* 22. 하트 */
    heart: {
      name: '복담긴 하트',
      svg(u) {
        return `<defs><radialGradient id="${u}1" cx="35%" cy="28%" r="85%"><stop offset="0" stop-color="#FF9D9D"/><stop offset=".5" stop-color="#ED4B5C"/><stop offset="1" stop-color="#B61F3A"/></radialGradient></defs>
        <ellipse cx="50" cy="93" rx="24" ry="3.6" fill="#5a1218" opacity=".13"/>
        <path d="M50 84 Q 10 56 10 32 Q 10 12 29 12 Q 43 12 50 26 Q 57 12 71 12 Q 90 12 90 32 Q 90 56 50 84 Z" fill="url(#${u}1)" stroke="#99152C" stroke-width="1.5"/>
        <ellipse cx="32" cy="31" rx="9" ry="5.5" fill="#fff" opacity=".32" transform="rotate(-32 32 31)"/>
        <circle cx="72" cy="24" r="3" fill="#FFD1D1" opacity=".8"/>`;
      },
    },

    /* 23. 윷가락 */
    yut: {
      name: '윷가락',
      svg(u) {
        return `<defs>
          <linearGradient id="${u}1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F6DFAE"/><stop offset="1" stop-color="#C99B5A"/></linearGradient>
        </defs>
        <ellipse cx="50" cy="92" rx="32" ry="4.5" fill="#4a3212" opacity=".15"/>
        <g stroke="#8E6430" stroke-width="1.4">
          <g transform="rotate(-24 50 50)"><rect x="18" y="38" width="64" height="13" rx="6.5" fill="url(#${u}1)"/><path d="M26 44.5 h48" stroke="#A5763C" stroke-width="1" opacity=".6"/></g>
          <g transform="rotate(8 50 50)"><rect x="18" y="56" width="64" height="13" rx="6.5" fill="url(#${u}1)"/><path d="M26 62.5 h48" stroke="#A5763C" stroke-width="1" opacity=".6"/></g>
          <g transform="rotate(30 50 50)"><rect x="22" y="66" width="58" height="12" rx="6" fill="url(#${u}1)"/></g>
          <g transform="rotate(-55 50 50)"><rect x="48" y="20" width="46" height="12" rx="6" fill="url(#${u}1)"/>
            <path d="M52 26 h8 M64 26 h8 M76 26 h8" stroke="#C5303A" stroke-width="2.4" stroke-linecap="round" opacity=".85"/>
          </g>
        </g>
        <path d="M70 78 q10 -6 16 0 q-6 8 -16 0 z" fill="#D9463B"/><circle cx="78" cy="77" r="2.4" fill="#F6C453"/>`;
      },
    },

    /* 24. 유자차 */
    teacup: {
      name: '따뜻한 유자차',
      svg(u) {
        return `<defs>
          <linearGradient id="${u}1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE08A"/><stop offset="1" stop-color="#E9A93C"/></linearGradient>
          <linearGradient id="${u}2" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".9"/><stop offset=".5" stop-color="#F4EFE2" stop-opacity=".55"/><stop offset="1" stop-color="#FFFFFF" stop-opacity=".8"/></linearGradient>
        </defs>
        <ellipse cx="50" cy="90" rx="36" ry="5" fill="#3a2a12" opacity=".15"/>
        <ellipse cx="50" cy="84" rx="34" ry="6.5" fill="#F5EFE3" stroke="#D2C3A8" stroke-width="1.4"/>
        <path d="M22 40 L 78 40 L 70 80 Q 69 84 64 84 L 36 84 Q 31 84 30 80 Z" fill="url(#${u}2)" stroke="#C9BFA9" stroke-width="1.5"/>
        <path d="M25 50 L 75 50 L 69 78 Q 68 81 64 81 L 36 81 Q 32 81 31 78 Z" fill="url(#${u}1)" opacity=".92"/>
        <path d="M78 48 q14 2 12 14 q-2 10 -14 8" fill="none" stroke="#C9BFA9" stroke-width="4" stroke-linecap="round"/>
        <circle cx="48" cy="58" r="9" fill="#FFD76A" stroke="#D99A28" stroke-width="1.3"/>
        <path d="M48 49 v18 M39 58 h18 M42 52 l12 12 M54 52 l-12 12" stroke="#D99A28" stroke-width="1" opacity=".7"/>
        <circle cx="63" cy="68" r="5" fill="#FFE9A8" stroke="#D99A28" stroke-width="1.1"/>
        <path d="M32 30 q-5 7 1 12 M48 24 q-6 8 1 14 M64 30 q-5 7 1 12" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8"/>
        <ellipse cx="35" cy="44" rx="6" ry="3" fill="#fff" opacity=".5"/>`;
      },
    },

    /* 25. 부채 */
    fan: {
      name: '황금 부채',
      svg(u) {
        let ribs = '';
        for (let i = 0; i <= 8; i++) {
          const a = 205 + i * (130 / 8);
          const [x, y] = pol(50, 84, 70, a - 180 + 360);
          const [x1, y1] = pol(50, 84, 70, a);
          ribs += `<line x1="50" y1="84" x2="${f(x1)}" y2="${f(y1)}" stroke="#B98A3C" stroke-width="1.5" opacity=".65"/>`;
        }
        return `<defs><linearGradient id="${u}1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF9E6"/><stop offset=".6" stop-color="#F8E3AE"/><stop offset="1" stop-color="#E8C377"/></linearGradient></defs>
        <ellipse cx="50" cy="93" rx="24" ry="3.5" fill="#4a3212" opacity=".13"/>
        <path d="M50 84 L 10 56 A 58 58 0 0 1 90 56 Z" fill="url(#${u}1)" stroke="#B98A3C" stroke-width="1.8"/>
        <path d="M50 84 L 16 60 A 50 50 0 0 1 84 60 Z" fill="none" stroke="#D9B25F" stroke-width="1.2" opacity=".8"/>
        ${ribs}
        <circle cx="50" cy="46" r="7" fill="#F3B95A" opacity=".85"/>
        <path d="M26 66 q10 -12 20 -6 q8 4 16 -2 q8 -4 14 4" fill="none" stroke="#6E8C6A" stroke-width="2.4" stroke-linecap="round" opacity=".75"/>
        <path d="M44 68 q6 -8 12 0" fill="none" stroke="#3E68AE" stroke-width="2" opacity=".6"/>
        <circle cx="50" cy="84" r="4" fill="#B98A3C"/><circle cx="50" cy="84" r="1.6" fill="#FFF3C4"/>
        <path d="M50 88 q-4 6 0 8 q4 -2 0 -8" fill="#D9463B"/>`;
      },
    },

    /* 26. 사진 액자 */
    frame: {
      name: '사진 액자',
      svg(u) {
        return `<defs>
          <linearGradient id="${u}1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F7DC96"/><stop offset=".5" stop-color="#D9A845"/><stop offset="1" stop-color="#A97A22"/></linearGradient>
          <linearGradient id="${u}2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DFF0FA"/><stop offset="1" stop-color="#FBE9C8"/></linearGradient>
        </defs>
        <ellipse cx="50" cy="93" rx="30" ry="4" fill="#3a2a12" opacity=".15"/>
        <g transform="rotate(-3 50 50)">
          <rect x="10" y="12" width="80" height="72" rx="5" fill="url(#${u}1)" stroke="#8E6418" stroke-width="1.8"/>
          <rect x="19" y="21" width="62" height="54" rx="2" fill="url(#${u}2)" stroke="#8E6418" stroke-width="1.2"/>
          <circle cx="38" cy="38" r="7" fill="#F8C25A"/>
          <path d="M22 68 L 40 46 L 52 60 L 62 50 L 78 68 Z" fill="#7FAE8C"/>
          <path d="M22 68 L 40 46 L 46 54 L 34 68 Z" fill="#5A8C6E"/>
          <path d="M24 18 l5 -5 M76 18 l-5 -5 M24 78 l5 5 M76 78 l-5 5" stroke="#FFF3C4" stroke-width="2" stroke-linecap="round"/>
        </g>
        <path d="M14 18 L 34 16 L 30 26 Z" fill="#E88A9A" opacity=".85"/>
        <path d="M66 16 L 86 20 L 82 26 Z" fill="#7FB6D9" opacity=".85"/>`;
      },
    },

    /* 27. 두루마리 편지 */
    scroll: {
      name: '두루마리 편지',
      svg(u) {
        return `<defs>
          <linearGradient id="${u}1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFDF4"/><stop offset="1" stop-color="#F0E2C2"/></linearGradient>
          <linearGradient id="${u}2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#A9744A"/><stop offset="1" stop-color="#6E4528"/></linearGradient>
        </defs>
        <ellipse cx="50" cy="92" rx="36" ry="4" fill="#3a2a12" opacity=".15"/>
        <rect x="12" y="22" width="76" height="56" rx="3" fill="url(#${u}1)" stroke="#C9B58C" stroke-width="1.4"/>
        <rect x="8" y="16" width="10" height="68" rx="5" fill="url(#${u}2)" stroke="#4E3018" stroke-width="1.2"/>
        <rect x="82" y="16" width="10" height="68" rx="5" fill="url(#${u}2)" stroke="#4E3018" stroke-width="1.2"/>
        <circle cx="13" cy="11" r="4" fill="#C9915A" stroke="#4E3018" stroke-width="1"/><circle cx="13" cy="89" r="4" fill="#C9915A" stroke="#4E3018" stroke-width="1"/>
        <circle cx="87" cy="11" r="4" fill="#C9915A" stroke="#4E3018" stroke-width="1"/><circle cx="87" cy="89" r="4" fill="#C9915A" stroke="#4E3018" stroke-width="1"/>
        <path d="M24 34 h38 M24 43 h48 M24 52 h44 M24 61 h30" stroke="#8C7A5C" stroke-width="2" stroke-linecap="round" opacity=".55"/>
        <rect x="66" y="56" width="13" height="13" rx="2" fill="#C5303A"/><text x="72.5" y="66" text-anchor="middle" font-size="9" fill="#FFE9A8" font-family="'Noto Serif CJK KR', serif" font-weight="700">福</text>
        <path d="M50 22 v56" stroke="#D9463B" stroke-width="3" opacity=".85"/><path d="M44 46 q6 -8 12 0 q-6 8 -12 0 z" fill="#D9463B"/>`;
      },
    },

    /* 28. 눈꽃 */
    snowflake: {
      name: '눈꽃',
      svg(u) {
        let arms = '';
        for (let i = 0; i < 6; i++) {
          const a = i * 60;
          const [x1, y1] = pol(50, 50, 8, a);
          const [x2, y2] = pol(50, 50, 42, a);
          arms += `<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" stroke="#7FB9E6" stroke-width="3" stroke-linecap="round"/>`;
          for (const d of [20, 30]) {
            for (const s of [-1, 1]) {
              const [bx, by] = pol(50, 50, d, a);
              const [ex, ey] = pol(bx, by, 9, a + s * 55);
              arms += `<line x1="${f(bx)}" y1="${f(by)}" x2="${f(ex)}" y2="${f(ey)}" stroke="#A9D4F2" stroke-width="2.2" stroke-linecap="round"/>`;
            }
          }
        }
        return `<defs><radialGradient id="${u}1" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#D8EEFB"/></radialGradient></defs>
        <ellipse cx="50" cy="93" rx="18" ry="3" fill="#1b2b4a" opacity=".12"/>
        ${arms}
        <circle cx="50" cy="50" r="9" fill="url(#${u}1)" stroke="#7FB9E6" stroke-width="2"/>
        <circle cx="50" cy="50" r="3" fill="#F6C453"/>`;
      },
    },

    /* 29. 모란 */
    peony: {
      name: '모란 꽃',
      svg(u) {
        let outer = '', inner = '';
        for (let i = 0; i < 8; i++) {
          const [x, y] = pol(50, 46, 24, i * 45);
          outer += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="15" ry="11" fill="#F9A7B8" stroke="#D95C7E" stroke-width="1.2" transform="rotate(${i * 45 + 90} ${f(x)} ${f(y)})"/>`;
        }
        for (let i = 0; i < 6; i++) {
          const [x, y] = pol(50, 46, 13, i * 60 + 30);
          inner += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="11" ry="8.5" fill="#F47C99" stroke="#C9436A" stroke-width="1.1" transform="rotate(${i * 60 + 120} ${f(x)} ${f(y)})"/>`;
        }
        return `<defs><radialGradient id="${u}1" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#FFE9A8"/><stop offset="1" stop-color="#F3B95A"/></radialGradient></defs>
        <ellipse cx="50" cy="93" rx="28" ry="4" fill="#5a1228" opacity=".12"/>
        <path d="M22 76 q-14 -6 -14 -20 q14 2 16 16 z" fill="#5A8C5E" stroke="#3A6230" stroke-width="1.2"/>
        <path d="M78 76 q14 -6 14 -20 q-14 2 -16 16 z" fill="#5A8C5E" stroke="#3A6230" stroke-width="1.2"/>
        <path d="M50 88 q-8 -14 0 -24 q8 10 0 24 z" fill="#6E9C6A" stroke="#3A6230" stroke-width="1.1"/>
        ${outer}${inner}
        <circle cx="50" cy="46" r="12" fill="url(#${u}1)" stroke="#D99A28" stroke-width="1.2"/>
        <g fill="#FFF3C4"><circle cx="46" cy="43" r="1.6"/><circle cx="54" cy="43" r="1.6"/><circle cx="50" cy="50" r="1.8"/><circle cx="45" cy="50" r="1.4"/><circle cx="55" cy="50" r="1.4"/></g>`;
      },
    },

    /* 30. 소원 등불 */
    lamp: {
      name: '소원 등불',
      svg(u) {
        return `<defs>
          <radialGradient id="${u}1" cx="50%" cy="60%" r="55%"><stop offset="0" stop-color="#FFF0B8" stop-opacity=".9"/><stop offset="1" stop-color="#FFD76A" stop-opacity="0"/></radialGradient>
          <linearGradient id="${u}2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF6DD"/><stop offset=".6" stop-color="#FFD488"/><stop offset="1" stop-color="#F2A64E"/></linearGradient>
        </defs>
        <circle cx="50" cy="52" r="48" fill="url(#${u}1)"/>
        <ellipse cx="50" cy="94" rx="22" ry="3.5" fill="#2a2a44" opacity=".14"/>
        <path d="M32 26 Q 50 14 68 26 L 76 72 Q 50 84 24 72 Z" fill="url(#${u}2)" stroke="#D9923C" stroke-width="1.6"/>
        <path d="M32 26 Q 50 34 68 26 M26 60 Q 50 68 74 60" fill="none" stroke="#E3A856" stroke-width="1.4" opacity=".7"/>
        <path d="M50 66 q-7 8 0 16 q7 -8 0 -16 z" fill="#FF8A3C"/><path d="M50 72 q-3 4 0 8 q3 -4 0 -8 z" fill="#FFF3C4"/>
        <path d="M38 80 l6 8 M62 80 l-6 8 M50 82 v9" stroke="#B9741E" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M76 14 l1.8 4.4 4.4 1.8 -4.4 1.8 -1.8 4.4 -1.8 -4.4 -4.4 -1.8 4.4 -1.8 z" fill="#FFE9A8"/>
        <circle cx="16" cy="30" r="2" fill="#FFE9A8"/><circle cx="84" cy="46" r="1.6" fill="#FFE9A8"/>`;
      },
    },

    /* 31. 폭죽 스파클러 */
    sparkler: {
      name: '스파클러 폭죽',
      svg(u) {
        let sparks = '';
        for (let i = 0; i < 14; i++) {
          const a = i * (360 / 14);
          const [x1, y1] = pol(52, 40, 8, a);
          const [x2, y2] = pol(52, 40, i % 2 ? 22 : 30, a);
          sparks += `<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" stroke="${i % 3 === 0 ? '#FF9A6B' : '#FFD76A'}" stroke-width="2.4" stroke-linecap="round"/>`;
          const [x3, y3] = pol(52, 40, 34, a + 8);
          sparks += `<circle cx="${f(x3)}" cy="${f(y3)}" r="1.5" fill="#FFF3C4"/>`;
        }
        return `<defs><radialGradient id="${u}1" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#FFF6D2" stop-opacity=".95"/><stop offset="1" stop-color="#FFD76A" stop-opacity="0"/></radialGradient></defs>
        <circle cx="52" cy="40" r="34" fill="url(#${u}1)"/>
        ${sparks}
        <circle cx="52" cy="40" r="7" fill="#FFF6D2" stroke="#F6B93B" stroke-width="1.4"/>
        <path d="M52 44 L 22 90" stroke="#8A7A66" stroke-width="4" stroke-linecap="round"/>
        <path d="M52 44 L 22 90" stroke="#C9B9A4" stroke-width="1.4" stroke-linecap="round"/>
        <path d="M74 68 l1.6 4 4 1.6 -4 1.6 -1.6 4 -1.6 -4 -4 -1.6 4 -1.6 z" fill="#FFE9A8"/>`;
      },
    },

    /* 32. 복 씰 */
    bokseal: {
      name: '복 씰 스탬프',
      svg(u) {
        return `<defs>
          <linearGradient id="${u}1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#E9484E"/><stop offset=".55" stop-color="#C52832"/><stop offset="1" stop-color="#8E1622"/></linearGradient>
        </defs>
        <ellipse cx="50" cy="93" rx="24" ry="3.6" fill="#5a1218" opacity=".16"/>
        <g transform="rotate(-6 50 50)">
          <rect x="14" y="14" width="72" height="72" rx="12" fill="url(#${u}1)" stroke="#7E1220" stroke-width="1.8"/>
          <rect x="20" y="20" width="60" height="60" rx="8" fill="none" stroke="#FFD76A" stroke-width="2.2"/>
          <rect x="25" y="25" width="50" height="50" rx="5" fill="none" stroke="#FFD76A" stroke-width="1" stroke-dasharray="2 3" opacity=".8"/>
          <text x="50" y="67" text-anchor="middle" font-size="42" font-weight="900" fill="#FFE08A" stroke="#B47F20" stroke-width="0.6" font-family="'Noto Serif CJK KR', Georgia, serif">福</text>
          <path d="M22 26 q10 -8 24 -8" fill="none" stroke="#FFD1C4" stroke-width="2.4" stroke-linecap="round" opacity=".55"/>
        </g>`;
      },
    },
  };

  global.DECO = DECO;
  global.DECO_KEYS = Object.keys(DECO);
  global.DECO_HELPERS = { pol, f, P, blossom, starPts };
})(window);
