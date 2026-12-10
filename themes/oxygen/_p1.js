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
    ctx.bezierCurveTo(26, -4, 22, -8, 16, -10.5);
    ctx.bezierCurveTo(8, -13.4, 0, -12, -8, -6.6);
    ctx.lineTo(-8, 6.6);
    ctx.bezierCurveTo(0, 12, 8, 13.4, 16, 10.5);
    ctx.bezierCurveTo(22, 8, 26, 4, 28, 0);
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
    ctx.moveTo(28, 0);
    ctx.bezierCurveTo(26, -4, 22, -8, 16, -10.5);
    ctx.bezierCurveTo(8, -13.4, 0, -12, -8, -6.6);
    ctx.lineTo(-8, 6.6);
    ctx.bezierCurveTo(0, 12, 8, 13.4, 16, 10.5);
    ctx.bezierCurveTo(22, 8, 26, 4, 28, 0);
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

