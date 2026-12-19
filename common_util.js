/* 通用工具：日期、随机、toast、音效 */
(function () {
  window.XJ = window.XJ || {};
  const U = {};
  U.$ = (sel, root) => (root || document).querySelector(sel);
  U.$$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  U.esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  U.pad = (n) => String(n).padStart(2, '0');

  U.mulberry32 = function (a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  U.hashStr = function (s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  };
  U.shuffle = function (arr, rng) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  U.clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  U.dateKey = function (d) {
    d = d || new Date();
    return d.getFullYear() + '-' + U.pad(d.getMonth() + 1) + '-' + U.pad(d.getDate());
  };
  U.dateLabel = function (d) {
    d = d || new Date();
    const wk = ['日', '一', '二', '三', '四', '五', '六'][d.getDay()];
    return (d.getMonth() + 1) + ' 月 ' + d.getDate() + ' 日 · 星期' + wk;
  };
  U.shortDate = function (d) { d = d || new Date(); return (d.getMonth() + 1) + '.' + U.pad(d.getDate()); };
  U.dayIndex = function (d) {
    d = d || new Date();
    const a = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const base = new Date(2026, 0, 1);
    return Math.floor((a - base) / 86400000);
  };
  U.timeAgo = function (ts) {
    const s = Math.max(0, Math.floor((Date.now() - ts) / 1000));
    if (s < 60) return '刚刚';
    if (s < 3600) return Math.floor(s / 60) + ' 分钟前';
    return Math.floor(s / 3600) + ' 小时前';
  };

  /* 把一句诗按标点切成竖排用的「列」 */
  U.clauses = function (line) {
    return String(line).split(/[，。；？！、：,.;?!\s]+/).filter(Boolean);
  };
  U.plain = function (line) { return U.clauses(line).join(''); };

  /* toast */
  let toastTimer = null;
  U.toast = function (msg, ms) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), ms || 1900);
  };

  /* 复制文本（file:// 下 navigator.clipboard 可能不可用，走兜底） */
  U.copy = function (text) {
    return new Promise((resolve) => {
      const fallback = () => {
        try {
          const ta = document.createElement('textarea');
          ta.value = text;
          ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
          document.body.appendChild(ta);
          ta.focus(); ta.select();
          const ok = document.execCommand('copy');
          document.body.removeChild(ta);
          resolve(ok);
        } catch (e) { resolve(false); }
      };
      if (navigator.clipboard && navigator.clipboard.writeText && location.protocol !== 'file:') {
        navigator.clipboard.writeText(text).then(() => resolve(true), fallback);
      } else fallback();
    });
  };

  U.vibrate = function (ms) {
    try { if (navigator.vibrate) navigator.vibrate(ms || 12); } catch (e) {}
  };

  /* 轻量 WebAudio 音效（无外部素材） */
  let actx = null;
  let soundOn = true;
  try { soundOn = localStorage.getItem('xinjing_sound') !== '0'; } catch (e) {}
  function ctx() {
    if (!actx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) actx = new AC();
    }
    if (actx && actx.state === 'suspended') actx.resume().catch(() => {});
    return actx;
  }
  U.soundOn = () => soundOn;
  U.setSound = function (on) {
    soundOn = !!on;
    try { localStorage.setItem('xinjing_sound', soundOn ? '1' : '0'); } catch (e) {}
  };
  function pluck(freq, dur, type, gain, when) {
    if (!soundOn) return;
    const c = ctx(); if (!c) return;
    try {
      const t = c.currentTime + (when || 0);
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = type || 'triangle';
      o.frequency.setValueAtTime(freq, t);
      o.frequency.exponentialRampToValueAtTime(freq * 0.996, t + (dur || 0.5));
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(gain || 0.12, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + (dur || 0.5));
      o.connect(g); g.connect(c.destination);
      o.start(t); o.stop(t + (dur || 0.5) + 0.05);
    } catch (e) {}
  }
  U.sfx = {
    ok(streak) {
      const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
      const n = Math.min(scale.length - 1, streak || 0);
      pluck(scale[n], 0.45, 'triangle', 0.11);
      pluck(scale[n] * 2, 0.22, 'sine', 0.03, 0.005);
    },
    bad() { pluck(110, 0.28, 'sine', 0.16); },
    tap() { pluck(440, 0.12, 'triangle', 0.05); },
    chime() { pluck(523.25, 0.9, 'sine', 0.08); pluck(783.99, 0.9, 'sine', 0.05, 0.08); pluck(1046.5, 1.2, 'sine', 0.04, 0.16); },
    meow(kind) {
      if (!soundOn) return;
      const c = ctx(); if (!c) return;
      try {
        const t = c.currentTime;
        const sad = kind === 'sad';
        const f0 = sad ? 560 : 720;
        const o = c.createOscillator();
        const g = c.createGain();
        const f = c.createBiquadFilter();
        o.type = 'sawtooth';
        f.type = 'lowpass'; f.frequency.value = 1400; f.Q.value = 2;
        o.frequency.setValueAtTime(f0, t);
        o.frequency.exponentialRampToValueAtTime(f0 * (sad ? 1.08 : 1.38), t + 0.08);
        o.frequency.exponentialRampToValueAtTime(f0 * (sad ? 0.62 : 0.7), t + (sad ? 0.34 : 0.3));
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(sad ? 0.035 : 0.05, t + 0.025);
        g.gain.exponentialRampToValueAtTime(0.0001, t + (sad ? 0.36 : 0.32));
        o.connect(f); f.connect(g); g.connect(c.destination);
        o.start(t); o.stop(t + 0.4);
      } catch (e) {}
    }
  };

  window.XJ.U = U;
})();
