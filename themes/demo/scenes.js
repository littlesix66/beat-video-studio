/* ============================================================================
 *  themes/demo/scenes.js — 极简几何卡点测试主题
 *  ---------------------------------------------------------------------------
 *  这是"内容插件"，只负责：
 *    1. 按 slot.id 注册绘制函数 draw(ctx, args)
 *    2. 提供每镜字幕文案
 *  不碰画布尺寸、HUD、pre-roll、音频加载 —— 那些在 engine/ 里固化。
 *
 *  换主题 = 新建 themes/<新主题>/scenes.js 并调用 registerTheme('<id>', def)。
 *  args 字段见 engine/runtime.js 里的 args 构造。
 * ==========================================================================*/
(function () {
  'use strict';

  const W = 1920;
  const H = 1080;
  const CX = W / 2;
  const CY = H / 2;

  /* ----------------------------------------------------------- 调色板 */
  const P = {
    ink: '#05060a',
    line: '#1b2536',
    lineHot: '#3d5a8a',
    text: '#e8f0ff',
    dim: '#6c7c96',
    accent: '#8fb4ff',
    hot: '#ffd166',
    hot2: '#ff6b9d',
    cool: '#4dd4ff',
  };

  /* ------------------------------------------------------- 绘制小工具 */
  function ring(ctx, x, y, r, color, lw, alpha) {
    ctx.beginPath();
    ctx.arc(x, y, Math.max(0.5, r), 0, Math.PI * 2);
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.globalAlpha = alpha;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  function bigText(ctx, text, x, y, size, color, weight) {
    ctx.font = (weight || 700) + ' ' + size + 'px "Microsoft YaHei", "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  }

  function tagText(ctx, text, x, y, size, color) {
    ctx.font = '400 ' + size + 'px "Microsoft YaHei", "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  }

  /* ---------------------------------------------------------- 公共层：
     背景微光 + 重拍脉冲圆环 + accent 闪烁 + 粒子。
     所有主题都可以复用这套"律动层"。 */
  function beatLayer(ctx, a) {
    // ── 1. 背景呼吸光晕：bass 驱动半径与亮度（微弱，不抢内容）──
    const breath = 0.18 + a.bass * 0.42;
    const rad = 520 + a.bass * 180 + Math.sin(a.barPhase * Math.PI * 2) * 20;
    const g = ctx.createRadialGradient(CX, CY, 0, CX, CY, rad);
    g.addColorStop(0, 'rgba(70,120,220,' + (0.30 * breath).toFixed(4) + ')');
    g.addColorStop(0.55, 'rgba(40,70,150,' + (0.14 * breath).toFixed(4) + ')');
    g.addColorStop(1, 'rgba(5,6,10,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // ── 2. 重拍脉冲圆环：每小节的第 1 拍炸一圈，随 barPhase 扩散并淡出 ──
    if (a.barPhase < 0.5) {
      const p = a.barPhase / 0.5;                 // 0->1
      const r = 180 + p * 620;
      const alpha = (1 - p) * (1 - p) * 0.85;
      ring(ctx, CX, CY, r, P.accent, 3 + (1 - p) * 5, alpha);
      ring(ctx, CX, CY, r * 0.82, P.accent, 1.5, alpha * 0.45);
    }

    // ── 3. 单拍脉冲：小一圈，跟着 beatPhase ──
    if (a.beatPhase < 0.34) {
      const p = a.beatPhase / 0.34;
      ring(ctx, CX, CY, 120 + p * 260, P.lineHot, 2, (1 - p) * 0.5);
    }

    // ── 4. accents 踩点闪烁：命中后 0.30s 内闪烁 ──
    if (a.accentPulse > 0) {
      const ap = a.accentPulse;
      ctx.globalAlpha = ap * 0.55;
      ctx.fillStyle = P.hot;
      // 四条角标
      const m = 60;
      const len = 34 + ap * 44;
      const lw = 4 + ap * 4;
      ctx.lineWidth = lw;
      ctx.strokeStyle = P.hot;
      const corners = [
        [m, m, 1, 1],
        [W - m, m, -1, 1],
        [m, H - m, 1, -1],
        [W - m, H - m, -1, -1],
      ];
      for (let i = 0; i < corners.length; i++) {
        const c = corners[i];
        ctx.beginPath();
        ctx.moveTo(c[0], c[1] + c[3] * len);
        ctx.lineTo(c[0], c[1]);
        ctx.lineTo(c[0] + c[2] * len, c[1]);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // accent 中心爆闪
      if (ap > 0.55) {
        const gg = ctx.createRadialGradient(CX, CY, 0, CX, CY, 360);
        gg.addColorStop(0, 'rgba(255,209,102,' + (0.16 * ap).toFixed(4) + ')');
        gg.addColorStop(1, 'rgba(255,209,102,0)');
        ctx.fillStyle = gg;
        ctx.fillRect(0, 0, W, H);
      }
    }

    // ── 5. 确定性粒子 ──
    // 出生参数用 rngForId（跨帧恒定，粒子不会跳位/闪烁），
    // 运动轨迹只用连续时间 a.t 计算。两者职责严格分离。
    const N = 46;
    for (let i = 0; i < N; i++) {
      const r = a.rngForId(a.slot.id, 'particle' + i);   // ← 恒定，与帧号无关
      const ox = r() * W;
      const oy0 = r() * H;
      const speed = 8 + r() * 26;
      const sz = 1 + r() * 2.4;
      const phase = r() * Math.PI * 2;
      const tint = r();

      const y = (oy0 - speed * a.t) % H;                 // ← 轨迹：只用 t
      const yy = y < 0 ? y + H : y;
      const wob = Math.sin(phase + a.t * 0.6) * 10;
      const al = 0.10 + 0.24 * a.bass + 0.16 * tint;
      ctx.globalAlpha = Math.min(1, al);
      ctx.fillStyle = i % 7 === 0 ? P.hot : P.accent;
      ctx.fillRect(ox + wob, yy, sz, sz);
    }
    ctx.globalAlpha = 1;
  }

  /* --------------------------------------------------- 各 slot 的绘制 */
  const draw = {
    // 默认兜底
    _default: function (ctx, a) {
      beatLayer(ctx, a);
      bigText(ctx, a.slot.id.toUpperCase(), CX, CY, 96, P.text, 700);
    },
  };

  /* ---- 通用模板：几何卡点，大字 + slot.id + 进度条 ---- */
  function geoScene(ctx, a, opt) {
    beatLayer(ctx, a);

    const o = opt || {};
    const accent = o.color || P.accent;
    const title = o.title || a.slot.id.toUpperCase();

    // 出现动画：前 0.45s 从上浮入 + 淡入（纯函数，靠 localT）
    const inP = Math.min(1, a.localT / 0.45);
    const eIn = 1 - Math.pow(1 - inP, 3);
    const dy = (1 - eIn) * 70;
    const alpha = eIn;

    // 中区几何框：随进度缓慢旋转的方框
    ctx.save();
    ctx.translate(CX, CY);
    const rot = a.localT * (o.rotSpeed != null ? o.rotSpeed : 0.35);
    ctx.rotate(rot);
    const boxR = o.boxR || 300;
    const boxScale = 0.82 + 0.18 * eIn + 0.06 * a.bass;
    const half = boxR * boxScale;
    ctx.strokeStyle = P.line;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.85;
    ctx.strokeRect(-half, -half, half * 2, half * 2);
    // 四角强调
    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    ctx.globalAlpha = 0.9;
    const cl = 46;
    const cs = [
      [-half, -half, 1, 1],
      [half, -half, -1, 1],
      [-half, half, 1, -1],
      [half, half, -1, -1],
    ];
    for (let i = 0; i < cs.length; i++) {
      const c = cs[i];
      ctx.beginPath();
      ctx.moveTo(c[0], c[1] + c[3] * cl);
      ctx.lineTo(c[0], c[1]);
      ctx.lineTo(c[0] + c[2] * cl, c[1]);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    // 大字文案
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(0, dy);
    bigText(ctx, title, CX, CY - 34, o.size || 132, P.text, 700);
    if (o.sub) tagText(ctx, o.sub, CX, CY + 74, 34, P.dim);
    ctx.restore();

    // slot.id 显示（左下，等宽字体感）
    ctx.save();
    ctx.globalAlpha = 0.9;
    ctx.font = '700 26px Consolas, monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = accent;
    ctx.fillText(a.slot.id, 96, 968);
    ctx.font = '400 17px Consolas, monospace';
    ctx.fillStyle = P.dim;
    ctx.fillText(
      'E' + a.slot.energy + '  ' + a.slot.cut + '  ' + a.localT.toFixed(2) + 's / ' + (a.slot.end - a.slot.start).toFixed(2) + 's',
      96,
      998
    );
    ctx.restore();

    // 底部进度条：本镜内部进度
    const barW = 420;
    const bx = CX - barW / 2;
    const by = H - 214;
    ctx.fillStyle = P.line;
    ctx.fillRect(bx, by, barW, 3);
    ctx.fillStyle = accent;
    ctx.fillRect(bx, by, barW * a.progress, 3);

    // 进度条上的 accent 刻度
    const arr = a.slot.accents || [];
    const dur = Math.max(1e-6, a.slot.end - a.slot.start);
    for (let i = 0; i < arr.length; i++) {
      const x = bx + barW * ((arr[i] - a.slot.start) / dur);
      const hit = a.accentsHit[i] || 0;
      ctx.fillStyle = hit > 0 ? P.hot : P.lineHot;
      const hh = 3 + hit * 12;
      ctx.fillRect(x - 1, by - hh + 3, 2, hh);
    }
  }

  /* ---- 注册各槽位（先用统一几何模板，内容后续按主题替换）---- */
  const META = {
    hook:     { title: '具象悬念', color: P.accent, sub: 'CONCRETE HOOK' },
    title:    { title: '主标题', color: P.cool, sub: 'MAIN TITLE', size: 156 },
    prelude:  { title: '抽鼓留白', color: P.dim, sub: 'EMPTY / GUITAR', boxR: 240 },
    drop1_c1: { title: '核心案例', color: P.hot, sub: 'DROP 1', size: 148 },
    case2:    { title: '案例二', color: P.hot, sub: 'CASE 02' },
    contrast: { title: '反直觉', color: P.hot2, sub: 'ROLL 1 LAND', size: 150 },
    conflict: { title: '冲突升级', color: P.hot2, sub: 'CONFLICT' },
    bridge1:  { title: '视角过渡', color: P.accent, sub: 'BRIDGE' },
    expand:   { title: '结构推演', color: P.accent, sub: 'EXPAND' },
    macro:    { title: '宏观视角', color: P.cool, sub: 'MACRO' },
    cooldown: { title: '降噪', color: P.dim, sub: 'COOLDOWN', boxR: 240 },
    emerge:   { title: '规律浮现', color: P.cool, sub: 'EMERGE', boxR: 250 },
    pre_drop: { title: '蓄力', color: P.dim, sub: 'PRE DROP', boxR: 220 },
    drop2_hit:{ title: '炸结论', color: P.hot, sub: 'DROP 2 HIT', size: 156 },
    climax:   { title: '视觉奇观', color: P.hot2, sub: 'CLIMAX', size: 144 },
    axioms:   { title: '三条要点', color: P.cool, sub: 'AXIOMS' },
    callback: { title: '首尾呼应', color: P.accent, sub: 'CALLBACK' },
    outro:    { title: '落版', color: P.dim, sub: 'OUTRO', size: 120 },
  };

  Object.keys(META).forEach(function (id) {
    draw[id] = function (ctx, a) {
      geoScene(ctx, a, META[id]);
    };
  });

  /* ------------------------------------------------------------ 字幕 */
  const subtitles = {
    hook: '先讲一个具体的场景',
    title: '这件事，值得你重新看一遍',
    prelude: '把鼓抽掉，只留一把吉他',
    drop1_c1: '第一个案例，就从这里开始',
    case2: '再看第二个，节奏更快',
    contrast: '但结论，恰好相反',
    conflict: '矛盾在这里被推到顶点',
    bridge1: '换个视角，问题会变简单',
    expand: '把它拆成三个层次',
    macro: '拉远看，规律浮现',
    cooldown: '先把噪音降下来',
    emerge: '一步一步，规律自己走出来',
    pre_drop: '深呼吸，蓄力',
    drop2_hit: '答案就是——它一直在你手里',
    climax: '到这里，一切都对上了',
    axioms: '三条，闭环',
    callback: '还记得开头那个场景吗',
    outro: '我们下期见',
  };

  /* --------------------------------------------------- 主题样式覆写 */
  // 可选导出：engine/runtime.js 会把它深合并到默认样式上，并落到 CSS 变量。
  // 新主题照着改这一段就能整体换肤，无需改 engine/ 任何代码。
  const THEME_STYLE = {
    bg: '#05060a',
    text: '#e8f0ff',
    dim: '#6c7c96',
    accent: '#8fb4ff',
    hot: '#ffd166',
    hot2: '#ff6b9d',
    cool: '#4dd4ff',
    fontStack: '"Microsoft YaHei", "PingFang SC", "Noto Sans SC", sans-serif',
    hud: {
      show: true,
      opacity: 1,
      index: true,
      cut: true,
      energy: true,
      subtitle: true,
      rule: true,
      inset: 96,
      bottomOffset: 96,
      indexSize: 46,
      indexColor: '#ffffff',
      totalColor: '#6c7c96',
      ruleColor: '#2b3648',
      ruleWidth: 132,
      ruleTop: 138,
      cutColor: '#8fb4ff',
      dimColor: '#6c7c96',
      subtitleSize: 30,
      subtitleColor: '#cfdcf2',
    },
  };

  registerTheme('demo', {
    id: 'demo',
    style: THEME_STYLE,
    draw: draw,
    defaultDraw: draw._default,
    subtitles: subtitles,
  });
})();
