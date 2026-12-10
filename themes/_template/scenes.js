/* ============================================================================
 *  themes/_template/scenes.js — 新主题脚手架
 *  ---------------------------------------------------------------------------
 *  用法：
 *    1. 复制整个 themes/_template/ 为 themes/<你的主题名>/
 *    2. 把下面两处 'TEMPLATE' / '模板' 改掉
 *    3. 按 18 镜填 subtitles 和 draw 表（不填的 slot 走 defaultDraw 兜底）
 *    4. python scripts/render.py --theme <你的主题名> --preview
 *
 *  注意：目录名以下划线开头不会出现在 --theme 的可用列表里，
 *        复制成正式目录名后就自动可用。
 *
 *  ── 接口 ──────────────────────────────────────────────────────────────
 *  registerTheme(id, {
 *    id:         主题 id，必须与目录名一致
 *    style:      THEME_STYLE 配置（可只写想改的字段，其余自动回落默认）
 *    draw:       { [slotId]: (ctx, a) => void }  按 18 镜 id 注册
 *    defaultDraw:(ctx, a) => void                没写 draw 的镜走这里
 *    subtitles:  { [slotId]: string }            每镜底部字幕，≤18 汉字、单行
 *  })
 *
 *  ── a（state）字段 ────────────────────────────────────────────────────
 *  时间     t, frameIndex, localT, progress, fps
 *  分镜     slot{id,start,end,cut,energy,role,accents}, slotIndex, slotCount
 *  节拍     beatPhase, barPhase, beatPeriod, barPeriod, bpm
 *  音频     bass, rms（0..1，来自 60fps 包络）
 *  重拍     accentsHit[](本镜每个 accent 的 0..1 强度), accentPulse(取最大)
 *  转场     preRollActive, preRollP, preRollDuration(0.40s)
 *  随机     rngForId(slotId, entityId)  跨帧恒定 —— 粒子的位置/尺寸/初速
 *           rngForFrame(frameIndex)     逐帧变化 —— 仅颗粒/微震
 *  画布     W, H（恒为 1920×1080 逻辑像素）
 *  样式     style（已合并后的完整 THEME_STYLE）
 * ==========================================================================*/
(function () {
  'use strict';

  const W = 1920;
  const H = 1080;
  const CX = W / 2;
  const CY = H / 2;

  /* ------------------------------------------------------- 主题样式 */
  // 只写想改的字段；不写的自动用 engine 默认值。
  const THEME_STYLE = {
    bg: '#05060a',
    text: '#e8f0ff',
    dim: '#6c7c96',
    accent: '#8fb4ff',
    hot: '#ffd166',
    hot2: '#ff6b9d',
    cool: '#4dd4ff',
    fontStack: '"Microsoft YaHei", "PingFang SC", sans-serif',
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
    },
  };

  /* --------------------------------------------------- 共用绘制函数 */
  function beatPulse(ctx, a, color) {
    // 重拍扩散圆环：barPhase 驱动
    if (a.barPhase < 0.5) {
      const p = a.barPhase / 0.5;
      ctx.beginPath();
      ctx.arc(CX, CY, 180 + p * 620, 0, Math.PI * 2);
      ctx.strokeStyle = color || THEME_STYLE.accent;
      ctx.lineWidth = 3 + (1 - p) * 5;
      ctx.globalAlpha = (1 - p) * (1 - p) * 0.85;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  function titleText(ctx, text, size, color) {
    ctx.font = '700 ' + (size || 132) + 'px ' + THEME_STYLE.fontStack;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color || THEME_STYLE.text;
    ctx.fillText(text, CX, CY);
  }

  function particles(ctx, a, count) {
    // 出生参数用 rngForId（恒定），轨迹用连续时间 a.t —— 绝不逐帧随机
    for (let i = 0; i < (count || 40); i++) {
      const r = a.rngForId(a.slot.id, 'p' + i);
      const x0 = r() * W;
      const y0 = r() * H;
      const sp = 8 + r() * 26;
      const sz = 1 + r() * 2.4;
      const y = (y0 - sp * a.t) % H;
      ctx.globalAlpha = 0.12 + 0.2 * a.bass;
      ctx.fillStyle = THEME_STYLE.accent;
      ctx.fillRect(x0, y < 0 ? y + H : y, sz, sz);
    }
    ctx.globalAlpha = 1;
  }

  /* --------------------------------------------------------- 18 镜 */
  // 每镜一个绘制函数；没写的镜自动走 defaultDraw。
  const draw = {
    // 例：hook 用大字 + 脉冲
    hook: function (ctx, a) {
      beatPulse(ctx, a);
      particles(ctx, a, 40);
      const e = Math.min(1, a.localT / 0.45);
      ctx.globalAlpha = 1 - Math.pow(1 - e, 3);
      titleText(ctx, '悬念', 140);
      ctx.globalAlpha = 1;
    },
  };

  function defaultDraw(ctx, a) {
    beatPulse(ctx, a);
    particles(ctx, a, 40);
    titleText(ctx, a.slot.id.toUpperCase(), 110);
  }

  /* ---------------------------------------------------------- 字幕 */
  // 单行 ≤18 汉字。title / outro 这类极简镜可以留空字符串。
  const subtitles = {
    hook: '模板字幕，替换成你的内容',
  };

  registerTheme('TEMPLATE', {
    id: 'TEMPLATE',
    style: THEME_STYLE,
    draw: draw,
    defaultDraw: defaultDraw,
    subtitles: subtitles,
  });
})();
