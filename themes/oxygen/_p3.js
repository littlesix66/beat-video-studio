  /* ======================================================================
   *  字幕（书面化；单行 ≤18 汉字；每镜常量；title / outro 留空）
   * ==================================================================== */
  const subtitles = {
    hook:      '水面静止，溶氧已降至临界',
    title:     '',
    prelude:   '同体积空气中，氧含量约为水的三十倍',
    drop1_c1:  '氧是电子传递链的终端受体',
    case2:     '慢性缺氧，最先表现为摄食下降',
    contrast:  '水面是否扰动，决定氧的交换效率',
    conflict:  '氧气主要有四个来源',
    bridge1:   '换水提升的溶氧，两小时内即散尽',
    expand:    '敞口、加盖与油膜，交换依次衰减',
    macro:     '水温升高，饱和溶氧下降而需求上升',
    cooldown:  '溶氧被分解、呼吸与夜间植物分走',
    emerge:    '七个原因，最后都指向同一处水面',
    pre_drop:  '夜间植物转为耗氧，凌晨最低',
    drop2_hit: '水面被封，交换停止，只剩消耗',
    climax:    '滤桶溶氧偏低，滴流接近饱和',
    axioms:    '供氧取决于水面、温度与有机负荷',
    callback:  '只抬高出水口，溶氧明显回升',
    outro:     '',
  };

  /* ======================================================================
   *  HUD
   * ==================================================================== */
  const THEME_STYLE = {
    bg: C.bg,
    text: C.text,
    dim: C.dim,
    accent: C.accent,
    hot: C.hot,
    hot2: C.hot2,
    cool: C.cool,
    fontStack: FONT_H,
    hud: {
      show: true,
      opacity: 0.9,
      index: true,
      cut: false,
      energy: false,
      subtitle: true,
      rule: true,
      inset: 96,
      bottomOffset: 96,
      indexSize: 46,
      ruleTop: 138,
      subtitleSize: 32,
      subtitleColor: '#cfdcd4',
    },
  };

  /* 未单独指定的 slot 走这个 */
  function defaultDraw(ctx, a) {
    const g = fullTank(ctx, a, { amp: 2 });
    school(ctx, a, { x0: g.x0, x1: g.x1, surf: g.surf, floor: g.floor });
    cutIn(ctx, a, 'T5', 0.24);
  }

  window.registerTheme('oxygen', {
    id: 'oxygen',
    style: THEME_STYLE,
    draw: draw,
    defaultDraw: defaultDraw,
    subtitles: subtitles,
  });
})();
