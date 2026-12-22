/* =========================================================
   반짝이는 새해 팝업 연하장 — Web Audio 배경음악 신디사이저
   외부 오디오 파일 없이 직접 합성하는 따뜻한 오르골·국악풍 멜로디
   ========================================================= */
(function (global) {
  'use strict';

  const NOTE = {
    D2: 73.42, A2: 110.0, D3: 146.83, G3: 196.0, A3: 220.0, B3: 246.94,
    D4: 293.66, E4: 329.63, 'F#4': 369.99, G4: 392.0, A4: 440.0, B4: 493.88,
    D5: 587.33, E5: 659.25, 'F#5': 739.99, A5: 880.0, D6: 1174.66,
  };

  // D 장조 펜타토닉(솔라도레미) 느낌의 잔잔한 오르골 선율 — 2소절 24박
  const MELODY = [
    ['A4', 1], ['B4', 0.5], ['D5', 0.5], ['B4', 1], ['A4', 1], ['F#4', 2],
    ['E4', 1], ['F#4', 1], ['A4', 1.5], ['B4', 0.5], ['A4', 2],
    ['D5', 1], ['D5', 0.5], ['E5', 0.5], ['D5', 1], ['B4', 1], ['A4', 2],
    ['F#4', 1], ['A4', 1], ['B4', 1.5], ['A4', 0.5], ['D4', 2],
  ];
  const BEAT = 0.68;

  let ctx = null;
  let master = null;
  let input = null;
  let delay = null;
  let timer = null;
  let playing = false;
  let volume = 0.65;
  let nextTime = 0;
  let idx = 0;
  let padNodes = [];

  function ensureCtx() {
    if (ctx) return;
    const AC = global.AudioContext || global.webkitAudioContext;
    ctx = new AC();
    input = ctx.createGain();
    input.gain.value = 0.9;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 2800;
    filter.Q.value = 0.6;

    master = ctx.createGain();
    master.gain.value = 0;

    // 은은한 메아리
    delay = ctx.createDelay(1.0);
    delay.delayTime.value = 0.34;
    const fb = ctx.createGain();
    fb.gain.value = 0.26;
    const wet = ctx.createGain();
    wet.gain.value = 0.3;

    input.connect(filter);
    filter.connect(master);
    filter.connect(delay);
    delay.connect(fb);
    fb.connect(delay);
    delay.connect(wet);
    wet.connect(master);
    master.connect(ctx.destination);
  }

  function playNote(time, freq, beats, gainScale) {
    const g = ctx.createGain();
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);

    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, time);
    const g2 = ctx.createGain();

    // 아주 살짝 올라갔다 내려오는 오르골 느낌
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 5.2;
    const lfoG = ctx.createGain();
    lfoG.gain.value = freq * 0.0025;
    lfo.connect(lfoG);
    lfoG.connect(osc.frequency);

    const dur = Math.min(2.4, beats * BEAT * 1.5 + 0.4);
    const peak = (gainScale == null ? 0.5 : gainScale);
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(peak, time + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0008, time + dur);
    g2.gain.setValueAtTime(0.0001, time);
    g2.gain.linearRampToValueAtTime(peak * 0.16, time + 0.01);
    g2.gain.exponentialRampToValueAtTime(0.0004, time + dur * 0.6);

    osc.connect(g);
    osc2.connect(g2);
    g.connect(input);
    g2.connect(input);

    osc.start(time);
    osc2.start(time);
    lfo.start(time);
    osc.stop(time + dur + 0.06);
    osc2.stop(time + dur + 0.06);
    lfo.stop(time + dur + 0.06);
  }

  function playPad(time, freq, dur, level) {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(level, time + 1.4);
    g.gain.linearRampToValueAtTime(level, time + dur - 1.2);
    g.gain.linearRampToValueAtTime(0.0001, time + dur);
    osc.connect(g);
    g.connect(input);
    osc.start(time);
    osc.stop(time + dur + 0.1);
    padNodes.push(osc);
  }

  function scheduleLoop(startTime) {
    let t = startTime;
    let cum = 0;
    for (let i = 0; i < MELODY.length; i++) {
      const [name, beats] = MELODY[i];
      playNote(t, NOTE[name], beats);
      if (i === 0) {
        playPad(t, NOTE.D3, BEAT * 12, 0.075);
        playPad(t, NOTE.A3, BEAT * 12, 0.05);
      }
      if (i === 5) {
        playPad(t, NOTE.B3, BEAT * 6, 0.05);
      }
      if (i === 11) {
        playPad(t, NOTE.D3, BEAT * 12, 0.075);
        playPad(t, NOTE.A3, BEAT * 12, 0.05);
      }
      if (i === 16) {
        playPad(t, NOTE.G3, BEAT * 6, 0.055);
        playPad(t, NOTE.B3, BEAT * 6, 0.045);
      }
      t += beats * BEAT;
      cum += beats * BEAT;
    }
    return cum; // 한 바퀴 길이(초)
  }

  const BGM = {
    get playing() {
      return playing;
    },
    get volume() {
      return volume;
    },
    async start(vol) {
      ensureCtx();
      if (typeof vol === 'number') volume = vol;
      try {
        if (ctx.state === 'suspended') await ctx.resume();
      } catch (e) {
        /* 사용자 제스처 전이면 나중에 재시도 */
      }
      if (playing) {
        this.setVolume(volume);
        return true;
      }
      playing = true;
      const now = ctx.currentTime + 0.08;
      nextTime = now;
      idx = 0;
      // 루프 단위로 미리 예약
      const loopLen = scheduleLoop(now);
      nextTime = now + loopLen;
      const scheduleNext = () => {
        if (!playing) return;
        if (nextTime < ctx.currentTime + 1.2) {
          const len = scheduleLoop(Math.max(nextTime, ctx.currentTime + 0.05));
          nextTime += len;
          padNodes = padNodes.slice(-8);
        }
      };
      timer = setInterval(scheduleNext, 400);
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), ctx.currentTime);
      master.gain.linearRampToValueAtTime(Math.max(0.0001, volume * 0.5), ctx.currentTime + 0.5);
      return true;
    },
    stop() {
      if (!ctx) return;
      playing = false;
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
      try {
        master.gain.cancelScheduledValues(ctx.currentTime);
        master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), ctx.currentTime);
        master.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.3);
        setTimeout(() => {
          if (!playing && ctx && ctx.state === 'running') {
            ctx.suspend().catch(() => {});
          }
        }, 380);
      } catch (e) {
        /* 무시 */
      }
    },
    setVolume(v) {
      volume = Math.max(0, Math.min(1, v));
      if (ctx && master && playing) {
        try {
          master.gain.cancelScheduledValues(ctx.currentTime);
          master.gain.setTargetAtTime(Math.max(0.0001, volume * 0.5), ctx.currentTime, 0.08);
        } catch (e) {
          /* 무시 */
        }
      }
    },
  };

  global.NewYearAudio = { bgm: BGM };
})(window);
