/* ============================================================================
 *  themes/oxygen/scenes.js — 《为什么你的缸总是缺氧》 v2
 *  ---------------------------------------------------------------------------
 *  18 镜 / 129.5s / BPM 112.35
 *  结构：为什么重要(01-06) → 氧从哪来(07-08) → 为什么缺氧(09-13)
 *        → 封水面(14) → 滤桶 vs 滴流(15) → 要点/呼应/落版(16-18)
 *
 *  三条全片规矩：
 *    ① 字体分 5 个角色 D/H/N/L/M，字号只用 10 档
 *    ② 每镜至多一处发光（glowText），全片 6 处
 *    ③ 每镜入场 0–0.30s 有转场（cutIn），相邻两镜不重复
 *
 *  母题：水面线 / 氧点 / 缸体剖面（同一套常量全片复用）
 *  工程红线：无 Math.random / setTimeout / requestAnimationFrame /
 *           Date.now / performance.now / CSS transition。
 * ==========================================================================*/
(function () {
  'use strict';

  const W = 1920;
  const H = 1080;
  const CX = W / 2;
  const CY = H / 2;

  /* ------------------------------------------------------- 字体 5 角色 */
  const FONT_D = '"Noto Serif SC Black", "Noto Serif SC", "STZhongsong", "SimSun", serif';
  const FONT_H = '"Noto Sans SC Medium", "Noto Sans SC", "Microsoft YaHei", sans-serif';
  // 数字走 Bahnschrift（窄），中文自动落到 Noto Sans SC —— 逐字符回退
  const FONT_N = '"Bahnschrift SemiBold Condensed", "Bahnschrift Condensed", "Bahnschrift", "DIN Alternate", "Noto Sans SC", "Microsoft YaHei", sans-serif';
  const FONT_L = '"Noto Sans SC Light", "Noto Sans SC", "Microsoft YaHei Light", sans-serif';
  const FONT_M = '"STKaiti", "KaiTi", "SimSun", serif';
  // 字幕正文字体（与标题、数字、注释都区分开）
  const FONT_S = '"Noto Serif SC Medium", "Noto Serif SC", "STZhongsong", "SimSun", serif';
  const FONT = FONT_H;   // 兼容
  const MONO = FONT_N;

  /* 字号 10 档，禁止随手数 */
  const S = { xl: 168, l: 124, m: 96, n: 76, o: 62, p: 52, q: 44, r: 34, s: 28, t: 22 };

  /* ----------------------------------------------------------- 调色板 */
  const C = {
    bg:     '#07100f',
    text:   '#eef5ef',
    dim:    '#7a8d84',
    accent: '#4fc3a1',
    hot:    '#e8c46a',
    hot2:   '#cf5b3c',
    cool:   '#a8d8ff',
    sub:    '#8fc4ec',
    line:   '#16241f',
    faint:  '#22362e',
  };

  /* ------------------------------------------------------- 数学小工具 */
  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (p) => 1 - Math.pow(1 - clamp01(p), 3);
  const easeIO = (p) => {
    const x = clamp01(p);
    return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
  };
  const enter = (p) => ease(p);
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  // 阶梯插值：把 0..1 分成 n 档，返回 [当前档, 档内进度]
  function step8(p, n) {
    const q = clamp01(p) * n;
    const i = Math.min(n - 1, Math.floor(q));
    return [i, q - i];
  }

  /* ------------------------------------------------------- 绘制小工具 */
  function txt(ctx, s, x, y, size, color, opt) {
    const o = opt || {};
    ctx.save();
    ctx.font = (o.weight || 400) + ' ' + size + 'px ' + (o.font || FONT);
    if (o.spacing) ctx.letterSpacing = o.spacing;
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = o.base || 'middle';
    ctx.fillStyle = color;
    ctx.globalAlpha = o.alpha == null ? 1 : o.alpha;
    ctx.fillText(s, x, y);
    ctx.restore();
  }

  function hair(ctx, x0, x1, y, color, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x0, y);
    ctx.lineTo(x1, y);
    ctx.stroke();
    ctx.restore();
  }

  function vhair(ctx, x, y0, y1, color, alpha, dash) {
    ctx.save();
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    if (dash) ctx.setLineDash(dash);
    ctx.beginPath();
    ctx.moveTo(x, y0);
    ctx.lineTo(x, y1);
    ctx.stroke();
    ctx.restore();
  }

  function arrow(ctx, x0, y0, x1, y1, color, lw, head, alpha) {
    const ang = Math.atan2(y1 - y0, x1 - x0);
    const h = head || 12;
    ctx.save();
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lw || 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x1 - h * Math.cos(ang - 0.44), y1 - h * Math.sin(ang - 0.44));
    ctx.lineTo(x1 - h * Math.cos(ang + 0.44), y1 - h * Math.sin(ang + 0.44));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function rrect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.arcTo(x + w, y, x + w, y + rr, rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.arcTo(x + w, y + h, x + w - rr, y + h, rr);
    ctx.lineTo(x + rr, y + h);
    ctx.arcTo(x, y + h, x, y + h - rr, rr);
    ctx.lineTo(x, y + rr);
    ctx.arcTo(x, y, x + rr, y, rr);
    ctx.closePath();
  }

  /* ------------------------------------------------- 发光大字（三遍绘制） */
  function glowText(ctx, s, x, y, size, color, glowColor, blur, opt) {
    const o = opt || {};
    const b = blur == null ? size / 4 : blur;
    const gc = glowColor || color;
    const A = o.alpha == null ? 1 : o.alpha;
    ctx.save();
    ctx.font = (o.weight || 900) + ' ' + size + 'px ' + (o.font || FONT_D);
    if (o.spacing) ctx.letterSpacing = o.spacing;
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = o.base || 'middle';
    ctx.fillStyle = color;
    ctx.shadowColor = gc;
    ctx.globalAlpha = A * 0.30;
    ctx.shadowBlur = b * 1.6;
    ctx.fillText(s, x, y);
    ctx.globalAlpha = A * 0.55;
    ctx.shadowBlur = b * 0.8;
    ctx.fillText(s, x, y);
    ctx.globalAlpha = A;
    ctx.shadowBlur = 0;
    ctx.fillText(s, x, y);
    ctx.restore();
  }

  /* ------------------------------------------------------------ 扫光 */
  function sweepText(ctx, a, s, x, y, size, color, opt) {
    const o = opt || {};
    ctx.save();
    ctx.font = (o.weight || 900) + ' ' + size + 'px ' + (o.font || FONT_D);
    if (o.spacing) ctx.letterSpacing = o.spacing;
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = 'middle';
    const measure = ctx.measureText(s).width;
    const w = measure;
    const half = o.align === 'left' ? 0 : o.align === 'right' ? w : w / 2;
    const x0 = x - half;
    const h = size * 1.16;
    const per = o.period || 2.136;
    const ph = (a.t % per) / per;
    const bx = x0 - size * 0.5 + easeIO(ph) * (w + size);
    ctx.beginPath();
    ctx.rect(x0 - 8, y - h / 2, w + 16, h);
    ctx.clip();
    const g = ctx.createLinearGradient(bx - size * 0.42, y - h / 2, bx + size * 0.42, y + h / 2);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.52, 'rgba(255,255,255,0.55)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.globalAlpha = o.alpha == null ? 1 : o.alpha;
    ctx.fillText(s, x, y);
    ctx.restore();
  }

  /* --------------------------------------------------- 转场（T1–T5） */
  // 画在每个 draw 的最末尾（叠在内容之上）。kind 缺省为 T5。
  function cutIn(ctx, a, kind, dur) {
    const d = dur || 0.28;
    const p = clamp01((a.localT || 0) / d);
    if (p >= 1) return;
    const k = 1 - ease(p);

    ctx.save();
    if (kind === 'T1') {
      // 硬切冲击：白闪 + 四边收黑
      ctx.fillStyle = 'rgba(240,250,246,' + (0.34 * k * k).toFixed(3) + ')';
      ctx.fillRect(0, 0, W, H);
      const b = 26 * k;
      ctx.strokeStyle = 'rgba(3,8,7,' + (0.9 * k).toFixed(3) + ')';
      ctx.lineWidth = b * 2;
      ctx.strokeRect(0, 0, W, H);
    } else if (kind === 'T2') {
      // 横向擦除：黑 bar 从满屏退向左边，前沿 accent 亮边
      const x = W * (1 - ease(p));
      ctx.fillStyle = C.bg;
      ctx.fillRect(0, 0, x, H);
      ctx.fillStyle = 'rgba(79,195,161,' + (0.85 * k).toFixed(3) + ')';
      ctx.fillRect(x - 6 * k, 0, 3 + 6 * k, H);
    } else if (kind === 'T3') {
      // 竖百叶：6 条竖黑条上下交错
      const n = 6;
      const cw = W / n;
      for (let i = 0; i < n; i++) {
        const ph = clamp01((a.localT - i * 0.022) / (d - 0.11));
        const q = 1 - ease(ph);
        if (q <= 0) continue;
        const hh = H * q;
        const up = i % 2 === 0;
        ctx.fillStyle = C.bg;
        ctx.fillRect(i * cw, up ? 0 : H - hh, cw + 1, hh);
      }
    } else if (kind === 'T4') {
      // 中心开圆：黑场 iris 打开 + accent 亮环散开
      const r = ease(p) * 1180;
      ctx.fillStyle = C.bg;
      ctx.beginPath();
      ctx.rect(0, 0, W, H);
      ctx.arc(CX, CY, r, 0, Math.PI * 2, true);
      ctx.fill();
      if (p < 0.96) {
        ctx.strokeStyle = 'rgba(79,195,161,' + (0.7 * k).toFixed(3) + ')';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(CX, CY, r + 2, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else {
      // T5 网点溶解：24 个方块依次亮 accent
      const n = 24;
      const bw = 44;
      const gap = (W - n * bw) / (n + 1);
      for (let i = 0; i < n; i++) {
        const ph = clamp01((a.localT - i * 0.006) / (d - 0.1));
        const q = 1 - ease(ph);
        if (q <= 0) continue;
        ctx.fillStyle = 'rgba(79,195,161,' + (0.75 * q).toFixed(3) + ')';
        ctx.fillRect(gap + i * (bw + gap), CY - 22 * q, bw, 44 * q);
      }
      ctx.fillStyle = 'rgba(4,10,9,' + (0.55 * k).toFixed(3) + ')';
      ctx.fillRect(0, 0, W, H);
    }
    ctx.restore();
  }

  /* --------------------------------------------------- 母题 ① 水面线 */
  function surfacePoints(o) {
    const amp = o.amp || 0;
    const y0 = o.y;
    const x0 = o.x0;
    const x1 = o.x1;
    const phase = o.phase || 0;
    const k = o.k || 1.6;
    const step = 6;
    const pts = [];
    for (let x = x0; x <= x1 + 0.1; x += step) {
      const u = clamp01((x - x0) / (x1 - x0));
      const taper = Math.sin(Math.PI * u) * 0.75 + 0.25;
      pts.push([x, y0 + Math.sin(u * Math.PI * 2 * k + phase) * amp * taper]);
    }
    return pts;
  }

  function surface(ctx, o) {
    const color = o.color || C.cool;
    const lw = o.lw || 3;
    const alpha = o.alpha == null ? 1 : o.alpha;
    const pts = surfacePoints(o);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      if (i === 0) ctx.moveTo(pts[i][0], pts[i][1]);
      else ctx.lineTo(pts[i][0], pts[i][1]);
    }
    ctx.stroke();
    if (o.glow) {
      const y0 = o.y;
      const g = ctx.createLinearGradient(0, y0 - 10, 0, y0 + 90);
      g.addColorStop(0, 'rgba(168,216,255,' + (0.13 * alpha).toFixed(4) + ')');
      g.addColorStop(1, 'rgba(168,216,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(o.x0, y0, o.x1 - o.x0, 90);
    }
    ctx.restore();
  }

  /* 严格贴合波线往下填充 —— 修 06 的水面缝 bug */
  function waterBody(ctx, o, bottomY, fillStyle, alpha) {
    const pts = surfacePoints(o);
    ctx.save();
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      if (i === 0) ctx.moveTo(pts[i][0], pts[i][1]);
      else ctx.lineTo(pts[i][0], pts[i][1]);
    }
    ctx.lineTo(o.x1, bottomY);
    ctx.lineTo(o.x0, bottomY);
    ctx.closePath();
    ctx.fillStyle = fillStyle;
    ctx.fill();
    ctx.restore();
  }

  /* ------------------------------------------- 母题 ③ 缸体（固定几何） */
  const ROCKS = [
    [[0.15, 0], [0.19, -118], [0.26, -176], [0.33, -146], [0.39, -58], [0.41, 0]],
    [[0.48, 0], [0.51, -84], [0.58, -134], [0.65, -96], [0.68, -44], [0.70, 0]],
    [[0.72, 0], [0.77, -96], [0.84, -138], [0.91, -104], [0.94, -46], [0.96, 0]],
  ];

  function substrate(ctx, x0, x1, floorY, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.fillRect(x0, floorY - 78, x1 - x0, 78);
    ctx.strokeStyle = C.line;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x0, floorY - 78);
    ctx.lineTo(x1, floorY - 78);
    ctx.stroke();
    ctx.restore();
  }

  function rocks(ctx, x0, x1, floorY, color, alpha, scale) {
    const w = x1 - x0;
    const sc = scale || 1;
    ctx.save();
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    for (let i = 0; i < ROCKS.length; i++) {
      const pts = ROCKS[i];
      ctx.beginPath();
      for (let j = 0; j < pts.length; j++) {
        const px = x0 + pts[j][0] * w;
        const py = floorY + pts[j][1] * sc;
        if (j === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
      ctx.strokeStyle = C.line;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.restore();
  }

  function plants(ctx, a, x0, x1, floorY, color, sway, alpha, scale) {
    const w = x1 - x0;
    const sc = scale || 1;
    const clusters = [
      [0.30, 300],
      [0.62, 220],
      [0.88, 260],
    ];
    ctx.save();
    for (let c = 0; c < clusters.length; c++) {
      const bx = x0 + clusters[c][0] * w;
      const bh = clusters[c][1] * sc;
      for (let i = 0; i < 8; i++) {
        const r = a.rngForId('plants', 'c' + c + '_' + i);
        const dx = (r() - 0.5) * 96 * sc;
        const ph = r() * Math.PI * 2;
        const hh = bh * (0.55 + r() * 0.62);
        const lean = (r() - 0.5) * 0.85;
        const s = sway * Math.sin(a.t * 1.15 + ph) + lean * hh * 0.34;
        const bw = (3.2 + r() * 4.6) * sc;
        const baseY = floorY - 70;
        const tipX = bx + dx + s;
        const tipY = baseY - hh;
        const midX = bx + dx + s * 0.34;
        const midY = baseY - hh * 0.58;
        ctx.beginPath();
        ctx.moveTo(bx + dx - bw, baseY);
        ctx.quadraticCurveTo(midX - bw * 0.55, midY, tipX, tipY);
        ctx.quadraticCurveTo(midX + bw * 0.55, midY, bx + dx + bw, baseY);
        ctx.closePath();
        ctx.globalAlpha = (alpha == null ? 1 : alpha) * (0.36 + r() * 0.42);
        ctx.fillStyle = color;
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function glass(ctx, x0, x1, topY, floorY, color, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x0, topY);
    ctx.lineTo(x0, floorY);
    ctx.lineTo(x1, floorY);
    ctx.lineTo(x1, topY);
    ctx.stroke();
    ctx.restore();
  }

  /* ------------------------------------------------- 母题 ② 氧点散布 */
  function scatter(ctx, a, key, n, rect, sMin, sMax, color, aBase, aVar) {
    ctx.save();
    ctx.fillStyle = color;
    for (let i = 0; i < n; i++) {
      const r = a.rngForId(key, 'd' + i);
      const x = rect.x0 + r() * (rect.x1 - rect.x0);
      const y = rect.y0 + r() * (rect.y1 - rect.y0);
      const s = sMin + r() * (sMax - sMin);
      ctx.globalAlpha = aBase + r() * aVar;
      ctx.fillRect(x, y, s, s);
    }
    ctx.restore();
  }

  function softShade(ctx, cx, cy, rx, ry, alpha) {
    const rr = Math.max(rx, ry);
    const k = rx / rr;
    const rg = ctx.createRadialGradient(0, 0, 0, 0, 0, rr);
    rg.addColorStop(0, 'rgba(4,10,9,' + (0.94 * alpha).toFixed(3) + ')');
    rg.addColorStop(0.58, 'rgba(4,10,9,' + (0.88 * alpha).toFixed(3) + ')');
    rg.addColorStop(1, 'rgba(4,10,9,0)');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(k, (ry / rr) || 1);
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(0, 0, rr, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /* ------------------------------------------------------ 溶氧计（竖） */
  function doMeter(ctx, x, yTop, yBot, val, alpha) {
    const w = 26;
    const segs = 8;
    const gap = 6;
    const hAll = yBot - yTop;
    const sh = (hAll - gap * (segs - 1)) / segs;
    ctx.save();
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    for (let i = 0; i < segs; i++) {
      const y = yBot - (i + 1) * sh - i * gap;
      const fill = clamp01((val - i / segs) * segs);
      ctx.fillStyle = C.line;
      ctx.fillRect(x, y, w, sh);
      if (fill > 0) {
        const col = i >= 6 ? C.accent : i >= 3 ? C.cool : C.hot2;
        ctx.globalAlpha = (alpha == null ? 1 : alpha) * 0.95;
        ctx.fillStyle = col;
        ctx.fillRect(x, y + sh * (1 - fill), w, sh * fill);
        ctx.globalAlpha = alpha == null ? 1 : alpha;
      }
    }
    ctx.strokeStyle = C.faint;
    ctx.lineWidth = 1;
    ctx.strokeRect(x, yTop - 1, w, hAll + 2);
    ctx.restore();
  }

  /* ------------------------------------------------------ 律动层 */
  function waterBg(ctx, a, top, bottom) {
    const g = ctx.createLinearGradient(0, top, 0, bottom);
    g.addColorStop(0, 'rgba(24,64,58,' + (0.30 + a.bass * 0.22).toFixed(4) + ')');
    g.addColorStop(0.55, 'rgba(13,34,31,0.20)');
    g.addColorStop(1, 'rgba(7,16,15,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, top, W, bottom - top);
  }

  function caustics(ctx, a, x0, x1, yTop, yBot, alpha) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, yTop, x1 - x0, yBot - yTop);
    ctx.clip();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    const n = 11;
    for (let i = 0; i < n; i++) {
      const r = a.rngForId('caustic', 'v' + i);
      const u = (i + 0.5) / n;
      const ph = r() * 6.28;
      ctx.beginPath();
      for (let y = yTop; y <= yBot; y += 8) {
        const v = (y - yTop) / (yBot - yTop);
        const x = x0 + (x1 - x0) * u + Math.sin(v * 5.2 + a.t * 0.9 + ph) * (26 + v * 34);
        if (y <= yTop + 0.1) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = 'rgba(168,216,255,' + (alpha * (0.16 + 0.16 * Math.sin(a.t * 1.7 + ph))).toFixed(4) + ')';
      ctx.lineWidth = 2.2;
      ctx.stroke();
    }
    for (let i = 0; i < 26; i++) {
      const r = a.rngForId('caustic', 'p' + i);
      const px = x0 + r() * (x1 - x0);
      const v = 0.25 + r() * 0.75;
      const py = yTop + (yBot - yTop) * v;
      const sz = 10 + r() * 30;
      const flick = 0.5 + 0.5 * Math.sin(a.t * 2.1 + r() * 6.28);
      ctx.globalAlpha = alpha * (0.05 + 0.14 * flick) * (0.4 + v * 0.6);
      ctx.fillStyle = C.cool;
      ctx.beginPath();
      ctx.ellipse(px, py, sz, sz * 0.24, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function godRays(ctx, a, surfaceY, x0, x1, alpha) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 6; i++) {
      const r = a.rngForId('rays', 'r' + i);
      const bx = x0 + (x1 - x0) * (0.08 + r() * 0.84);
      const wTop = 26 + r() * 46;
      const skew = (r() - 0.5) * 220;
      const hgt = 600 + r() * 180;
      const breathe = 0.55 + 0.45 * Math.sin(a.t * 0.7 + r() * 6.28);
      const g = ctx.createLinearGradient(0, surfaceY, 0, surfaceY + hgt);
      g.addColorStop(0, 'rgba(200,238,255,' + (alpha * 0.16 * breathe).toFixed(4) + ')');
      g.addColorStop(1, 'rgba(200,238,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(bx - wTop / 2, surfaceY);
      ctx.lineTo(bx + wTop / 2, surfaceY);
      ctx.lineTo(bx + wTop / 2 + skew, surfaceY + hgt);
      ctx.lineTo(bx - wTop / 2 + skew, surfaceY + hgt);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  /* ======================================================================
   *  鱼 —— 重写版（细节：眼、鳃盖、鳞网格、鳍条、侧线、胸鳍、嘴）
   *  单位坐标系：吻端 (28,0)，尾柄 (-10,0)，总长≈58。
   *  opt: { detail:0..1, light, mouth:0..1, wave:弧度, alpha }
   * ==================================================================== */
  function fish(ctx, x, y, s, ang, color, alpha, opt) {
    const o = opt || {};
    const det = o.detail == null ? 1 : o.detail;
    const light = o.light || 'rgba(220,240,232,0.85)';
    const dark = 'rgba(4,12,10,0.55)';
    const mouth = o.mouth == null ? 0 : o.mouth;
    const wave = o.wave || 0;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.scale(s, s);
    ctx.globalAlpha = alpha == null ? 1 : alpha;

    // ---- 尾鳍（先画，压在身体下）
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-8, 0);
    ctx.bezierCurveTo(-16, -5, -24, -13, -27, -12);
    ctx.quadraticCurveTo(-22, -4, -20, 0);
    ctx.quadraticCurveTo(-22, 4, -27, 12);
    ctx.bezierCurveTo(-24, 13, -16, 5, -8, 0);
    ctx.closePath();
    ctx.fill();
    if (det > 0.55) {
      ctx.strokeStyle = dark;
      ctx.lineWidth = 0.55;
      for (let i = -3; i <= 3; i++) {
        ctx.beginPath();
        ctx.moveTo(-9, i * 0.9);
        ctx.lineTo(-25, i * 3.4);
        ctx.stroke();
      }
    }

    // ---- 背鳍 + 鳍条
    ctx.beginPath();
    ctx.moveTo(9, -9);
    ctx.quadraticCurveTo(2, -20, -7, -17);
    ctx.lineTo(-9, -6);
    ctx.closePath();
    ctx.fill();
    if (det > 0.55) {
      ctx.strokeStyle = dark;
      ctx.lineWidth = 0.5;
      for (let i = 0; i < 6; i++) {
        const u = i / 5;
        ctx.beginPath();
        ctx.moveTo(lerp(8, -8, u), lerp(-9, -6, u));
        ctx.lineTo(lerp(4, -6, u), lerp(-19, -15, u));
        ctx.stroke();
      }
    }

    // ---- 腹鳍
    ctx.beginPath();
    ctx.moveTo(8, 9);
    ctx.quadraticCurveTo(3, 17, -2, 15);
    ctx.lineTo(-4, 7);
    ctx.closePath();
    ctx.fill();

    // ---- 臀鳍
    ctx.beginPath();
    ctx.moveTo(-2, 8);
    ctx.lineTo(-8, 13);
    ctx.lineTo(-10, 7);
    ctx.closePath();
    ctx.fill();

    // ---- 身体
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(28, 0);
    ctx.bezierCurveTo(27.2, -3.6, 23.6, -7.6, 18.4, -9.9);
    ctx.bezierCurveTo(11.6, -12.9, 3.2, -12.6, -5.2, -8.4);
    ctx.lineTo(-9.4, -4.0);
    ctx.lineTo(-9.4, 4.0);
    ctx.bezierCurveTo(-5.2, 8.4, 3.2, 12.6, 11.6, 12.9);
    ctx.bezierCurveTo(18.4, 10.2, 24.0, 7.6, 27.2, 3.6);
    ctx.closePath();
    ctx.fill();

    if (det > 0.25) {
      // ---- 鳃盖
      ctx.strokeStyle = dark;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(16, -10.5);
      ctx.quadraticCurveTo(12.4, -3, 12.6, 0);
      ctx.quadraticCurveTo(12.4, 3, 16, 10.5);
      ctx.stroke();
      // ---- 侧线
      ctx.strokeStyle = light;
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.moveTo(21, -2.4);
      ctx.quadraticCurveTo(4, -4.2, -7, 0.4);
      ctx.stroke();
    }

    if (det > 0.5) {
      // ---- 鳞网格：3 行，沿体轴索引生成（不用随机）
      ctx.strokeStyle = 'rgba(6,16,13,0.34)';
      ctx.lineWidth = 0.42;
      for (let row = 0; row < 3; row++) {
        for (let i = 0; i < 7; i++) {
          const u = i / 6;
          const bx = lerp(19, -6, u);
          const half = lerp(6.4, 5.6, u) * (1 - Math.abs(row - 1) * 0.62);
          const by = (row - 1) * half * 0.95;
          ctx.beginPath();
          ctx.arc(bx, by, 2.15, -0.9, 0.9);
          ctx.stroke();
        }
      }
    }

    // ---- 胸鳍（摆动由 wave 控制）
    ctx.save();
    ctx.translate(12, 3.4);
    ctx.rotate(-0.5 + Math.sin(wave) * 0.34);
    ctx.fillStyle = 'rgba(6,16,13,0.5)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-6, 5.5, -11, 4);
    ctx.quadraticCurveTo(-7, -0.5, -1, -1.6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // ---- 嘴（开合）
    if (mouth > 0.02) {
      ctx.fillStyle = 'rgba(3,10,8,0.72)';
      ctx.beginPath();
      ctx.moveTo(28, 0);
      ctx.lineTo(26.6, -2.2 - mouth * 1.2);
      ctx.lineTo(24.6, 0);
      ctx.lineTo(26.6, 2.2 + mouth * 1.2);
      ctx.closePath();
      ctx.fill();
    }

    if (det > 0.4) {
      // ---- 眼
      ctx.fillStyle = 'rgba(236,246,242,0.94)';
      ctx.beginPath();
      ctx.arc(21.4, -3.1, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(6,14,12,0.96)';
      ctx.beginPath();
      ctx.arc(21.9, -3.1, 1.35, 0, Math.PI * 2);
      ctx.fill();
      // 高光
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath();
      ctx.arc(21.4, -3.7, 0.48, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  /* 04 用的大鱼剖面轮廓（同坐标系，可填可描） */
  function fishBodyPath(ctx) {
    ctx.beginPath();
    // 躯干（吻端 +x，尾柄 -x）—— 只画躯干，鳍由调用方另画
    ctx.moveTo(28, 0);
    ctx.bezierCurveTo(27.2, -3.6, 23.6, -7.6, 18.4, -9.9);
    ctx.bezierCurveTo(11.6, -12.9, 3.2, -12.6, -5.2, -8.4);
    ctx.lineTo(-9.4, -4.0);
    ctx.lineTo(-9.4, 4.0);
    ctx.bezierCurveTo(-5.2, 8.4, 3.2, 12.6, 11.6, 12.9);
    ctx.bezierCurveTo(18.4, 10.2, 24.0, 7.6, 27.2, 3.6);
    ctx.closePath();
  }

  /* 线粒体：椭圆 + 7 道折叠嵴 */
  function mitochondrion(ctx, cx, cy, w, h, lit, alpha) {
    const A = alpha == null ? 1 : alpha;
    ctx.save();
    ctx.globalAlpha = A;
    if (lit > 0) {
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, w * 0.95);
      g.addColorStop(0, 'rgba(232,196,106,' + (0.42 * lit).toFixed(3) + ')');
      g.addColorStop(1, 'rgba(232,196,106,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, w * 0.95, 0, Math.PI * 2);
      ctx.fill();
    }
    rrect(ctx, cx - w / 2, cy - h / 2, w, h, h / 2);
    ctx.fillStyle = lit > 0 ? 'rgba(232,196,106,' + (0.20 + 0.42 * lit).toFixed(3) + ')' : 'rgba(122,141,132,0.16)';
    ctx.fill();
    ctx.strokeStyle = lit > 0 ? 'rgba(232,196,106,' + (0.55 + 0.45 * lit).toFixed(3) + ')' : 'rgba(122,141,132,0.5)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    // 嵴
    ctx.strokeStyle = lit > 0 ? 'rgba(255,238,196,' + (0.35 + 0.5 * lit).toFixed(3) + ')' : 'rgba(122,141,132,0.42)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 7; i++) {
      const u = (i + 0.5) / 7;
      const x = cx - w / 2 + w * u;
      ctx.beginPath();
      ctx.moveTo(x, cy - h / 2 + 1.5);
      ctx.quadraticCurveTo(x + (i % 2 ? 3.2 : -3.2), cy, x, cy + h / 2 - 1.5);
      ctx.stroke();
    }
    ctx.restore();
  }

  /* --------------------------------------------------------- 滤桶 */
  // 立式圆筒 + 上下两道卡箍 + 两个接头。hoses 由调用方画。
  function canisterFilter(ctx, x, y, w, h, a, opt) {
    const o = opt || {};
    const alpha = o.alpha == null ? 1 : o.alpha;
    const pulse = o.pulse == null ? 0 : o.pulse;
    ctx.save();
    ctx.globalAlpha = alpha;

    // 筒身
    rrect(ctx, x, y + 26, w, h - 26, 16);
    const g = ctx.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, 'rgba(30,52,46,0.96)');
    g.addColorStop(0.42, 'rgba(52,84,74,0.96)');
    g.addColorStop(1, 'rgba(22,38,34,0.96)');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = C.faint;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // 顶盖
    rrect(ctx, x - 3, y, w + 6, 34, 10);
    ctx.fillStyle = 'rgba(64,96,86,0.98)';
    ctx.fill();
    ctx.strokeStyle = C.accent;
    ctx.globalAlpha = alpha * (0.35 + 0.4 * pulse);
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.globalAlpha = alpha;

    // 两道卡箍
    for (let i = 0; i < 2; i++) {
      const cy = y + 68 + i * (h - 120);
      ctx.fillStyle = 'rgba(18,32,28,0.9)';
      ctx.fillRect(x - 4, cy, w + 8, 9);
      ctx.fillStyle = 'rgba(122,141,132,0.7)';
      ctx.fillRect(x + w - 14, cy + 2, 9, 5);
    }

    // 筒内水流（虚线）
    ctx.strokeStyle = 'rgba(79,195,161,' + (0.3 + 0.3 * pulse).toFixed(3) + ')';
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 9]);
    ctx.lineDashOffset = -a.t * 42;
    ctx.beginPath();
    ctx.moveTo(x + w / 2, y + 40);
    ctx.lineTo(x + w / 2, y + h - 14);
    ctx.stroke();
    ctx.setLineDash([]);

    // 两个接头
    ctx.fillStyle = 'rgba(122,141,132,0.85)';
    ctx.fillRect(x + 12, y - 10, 16, 12);
    ctx.fillRect(x + w - 28, y - 10, 16, 12);
    ctx.restore();
  }

  /* 软管：两点之间一条带内流虚线的管 */
  function hose(ctx, pts, a, alpha) {
    const A = alpha == null ? 1 : alpha;
    ctx.save();
    ctx.globalAlpha = A;
    ctx.strokeStyle = 'rgba(122,141,132,0.55)';
    ctx.lineWidth = 9;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(79,195,161,0.42)';
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 12]);
    ctx.lineDashOffset = -a.t * 60;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  /* 出水横管：一排小孔 + 射流（dir：'level' 水平射，'up' 打水面） */
  function outletBar(ctx, x0, x1, y, dir, a, alpha, color) {
    const A = alpha == null ? 1 : alpha;
    const col = color || C.accent;
    ctx.save();
    ctx.globalAlpha = A;
    ctx.fillStyle = 'rgba(122,141,132,0.9)';
    rrect(ctx, Math.min(x0, x1), y - 7, Math.abs(x1 - x0), 14, 7);
    ctx.fill();
    ctx.strokeStyle = C.faint;
    ctx.lineWidth = 1;
    ctx.stroke();

    const n = 7;
    const span = Math.abs(x1 - x0) - 26;
    const sx = Math.min(x0, x1) + 13;
    for (let i = 0; i < n; i++) {
      const hx = sx + (span * (i + 0.5)) / n;
      ctx.fillStyle = 'rgba(6,14,12,0.85)';
      ctx.beginPath();
      ctx.arc(hx, y + (dir === 'up' ? -4 : 4), 2.2, 0, Math.PI * 2);
      ctx.fill();
      // 射流
      const flow = 0.55 + 0.45 * Math.sin(a.t * 6.2 + i * 0.9);
      ctx.strokeStyle = 'rgba(168,216,255,' + (0.18 + 0.22 * flow).toFixed(3) + ')';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(hx, y + (dir === 'up' ? -5 : 5));
      if (dir === 'up') {
        ctx.lineTo(hx + 2, y - 26 - 10 * flow);
      } else {
        ctx.lineTo(hx + (x1 > x0 ? 34 : -34), y + 12 + 8 * flow);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  /* 缸底过滤花篮 */
  function strainer(ctx, cx, y, w, h, a, alpha) {
    const A = alpha == null ? 1 : alpha;
    ctx.save();
    ctx.globalAlpha = A;
    rrect(ctx, cx - w / 2, y - h, w, h, 6);
    ctx.fillStyle = 'rgba(28,48,42,0.9)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(122,141,132,0.6)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(122,141,132,0.34)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 5; i++) {
      const yy = y - (h * i) / 5;
      ctx.beginPath();
      ctx.moveTo(cx - w / 2 + 3, yy);
      ctx.lineTo(cx + w / 2 - 3, yy);
      ctx.stroke();
    }
    ctx.restore();
  }

  /* 滴流盒：三层 + 生化球 + 下落水珠 */
  function dripTray(ctx, x, y, w, a, alpha, opt) {
    const o = opt || {};
    const A = alpha == null ? 1 : alpha;
    const layers = o.layers || 3;
    ctx.save();
    ctx.globalAlpha = A;
    for (let L = 0; L < layers; L++) {
      const ly = y + L * 62;
      // 盒体
      rrect(ctx, x, ly, w, 52, 6);
      ctx.fillStyle = 'rgba(24,42,37,0.94)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(122,141,132,0.5)';
      ctx.lineWidth = 1.3;
      ctx.stroke();
      // 生化球（确定性排布）
      for (let i = 0; i < 16; i++) {
        const r = a.rngForId('ball' + L, 'b' + i);
        const bx = x + 10 + r() * (w - 20);
        const by = ly + 12 + r() * 28;
        ctx.fillStyle = 'rgba(79,195,161,' + (0.16 + r() * 0.16).toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(bx, by, 3.6 + r() * 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
      // 底部出水孔出水
      if (L < layers - 1) {
        for (let i = 0; i < 9; i++) {
          const dx = x + 14 + (i + 0.5) * ((w - 28) / 9);
          for (let k = 0; k < 3; k++) {
            const ph = ((a.t * 1.5 + i * 0.11 + k * 0.33) % 1);
            const yy = ly + 52 + ph * 10;
            ctx.fillStyle = 'rgba(168,216,255,' + (0.5 * (1 - ph)).toFixed(3) + ')';
            ctx.fillRect(dx, yy, 2.4, 4 + ph * 4);
          }
        }
      }
    }
    ctx.restore();
  }

  /* 05 的高光扫条：斜向白色平行四边形 */
  function glossBar(ctx, x, y, w, h, phase, alpha) {
    const p = ((phase % 1) + 1) % 1;
    const bx = x - w * 0.4 + easeIO(p) * (w * 1.8);
    const sk = h * 0.5;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    const g = ctx.createLinearGradient(bx - sk, y, bx + sk, y + h);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.5, 'rgba(255,255,255,' + (0.42 * alpha).toFixed(3) + ')');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(bx - sk, y);
    ctx.lineTo(bx + sk, y);
    ctx.lineTo(bx + sk * 1.6 - h * 0.34, y + h);
    ctx.lineTo(bx - sk * 1.6 - h * 0.34, y + h);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  /* 小标注：短线 + 文字 */
  function note(ctx, s, x, y, size, color, align, alpha) {
    txt(ctx, s, x, y, size, color, {
      font: FONT_L,
      weight: 300,
      align: align || 'center',
      alpha: alpha == null ? 0.85 : alpha,
    });
  }

  /* 数字（N 字体） */
  function num(ctx, s, x, y, size, color, opt) {
    const o = opt || {};
    o.font = o.font || FONT_N;
    o.weight = o.weight || 600;
    txt(ctx, s, x, y, size, color, o);
  }


  /* ======================================================================
   *  18 镜
   *  转场分配：01 T5 / 02 T4 / 03 T3 / 04 T1 / 05 T2 / 06 T3 / 07 T5
   *            08 T2 / 09 T5 / 10 T3 / 11 T5 / 12 T4 / 13 T3 / 14 T1
   *            15 T2 / 16 T4 / 17 T5 / 18 T4
   * ==================================================================== */
  /* ======================================================================
   *  字幕层（v3）：大字 / 多位置 / 五种入场动画 / 重点字右上角闪光
   *  引擎 HUD 字幕已关闭（hud.subtitle = false），改由这里绘制
   * ==================================================================== */
  const SUB = {
    hook:      { x: CX,  y: 992, align: 'center', size: 44, anim: 'pop',     key: '临界' },
    prelude:   { x: CX,  y: 992, align: 'center', size: 44, anim: 'rise',    key: '三十倍' },
    drop1_c1:  { x: CX,  y: 992, align: 'center', size: 44, anim: 'wipe',    key: '终端受体' },
    case2:     { x: 150, y: 1006, align: 'left',  size: 44, anim: 'pop',     key: '摄食' },
    contrast:  { x: CX,  y: 992, align: 'center', size: 44, anim: 'rise',    key: '扰动' },
    conflict:  { x: CX,  y: 296, align: 'center', size: 48, anim: 'letters', key: '四个来源' },
    bridge1:   { x: CX,  y: 992, align: 'center', size: 44, anim: 'wipe',    key: '两小时' },
    expand:    { x: CX,  y: 248, align: 'center', size: 44, anim: 'slide',   key: '依次衰减' },
    macro:     { x: CX,  y: 1006, align: 'center', size: 44, anim: 'slide',   key: '三十度' },
    cooldown:  { x: CX,  y: 992, align: 'center', size: 44, anim: 'rise',    key: '分走' },
    emerge:    { x: CX,  y: 992, align: 'center', size: 44, anim: 'letters', key: '同一处水面' },
    pre_drop:  { x: 150, y: 232, align: 'left',   size: 44, anim: 'pop',     key: '凌晨最低' },
    drop2_hit: { x: CX,  y: 984, align: 'center', size: 52, anim: 'wipe',    key: '只剩消耗' },
    climax:    { x: CX,  y: 992, align: 'center', size: 44, anim: 'rise',    key: '接近饱和' },
    axioms:    { x: CX,  y: 992, align: 'center', size: 44, anim: 'letters', key: '有机负荷' },
    callback:  { x: CX,  y: 992, align: 'center', size: 44, anim: 'pop',     key: '明显回升' },
  };

  /* 四角星闪光 */
  function star4(ctx, cx, cy, r, alpha, color) {
    if (r <= 0.2 || alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.quadraticCurveTo(cx + r * 0.16, cy - r * 0.16, cx + r, cy);
    ctx.quadraticCurveTo(cx + r * 0.16, cy + r * 0.16, cx, cy + r);
    ctx.quadraticCurveTo(cx - r * 0.16, cy + r * 0.16, cx - r, cy);
    ctx.quadraticCurveTo(cx - r * 0.16, cy - r * 0.16, cx, cy - r);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,252,240,0.96)';
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(1, r * 0.17), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /* 字幕：逐字绘制，重点字换字体、换色、右上角闪光 */
  function drawSub(ctx, a, id) {
    const s = (typeof subtitles !== 'undefined' && subtitles[id]) || '';
    if (!s) return;
    const m = SUB[id];
    if (!m) return;
    const size = m.size || 44;
    const key = m.key || '';
    const p = clamp01((a.localT - 0.05) / 0.44);
    if (p <= 0) return;

    const fRest = '600 ' + size + 'px ' + FONT_S;
    const fKey = '900 ' + size + 'px ' + FONT_D;
    const ki = key ? s.indexOf(key) : -1;

    const chars = [];
    let w = 0;
    ctx.save();
    for (let i = 0; i < s.length; i++) {
      const isKey = ki >= 0 && i >= ki && i < ki + key.length;
      ctx.font = isKey ? fKey : fRest;
      const cw = ctx.measureText(s[i]).width;
      chars.push({ ch: s[i], key: isKey, w: cw });
      w += cw;
    }
    ctx.restore();

    const e = ease(p);
    const anim = m.anim || 'rise';
    let alpha = 1, dx = 0, dy = 0, sc = 1;
    if (anim === 'rise') { alpha = p; dy = (1 - e) * 30; }
    else if (anim === 'pop') { alpha = clamp01(p * 1.6); sc = 0.86 + 0.14 * e; dy = (1 - e) * 8; }
    else if (anim === 'slide') { alpha = p; dx = -(1 - e) * 84; }

    const x0 = m.align === 'center' ? m.x - w / 2 : m.align === 'right' ? m.x - w : m.x;

    ctx.save();
    if (anim === 'wipe') {
      ctx.beginPath();
      ctx.rect(x0 - 10, m.y - size, (w + 20) * ease(p), size * 2.2);
      ctx.clip();
    }
    if (sc !== 1) {
      ctx.translate(m.x, m.y);
      ctx.scale(sc, sc);
      ctx.translate(-m.x, -m.y);
    }
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';

    let cx = x0 + dx;
    let kStart = -1, kEnd = -1;
    for (let i = 0; i < chars.length; i++) {
      const c = chars[i];
      let ca = alpha;
      let cdy = dy;
      if (anim === 'letters') {
        const lp = clamp01((a.localT - 0.05 - i * 0.030) / 0.30);
        ca = lp;
        cdy = (1 - ease(lp)) * 20;
      }
      if (ca > 0.01) {
        ctx.font = c.key ? fKey : fRest;
        ctx.fillStyle = c.key ? C.hot : C.sub;
        ctx.globalAlpha = ca;
        if (c.key) {
          ctx.shadowColor = 'rgba(232,196,106,0.9)';
          ctx.shadowBlur = size * 0.55;
        } else {
          ctx.shadowColor = 'rgba(8,26,44,0.95)';
          ctx.shadowBlur = 14;
        }
        ctx.fillText(c.ch, cx, m.y + cdy);
        ctx.shadowBlur = 0;
      }
      if (c.key) {
        if (kStart < 0) kStart = cx;
        kEnd = cx + c.w;
      }
      cx += c.w;
    }
    ctx.restore();

    // 重点字：下划线生长 + 右上角闪亮光
    if (kStart >= 0) {
      const up = ease(clamp01((a.localT - 0.34) / 0.46));
      if (up > 0) {
        ctx.save();
        ctx.globalAlpha = alpha * up;
        ctx.fillStyle = C.hot;
        ctx.fillRect(kStart, m.y + size * 0.60, (kEnd - kStart) * up, 3);
        ctx.restore();
      }
      const tw = 0.5 + 0.5 * Math.sin(a.t * (Math.PI * 2) / a.beatPeriod);
      const sp = clamp01((a.localT - 0.30) / 0.40) * alpha;
      const sx = kEnd + size * 0.20;
      const sy = m.y - size * 0.50;
      star4(ctx, sx, sy, size * (0.20 + 0.11 * tw), sp * (0.55 + 0.45 * tw), C.hot);
      ctx.save();
      ctx.globalAlpha = sp * 0.55 * tw;
      ctx.fillStyle = 'rgba(255,246,214,0.9)';
      ctx.fillRect(sx - size * 0.42, sy - 1, size * 0.84, 2);
      ctx.restore();
    }
  }

  const draw = {};

  /* 缸体公共参数 */
  const TANK = { x0: 120, x1: 1560, top: 300, floor: 860 };

  /* 一个标准溪流缸（含滤桶） */
  function fullTank(ctx, a, o) {
    const op = o || {};
    const surf = op.surfaceY == null ? TANK.top : op.surfaceY;
    const floor = op.floor == null ? TANK.floor : op.floor;
    const x0 = op.x0 == null ? TANK.x0 : op.x0;
    const x1 = op.x1 == null ? TANK.x1 : op.x1;
    const amp = op.amp || 0;
    const glow = op.glow == null ? 0.5 : op.glow;

    waterBg(ctx, a, surf, floor);
    waterBody(ctx, {
      x0: x0, x1: x1, y: surf, amp: amp, phase: a.t * 1.15, k: 1.6,
    }, floor, 'rgba(16,46,42,0.55)', 1);
    if (op.caustic !== false) caustics(ctx, a, x0, x1, surf, floor, 0.55 + glow * 0.5);
    substrate(ctx, x0, x1, floor, 'rgba(26,42,36,0.85)');
    rocks(ctx, x0, x1, floor, 'rgba(38,56,49,0.95)', 1, op.rockScale || 1);
    plants(ctx, a, x0, x1, floor, 'rgba(64,140,110,0.85)', 12, 0.85, op.plantScale || 1);
    glass(ctx, x0, x1, TANK.top, floor, 'rgba(122,141,132,0.5)', 1);
    surface(ctx, {
      x0: x0, x1: x1, y: surf, amp: amp, phase: a.t * 1.15, k: 1.6,
      color: C.cool, lw: 2.6, glow: true,
    });
    return { surf: surf, floor: floor, x0: x0, x1: x1 };
  }

  /* 四条鱼（可整体上浮 / 分散） */
  function school(ctx, a, o) {
    const op = o || {};
    const xs = op.xs || [0.24, 0.42, 0.63, 0.78];
    const kv = op.kv || [0.18, 0.34, 0.26, 0.46];
    const x0 = op.x0, x1 = op.x1;
    const surf = op.surf, floor = op.floor;
    const top = op.top == null ? 34 : op.top;
    const span = op.span == null ? 0.72 : op.span;
    const scale = op.scale || 1.25;
    const color = op.color || C.dim;
    const det = op.detail == null ? 0.9 : op.detail;
    const mouth = op.mouth || 0;
    const alpha = op.alpha == null ? 1 : op.alpha;
    for (let i = 0; i < xs.length; i++) {
      const r = a.rngForId('fish', 'f' + i);
      const bob = Math.sin(a.t * 0.85 + i * 1.7) * 6;
      const x = lerp(x0, x1, xs[i]) + Math.sin(a.t * 0.42 + i) * 22;
      const y = lerp(surf + top, floor - 46, kv[i] * span / 0.72) + bob;
      const ang = (op.up ? -Math.PI / 2 : 0) + Math.sin(a.t * 0.6 + i * 2.1) * 0.1;
      fish(ctx, x, y, scale, ang, color, alpha, {
        detail: det,
        mouth: mouth * (0.5 + 0.5 * Math.sin(a.t * (6.2 + i * 0.7) + r() * 6.28)),
        wave: a.t * 5.5 + i,
      });
    }
  }

  /* ---------------------------------------------------- 01 hook */
  draw.hook = function (ctx, a) {
    const p = a.progress;
    const zoom = 1 + 0.035 * ease(p);
    ctx.save();
    ctx.translate(CX, CY);
    ctx.scale(zoom, zoom);
    ctx.translate(-CX, -CY);

    const g = fullTank(ctx, a, { amp: 0 });
    const surf = g.surf, floor = g.floor, x0 = g.x0, x1 = g.x1;

    // 溶氧计（缸内左侧，避开出水横管）
    doMeter(ctx, 235, surf + 56, surf + 372, 4.0, 1);
    num(ctx, '4.0', 248, surf + 414, S.r, C.hot2, { align: 'center' });
    note(ctx, 'mg/L', 248, surf + 452, S.t, C.dim, 'center', 0.8);

    // 四条鱼贴水面、头朝上、嘴开合
    const xs = [0.24, 0.42, 0.60, 0.75];
    for (let i = 0; i < 4; i++) {
      const r = a.rngForId('hookfish', 'h' + i);
      const x = lerp(x0 + 120, x1 - 330, xs[i]);
      const y = surf + 46 + Math.sin(a.t * 1.1 + i * 1.6) * 4;
      fish(ctx, x, y, 1.9, -Math.PI / 2 + Math.sin(a.t * 0.7 + i) * 0.09,
        'rgba(158,174,164,0.98)', 1, {
          detail: 1,
          mouth: 0.55 + 0.45 * Math.sin(a.t * (7.4 + i * 0.6) + r() * 6.28),
          wave: a.t * 6 + i,
        });
    }

    // 滤桶 + 两根软管
    canisterFilter(ctx, 1620, 400, 200, 430, a, { pulse: a.bass });
    // 出水管：桶顶 → 越缸口 → 下沉到水面下 60px
    hose(ctx, [[1700, 392], [1700, 330], [1566, 330], [1540, 344], [1520, 360]], a, 1);
    // 进水管：缸底 → 往下 → 桶顶
    hose(ctx, [[1500, floor - 40], [1580, floor - 20], [1620, 820], [1650, 470], [1660, 404]], a, 1);
    // 出水横管（沉在水下 60px，斜向下射）—— 全片第一个伏笔
    outletBar(ctx, 1180, 1520, surf + 60, 'level', a, 1, C.accent);

    // 水面完全平
    hair(ctx, x0, x1, surf - 1, 'rgba(168,216,255,0.28)', 1);

    note(ctx, '第 1 天 08:00', 150, 214, S.s, C.dim, 'left', 0.9);
    note(ctx, '出水口沉在水面以下', 1180, surf + 112, S.t, C.dim, 'left', 0.8);

    // 上方大字：过滤系统在运行，鱼却在缺氧
    const h1 = enter(clamp01((a.localT - 0.30) / 0.55));
    const h2 = enter(clamp01((a.localT - 0.90) / 0.60));
    if (h1 > 0) {
      txt(ctx, '过滤系统在运行', CX, 118, S.m, C.text, {
        font: FONT_H, weight: 700, spacing: '0.06em', alpha: 0.94 * h1,
      });
    }
    if (h2 > 0) {
      glowText(ctx, '鱼却缺氧了', CX, 218, S.l, C.hot2, 'rgba(207,91,60,0.9)', 26, {
        font: FONT_D, weight: 900, alpha: h2,
      });
      const tw = 0.5 + 0.5 * Math.sin(a.t * (Math.PI * 2) / a.beatPeriod);
      star4(ctx, CX + 250, 176, 16 + 9 * tw, h2 * (0.5 + 0.5 * tw), C.hot);
    }

    ctx.restore();
    cutIn(ctx, a, 'T5', 0.24);
  };

  /* --------------------------------------------------- 02 title */
  draw.title = function (ctx, a) {
    const p = a.progress;
    const e1 = enter(clamp01(a.localT / 0.5));
    const e2 = enter(clamp01((a.localT - 0.25) / 0.7));

    // 水线：从中心往两侧生长，然后中间塌下去
    const grow = ease(clamp01((a.localT - 0.15) / 0.9));
    const collapse = ease(clamp01((a.localT - 1.05) / 0.8));
    const halfW = 640 * grow;
    const amp = 34 * collapse;
    if (halfW > 4) {
      surface(ctx, {
        x0: CX - halfW, x1: CX + halfW, y: 700,
        amp: amp, phase: a.t * 1.4, k: 2.2,
        color: C.cool, lw: 3, alpha: 0.9, glow: true,
      });
    }

    txt(ctx, '为什么', 168, 372, S.m, C.dim, {
      font: FONT_D, weight: 900, spacing: '0.24em', align: 'left', alpha: 0.92 * e1,
    });

    glowText(ctx, '你的缸总是缺氧', 168, 528, S.xl, C.text, 'rgba(168,216,255,0.9)', 42, {
      font: FONT_D, weight: 900, align: 'left', alpha: e2,
    });
    sweepText(ctx, a, '你的缸总是缺氧', 168, 528, S.xl, C.text, {
      font: FONT_D, weight: 900, align: 'left', alpha: 0.96 * e2,
    });

    // 右缘竖排批注
    ctx.save();
    ctx.translate(1852, 300);
    ctx.rotate(Math.PI / 2);
    txt(ctx, 'EP.01 / 氧气', 0, 0, S.s, C.dim, {
      font: FONT_M, weight: 400, align: 'left', alpha: 0.8 * enter(clamp01((a.localT - 0.6) / 0.6)),
    });
    ctx.restore();

    cutIn(ctx, a, 'T4', 0.30);
  };

  /* ------------------------------------------------- 03 prelude */
  draw.prelude = function (ctx, a) {
    const bx0 = 700, bx1 = 1220, by0 = 380, by1 = 900;
    const mid = 640;

    // 取样框
    ctx.save();
    ctx.strokeStyle = 'rgba(122,141,132,0.55)';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(bx0, by0, bx1 - bx0, by1 - by0);
    // 角标
    ctx.strokeStyle = C.accent;
    ctx.lineWidth = 2.4;
    const cl = 26;
    const corners = [[bx0, by0, 1, 1], [bx1, by0, -1, 1], [bx0, by1, 1, -1], [bx1, by1, -1, -1]];
    for (let i = 0; i < 4; i++) {
      const c = corners[i];
      ctx.beginPath();
      ctx.moveTo(c[0] + c[2] * cl, c[1]);
      ctx.lineTo(c[0], c[1]);
      ctx.lineTo(c[0], c[1] + c[3] * cl);
      ctx.stroke();
    }
    ctx.restore();

    // 上半：空气分子（280 个，极慢布朗漂移）
    ctx.save();
    ctx.beginPath();
    ctx.rect(bx0, by0, bx1 - bx0, mid - by0);
    ctx.clip();
    ctx.fillStyle = C.cool;
    for (let i = 0; i < 280; i++) {
      const r = a.rngForId('air', 'a' + i);
      const px = bx0 + r() * (bx1 - bx0);
      const py = by0 + r() * (mid - by0);
      const ph = r() * 6.28;
      const sp = 0.3 + r() * 0.55;
      const dx = Math.sin(a.t * sp + ph) * 5.5;
      const dy = Math.cos(a.t * sp * 0.85 + ph * 1.3) * 5.5;
      const sz = 3 + r() * 2;
      ctx.globalAlpha = 0.30 + r() * 0.44;
      ctx.fillRect(px + dx, py + dy, sz, sz);
    }
    ctx.restore();

    // 下半：水分子（10 个）
    ctx.save();
    ctx.beginPath();
    ctx.rect(bx0, mid, bx1 - bx0, by1 - mid);
    ctx.clip();
    ctx.fillStyle = C.accent;
    for (let i = 0; i < 10; i++) {
      const r = a.rngForId('water', 'w' + i);
      const px = bx0 + 40 + r() * (bx1 - bx0 - 80);
      const py = mid + 50 + r() * (by1 - mid - 100);
      const ph = r() * 6.28;
      const sp = 0.3 + r() * 0.55;
      const dx = Math.sin(a.t * sp + ph) * 5.5;
      const dy = Math.cos(a.t * sp * 0.85 + ph * 1.3) * 5.5;
      const sz = 5 + r() * 3;
      ctx.globalAlpha = 0.42 + r() * 0.4;
      ctx.fillRect(px + dx, py + dy, sz, sz);
    }
    ctx.restore();

    // 中线（水面）—— 一条淡淡的、几乎不动的线
    hair(ctx, bx0, bx1, mid, 'rgba(168,216,255,0.5)', 1.2);

    // 右侧竖虚线 + 两端标签
    const lx = 1300;
    vhair(ctx, lx, by0 + 18, by1 - 18, 'rgba(122,141,132,0.42)', 1, [7, 9]);
    arrow(ctx, lx, by0 + 34, lx, by1 - 34, 'rgba(122,141,132,0.5)', 1, 9, 0.8);
    arrow(ctx, lx, by1 - 34, lx, by0 + 34, 'rgba(122,141,132,0.5)', 1, 9, 0.8);

    const tAir = clamp01((a.localT - 2.6) / 0.5);
    const tWat = clamp01((a.localT - 1.2) / 0.5);
    note(ctx, '空气', lx + 34, by0 + 34, S.t, C.dim, 'left', 0.9 * tAir);
    num(ctx, '21%', lx + 34, by0 + 78, S.p, C.cool, { align: 'left', alpha: tAir });
    note(ctx, '（体积比）', lx + 34, by0 + 120, S.t, C.dim, 'left', 0.7 * tAir);

    note(ctx, '水', lx + 34, by1 - 78, S.t, C.dim, 'left', 0.9 * tWat);
    num(ctx, '9.1', lx + 34, by1 - 38, S.p, C.accent, { align: 'left', alpha: tWat });
    note(ctx, 'mg/L', lx + 106, by1 - 38, S.t, C.dim, 'left', 0.8 * tWat);

    // ×30 —— 4.2s 砸下
    const tp = clamp01((a.localT - 4.2) / 0.45);
    if (tp > 0) {
      const k = 1 + (1 - ease(tp)) * 0.5;
      ctx.save();
      ctx.translate(lx + 4, mid);
      ctx.scale(k, k);
      softShade(ctx, 0, 0, 150, 92, 0.9);
      glowText(ctx, '×30', 0, 4, S.l, C.hot, 'rgba(232,196,106,0.95)', 30, {
        font: FONT_N, weight: 700, alpha: tp,
      });
      ctx.restore();
      note(ctx, '同一处空间', lx + 4, mid + 96, S.s, C.hot, 'center', 0.9 * tp);
    }

    note(ctx, '同一处空间 · 20℃', bx0, 340, S.s, C.dim, 'left', 0.9);

    cutIn(ctx, a, 'T3', 0.28);
  };

  /* ------------------------------------------------- 04 drop1_c1 */
  draw.drop1_c1 = function (ctx, a) {
    const S0 = 16.2;
    const ox = 750, oy = 540;

    // ---- 鱼体（单位坐标系放大）
    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(S0, S0);

    // 体腔内半透明
    fishBodyPath(ctx);
    ctx.fillStyle = 'rgba(79,195,161,0.07)';
    ctx.fill();

    // 45° 肌纤维
    ctx.save();
    fishBodyPath(ctx);
    ctx.clip();
    ctx.strokeStyle = 'rgba(79,195,161,0.16)';
    ctx.lineWidth = 0.05;
    for (let i = 0; i < 60; i++) {
      const x = -8 + i * 0.62;
      ctx.beginPath();
      ctx.moveTo(x, -14);
      ctx.lineTo(x + 20, 14);
      ctx.stroke();
    }
    ctx.restore();

    // 消化道
    ctx.strokeStyle = 'rgba(232,196,106,0.55)';
    ctx.lineWidth = 0.42;
    ctx.beginPath();
    ctx.moveTo(26.5, 1.2);
    ctx.bezierCurveTo(20, 5.4, 12, 0.5, 6, 2.4);
    ctx.bezierCurveTo(0, 4.2, -4, 1.0, -7.4, 0.2);
    ctx.stroke();
    // 食物颗粒沿管蠕动
    for (let i = 0; i < 6; i++) {
      const ph = ((a.t * 0.22 + i / 6) % 1);
      const u = ph;
      const px = lerp(26.5, -7.4, u);
      const py = 1.2 + Math.sin(u * Math.PI * 2.1) * 2.4;
      ctx.fillStyle = 'rgba(232,196,106,' + (0.72 - 0.4 * u).toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(px, py, 0.34, 0, Math.PI * 2);
      ctx.fill();
    }

    // 轮廓
    fishBodyPath(ctx);
    ctx.strokeStyle = 'rgba(122,141,132,0.85)';
    ctx.lineWidth = 0.13;
    ctx.stroke();

    // 眼 / 鳃盖
    ctx.strokeStyle = 'rgba(122,141,132,0.7)';
    ctx.lineWidth = 0.12;
    ctx.beginPath();
    ctx.moveTo(16, -10.5);
    ctx.quadraticCurveTo(12.4, 0, 16, 10.5);
    ctx.stroke();
    ctx.fillStyle = 'rgba(236,246,242,0.85)';
    ctx.beginPath();
    ctx.arc(21.4, -3.1, 1.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(6,14,12,0.95)';
    ctx.beginPath();
    ctx.arc(21.7, -3.1, 0.85, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // ---- 五个线粒体（屏幕坐标，逐个点亮 0.28s）
    const MITO = [[14, -4.2], [10, 3.6], [2, -5.4], [-1, 4.4], [-5, -2]];
    for (let i = 0; i < MITO.length; i++) {
      const mx = ox + MITO[i][0] * S0;
      const my = oy + MITO[i][1] * S0;
      const lit = clamp01((a.localT - 0.6 - i * 0.28) / 0.24);
      mitochondrion(ctx, mx, my, 46, 26, lit, 1);
      // ATP 光点向外扩散
      if (lit > 0) {
        for (let k = 0; k < 3; k++) {
          const rr = a.rngForId('atp' + i, 'p' + k);
          const ph = ((a.t * 0.7 + k / 3 + i * 0.17) % 1);
          const ang = rr() * 6.28;
          const dist = 14 + ph * 74;
          ctx.fillStyle = 'rgba(255,238,196,' + (0.85 * (1 - ph) * lit).toFixed(3) + ')';
          ctx.beginPath();
          ctx.arc(mx + Math.cos(ang) * dist, my + Math.sin(ang) * dist * 0.72, 2.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // ---- 右侧：呼吸链（按用户给定的化学链，自上而下）
    //   食物 → NADH/FADH₂ → 电子传递链 → O₂ → H₂O
    const RX0 = 1272, RX1 = 1840, RMW = (RX0 + RX1) / 2;
    const rows = [
      { t: '食物', s: '糖 · 脂 · 蛋白质', c: C.text, f: FONT_H, w: 700, kind: 'food' },
      { t: 'NADH、FADH₂', s: '携带高能电子', c: C.text, f: FONT_H, w: 700, kind: 'nadh' },
      { t: '电子传递链', s: '呼吸链 · 线粒体内膜', c: C.text, f: FONT_H, w: 700, kind: 'etc' },
      { t: 'O₂', s: '终电子受体 · 结合 H⁺', c: C.accent, f: FONT_D, w: 900, kind: 'o2' },
      { t: 'H₂O', s: '', c: C.cool, f: FONT_N, w: 700, kind: 'h2o' },
    ];
    const arrows = ['分解，释放还原当量', '交出电子', '电子最终交给', ''];
    const RH = 96, RGAP = 56, RTOP = 120;

    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      const by = RTOP + i * (RH + RGAP);
      const cy = by + RH / 2;
      const t = enter(clamp01((a.localT - 0.45 - i * 0.30) / 0.40));
      if (t <= 0) continue;

      const isO2 = r.kind === 'o2';
      const isH2O = r.kind === 'h2o';

      ctx.save();
      ctx.globalAlpha = t;
      // 卡片
      ctx.fillStyle = isO2 ? 'rgba(20,54,46,0.95)' : isH2O ? 'rgba(14,40,48,0.9)' : 'rgba(12,26,23,0.88)';
      rrect(ctx, RX0, by, RX1 - RX0, RH, 8);
      ctx.fill();
      ctx.strokeStyle = isO2
        ? 'rgba(79,195,161,' + (0.55 + 0.35 * a.beatPhase).toFixed(3) + ')'
        : isH2O ? 'rgba(168,216,255,0.45)' : 'rgba(122,141,132,0.30)';
      ctx.lineWidth = isO2 ? 2.2 : 1.2;
      ctx.stroke();

      // 左侧序号刻度
      ctx.fillStyle = isO2 ? C.accent : 'rgba(122,141,132,0.55)';
      ctx.fillRect(RX0 + 22, by + 24, 3, RH - 48);

      txt(ctx, r.t, RX0 + 44, r.s ? cy - 17 : cy, S.r + (isO2 ? 8 : 0), r.c, {
        font: r.f, weight: r.w, align: 'left', alpha: t,
      });
      if (r.s) {
        note(ctx, r.s, RX0 + 44, cy + 24, S.t, isO2 ? 'rgba(168,216,255,0.9)' : C.dim, 'left', 0.92 * t);
      }
      // 电子传递链：合成 ATP 的脉动
      if (r.kind === 'etc') {
        const ph = ((a.t * 0.55) % 1);
        for (let k = 0; k < 5; k++) {
          const q = ((ph + k / 5) % 1);
          ctx.globalAlpha = t * 0.55 * (1 - q);
          ctx.fillStyle = C.hot;
          ctx.beginPath();
          ctx.arc(RX1 - 34, by + 18 + q * (RH - 36), 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = t;
      }
      // O₂ 呼吸边
      if (isO2) {
        const bx = 0.5 + 0.5 * Math.sin(a.t * (Math.PI * 2) / a.beatPeriod);
        ctx.strokeStyle = 'rgba(79,195,161,' + (0.20 + 0.35 * bx).toFixed(3) + ')';
        ctx.lineWidth = 1.4;
        rrect(ctx, RX0 - 6, by - 6, RX1 - RX0 + 12, RH + 12, 11);
        ctx.stroke();
      }
      ctx.restore();

      // 箭头 + 说明
      if (i < rows.length - 1) {
        const y0 = by + RH + 6;
        const y1 = by + RH + RGAP - 6;
        arrow(ctx, RMW - 180, y0, RMW - 180, y1, 'rgba(122,141,132,0.55)', 1.6, 9, t);
        if (arrows[i]) {
          note(ctx, '↓ ' + arrows[i], RMW - 152, (y0 + y1) / 2, S.t, C.dim, 'left', 0.86 * t);
        }
      }
    }

    // ---- ATP 计数
    const nATP = Math.floor(Math.max(0, a.localT - 0.6) / 0.28) * 4;
    const tATP = enter(clamp01((a.localT - 1.9) / 0.5));
    if (tATP > 0) {
      softShade(ctx, RMW, 902, 210, 50, 0.86);
      glowText(ctx, 'ATP +' + nATP, RMW, 902, S.o, C.hot, 'rgba(232,196,106,0.9)', 18, {
        font: FONT_N, weight: 700, alpha: tATP,
        align: 'center',
      });
    }

    cutIn(ctx, a, 'T1', 0.16);
  };

  /* ----------------------------------------------------- 05 case2 */
  draw.case2 = function (ctx, a) {
    const AX0 = 300, AX1 = 1500, AY = 400;
    const vv = lerp(8.9, 4.0, easeIO(clamp01((a.localT - 0.35) / 2.6)));

    // 标题
    txt(ctx, '溶氧量', AX0, 268, S.r, C.dim, { font: FONT_H, weight: 500, align: 'left' });
    num(ctx, 'mg/L', AX1, 268, S.s, C.dim, { align: 'right', alpha: 0.8 });

    // 轴线
    hair(ctx, AX0 - 40, AX1 + 40, AY, 'rgba(122,141,132,0.45)', 1);
    for (let v = 0; v <= 9; v++) {
      const x = lerp(AX0, AX1, v / 9);
      const big = v % 3 === 0;
      ctx.strokeStyle = big ? 'rgba(122,141,132,0.7)' : 'rgba(122,141,132,0.3)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, AY);
      ctx.lineTo(x, AY + (big ? 14 : 7));
      ctx.stroke();
      if (big) num(ctx, String(v), x, AY + 36, S.s, C.dim, { alpha: 0.8 });
    }

    // 指针
    const px = lerp(AX0, AX1, clamp01(vv / 9));
    const pcol = vv > 6 ? C.accent : vv > 4.6 ? C.hot : C.hot2;
    ctx.save();
    ctx.fillStyle = pcol;
    ctx.beginPath();
    ctx.moveTo(px, AY);
    ctx.lineTo(px - 11, AY - 17);
    ctx.lineTo(px + 11, AY - 17);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(px - 1.4, AY - 5, 2.8, 16);
    ctx.restore();
    softShade(ctx, px, AY - 74, 110, 58, 0.82);
    num(ctx, vv.toFixed(1), px, AY - 74, S.o, pcol, { align: 'center' });

    // 三条依赖条
    const bars = [
      { name: '摄食', y: 574, th: (v) => clamp01((v - 4.2) / 1.5), ph: 0 },
      { name: '生长', y: 682, th: (v) => clamp01((v - 3.5) / 3.0), ph: 0.33 },
      { name: '抗病', y: 790, th: (v) => clamp01((v - 2.5) / 4.0), ph: 0.66 },
    ];
    const BX0 = 460, BW = 900, BH = 44;

    for (let i = 0; i < bars.length; i++) {
      const b = bars[i];
      const val = b.th(vv);
      const t = enter(clamp01((a.localT - 0.5 - i * 0.14) / 0.5));
      if (t <= 0) continue;

      txt(ctx, b.name, BX0 - 34, b.y + BH / 2, S.r, C.text, {
        font: FONT_H, weight: 500, align: 'right', alpha: 0.9 * t,
      });

      // 槽
      ctx.save();
      ctx.globalAlpha = t;
      ctx.fillStyle = 'rgba(22,36,31,0.9)';
      ctx.fillRect(BX0, b.y, BW, BH);
      ctx.strokeStyle = 'rgba(122,141,132,0.28)';
      ctx.lineWidth = 1;
      ctx.strokeRect(BX0 + 0.5, b.y + 0.5, BW - 1, BH - 1);

      // 填充
      const fw = BW * val;
      if (fw > 1) {
        const col = val > 0.66 ? C.accent : val > 0.28 ? C.hot : C.hot2;
        const gg = ctx.createLinearGradient(BX0, 0, BX0 + fw, 0);
        gg.addColorStop(0, 'rgba(79,195,161,0.30)');
        gg.addColorStop(1, col);
        ctx.fillStyle = val > 0.28 ? gg : col;
        ctx.globalAlpha = t * 0.92;
        ctx.fillRect(BX0, b.y + 4, fw, BH - 8);
        // 高光扫条（每 barPeriod 一次，三相位错开）
        ctx.globalAlpha = t;
        glossBar(ctx, BX0, b.y, fw, BH, a.t / a.barPeriod + b.ph, 0.55);
        // 末端亮点
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.fillRect(BX0 + fw - 2.4, b.y + 4, 2.4, BH - 8);
      }
      // 上下两角小切口
      ctx.fillStyle = C.bg;
      ctx.fillRect(BX0 - 6, b.y - 6, 12, 12);
      ctx.fillRect(BX0 + BW - 6, b.y - 6, 12, 12);
      ctx.restore();

      num(ctx, Math.round(val * 100) + '%', BX0 + BW + 34, b.y + BH / 2, S.r,
        val > 0.66 ? C.accent : val > 0.28 ? C.hot : C.hot2,
        { align: 'left', alpha: 0.95 * t });
    }

    note(ctx, '临界值以下，摄食先停', BX0, 872, S.s, C.dim, 'left', 0.85);

    cutIn(ctx, a, 'T2', 0.26);
  };

  /* --------------------------------------------------- 06 contrast */
  draw.contrast = function (ctx, a) {
    const sy = 396, top = 372, fl = 806;
    const L = { x0: 120, x1: 916 };
    const R = { x0: 1004, x1: 1800 };

    // ---- 左缸：水面剧烈起伏，氧点下沉
    const ampL = 9 + a.bass * 7;
    waterBg(ctx, a, sy, fl);
    waterBody(ctx, { x0: L.x0, x1: L.x1, y: sy, amp: ampL, phase: a.t * 1.5, k: 1.9 },
      fl, 'rgba(20,58,52,0.6)', 1);
    caustics(ctx, a, L.x0, L.x1, sy, fl, 0.7);
    substrate(ctx, L.x0, L.x1, fl, 'rgba(26,42,36,0.85)');
    rocks(ctx, L.x0, L.x1, fl, 'rgba(40,60,52,0.95)', 1, 0.9);
    plants(ctx, a, L.x0, L.x1, fl, 'rgba(72,156,122,0.9)', 16, 0.9, 0.95);
    // 氧点
    for (let i = 0; i < 60; i++) {
      const r = a.rngForId('o2L', 'o' + i);
      const bx = L.x0 + 20 + r() * (L.x1 - L.x0 - 40);
      const ph = ((a.t * (0.10 + r() * 0.16) + r()) % 1);
      const yy = lerp(sy + ampL + 12, fl - 40, ph);
      ctx.fillStyle = 'rgba(79,195,161,' + (0.24 + r() * 0.5).toFixed(3) + ')';
      ctx.fillRect(bx + Math.sin(a.t * 0.8 + r() * 6.28) * 10, yy, 4.5, 4.5);
    }
    surface(ctx, { x0: L.x0, x1: L.x1, y: sy, amp: ampL, phase: a.t * 1.5, k: 1.9, color: C.cool, lw: 3, glow: true });
    glass(ctx, L.x0, L.x1, top, fl, 'rgba(122,141,132,0.5)', 1);

    // 左缸四条鱼，三个水层
    const ly = [0.14, 0.46, 0.62, 0.82];
    for (let i = 0; i < 4; i++) {
      const yy = lerp(sy + 46, fl - 48, ly[i]);
      const xx = lerp(L.x0 + 90, L.x1 - 90, [0.3, 0.62, 0.42, 0.74][i]);
      fish(ctx, xx + Math.sin(a.t * 0.5 + i) * 16, yy, 1.05, Math.sin(a.t * 0.6 + i * 1.3) * 0.12, C.accent, 0.95, {
        detail: 1, wave: a.t * 5 + i, mouth: 0.1,
      });
    }
    glowText(ctx, '8.9', (L.x0 + L.x1) / 2, 268, 116, C.cool, 'rgba(168,216,255,0.85)', 26, {
      font: FONT_N, weight: 700,
    });
    note(ctx, '水面在动', (L.x0 + L.x1) / 2, 326, S.s, C.dim, 'center', 0.9);

    // ---- 右缸：水面绝对平，贴一道膜，鱼浮头
    waterBody(ctx, { x0: R.x0, x1: R.x1, y: sy, amp: 0, phase: 0, k: 1 },
      fl, 'rgba(12,26,25,0.85)', 1);
    substrate(ctx, R.x0, R.x1, fl, 'rgba(22,32,29,0.9)');
    rocks(ctx, R.x0, R.x1, fl, 'rgba(32,44,40,0.95)', 1, 0.9);
    plants(ctx, a, R.x0, R.x1, fl, 'rgba(58,96,84,0.7)', 3, 0.55, 0.95);
    surface(ctx, { x0: R.x0, x1: R.x1, y: sy, amp: 0, phase: 0, k: 1, color: 'rgba(168,216,255,0.75)', lw: 2.4 });
    // 膜带
    ctx.fillStyle = 'rgba(122,141,132,0.30)';
    ctx.fillRect(R.x0, sy - 9, R.x1 - R.x0, 10);
    hair(ctx, R.x0, R.x1, sy - 9, 'rgba(180,200,190,0.42)', 1);
    glass(ctx, R.x0, R.x1, top, fl, 'rgba(122,141,132,0.5)', 1);

    // 右缸鱼全部挤在水面、嘴朝上、灰
    for (let i = 0; i < 4; i++) {
      const xx = lerp(R.x0 + 110, R.x1 - 110, [0.18, 0.42, 0.64, 0.84][i]);
      fish(ctx, xx, sy + 36 + Math.sin(a.t * 1.3 + i) * 3, 1.0, -Math.PI / 2 + Math.sin(a.t * 0.6 + i) * 0.08,
        'rgba(96,112,106,0.95)', 0.95, {
          detail: 0.9, mouth: 0.5 + 0.5 * Math.sin(a.t * (7 + i * 0.5)), wave: a.t * 6 + i,
        });
    }
    txt(ctx, '4.2', (R.x0 + R.x1) / 2, 268, 116, C.hot2, { font: FONT_N, weight: 700 });
    note(ctx, '水面被封', (R.x0 + R.x1) / 2, 326, S.s, C.dim, 'center', 0.9);

    // 中缝
    vhair(ctx, 960, 200, 828, 'rgba(122,141,132,0.34)', 1, [6, 10]);
    txt(ctx, '一半', 960, 862, S.p, C.hot, { font: FONT_H, weight: 700 });

    cutIn(ctx, a, 'T3', 0.28);
  };

  /* --------------------------------------------------- 07 conflict */
  draw.conflict = function (ctx, a) {
    const items = [
      { n: '水面交换', d: '全天持续', kind: 'surface', star: true },
      { n: '植物光合', d: '仅光照时段', kind: 'plant' },
      { n: '更换新水', d: '一次性', kind: 'water' },
      { n: '过滤器出水口', d: '持续，靠搅动水面', kind: 'outlet' },
    ];
    const cw = 348, gap = 42, x0 = 132, y0 = 396, ch = 400;

    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const cx = x0 + i * (cw + gap) + cw / 2;
      const t = clamp01((a.localT - 0.12 - i * 0.55) / 0.42);
      if (t <= 0) continue;
      const e = ease(t);
      const dy = (1 - e) * 30;
      const sc = 0.94 + 0.06 * e;

      ctx.save();
      ctx.translate(cx, y0 + ch / 2 + dy);
      ctx.scale(sc, sc);
      ctx.translate(-cx, -(y0 + ch / 2));

      // 卡片
      ctx.fillStyle = it.star ? 'rgba(24,48,42,0.94)' : 'rgba(14,28,25,0.9)';
      rrect(ctx, cx - cw / 2, y0, cw, ch, 10);
      ctx.fill();
      // dash 边框生长
      ctx.save();
      ctx.setLineDash([10, 8]);
      ctx.lineDashOffset = -(1 - e) * 220;
      ctx.strokeStyle = it.star ? 'rgba(79,195,161,' + (0.35 + 0.4 * a.beatPhase).toFixed(3) + ')'
        : 'rgba(122,141,132,0.34)';
      ctx.lineWidth = it.star ? 2 : 1.3;
      rrect(ctx, cx - cw / 2, y0, cw, ch, 10);
      ctx.stroke();
      ctx.restore();

      // 图标
      drawIcon(ctx, a, it.kind, cx, y0 + 128, it.star, e);

      // 序号
      num(ctx, '0' + (i + 1), cx - cw / 2 + 26, y0 + 40, S.t, C.dim, { align: 'left', alpha: 0.8 * e });

      // 名称
      txt(ctx, it.n, cx, y0 + 300, S.r, C.text, {
        font: i === 3 ? FONT_H : FONT_H, weight: 700, alpha: e,
      });
      // 持续时间
      note(ctx, it.d, cx, y0 + 344, 20, it.star ? C.accent : C.dim, 'center', 0.95 * e);
      if (it.star) {
        ctx.fillStyle = 'rgba(79,195,161,' + (0.5 + 0.5 * a.beatPhase).toFixed(3) + ')';
        ctx.fillRect(cx - 26, y0 + 356, 52, 2);
      }
      ctx.restore();
    }

    cutIn(ctx, a, 'T5', 0.24);
  };

  /* 07 的四个图标 */
  function drawIcon(ctx, a, kind, cx, cy, star, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    const col = star ? C.accent : 'rgba(160,178,170,0.85)';

    if (kind === 'surface') {
      const yy = cy;
      surface(ctx, { x0: cx - 108, x1: cx + 108, y: yy, amp: 13, phase: a.t * 1.9, k: 1.6, color: col, lw: 3 });
      arrow(ctx, cx, yy - 46, cx, yy - 12, col, 2, 9, 0.9);
      arrow(ctx, cx + 62, yy - 12, cx + 62, yy - 46, col, 2, 9, 0.9);
      // 下方水体刻度
      for (let i = 0; i < 3; i++) hair(ctx, cx - 70, cx + 70, yy + 30 + i * 17, C.faint, 0.9);
    } else if (kind === 'plant') {
      // 光束
      ctx.fillStyle = 'rgba(232,196,106,0.14)';
      ctx.beginPath();
      ctx.moveTo(cx - 16, cy - 100);
      ctx.lineTo(cx + 16, cy - 100);
      ctx.lineTo(cx + 62, cy + 76);
      ctx.lineTo(cx - 62, cy + 76);
      ctx.closePath();
      ctx.fill();
      // 水草
      ctx.strokeStyle = col;
      ctx.lineWidth = 3;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(cx + i * 20, cy + 84);
        ctx.quadraticCurveTo(cx + i * 26 + Math.sin(a.t * 1.4 + i) * 9, cy + 20,
          cx + i * 34 + Math.sin(a.t * 1.4 + i) * 16, cy - 26 - Math.abs(i) * 8);
        ctx.stroke();
      }
      // 上升气泡
      for (let i = 0; i < 7; i++) {
        const r = a.rngForId('picon', 'b' + i);
        const ph = ((a.t * 0.55 + r()) % 1);
        ctx.fillStyle = 'rgba(168,216,255,' + (0.6 * (1 - ph)).toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(cx - 40 + r() * 80, cy + 70 - ph * 130, 3.4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (kind === 'water') {
      // 水桶
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(cx - 78, cy - 62);
      ctx.lineTo(cx - 48, cy + 26);
      ctx.lineTo(cx + 14, cy + 26);
      ctx.lineTo(cx + 34, cy - 62);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx - 22, cy - 62, 34, Math.PI, 0);
      ctx.stroke();
      // 倾倒的水
      ctx.fillStyle = 'rgba(168,216,255,0.34)';
      ctx.beginPath();
      ctx.moveTo(cx + 36, cy - 44);
      ctx.quadraticCurveTo(cx + 78, cy - 20, cx + 66, cy + 74);
      ctx.lineTo(cx + 40, cy + 74);
      ctx.quadraticCurveTo(cx + 50, cy - 12, cx + 22, cy - 52);
      ctx.closePath();
      ctx.fill();
    } else {
      // 出水横管 + 射流 + 波纹
      ctx.fillStyle = 'rgba(122,141,132,0.9)';
      rrect(ctx, cx - 108, cy - 46, 150, 22, 11);
      ctx.fill();
      ctx.strokeStyle = C.faint;
      ctx.lineWidth = 1;
      ctx.stroke();
      for (let i = 0; i < 5; i++) {
        const hx = cx - 96 + i * 28;
        ctx.fillStyle = 'rgba(6,14,12,0.8)';
        ctx.beginPath();
        ctx.arc(hx, cy - 30, 2.4, 0, Math.PI * 2);
        ctx.fill();
        const flow = 0.5 + 0.5 * Math.sin(a.t * 6 + i);
        ctx.strokeStyle = 'rgba(168,216,255,' + (0.2 + 0.3 * flow).toFixed(3) + ')';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(hx, cy - 28);
        ctx.quadraticCurveTo(hx + 16, cy + 4, hx + 46, cy + 12);
        ctx.stroke();
      }
      // 水面波纹圈
      for (let i = 0; i < 3; i++) {
        const ph = ((a.t * 0.5 + i / 3) % 1);
        ctx.strokeStyle = 'rgba(79,195,161,' + (0.42 * (1 - ph)).toFixed(3) + ')';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(cx + 60, cy + 34, 12 + ph * 46, (12 + ph * 46) * 0.28, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  /* ---------------------------------------------------- 08 bridge1 */
  draw.bridge1 = function (ctx, a) {
    // 左：两行字
    txt(ctx, '换水', 240, 470, S.n, C.text, { font: FONT_H, weight: 700, align: 'left' });
    txt(ctx, '补不进氧', 240, 580, S.m, C.accent, { font: FONT_D, weight: 900, align: 'left' });
    hair(ctx, 240, 640, 640, 'rgba(122,141,132,0.4)', 1);
    note(ctx, '溶氧只在上层，两小时内散尽', 240, 690, S.s, C.dim, 'left', 0.85);

    // 右：溶氧竖管
    const mx = 1240, myTop = 260, myBot = 700, mw = 120;
    ctx.save();
    ctx.fillStyle = 'rgba(14,28,25,0.9)';
    rrect(ctx, mx - mw / 2, myTop, mw, myBot - myTop, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(122,141,132,0.4)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // 当前值
    const dip = clamp01((a.localT - 0.8) / 0.5);
    const fall = clamp01((a.localT - 1.6) / 3.6);
    let val = 4.0;
    if (a.localT > 0.8) val = lerp(4.0, 6.6, ease(dip));
    if (a.localT > 1.7) val = lerp(6.6, 4.1, easeIO(fall));

    const lvl = clamp01(val / 9);
    const waterTop = myBot - (myBot - myTop) * lvl;
    const gg = ctx.createLinearGradient(0, waterTop, 0, myBot);
    gg.addColorStop(0, 'rgba(168,216,255,0.62)');
    gg.addColorStop(1, 'rgba(79,195,161,0.38)');
    ctx.fillStyle = gg;
    ctx.fillRect(mx - mw / 2 + 4, waterTop, mw - 8, myBot - waterTop - 4);
    // 液面
    hair(ctx, mx - mw / 2 + 4, mx + mw / 2 - 4, waterTop, 'rgba(220,240,255,0.9)', 2);

    // 刻度
    for (let v = 0; v <= 9; v++) {
      const y = myBot - (myBot - myTop) * (v / 9);
      const big = v % 3 === 0;
      ctx.strokeStyle = big ? 'rgba(122,141,132,0.6)' : 'rgba(122,141,132,0.28)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(mx + mw / 2, y);
      ctx.lineTo(mx + mw / 2 + (big ? 14 : 7), y);
      ctx.stroke();
      if (big) num(ctx, String(v), mx + mw / 2 + 34, y, S.t, C.dim, { align: 'left', alpha: 0.8 });
    }
    ctx.restore();

    // 读数
    softShade(ctx, mx - mw / 2 - 108, waterTop, 96, 54, 0.86);
    num(ctx, val.toFixed(1), mx - mw / 2 - 108, waterTop, S.q, val > 5 ? C.accent : C.hot2, { align: 'center' });

    // 时间轴
    const tx0 = 980, tx1 = 1500, ty = 760;
    hair(ctx, tx0, tx1, ty, 'rgba(122,141,132,0.4)', 1);
    arrow(ctx, tx1 - 20, ty, tx1, ty, 'rgba(122,141,132,0.6)', 1.4, 8, 0.9);
    num(ctx, '0h', tx0, ty + 30, S.t, C.dim);
    num(ctx, '2h', tx1, ty + 30, S.t, C.dim);
    // 移动的时间点
    const tpos = tx0 + (tx1 - tx0) * clamp01((a.localT - 1.7) / 3.6);
    if (a.localT > 1.7) {
      ctx.fillStyle = C.hot;
      ctx.beginPath();
      ctx.arc(tpos, ty, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // 回落虚线斜坡 + 箭头
    if (a.localT > 1.9) {
      ctx.save();
      ctx.setLineDash([6, 7]);
      ctx.strokeStyle = 'rgba(207,91,60,0.7)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(mx + mw / 2 + 6, myBot - (myBot - myTop) * (6.6 / 9));
      ctx.lineTo(mx + mw / 2 + 190, myBot - (myBot - myTop) * (4.1 / 9));
      ctx.stroke();
      ctx.restore();
      arrow(ctx, mx + mw / 2 + 150, myBot - (myBot - myTop) * (5.0 / 9),
        mx + mw / 2 + 190, myBot - (myBot - myTop) * (4.1 / 9), 'rgba(207,91,60,0.85)', 1.6, 9, 1);
      note(ctx, '两小时内散尽', mx + mw / 2 + 120, myBot - (myBot - myTop) * (4.1 / 9) + 44,
        S.t, C.hot2, 'left', 0.9);
    }

    cutIn(ctx, a, 'T2', 0.26);
  };

  /* ----------------------------------------------------- 09 expand */
  draw.expand = function (ctx, a) {
    const cfg = [
      { x: 150, name: '敞口', amp: 14, o2: 46, val: '8.6', col: C.accent, note: '水面自由交换' },
      { x: 700, name: '玻璃盖', amp: 2.4, o2: 16, val: '5.2', col: C.hot, note: '波纹被压平' },
      { x: 1250, name: '油膜', amp: 0.6, o2: 5, val: '3.4', col: C.hot2, note: '氧点撞膜弹回' },
    ];
    const tw = 400, sy = 420, fl = 800;

    for (let i = 0; i < cfg.length; i++) {
      const c = cfg[i];
      const t = clamp01((a.localT - i * 2.4) / 0.55);
      if (t <= 0) continue;
      const e = ease(t);
      ctx.save();
      ctx.globalAlpha = e;
      const x0 = c.x, x1 = c.x + tw;

      waterBody(ctx, { x0: x0, x1: x1, y: sy, amp: c.amp, phase: a.t * 1.4 + i, k: 1.7 },
        fl, 'rgba(18,48,43,0.6)', 1);
      substrate(ctx, x0, x1, fl, 'rgba(24,38,33,0.85)');
      rocks(ctx, x0, x1, fl, 'rgba(36,54,47,0.95)', 1, 0.6);
      plants(ctx, a, x0, x1, fl, 'rgba(64,132,106,0.8)', 10, 0.75, 0.7);

      // 氧点：敞口大量涌入，盖子变慢，油膜弹开
      for (let k = 0; k < c.o2; k++) {
        const r = a.rngForId('ex' + i, 'o' + k);
        const bx = x0 + 24 + r() * (tw - 48);
        let ph = ((a.t * (0.16 + r() * 0.2) + r()) % 1);
        let yy;
        if (i === 2) {
          // 油膜：撞到就弹回（只在上方一小段来回）
          const bounce = Math.abs(Math.sin(a.t * 1.6 + r() * 6.28));
          yy = sy - 24 - bounce * 60;
        } else {
          yy = lerp(sy + 10, fl - 60, ph);
        }
        ctx.fillStyle = 'rgba(79,195,161,' + (0.3 + r() * 0.55).toFixed(3) + ')';
        ctx.fillRect(bx, yy, 5, 5);
      }

      // 玻璃盖
      if (i === 1) {
        ctx.fillStyle = 'rgba(168,216,255,0.10)';
        ctx.fillRect(x0 + 6, sy - 22, tw - 12, 14);
        ctx.strokeStyle = 'rgba(200,230,255,0.5)';
        ctx.lineWidth = 1.4;
        ctx.strokeRect(x0 + 6, sy - 22, tw - 12, 14);
      }
      // 油膜
      if (i === 2) {
        ctx.fillStyle = 'rgba(122,141,132,0.42)';
        ctx.fillRect(x0, sy - 9, tw, 10);
        hair(ctx, x0, x1, sy - 9, 'rgba(190,205,196,0.6)', 1.2);
      }

      surface(ctx, { x0: x0, x1: x1, y: sy, amp: c.amp, phase: a.t * 1.4 + i, k: 1.7, color: C.cool, lw: 2.4 });
      glass(ctx, x0, x1, 390, fl, 'rgba(122,141,132,0.5)', 1);

      // 两条鱼
      for (let k = 0; k < 2; k++) {
        const r = a.rngForId('exf' + i, 'f' + k);
        fish(ctx, x0 + 90 + r() * (tw - 180), sy + 90 + r() * (fl - sy - 190),
          i === 0 ? 0.95 : 0.85, Math.sin(a.t * 0.6 + k) * 0.12,
          i === 0 ? C.accent : 'rgba(120,136,128,0.9)', 0.9,
          { detail: 0.85, wave: a.t * 5 + k });
      }

      // 缺省水面情况下的读数
      num(ctx, c.val, x0 + tw / 2, 838, S.n, c.col, { align: 'center' });
      txt(ctx, c.name, x0 + tw / 2, 896, S.s, C.text, { font: FONT_H, weight: 500, alpha: 0.92 });
      ctx.restore();
    }

    // 放大镜：5μm 膜（放到左上空白区，用竖直引线指向第一个缸的水面）
    const mt = enter(clamp01((a.localT - 6.6) / 0.55));
    if (mt > 0) {
      ctx.save();
      ctx.globalAlpha = mt;
      const mx = 300, my = 208, mr = 92;
      // 引线先画，避免压在圆上
      ctx.strokeStyle = 'rgba(122,141,132,0.42)';
      ctx.lineWidth = 1;
      ctx.setLineDash([6, 7]);
      ctx.beginPath();
      ctx.moveTo(mx, my + mr + 6);
      ctx.lineTo(mx, sy - 14);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(8,18,16,0.94)';
      ctx.beginPath();
      ctx.arc(mx, my, mr, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.beginPath();
      ctx.arc(mx, my, mr - 4, 0, Math.PI * 2);
      ctx.clip();
      // 上：空气，下：水，中间一条膜
      ctx.fillStyle = 'rgba(168,216,255,0.10)';
      ctx.fillRect(mx - mr, my - mr, mr * 2, mr);
      ctx.fillStyle = 'rgba(30,70,62,0.55)';
      ctx.fillRect(mx - mr, my, mr * 2, mr);
      ctx.fillStyle = 'rgba(232,196,106,0.55)';
      ctx.fillRect(mx - mr, my - 4, mr * 2, 7);
      // 膜里被挡住的小点
      for (let k = 0; k < 10; k++) {
        const r = a.rngForId('mag', 'p' + k);
        ctx.fillStyle = 'rgba(79,195,161,' + (0.3 + r() * 0.5).toFixed(3) + ')';
        ctx.fillRect(mx - mr + 10 + r() * (mr * 2 - 20), my - 12 + r() * 22, 3.4, 3.4);
      }
      ctx.restore();
      ctx.strokeStyle = 'rgba(122,141,132,0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(mx, my, mr, 0, Math.PI * 2);
      ctx.stroke();
      // 标签放到右侧，不压缸
      num(ctx, '5μm', mx + mr + 26, my - 26, S.r, C.hot, { align: 'left' });
      note(ctx, '交换只发生在这层膜上', mx + mr + 26, my + 18, S.t, C.dim, 'left', 0.9);
      ctx.restore();
    }

    cutIn(ctx, a, 'T5', 0.24);
  };

  /* ------------------------------------------------------ 10 macro */
  draw.macro = function (ctx, a) {
    const X0 = 300, X1 = 1500, Y0 = 800, Y1 = 260;
    const TMAX = 35, DMAX = 16;
    const xOf = (T) => lerp(X0, X1, T / TMAX);
    const yOf = (v) => lerp(Y0, Y1, v / DMAX);

    // 清水饱和溶氧实表（1 atm，mg/L）：0/5/10/15/20/25/30/35 ℃
    const SAT_T = [0, 5, 10, 15, 20, 25, 30, 35];
    const SAT_V = [14.62, 12.77, 11.29, 10.08, 9.09, 8.26, 7.56, 6.95];
    const satur = (T) => {
      const t = clamp01(T / TMAX) * TMAX;
      for (let i = 0; i < SAT_T.length - 1; i++) {
        if (t <= SAT_T[i + 1]) {
          const u = (t - SAT_T[i]) / (SAT_T[i + 1] - SAT_T[i]);
          return lerp(SAT_V[i], SAT_V[i + 1], u);
        }
      }
      return SAT_V[SAT_V.length - 1];
    };
    // 实际溶氧：比饱和低一档，随温度缓降（鱼缸里氧一边进一边被耗掉）
    const actual = (T) => 5.2 - 0.08 * (T - 20);
    // 鱼的需求：每升 10℃ 约翻一倍多
    const demand = (T) => 2.0 * Math.pow(2.2, (T - 20) / 10);
    // 供需相等（30℃ 时三条线在这里碰头：实际 4.40 / 需求 4.40）
    const TCROSS = 30;

    // 网格
    for (let v = 0; v <= 16; v += 2) {
      hair(ctx, X0, X1, yOf(v), 'rgba(22,36,31,0.9)', 1);
      num(ctx, String(v), X0 - 22, yOf(v), S.t, C.dim, { align: 'right', alpha: 0.7 });
    }
    for (let T = 0; T <= 35; T += 5) {
      vhair(ctx, xOf(T), Y1, Y0, 'rgba(22,36,31,0.9)', 1);
      num(ctx, T + '°', xOf(T), Y0 + 28, S.t, C.dim, { align: 'center', alpha: 0.7 });
    }
    hair(ctx, X0, X1 + 20, Y0, 'rgba(122,141,132,0.5)', 1.2);
    vhair(ctx, X0, Y1, Y0, 'rgba(122,141,132,0.5)', 1.2);
    note(ctx, 'mg/L', X0 - 22, Y1 - 26, S.t, C.dim, 'right', 0.8);
    note(ctx, '水温 ℃', X0, Y0 + 58, S.t, C.dim, 'left', 0.8);

    const T = lerp(20, 33.0, easeIO(clamp01((a.localT - 1.0) / 3.6)));

    // 缺口阴影：只画「需求 > 实际」的那一段，也就是 30℃ 之后
    const gA = Math.max(TCROSS, 20), gB = Math.max(gA + 0.1, Math.min(35, 30 + (T - 20) * 1.25));
    if (T > gA + 0.05) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(xOf(gA), yOf(demand(gA)));
      for (let t = gA; t <= gB; t += 0.4) ctx.lineTo(xOf(t), yOf(demand(t)));
      for (let t = gB; t >= gA; t -= 0.4) ctx.lineTo(xOf(t), yOf(actual(t)));
      ctx.closePath();
      ctx.fillStyle = 'rgba(207,91,60,' + (0.18 + 0.14 * clamp01((T - TCROSS) / 2.5)).toFixed(3) + ')';
      ctx.fill();
      ctx.restore();
    }

    // 饱和溶氧（浅蓝，最上面一条）
    ctx.save();
    ctx.strokeStyle = C.cool;
    ctx.lineWidth = 3;
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    for (let t = 0; t <= 35; t += 0.4) {
      const x = xOf(t), y = yOf(satur(t));
      if (t === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // 实际溶氧（青绿，中间一条）
    ctx.strokeStyle = C.accent;
    ctx.lineWidth = 3.4;
    ctx.globalAlpha = 1;
    ctx.beginPath();
    for (let t = 0; t <= 35; t += 0.4) {
      const x = xOf(t), y = yOf(actual(t));
      if (t === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // 鱼的需求（橙，从下往上冲）
    ctx.strokeStyle = C.hot2;
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    for (let t = 0; t <= 35; t += 0.4) {
      const x = xOf(t), y = yOf(demand(t));
      if (t === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();

    // 曲线名
    txt(ctx, '饱和溶氧', xOf(1) + 16, yOf(15.2), S.r, C.cool, { font: FONT_H, weight: 500, align: 'left', alpha: 0.9 });
    txt(ctx, '实际溶氧', xOf(1) + 16, yOf(8.0), S.r, C.accent, { font: FONT_H, weight: 500, align: 'left' });
    txt(ctx, '鱼的需求', xOf(22.4), yOf(1.15), S.r, C.hot2, { font: FONT_H, weight: 500, align: 'left' });

    // 30℃ 供需相等：交叉环
    const crv = clamp01((T - (TCROSS - 0.6)) / 0.8);
    if (crv > 0.01) {
      const cxp = xOf(TCROSS), cyp = yOf(actual(TCROSS));
      const tw = 0.5 + 0.5 * Math.sin(a.t * (Math.PI * 2) / a.beatPeriod);
      ctx.save();
      ctx.globalAlpha = crv;
      ctx.strokeStyle = C.hot;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cxp, cyp, 12 + 3 * tw, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = crv * 0.4;
      ctx.beginPath();
      ctx.arc(cxp, cyp, 22 + 6 * tw, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      note(ctx, '30℃ 供需相等', cxp, cyp + 40, S.t, C.hot, 'center', 0.95 * crv);
      // 交叉之后标「缺口」，压在阴影右侧、避开温度指针
      const gv = clamp01((T - TCROSS) / 0.7);
      if (gv > 0.01) {
        const gxT = 33.4;
        const ly0 = yOf(3.0), ly1 = yOf(actual(gxT)) - 6;
        vhair(ctx, xOf(gxT) - 30, ly0 - 10, ly1, 'rgba(207,91,60,0.5)', 1, [4, 5]);
        txt(ctx, '缺口', xOf(gxT) + 2, ly0, S.r, C.hot2, { font: FONT_H, weight: 700, align: 'center', alpha: 0.95 * gv });
      }
    }

    // 竖指针
    const px = xOf(T);
    vhair(ctx, px, Y1 - 10, Y0, 'rgba(238,245,239,0.55)', 1.6, [7, 7]);
    num(ctx, T.toFixed(1) + '℃', px, Y1 - 34, S.r, C.text, { align: 'center' });

    // 三条线上的点
    const dot = (v, col) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(px, yOf(v), 6.5, 0, Math.PI * 2);
      ctx.fill();
    };
    dot(satur(T), C.cool);
    dot(actual(T), C.accent);
    dot(demand(T), C.hot2);

    // 右侧读数
    softShade(ctx, 1700, 300, 190, 96, 0.88);
    num(ctx, satur(T).toFixed(1), 1700, 282, S.p, C.cool, { align: 'center' });
    note(ctx, '饱和溶氧', 1700, 328, S.t, C.dim, 'center', 0.9);
    softShade(ctx, 1700, 424, 190, 96, 0.88);
    num(ctx, actual(T).toFixed(1), 1700, 406, S.p, C.accent, { align: 'center' });
    note(ctx, '实际溶氧', 1700, 452, S.t, C.dim, 'center', 0.9);
    softShade(ctx, 1700, 548, 190, 96, 0.88);
    num(ctx, demand(T).toFixed(1), 1700, 530, S.p, C.hot2, { align: 'center' });
    note(ctx, '鱼的需求', 1700, 576, S.t, C.dim, 'center', 0.9);

    cutIn(ctx, a, 'T3', 0.28);
  };

  /* --------------------------------------------------- 11 cooldown */
  draw.cooldown = function (ctx, a) {
    const Y = 452;
    const flow = 0.5 + 0.5 * Math.sin(a.t * 1.1);

    // 主流
    ctx.save();
    const grad = ctx.createLinearGradient(200, 0, 1700, 0);
    grad.addColorStop(0, 'rgba(79,195,161,0.95)');
    grad.addColorStop(1, 'rgba(79,195,161,0.30)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(200, Y);
    ctx.lineTo(1700, Y);
    ctx.stroke();
    ctx.restore();

    // 流动中的亮点
    for (let i = 0; i < 16; i++) {
      const r = a.rngForId('flow', 'p' + i);
      const ph = ((a.t * 0.16 + r()) % 1);
      const x = lerp(210, 1690, ph);
      ctx.fillStyle = 'rgba(220,255,240,' + (0.5 * (1 - ph * 0.4)).toFixed(3) + ')';
      ctx.fillRect(x, Y - 2, 12, 4);
    }

    // 三条支流
    const br = [
      { x: 620, w: 11, label: '生化过滤与分解', col: 'rgba(79,195,161,0.85)' },
      { x: 960, w: 7, label: '鱼的呼吸', col: 'rgba(168,216,255,0.8)' },
      { x: 1300, w: 4, label: '夜间反转的植物', col: 'rgba(232,196,106,0.75)' },
    ];
    for (let i = 0; i < br.length; i++) {
      const b = br[i];
      const t = enter(clamp01((a.localT - 0.8 - i * 0.7) / 0.7));
      if (t <= 0) continue;
      ctx.save();
      ctx.globalAlpha = t;
      ctx.strokeStyle = b.col;
      ctx.lineWidth = b.w;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(b.x, Y);
      ctx.quadraticCurveTo(b.x + 10, Y + 90, b.x + 6, Y + 210);
      ctx.stroke();
      // 下沉的粒子
      for (let k = 0; k < 3; k++) {
        const ph = ((a.t * 0.4 + k / 3 + i * 0.2) % 1);
        ctx.fillStyle = b.col;
        ctx.globalAlpha = t * (0.7 * (1 - ph));
        ctx.beginPath();
        ctx.arc(b.x + 8 + Math.sin(ph * 6 + i) * 5, Y + 20 + ph * 190, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = t;
      txt(ctx, b.label, b.x + 6, Y + 250, S.s, C.text, { font: FONT_H, weight: 500, align: 'center', alpha: 0.92 * t });
      // 递减提示
      num(ctx, '×' + (0.5 - i * 0.14).toFixed(2), b.x + 6, Y + 286, S.t, C.dim, { align: 'center', alpha: 0.7 * t });
      ctx.restore();
    }

    // 主流末端越来越细
    note(ctx, '留在水里的', 1560, Y - 40, S.s, C.dim, 'center', 0.9);
    num(ctx, '×' + (0.18 + 0.04 * flow).toFixed(2), 1700, Y + 40, S.t, C.dim, { align: 'center', alpha: 0.7 });

    note(ctx, '示意，非比例', 1800, 880, S.t, C.dim, 'right', 0.6);

    cutIn(ctx, a, 'T5', 0.24);
  };

  /* ----------------------------------------------------- 12 emerge */
  draw.emerge = function (ctx, a) {
    const names = ['水温升高', '水面被封', '不扰动水面', '有机负荷', '夜间反转', '滤材抢氧', '密度过高'];
    const x0 = 132, x1 = 1788;
    const tw = 118;
    const gap = (x1 - x0 - tw * 7) / 6;
    const tTop = 452, tBot = 690;

    txt(ctx, '七个原因', 132, 248, S.o, C.text, { font: FONT_H, weight: 700, align: 'left' });
    const subT = clamp01((a.localT - 2.2) / 0.6);
    note(ctx, '每一个，最后都是同一件事：水面', 132, 314, S.s, C.dim, 'left', 0.88 * subT);

    const acc = (a.slot && a.slot.accents) ? a.slot.accents : [];
    const wTop = tTop + 14;

    for (let i = 0; i < 7; i++) {
      const cx = x0 + i * (tw + gap);
      // 命中即封上，并且一直封着（accentsHit 只负责那一击的白闪）
      const at = acc[i] == null ? i * 0.534 : acc[i];
      const seal = ease(clamp01((a.t - at) / 0.34));
      const hit = (a.accentsHit && a.accentsHit[i]) || 0;
      const k = seal;

      ctx.save();

      // 缸框
      ctx.strokeStyle = seal > 0.5 ? 'rgba(207,91,60,0.75)' : 'rgba(122,141,132,0.42)';
      ctx.lineWidth = seal > 0.5 ? 2 : 1.4;
      ctx.strokeRect(cx, tTop, tw, tBot - tTop);

      // 水：上亮下暗（未封是活的青绿，封上转灰绿）
      const g = ctx.createLinearGradient(0, wTop, 0, tBot);
      const cr = Math.round(lerp(79, 96, k)), cg = Math.round(lerp(195, 118, k)), cb2 = Math.round(lerp(161, 104, k));
      g.addColorStop(0, 'rgba(' + cr + ',' + cg + ',' + cb2 + ',' + (0.62 - 0.22 * k).toFixed(3) + ')');
      g.addColorStop(1, 'rgba(' + cr + ',' + cg + ',' + cb2 + ',0.12)');
      ctx.fillStyle = g;
      ctx.fillRect(cx + 2, wTop, tw - 4, tBot - wTop - 2);

      // 水面线（封上后压平）
      surface(ctx, {
        x0: cx + 2, x1: cx + tw - 2, y: wTop, amp: lerp(6, 0.6, k),
        phase: a.t * 1.5 + i, k: 1.4,
        color: seal > 0.5 ? 'rgba(190,205,196,0.7)' : C.cool, lw: 2,
      });

      // 编号
      num(ctx, '0' + (i + 1), cx + tw / 2, wTop + 46, S.s,
        seal > 0.5 ? C.hot2 : 'rgba(168,216,255,0.85)', { align: 'center', weight: 600 });

      // 盖板：从上方压下并留在原位
      if (seal > 0.001) {
        const lidY = wTop - 18 * seal;
        ctx.fillStyle = 'rgba(150,168,158,' + (0.88 * seal).toFixed(3) + ')';
        ctx.fillRect(cx - 6, lidY, tw + 12, 18);
        ctx.strokeStyle = 'rgba(207,91,60,' + (0.9 * seal).toFixed(3) + ')';
        ctx.lineWidth = 1.4;
        ctx.strokeRect(cx - 6, lidY, tw + 12, 18);
      }
      // 未封：氧箭头进入；正要封：箭头被顶回去
      if (seal < 0.999) {
        const ph = ((a.t * 0.9 + i * 0.2) % 1);
        const back = seal * 26;
        arrow(ctx, cx + tw / 2, wTop - 30 - ph * 12 - back, cx + tw / 2, wTop - 6 - ph * 6 - back,
          'rgba(79,195,161,' + (0.75 * (1 - ph * 0.5) * (1 - seal)).toFixed(3) + ')', 1.8, 7, 1);
      }

      // 名称
      txt(ctx, names[i], cx + tw / 2, 742, names[i].length > 4 ? 22 : 24,
        seal > 0.5 ? C.hot2 : C.text,
        { font: FONT_H, weight: 500, align: 'center', alpha: 0.92 });

      // 命中白闪
      if (hit > 0.01) {
        ctx.fillStyle = 'rgba(238,255,246,' + (0.5 * hit).toFixed(3) + ')';
        ctx.fillRect(cx - 4, tTop - 4, tw + 8, tBot - tTop + 8);
      }
      ctx.restore();
    }

    // 七个封完之后：一条线把它们连到同一处水面
    const conv = clamp01((a.t - (acc[6] == null ? 3.7 : acc[6])) / 0.26);
    if (conv > 0.01) {
      const ly = 786;
      ctx.save();
      ctx.strokeStyle = 'rgba(207,91,60,' + (0.45 * conv).toFixed(3) + ')';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x0 + tw / 2, ly);
      ctx.lineTo(x0 + tw / 2 + (x1 - x0) * conv, ly);
      ctx.stroke();
      for (let i = 0; i < 7; i++) {
        const cxx = x0 + i * (tw + gap) + tw / 2;
        if (cxx > x0 + tw / 2 + (x1 - x0) * conv) break;
        ctx.fillStyle = C.hot2;
        ctx.fillRect(cxx - 2, ly - 2, 4, 4);
      }
      ctx.restore();
    }

    cutIn(ctx, a, 'T4', 0.30);
  };

  /* ---------------------------------------------------- 13 pre_drop */
  draw.pre_drop = function (ctx, a) {
    // 安静：只有一条下降曲线 + 会走的时间（时间由 localT 插值，不取系统时间）
    const p = clamp01(a.localT / 7.4);

    // 时间：18:00 → 06:00
    const totalMin = 18 * 60 + easeIO(p) * 720;
    const mm = Math.floor(totalMin % 60);
    const hh = Math.floor((totalMin / 60) % 24);
    const hhS = (hh < 10 ? '0' : '') + hh;
    const mmS = (mm < 10 ? '0' : '') + mm;

    // 曲线
    const x0 = 260, x1 = 1660, y0 = 340, y1 = 700;
    const curveY = (u) => {
      // 18:00 -> 06:00，最低在 u≈0.72（04:40），之后略回升
      const dip = Math.pow(Math.min(u, 0.72) / 0.72, 0.85);
      const back = u > 0.72 ? (u - 0.72) / 0.28 : 0;
      return lerp(y0, y1, dip) - back * 90;
    };

    // 轴
    vhair(ctx, x0, y0 - 30, y1 + 40, 'rgba(122,141,132,0.34)', 1);
    hair(ctx, x0, x1, y1 + 40, 'rgba(122,141,132,0.34)', 1);
    num(ctx, '7.5', x0 - 24, y0, S.t, C.dim, { align: 'right', alpha: 0.75 });
    num(ctx, '4.2', x0 - 24, y1, S.t, C.dim, { align: 'right', alpha: 0.75 });

    // 已走过的曲线
    ctx.save();
    ctx.strokeStyle = C.accent;
    ctx.lineWidth = 3.4;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    const stp = 0.006;
    for (let u = 0; u <= p; u += stp) {
      const x = lerp(x0, x1, u);
      const y = curveY(u);
      if (u === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();

    // 未来段（极淡虚线）
    ctx.save();
    ctx.setLineDash([5, 9]);
    ctx.strokeStyle = 'rgba(122,141,132,0.28)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let u = p; u <= 1.0001; u += stp) {
      const x = lerp(x0, x1, u);
      const y = curveY(u);
      if (u === p) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();

    // 当前点
    const cxp = lerp(x0, x1, p);
    const cyp = curveY(p);
    ctx.fillStyle = C.text;
    ctx.beginPath();
    ctx.arc(cxp, cyp, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(238,245,239,0.4)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(cxp, cyp, 13, 0, Math.PI * 2);
    ctx.stroke();

    // 会走的时间
    num(ctx, hhS + ':' + mmS, x1, 236, S.n, C.text, { align: 'right' });
    note(ctx, '缸内溶氧随时间下降', x1, 300, S.s, C.dim, 'right', 0.88);

    // 最低点标注
    const tl = enter(clamp01((a.localT - 4.4) / 0.7));
    if (tl > 0) {
      const lx = lerp(x0, x1, 0.72);
      const ly = curveY(0.72);
      ctx.strokeStyle = 'rgba(232,196,106,' + (0.6 * tl).toFixed(3) + ')';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(lx, ly, 9, 0, Math.PI * 2);
      ctx.stroke();
      note(ctx, '04:40 最低', lx + 20, ly + 4, S.s, C.hot, 'left', 0.92 * tl);
    }

    note(ctx, '夜间，植物与藻类转为耗氧', x0, 800, S.s, C.dim, 'left', 0.85);

    cutIn(ctx, a, 'T3', 0.28);
  };

  /* -------------------------------------------------- 14 drop2_hit */
  draw.drop2_hit = function (ctx, a) {
    const lt = a.localT;
    const sy = 300;

    // 0.4s 起薄膜从两侧推进合拢
    const close = ease(clamp01((lt - 0.4) / 1.4));
    const sealed = close >= 1;

    // 推近水面：tank y=300 → 屏幕 520
    ctx.save();
    ctx.translate(CX, 520);
    ctx.scale(1.6, 1.6);
    ctx.translate(-CX, -sy);

    waterBg(ctx, a, sy, 860);
    waterBody(ctx, { x0: 120, x1: 1560, y: sy, amp: lerp(7, 0, close), phase: a.t * 1.6, k: 1.6 },
      860, 'rgba(16,46,42,0.6)', 1);
    caustics(ctx, a, 120, 1560, sy, 860, 0.5);
    rocks(ctx, 120, 1560, 860, 'rgba(36,54,47,0.95)', 1, 1);
    plants(ctx, a, 120, 1560, 860, 'rgba(64,140,110,0.8)', 8, 0.8, 1);
    surface(ctx, {
      x0: 120, x1: 1560, y: sy, amp: lerp(7, 0, close), phase: a.t * 1.6, k: 1.6,
      color: C.cool, lw: 2.6, glow: true,
    });
    glass(ctx, 120, 1560, 300, 860, 'rgba(122,141,132,0.45)', 1);

    // 四条鱼上浮到水面、嘴顶住膜
    for (let i = 0; i < 4; i++) {
      const r = a.rngForId('d2f', 'f' + i);
      const xx = lerp(220, 1460, [0.16, 0.4, 0.62, 0.86][i]);
      const yy = lerp(sy + 150, sy + 44, ease(clamp01((lt - 0.6) / 2.4)));
      const rate = lerp(1.0, 1.9, close);
      fish(ctx, xx, yy, 1.15, -Math.PI / 2 + Math.sin(a.t * 0.5 + i) * 0.1, C.dim, 1, {
        detail: 1,
        mouth: 0.5 + 0.5 * Math.sin(a.t * 6.4 * rate + r() * 6.28),
        wave: a.t * 6 + i,
      });
    }
    ctx.restore();

    // ---- 薄膜：精确压在水面线上（水面 = 屏幕 520）
    const FY = 520;
    if (close > 0.01) {
      const half = (1920 / 2) * close + 40;
      const mh = 30;                    // 膜的厚度：要看得见，不能和细水面线混在一起
      ctx.save();
      // 膜体：上层灰绿玻璃感，下缘更深
      const mg = ctx.createLinearGradient(0, FY - 8, 0, FY - 8 + mh);
      mg.addColorStop(0, 'rgba(212,226,216,0.86)');
      mg.addColorStop(0.42, 'rgba(140,160,148,0.80)');
      mg.addColorStop(1, 'rgba(78,96,86,0.88)');
      ctx.fillStyle = mg;
      ctx.fillRect(0, FY - 8, half, mh);
      ctx.fillRect(1920 - half, FY - 8, half, mh);
      // 上表面高光 + 下缘暗线，让它有体积
      ctx.strokeStyle = 'rgba(238,245,239,0.92)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, FY - 7.5); ctx.lineTo(half, FY - 7.5);
      ctx.moveTo(1920 - half, FY - 7.5); ctx.lineTo(1920, FY - 7.5);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(10,20,17,0.65)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, FY - 8 + mh); ctx.lineTo(half, FY - 8 + mh);
      ctx.moveTo(1920 - half, FY - 8 + mh); ctx.lineTo(1920, FY - 8 + mh);
      ctx.stroke();
      // 膜上的斜纹（画面质感：一层壳）
      ctx.strokeStyle = 'rgba(46,66,58,0.35)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 60; i++) {
        const xx = i * 34;
        if (xx > half && xx < 1920 - half) continue;
        ctx.beginPath();
        ctx.moveTo(xx, FY - 6); ctx.lineTo(xx + 12, FY - 8 + mh - 2);
        ctx.stroke();
      }
      // 膜前沿（合拢处）加亮
      if (close < 1) {
        ctx.fillStyle = 'rgba(207,91,60,0.95)';
        ctx.fillRect(half - 6, FY - 12, 6, mh + 10);
        ctx.fillRect(1920 - half, FY - 12, 6, mh + 10);
      }
      ctx.restore();
    }

    // ---- 氧点：从上方砸向水面，封上后撞膜弹回
    const nO2 = 26;
    for (let i = 0; i < nO2; i++) {
      const r = a.rngForId('d2o2', 'o' + i);
      const bx = 80 + r() * 1760;
      const ph = ((a.t * (0.28 + r() * 0.3) + r()) % 1);
      let yy;
      if (sealed) {
        // 弹回：落到膜上方一小段，然后被弹开
        const bounce = Math.abs(Math.sin(a.t * 1.2 + r() * 6.28));
        yy = FY - 12 - bounce * 150;
      } else {
        yy = lerp(120, FY - 8, ph);
      }
      ctx.fillStyle = 'rgba(79,195,161,' + (0.35 + r() * 0.5).toFixed(3) + ')';
      ctx.fillRect(bx + Math.sin(a.t * 0.9 + r() * 6.28) * 12, yy, 5, 5);
    }

    // ---- 合拢瞬间白闪
    if (lt > 1.6 && lt < 1.9) {
      const fl = 1 - clamp01((lt - 1.6) / 0.3);
      ctx.fillStyle = 'rgba(240,255,250,' + (0.5 * fl).toFixed(3) + ')';
      ctx.fillRect(0, 0, W, H);
    }

    // ---- 溶氧读数（本镜唯一发光点）
    const seq = [8.9, 7.4, 6.1, 5.2, 4.6, 4.2];
    let idx = 0;
    if (lt > 4.6) idx = Math.min(5, 1 + Math.floor((lt - 4.6) / 0.22));
    const vv = seq[idx];
    const vcol = vv > 7 ? C.cool : vv > 5.4 ? C.hot : C.hot2;
    glowText(ctx, vv.toFixed(1), 1660, 300, S.m, vcol, vcol, 26, {
      font: FONT_N, weight: 700, align: 'center',
    });
    note(ctx, 'mg/L', 1660, 372, S.t, C.dim, 'center', 0.85);

    // 底部一行
    const tb = enter(clamp01((lt - 2.0) / 0.8));
    note(ctx, '水面，是氧唯一的入口', CX, 880, S.s, C.hot, 'center', 0.92 * tb);

    cutIn(ctx, a, 'T1', 0.16);
  };

  /* ------------------------------------------------------ 15 climax */
  draw.climax = function (ctx, a) {
    const sy = 430, fl = 830, top = 380;
    const LA = { x0: 120, x1: 790 };
    const RB = { x0: 1140, x1: 1810 };

    /* ---------- 左缸：滤桶（与 01 镜同一套画法） ---------- */
    waterBody(ctx, { x0: LA.x0, x1: LA.x1, y: sy, amp: 2, phase: a.t * 0.6, k: 1 },
      fl, 'rgba(14,40,36,0.72)', 1);
    substrate(ctx, LA.x0, LA.x1, fl, 'rgba(24,38,33,0.9)');
    rocks(ctx, LA.x0, LA.x1, fl, 'rgba(36,54,47,0.95)', 1, 0.8);
    plants(ctx, a, LA.x0, LA.x1, fl, 'rgba(60,126,100,0.8)', 6, 0.7, 0.8);
    glass(ctx, LA.x0, LA.x1, top, fl, 'rgba(122,141,132,0.5)', 1);
    surface(ctx, { x0: LA.x0, x1: LA.x1, y: sy, amp: 2, phase: a.t * 0.6, k: 1, color: C.cool, lw: 2.2 });

    // 桶体（缸外）
    canisterFilter(ctx, 820, 430, 170, 390, a, { pulse: a.bass });
    // 出水管：桶顶 → 越过缸口 → 沉到水面下
    hose(ctx, [[880, 420], [880, 352], [806, 352], [796, 372], [796, 492]], a, 1);
    // 进水花篮 + 进水管：缸底 → 桶底
    strainer(ctx, 520, fl + 4, 96, 54, a, 1);
    hose(ctx, [[520, fl + 6], [520, 872], [700, 884], [872, 862], [882, 826]], a, 1);
    // 出水横管：沉在水面以下 60px
    outletBar(ctx, 560, 780, sy + 60, 'level', a, 1, C.accent);

    // 鱼：三条贴水面喘（缺氧）
    for (let i = 0; i < 3; i++) {
      fish(ctx, lerp(LA.x0 + 130, LA.x1 - 170, [0.22, 0.52, 0.78][i]),
        sy + 56 + i * 8 + Math.sin(a.t * 1.1 + i * 1.6) * 3,
        1.85, -Math.PI / 2 + Math.sin(a.t * 0.7 + i) * 0.10,
        'rgba(150,168,158,0.98)', 1, {
          detail: 1, mouth: 0.55 + 0.45 * Math.sin(a.t * (7.2 + i * 0.6) + i),
          wave: a.t * 6 + i,
        });
    }

    /* ---------- 右缸：滴流 ---------- */
    waterBody(ctx, { x0: RB.x0, x1: RB.x1, y: sy, amp: 11, phase: a.t * 2.1, k: 1.7 },
      fl, 'rgba(20,58,52,0.72)', 1);
    caustics(ctx, a, RB.x0, RB.x1, sy, fl, 0.75);
    substrate(ctx, RB.x0, RB.x1, fl, 'rgba(26,42,36,0.9)');
    rocks(ctx, RB.x0, RB.x1, fl, 'rgba(40,60,52,0.95)', 1, 0.8);
    plants(ctx, a, RB.x0, RB.x1, fl, 'rgba(72,156,122,0.9)', 16, 0.85, 0.8);
    glass(ctx, RB.x0, RB.x1, top, fl, 'rgba(122,141,132,0.5)', 1);
    surface(ctx, {
      x0: RB.x0, x1: RB.x1, y: sy, amp: 11, phase: a.t * 2.1, k: 1.7,
      color: C.cool, lw: 3, glow: true,
    });

    // ---- 滴流塔：三层盒，坐在缸口上
    const TW = 360, TX = 1470 - TW / 2;   // 1290 .. 1650
    const TH = 62, TY0 = 152, TGAP = 12;

    function tray(y, seed) {
      const x = TX, hh = TH;
      rrect(ctx, x, y, TW, hh, 6);
      const g2 = ctx.createLinearGradient(x, y, x, y + hh);
      g2.addColorStop(0, 'rgba(56,88,78,0.98)');
      g2.addColorStop(1, 'rgba(26,44,38,0.98)');
      ctx.fillStyle = g2;
      ctx.fill();
      ctx.strokeStyle = 'rgba(122,141,132,0.55)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      // 盒内滤材
      ctx.save();
      rrect(ctx, x + 8, y + 8, TW - 16, hh - 16, 4);
      ctx.clip();
      ctx.fillStyle = 'rgba(10,24,20,0.92)';
      ctx.fillRect(x + 8, y + 8, TW - 16, hh - 16);
      for (let i = 0; i < 46; i++) {
        const r = a.rngForId('dt' + seed, 'm' + i);
        const bx = x + 12 + r() * (TW - 24);
        const by = y + 12 + r() * (hh - 24);
        ctx.fillStyle = 'rgba(79,195,161,' + (0.14 + r() * 0.22).toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(bx, by, 2.6 + r() * 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      // 底部出水孔
      for (let i = 0; i < 11; i++) {
        const dx = x + 14 + (i + 0.5) * ((TW - 28) / 11);
        ctx.fillStyle = 'rgba(6,14,12,0.92)';
        ctx.beginPath();
        ctx.arc(dx, y + hh - 2, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const t1 = TY0, t2 = t1 + TH + TGAP, t3 = t2 + TH + TGAP;
    tray(t1, 'a'); tray(t2, 'b'); tray(t3, 'c');

    // 淋水：喷洒横管 → 第一层
    const sbY = t1 - 26;
    ctx.fillStyle = 'rgba(122,141,132,0.9)';
    rrect(ctx, TX + 40, sbY - 6, TW - 80, 12, 6);
    ctx.fill();
    for (let i = 0; i < 9; i++) {
      const dx = TX + 48 + (i + 0.5) * ((TW - 96) / 9);
      ctx.fillStyle = 'rgba(6,14,12,0.9)';
      ctx.beginPath();
      ctx.arc(dx, sbY + 4, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    function fall(x0, x1, y0, y1, n, seed) {
      ctx.strokeStyle = 'rgba(168,216,255,0.20)';
      ctx.lineWidth = 1.1;
      for (let i = 0; i < n; i++) {
        const dx = x0 + (i + 0.5) * ((x1 - x0) / n);
        ctx.beginPath();
        ctx.moveTo(dx, y0);
        ctx.lineTo(dx, y1);
        ctx.stroke();
      }
      for (let i = 0; i < n; i++) {
        const r = a.rngForId('fl' + seed, 'q' + i);
        const dx = x0 + (i + 0.5) * ((x1 - x0) / n);
        const ph = ((a.t * (1.4 + r() * 0.6) + r()) % 1);
        const yy = y0 + ph * (y1 - y0);
        ctx.fillStyle = 'rgba(168,216,255,' + (0.55 * (1 - ph * 0.55)).toFixed(3) + ')';
        ctx.fillRect(dx, yy, 2.2, 5 + (y1 - y0) * 0.09);
      }
    }

    fall(TX + 40, TX + TW - 40, sbY + 6, t1, 9, 's');
    fall(TX + 14, TX + TW - 14, t1 + TH, t2, 11, 'a');
    fall(TX + 14, TX + TW - 14, t2 + TH, t3, 11, 'b');
    // 最下层 → 砸进水面（唯一最长的一段自由落体）
    fall(TX + 14, TX + TW - 14, t3 + TH, sy, 11, 'c');
    // 落点水花
    for (let i = 0; i < 11; i++) {
      const dx = TX + 14 + (i + 0.5) * ((TW - 28) / 11);
      const ph = ((a.t * 1.2 + i * 0.19) % 1);
      ctx.strokeStyle = 'rgba(168,216,255,' + (0.42 * (1 - ph)).toFixed(3) + ')';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(dx, sy, 4 + ph * 16, 1.6 + ph * 4, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 泵 → 塔顶的回水管（走缸外侧，不穿水）
    hose(ctx, [[1858, 620], [1858, 118], [1668, 118], [1600, 120], [1560, sbY - 8]], a, 1);
    note(ctx, '水泵', 1750, 94, S.t, C.dim, 'right', 0.85);

    // 鱼：活跃、分散在各层
    for (let i = 0; i < 4; i++) {
      const xx = lerp(RB.x0 + 100, RB.x1 - 100, [0.2, 0.45, 0.66, 0.85][i]);
      const yy = lerp(sy + 80, fl - 60, [0.18, 0.52, 0.34, 0.72][i]);
      fish(ctx, xx + Math.sin(a.t * 0.7 + i) * 18, yy, 1.05,
        Math.sin(a.t * 0.8 + i * 1.4) * 0.16, C.accent, 1, {
          detail: 1, wave: a.t * 6 + i, mouth: 0.12,
        });
    }

    // ---- 读数与接触界面
    num(ctx, '5.4', 455, 886, S.n, C.hot, { align: 'center' });
    note(ctx, '接触界面 1 处（水面）', 455, 928, S.t, C.dim, 'center', 0.9);
    num(ctx, '8.2', 1475, 886, S.n, C.accent, { align: 'center' });
    note(ctx, '3 处（水面·水珠·滤材）', 1475, 928, S.t, C.dim, 'center', 0.9);

    // 中缝分隔
    vhair(ctx, 965, 200, 900, 'rgba(122,141,132,0.28)', 1, [6, 10]);

    // 顶部两行标识
    txt(ctx, '滤桶过滤', 455, 236, S.r, C.hot, { font: FONT_H, weight: 700, align: 'center' });
    txt(ctx, '滴流过滤', 1475, 100, S.r, C.accent, { font: FONT_H, weight: 700, align: 'center' });

    cutIn(ctx, a, 'T2', 0.26);
  };

  /* ------------------------------------------------------ 16 axioms */
  draw.axioms = function (ctx, a) {
    const rows = [
      { n: '出水口抬至水面', d: '射流直接扰动液面', kind: 'up' },
      { n: '控制水温', d: '28℃ 以上，溶氧不足', kind: 'temp' },
      { n: '清除有机沉积', d: '分解耗氧高于鱼体', kind: 'clean' },
    ];
    const ys = [330, 570, 810];

    const acc = (a.slot && a.slot.accents) ? a.slot.accents : [];

    for (let i = 0; i < rows.length; i++) {
      // 一旦揭晓就一直留着；accentsHit 只负责那一击的闪光
      const at = acc[i] == null ? i * 1.0 : acc[i];
      const reveal = clamp01((a.t - at) / 0.34);
      if (reveal <= 0) continue;
      const hit = (a.accentsHit && a.accentsHit[i]) || 0;
      const r = rows[i];
      const t = enter(reveal);
      const y = ys[i];
      ctx.save();
      ctx.globalAlpha = t;

      // 左：图标框
      const bx = 300, bs = 132;
      ctx.strokeStyle = 'rgba(79,195,161,' + (0.62 + 0.38 * hit).toFixed(3) + ')';
      ctx.lineWidth = 1.6 + 1.4 * hit;
      rrect(ctx, bx, y - bs / 2, bs, bs, 8);
      ctx.stroke();
      if (hit > 0.01) {
        ctx.fillStyle = 'rgba(79,195,161,' + (0.10 * hit).toFixed(3) + ')';
        ctx.fill();
      }
      drawAxiomIcon(ctx, a, r.kind, bx + bs / 2, y, bs * 0.34);

      // 右：文字
      txt(ctx, r.n, bx + bs + 52, y - 22, S.p, C.text, { font: FONT_H, weight: 700, align: 'left' });
      note(ctx, r.d, bx + bs + 52, y + 30, S.s, C.dim, 'left', 0.88);
      // 序号
      num(ctx, '0' + (i + 1), 216, y, S.t, C.dim, { align: 'right', alpha: 0.7 });
      // 分隔线
      if (i < 2) hair(ctx, 300, 1620, y + 96, 'rgba(34,54,46,0.9)', 1);
      ctx.restore();
    }

    cutIn(ctx, a, 'T4', 0.30);
  };

  function drawAxiomIcon(ctx, a, kind, cx, cy, r) {
    ctx.save();
    ctx.globalAlpha = 1;
    if (kind === 'up') {
      // 管子 + 射流 + 波纹
      ctx.fillStyle = 'rgba(122,141,132,0.9)';
      rrect(ctx, cx - r * 0.9, cy - r * 0.5, r * 1.1, r * 0.34, r * 0.2);
      ctx.fill();
      for (let i = 0; i < 3; i++) {
        const flow = 0.5 + 0.5 * Math.sin(a.t * 5 + i * 1.4);
        ctx.strokeStyle = 'rgba(168,216,255,' + (0.3 + 0.4 * flow).toFixed(3) + ')';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx + r * 0.16, cy - r * 0.4);
        ctx.quadraticCurveTo(cx + r * 0.9, cy - r * 0.2, cx + r * 0.7, cy + r * 0.5);
        ctx.stroke();
      }
      for (let i = 0; i < 2; i++) {
        const ph = ((a.t * 0.6 + i * 0.5) % 1);
        ctx.strokeStyle = 'rgba(79,195,161,' + (0.5 * (1 - ph)).toFixed(3) + ')';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(cx, cy + r * 0.62, r * (0.2 + ph * 0.7), r * (0.06 + ph * 0.2), 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (kind === 'temp') {
      // 温度计
      ctx.strokeStyle = 'rgba(122,141,132,0.9)';
      ctx.lineWidth = 2;
      rrect(ctx, cx - r * 0.2, cy - r * 0.85, r * 0.4, r * 1.3, r * 0.2);
      ctx.stroke();
      ctx.fillStyle = C.hot2;
      ctx.beginPath();
      ctx.arc(cx, cy + r * 0.66, r * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(cx - r * 0.1, cy - r * 0.1, r * 0.2, r * 0.78);
      arrow(ctx, cx + r * 0.7, cy - r * 0.6, cx + r * 0.7, cy + r * 0.5, C.hot2, 2, 9, 0.9);
    } else {
      // 底砂 + 残饵被吸走
      hair(ctx, cx - r, cy + r * 0.5, C.faint, 1);
      ctx.fillStyle = 'rgba(26,42,36,0.9)';
      ctx.fillRect(cx - r, cy + r * 0.5, r * 2, r * 0.5);
      for (let i = 0; i < 5; i++) {
        const ph = ((a.t * 0.5 + i * 0.2) % 1);
        ctx.fillStyle = 'rgba(232,196,106,' + (0.7 * (1 - ph)).toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(cx - r * 0.6 + i * r * 0.28, cy + r * 0.44 - ph * r * 0.9, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      arrow(ctx, cx + r * 0.8, cy - r * 0.1, cx + r * 0.8, cy - r * 0.9, C.accent, 2, 9, 0.9);
    }
    ctx.restore();
  }

  /* ---------------------------------------------------- 17 callback */
  draw.callback = function (ctx, a) {
    const g = fullTank(ctx, a, { amp: 0 });
    const surf = g.surf, floor = g.floor;

    // 出水口抬到水面以上：横向管在 y=272（水面 300 之上）
    hose(ctx, [[1700, 392], [1700, 330], [1566, 330], [1540, 330], [1520, 320]], a, 1);
    outletBar(ctx, 1180, 1520, 272, 'up', a, 1, C.accent);
    // 打到水面的射流
    for (let i = 0; i < 7; i++) {
      const hx = 1200 + i * 50;
      const flow = 0.5 + 0.5 * Math.sin(a.t * 6.4 + i * 0.8);
      ctx.strokeStyle = 'rgba(168,216,255,' + (0.24 + 0.3 * flow).toFixed(3) + ')';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(hx, 280);
      ctx.lineTo(hx + Math.sin(a.t * 3 + i) * 6, 296 + flow * 6);
      ctx.stroke();
    }
    // 水面波纹一圈圈
    for (let i = 0; i < 4; i++) {
      const ph = ((a.t * 0.42 + i / 4) % 1);
      ctx.strokeStyle = 'rgba(168,216,255,' + (0.4 * (1 - ph)).toFixed(3) + ')';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(1350, surf, 60 + ph * 460, (60 + ph * 460) * 0.09, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 溶氧计 4.0 → 7.4
    const val = lerp(4.0, 7.4, easeIO(clamp01((a.localT - 0.5) / 3.2)));
    doMeter(ctx, 1440, surf + 60, surf + 380, val, 1);
    num(ctx, val.toFixed(1), 1453, surf + 424, S.r, val > 6 ? C.accent : C.hot2);
    note(ctx, 'mg/L', 1453, surf + 462, S.t, C.dim, 'center', 0.8);

    // 四条鱼散开到三个水层
    const kv = [0.16, 0.42, 0.68, 0.86];
    for (let i = 0; i < 4; i++) {
      const xx = lerp(TANK.x0 + 100, TANK.x1 - 340, [0.2, 0.44, 0.66, 0.82][i]);
      const yy = lerp(surf + 60, floor - 60, kv[i]);
      fish(ctx, xx + Math.sin(a.t * 0.5 + i) * 18, yy, 1.1,
        Math.sin(a.t * 0.6 + i * 1.2) * 0.12, C.accent, 0.95, {
          detail: 1, wave: a.t * 5.4 + i, mouth: 0.12,
        });
    }

    note(ctx, '同一个缸 · 同一天', 150, 214, S.s, C.dim, 'left', 0.85);

    cutIn(ctx, a, 'T5', 0.24);
  };

  /* ------------------------------------------------------- 18 outro */
  draw.outro = function (ctx, a) {
    const e1 = enter(clamp01(a.localT / 0.6));
    const e2 = enter(clamp01((a.localT - 0.35) / 0.8));

    num(ctx, 'EP.01', CX, 392, S.r, C.dim, { align: 'center', alpha: 0.9 * e1 });
    glowText(ctx, '溪流缸 · 氧气', CX, 520, S.l, C.text, 'rgba(168,216,255,0.85)', 32, {
      font: FONT_D, weight: 900, alpha: e2,
    });
    sweepText(ctx, a, '溪流缸 · 氧气', CX, 520, S.l, C.text, {
      font: FONT_D, weight: 900, alpha: 0.95 * e2,
    });

    // 极淡的水面线
    if (e2 > 0) {
      surface(ctx, {
        x0: CX - 460, x1: CX + 460, y: 660, amp: 9 * e2, phase: a.t * 1.2, k: 2,
        color: 'rgba(168,216,255,' + (0.34 * e2).toFixed(3) + ')', lw: 2,
      });
    }

    note(ctx, '先让水面动起来', CX, 748, S.s, C.dim, 'center', 0.8 * enter(clamp01((a.localT - 1.0) / 0.8)));

    cutIn(ctx, a, 'T4', 0.30);
  };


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
    macro:     '实际溶氧低于饱和，三十度后供不应求',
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
      subtitle: false,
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

  /* 每个 draw 画完后统一叠一层字幕（v3 大字幕层） */
  (function wrapSubs() {
    const base = {};
    const keys = Object.keys(draw);
    for (let i = 0; i < keys.length; i++) base[keys[i]] = draw[keys[i]];
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      draw[k] = function (ctx, a) {
        base[k](ctx, a);
        drawSub(ctx, a, k);
      };
    }
  })();

  window.registerTheme('oxygen', {
    id: 'oxygen',
    style: THEME_STYLE,
    draw: draw,
    defaultDraw: defaultDraw,
    subtitles: subtitles,
  });
})();
