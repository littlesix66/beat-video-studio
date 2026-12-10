/* ============================================================================
 *  engine/runtime.js — 确定性舞台运行时
 *  ---------------------------------------------------------------------------
 *  铁律 1：纯时间函数驱动。本文件禁止出现 requestAnimationFrame / setTimeout /
 *          Date.now() / performance.now() / CSS transition / CSS animation。
 *  铁律 2：确定性伪随机。禁止 Math.random()。随机性只来自下面两个工具函数：
 *
 *            rngForId(slotId, entityId)  跨帧恒定 —— 粒子出生位置/尺寸/静态纹理
 *            rngForFrame(frameIndex)     逐帧变化 —— 胶片颗粒/重拍瞬时微震
 *
 *  对外入口：
 *          window.renderAt(t, frameIndex) -> info
 *  主题注册：
 *          window.registerTheme(id, def)   def = { id, style?, draw, defaultDraw, subtitles }
 *  主题样式覆写（可选，字段见 STYLE_DEFAULT，可只写想改的部分）：
 *          def.style  或  window.THEME_STYLE__
 * ==========================================================================*/
(function () {
  'use strict';

  /* ---------------------------------------------------------------- 常量 */
  const SEED_BASE = 0x1A2B3C4D;      // 全局种子，改这里就换一套"随机"，但每次运行一致
  const W = 1920;
  const H = 1080;

  /* --------------------------------------------------- 确定性伪随机工具 */
  // mulberry32：32bit 种子，输出 [0,1) 序列，纯函数、跨帧稳定
  function mulberry32(a) {
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // 把 (seed, 整数) 混成 32bit 无符号种子
  function mix32(seed, i) {
    let h = (seed ^ 0x9e3779b9) >>> 0;
    h = Math.imul(h ^ (i | 0), 0x85ebca6b) >>> 0;
    h ^= h >>> 13;
    h = Math.imul(h, 0xc2b2ae35) >>> 0;
    h ^= h >>> 16;
    return h >>> 0;
  }

  // FNV-1a：把任意字符串（含中文）压成 32bit，用于 rngForId
  function hashStr(str) {
    let h = 0x811c9dc5 >>> 0;
    const s = String(str == null ? '' : str);
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      h = Math.imul(h ^ (c & 0xff), 0x01000193) >>> 0;
      h = Math.imul(h ^ ((c >>> 8) & 0xff), 0x01000193) >>> 0;
    }
    return h >>> 0;
  }

  /* ---- 工具 1：跨帧恒定的随机流 ----------------------------------------
   * 用途：粒子出生位置、尺寸、颜色、初速、静态纹理偏移……
   * 同一个 (slotId, entityId) 在任意帧、任意时间都返回完全相同的序列。
   * 注意：它只负责"出生参数"，运动轨迹必须再用连续时间 t 去算，
   *       绝不能每帧重新取随机位置，否则粒子会闪烁。
   *
   *   const r = rngForId(a.slot.id, 'particle' + i);
   *   const x0 = r() * W, y0 = r() * H, speed = 8 + r() * 26;
   *   const y = (y0 - speed * a.t) % H;      // ← 轨迹用 t，不用 rng
   */
  function rngForId(slotId, entityId) {
    const a = hashStr(slotId);
    const b = hashStr(entityId);
    return mulberry32(mix32(mix32(SEED_BASE, a), b));
  }

  /* ---- 工具 2：逐帧变化的随机流 ----------------------------------------
   * 用途：仅限胶片颗粒、重拍瞬时微震等"本来就该每帧不同"的细节。
   * 严禁用它决定粒子位置——那会逐帧闪烁。
   */
  function rngForFrame(frameIndex) {
    return mulberry32(mix32(SEED_BASE, frameIndex | 0));
  }

  /* ------------------------------------------------------------ 小工具 */
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const clamp01 = (v) => clamp(v, 0, 1);
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOutCubic = (t) => 1 - Math.pow(1 - clamp01(t), 3);
  const easeInCubic = (t) => Math.pow(clamp01(t), 3);

  /* --------------------------------------------------------- 引擎状态 */
  const S = {
    ready: false,
    timeline: null,
    env: null,
    fps: 60,
    duration: 129.5,
    bpm: 112.35,
    preRoll: 0.4,
    slots: [],
    theme: null,
    themeId: 'demo',
    style: null,
    ctx: null,
    canvas: null,
  };

  const THEMES = Object.create(null);

  // 主题插件注册口子：themes/<id>/scenes.js 里调用
  window.registerTheme = function (id, def) {
    THEMES[id] = def;
    if (def && def.style) window.THEME_STYLE__ = def.style;
  };

  /* --------------------------------------------------- 主题样式覆写 */
  // 默认样式：主题只写想改的字段，其余自动回落到这里
  const STYLE_DEFAULT = {
    bg: '#05060a',            // 画布底色（renderAt 每帧先铺这层）
    text: '#e8f0ff',
    dim: '#6c7c96',
    accent: '#8fb4ff',
    hot: '#ffd166',
    hot2: '#ff6b9d',
    cool: '#4dd4ff',
    fontStack: '"Microsoft YaHei", "PingFang SC", "Noto Sans SC", sans-serif',
    hud: {
      show: true,             // 总开关：false 时四角 HUD 与底部字幕全隐藏
      opacity: 1,             // 整体透明度 0..1
      index: true,            // 左上章节编号
      cut: true,              // 右上 MUST / SUGGESTED
      energy: true,           // 右上 ENERGY n
      subtitle: true,         // 底部字幕
      rule: true,             // 编号下方短线
      inset: 96,              // 四角安全区内边距（px）
      bottomOffset: 96,       // 底部字幕距底距离（px）
      indexSize: 46,
      indexColor: '#ffffff',
      totalColor: '#6c7c96',
      ruleColor: '#2b3648',
      ruleWidth: 132,
      ruleTop: 138,           // 短线距顶距离（跟 inset/indexSize 解耦，主题可单独调）
      cutColor: '#8fb4ff',
      dimColor: '#6c7c96',
      subtitleSize: 30,
      subtitleColor: '#cfdcf2',
    },
  };

  function deepMerge(base, over) {
    const out = {};
    const keys = Object.keys(base);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      const bv = base[k];
      const ov = over ? over[k] : undefined;
      if (bv && typeof bv === 'object' && !Array.isArray(bv)) {
        out[k] = deepMerge(bv, ov && typeof ov === 'object' ? ov : null);
      } else {
        out[k] = ov === undefined ? bv : ov;
      }
    }
    // 允许主题塞默认表里没有的新键
    if (over) {
      const ok = Object.keys(over);
      for (let i = 0; i < ok.length; i++) {
        if (!(ok[i] in out)) out[ok[i]] = over[ok[i]];
      }
    }
    return out;
  }

  // 把样式落到 DOM：只用 CSS 自定义属性 + 一次性 inline，绝不加 transition
  function applyStyle(raw) {
    const st = deepMerge(STYLE_DEFAULT, raw || {});
    S.style = st;

    const root = document.documentElement;
    const set = (k, v) => root.style.setProperty(k, String(v));

    set('--theme-bg', st.bg);
    set('--theme-text', st.text);
    set('--theme-dim', st.dim);
    set('--theme-accent', st.accent);
    set('--theme-font', st.fontStack);

    const h = st.hud;
    set('--hud-opacity', h.opacity);
    set('--hud-inset', h.inset + 'px');
    set('--hud-bottom-offset', h.bottomOffset + 'px');
    set('--hud-index-size', h.indexSize + 'px');
    set('--hud-index-color', h.indexColor);
    set('--hud-total-color', h.totalColor);
    set('--hud-rule-color', h.ruleColor);
    set('--hud-rule-width', h.ruleWidth + 'px');
    set('--hud-rule-top', h.ruleTop + 'px');
    set('--hud-cut-color', h.cutColor);
    set('--hud-dim-color', h.dimColor);
    set('--hud-subtitle-size', h.subtitleSize + 'px');
    set('--hud-subtitle-color', h.subtitleColor);

    const stageEl = document.getElementById('stage');
    if (stageEl) stageEl.style.background = st.bg;

    const wrap = document.getElementById('hud-layer');
    if (wrap) {
      wrap.style.display = h.show ? '' : 'none';
      wrap.style.opacity = String(h.opacity);
    }

    const toggle = (el, on) => {
      if (el) el.style.display = on ? '' : 'none';
    };
    toggle(document.getElementById('hud-tl'), h.index);
    toggle(document.getElementById('hud-rule'), h.rule);
    toggle(document.getElementById('hud-tr'), h.cut || h.energy);
    toggle(document.getElementById('hud-cut'), h.cut);
    toggle(document.getElementById('hud-energy'), h.energy);
    toggle(document.getElementById('hud-bottom'), h.subtitle);

    window.THEME_STYLE__ = st;
    return st;
  }

  /* ------------------------------------------------------------ 加载 */
  function loadJSON(url) {
    return fetch(url, { cache: 'no-store' }).then((r) => {
      if (!r.ok) throw new Error('fetch failed ' + url + ' ' + r.status);
      return r.json();
    });
  }

  function loadScript(url) {
    return new Promise((resolve, reject) => {
      const el = document.createElement('script');
      el.src = url;
      el.onload = () => resolve();
      el.onerror = () => reject(new Error('script load failed ' + url));
      document.head.appendChild(el);
    });
  }

  /* ------------------------------------------------------- 时间轴查找 */
  // 返回当前时刻所属 slot 的下标（最后一个 start <= t 的 slot）
  function slotIndexAt(t) {
    const slots = S.slots;
    if (!slots.length) return -1;
    if (t < slots[0].start) return 0;
    let lo = 0;
    let hi = slots.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (slots[mid].start <= t) lo = mid;
      else hi = mid - 1;
    }
    return lo;
  }

  // 每个 accent 的瞬时强度：命中后 0.30s 内线性衰减
  function accentHits(slot, t) {
    const arr = slot && slot.accents ? slot.accents : [];
    const out = [];
    for (let i = 0; i < arr.length; i++) {
      const d = t - arr[i];
      if (d >= 0 && d < 0.30) out.push(1 - d / 0.30);
      else out.push(0);
    }
    return out;
  }

  /* ------------------------------------------------------------ HUD */
  const hud = {
    index: null,
    total: null,
    cut: null,
    energy: null,
    bottom: null,
    debug: null,
    rule: null,
    veil: null,
  };

  function paintHUD(slot, slotIndex, frameIndex, veilOpacity) {
    if (hud.index) hud.index.textContent = String(slotIndex + 1).padStart(2, '0');
    if (hud.total) hud.total.textContent = '/ ' + String(S.slots.length).padStart(2, '0');
    if (hud.cut) hud.cut.textContent = slot.cut || '';
    if (hud.energy) hud.energy.textContent = 'ENERGY ' + (slot.energy != null ? slot.energy : '-');
    if (hud.bottom) hud.bottom.textContent = slot._subtitle || '';
    if (hud.debug) hud.debug.textContent = 'f ' + frameIndex + '  t ' + slot._t.toFixed(3);
    if (hud.veil) hud.veil.style.opacity = String(veilOpacity);
  }

  /* --------------------------------------------------------- 主渲染 */
  function renderAt(t, frameIndex) {
    if (!S.ready) throw new Error('renderAt called before engine ready');

    if (typeof t !== 'number' || !isFinite(t)) t = 0;
    if (typeof frameIndex !== 'number' || !isFinite(frameIndex)) {
      frameIndex = Math.round(t * S.fps);
    }

    const ctx = S.ctx;
    const theme = S.theme;
    const st = S.style || STYLE_DEFAULT;

    // ---- 定位 slot 与 pre-roll ----
    const idx = slotIndexAt(t);
    const slot = S.slots[idx];
    const nextSlot = S.slots[idx + 1] || null;

    const localT = t - slot.start;
    const dur = Math.max(1e-6, slot.end - slot.start);
    const progress = clamp01(localT / dur);

    let preRollActive = false;
    let preRollP = 0;
    if (nextSlot) {
      const remain = nextSlot.start - t;
      if (remain < S.preRoll) {
        preRollActive = true;
        preRollP = clamp01(1 - remain / S.preRoll);
      }
    }

    // ---- 音频律动：bass 驱动呼吸/脉冲 ----
    const bassArr = S.env && S.env.bass ? S.env.bass : [];
    const rmsArr = S.env && S.env.rms ? S.env.rms : [];
    const fi = clamp(frameIndex, 0, Math.max(0, bassArr.length - 1));
    const bass = bassArr.length ? bassArr[fi] : 0;
    const rms = rmsArr.length ? rmsArr[fi] : 0;

    // ---- 重拍相位（用于脉冲圆环）----
    const beatPeriod = 60 / S.bpm;         // 单拍
    const barPeriod = beatPeriod * 4;      // 小节
    const beatPhase = (t % beatPeriod) / beatPeriod;      // 0->1
    const barPhase = (t % barPeriod) / barPeriod;

    // ---- 确定性随机流 ----
    const rng = rngForFrame(frameIndex);       // 逐帧：颗粒/微震

    // ---- accents ----
    const hits = accentHits(slot, t);
    const accentPulse = hits.length ? Math.max.apply(null, hits) : 0;

    // ---- 清屏（底色由主题样式决定）----
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = st.bg;
    ctx.fillRect(0, 0, W, H);

    // ---- 交给主题绘制 ----
    const args = {
      localT,
      progress,
      slot,
      slotIndex: idx,
      slotCount: S.slots.length,
      accentsHit: hits,
      accentPulse,
      bass,
      rms,
      beatPhase,
      barPhase,
      beatPeriod,
      barPeriod,
      bpm: S.bpm,
      preRollActive,
      preRollP,
      preRollDuration: S.preRoll,
      rng,                       // = rngForFrame(frameIndex)
      rngForFrame,               // 显式版本
      rngForId,                  // 跨帧恒定 —— 粒子务必用这个
      frameIndex,
      t,
      fps: S.fps,
      W,
      H,
      seed: SEED_BASE,
      style: st,
      // 兼容旧写法：同一帧内互相独立的具名派生流
      rngStream: function (salt) {
        return mulberry32(mix32(mix32(SEED_BASE, frameIndex), salt | 0));
      },
    };

    const draw = (theme.draw && theme.draw[slot.id]) || theme.defaultDraw;
    if (typeof draw === 'function') {
      ctx.save();
      draw(ctx, args);
      ctx.restore();
    } else {
      // 兜底：至少让人看出是哪一镜
      ctx.fillStyle = st.text;
      ctx.font = '700 72px ' + st.fontStack;
      ctx.textAlign = 'center';
      ctx.fillText(slot.id, W / 2, H / 2);
    }

    // ---- 字幕文案（主题可给每镜一条）----
    const sub = (theme.subtitles && theme.subtitles[slot.id]) || '';
    slot._subtitle = sub;
    slot._t = t;

    // ---- HUD 与 pre-roll 遮罩 ----
    const veilOpacity = preRollActive ? 0.22 * easeInCubic(preRollP) : 0;
    paintHUD(slot, idx, frameIndex, veilOpacity);

    return {
      t: t,
      frame: frameIndex,
      slot: slot.id,
      slotIndex: idx,
      localT: localT,
      progress: progress,
      bass: bass,
      accentPulse: accentPulse,
      preRollP: preRollP,
    };
  }

  window.renderAt = renderAt;

  /* ------------------------------------------------------------ 初始化 */
  function init() {
    const params = new URLSearchParams(location.search);
    S.themeId = params.get('theme') || 'demo';
    const root = new URL('../', location.href).href;   // engine/ -> 技能根

    S.canvas = document.getElementById('bg');
    S.ctx = S.canvas.getContext('2d', { alpha: false });

    // 固定 1920x1080 逻辑舞台，按视口等比缩放（不改逻辑坐标，只缩放显示）。
    // 这样 1280x720 的视口直接截出 720p，逻辑层完全不用改。
    const stageEl = document.getElementById('stage');
    function fitStage() {
      const sc = Math.min(window.innerWidth / W, window.innerHeight / H);
      stageEl.style.transform = 'scale(' + sc + ')';
      window.__STAGE_SCALE__ = sc;
    }
    fitStage();
    window.addEventListener('resize', fitStage);

    hud.index = document.getElementById('hud-index');
    hud.total = document.getElementById('hud-index-total');
    hud.cut = document.getElementById('hud-cut');
    hud.energy = document.getElementById('hud-energy');
    hud.bottom = document.getElementById('hud-bottom');
    hud.debug = document.getElementById('hud-debug');
    hud.veil = document.getElementById('veil');

    // 先套默认样式，避免主题加载前闪一下未定义颜色
    applyStyle(null);

    const jobs = [
      loadJSON(new URL('assets/timeline_master.json', root).href),
      loadJSON(new URL('assets/audio_envelope_60fps.json', root).href),
      // 动态加载 themes/<name>/scenes.js —— 由 ?theme= 决定
      loadScript(new URL('themes/' + S.themeId + '/scenes.js', root).href),
    ];

    return Promise.all(jobs).then(function (res) {
      const tl = res[0];
      const env = res[1];

      S.timeline = tl;
      S.env = env;
      S.fps = env.fps || tl.fps || 60;
      S.duration = tl.audio_duration || 129.5;
      S.bpm = tl.bpm || 112.35;
      S.preRoll = tl.transition_pre_roll != null ? tl.transition_pre_roll : 0.4;
      S.slots = tl.slots.map(function (s) {
        return {
          id: s.id,
          start: s.start,
          end: s.end,
          cut: s.cut,
          energy: s.energy,
          role: s.role,
          accents: s.accents || [],
        };
      });

      S.theme = THEMES[S.themeId];
      if (!S.theme) throw new Error('theme not registered: ' + S.themeId);

      // 主题样式（scenes.js 里 def.style）
      applyStyle(S.theme.style || null);

      S.ready = true;

      // 调试信息常驻右下（?debug=0 可隐藏）——只在 DOM 里显示，不影响截图内容
      if (params.get('debug') === '0' && hud.debug) hud.debug.style.display = 'none';

      window.__ENGINE_INFO__ = {
        fps: S.fps,
        duration: S.duration,
        bpm: S.bpm,
        preRoll: S.preRoll,
        totalFrames: Math.round(S.duration * S.fps),
        slots: S.slots.map(function (s) {
          return { id: s.id, start: s.start, end: s.end };
        }),
        theme: S.themeId,
        seed: SEED_BASE,
        style: S.style,
      };
      window.__READY__ = true;
    });
  }

  const fail = function (e) {
    window.__ERROR__ = String(e && e.stack ? e.stack : e);
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      init().catch(function (e) {
        fail(e);
        throw e;
      });
    });
  } else {
    init().catch(function (e) {
      fail(e);
      throw e;
    });
  }
})();
