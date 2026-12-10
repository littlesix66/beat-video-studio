  /* ======================================================================
   *  18 镜
   *  转场分配：01 T5 / 02 T4 / 03 T3 / 04 T1 / 05 T2 / 06 T3 / 07 T5
   *            08 T2 / 09 T5 / 10 T3 / 11 T5 / 12 T4 / 13 T3 / 14 T1
   *            15 T2 / 16 T4 / 17 T5 / 18 T4
   * ==================================================================== */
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

    // 溶氧计（缸内右侧）
    doMeter(ctx, 1440, surf + 60, surf + 380, 4.0, 1);
    num(ctx, '4.0', 1453, surf + 424, S.r, C.hot2, { align: 'center' });

    // 四条鱼贴水面、头朝上、嘴开合
    const xs = [0.22, 0.40, 0.58, 0.74];
    for (let i = 0; i < 4; i++) {
      const r = a.rngForId('hookfish', 'h' + i);
      const x = lerp(x0 + 90, x1 - 300, xs[i]);
      const y = surf + 34 + Math.sin(a.t * 1.1 + i * 1.6) * 4;
      fish(ctx, x, y, 1.15, -Math.PI / 2 + Math.sin(a.t * 0.7 + i) * 0.09, C.dim, 1, {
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
    note(ctx, '出水口沉在水面以下', 1490, surf + 108, S.t, C.dim, 'right', 0.8);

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

    txt(ctx, '为什么', CX, 372, S.m, C.dim, {
      font: FONT_D, weight: 900, spacing: '0.24em', alpha: 0.92 * e1,
    });

    glowText(ctx, '你的缸总是缺氧', CX, 528, S.xl, C.text, 'rgba(168,216,255,0.9)', 42, {
      font: FONT_D, weight: 900, alpha: e2,
    });
    sweepText(ctx, a, '你的缸总是缺氧', CX, 528, S.xl, C.text, {
      font: FONT_D, weight: 900, alpha: 0.96 * e2,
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

    // ---- 右侧链条
    const cxs = 1420;
    const chain = ['食物', '电子', '传递链', 'O₂', '水'];
    const top = 300;
    for (let i = 0; i < chain.length; i++) {
      const y = top + i * 92;
      const t = enter(clamp01((a.localT - 0.9 - i * 0.16) / 0.4));
      if (t <= 0) continue;
      ctx.save();
      ctx.globalAlpha = t;
      ctx.fillStyle = 'rgba(10,22,19,0.8)';
      rrect(ctx, cxs - 118, y - 26, 236, 52, 6);
      ctx.fill();
      ctx.strokeStyle = i === 3 ? C.accent : 'rgba(122,141,132,0.4)';
      ctx.lineWidth = i === 3 ? 2 : 1;
      ctx.stroke();
      txt(ctx, chain[i], cxs, y, S.r, i === 3 ? C.accent : C.text, {
        font: i === 3 ? FONT_D : FONT_H, weight: i === 3 ? 900 : 500,
      });
      ctx.restore();
      if (i < chain.length - 1) {
        arrow(ctx, cxs, y + 30, cxs, y + 62, 'rgba(122,141,132,0.55)', 1.6, 8, t);
      }
    }

    // ---- ATP +NN
    const nATP = Math.floor(Math.max(0, a.localT - 0.6) / 0.28) * 4;
    const tATP = enter(clamp01((a.localT - 1.4) / 0.5));
    softShade(ctx, cxs, 800, 190, 78, 0.85);
    glowText(ctx, 'ATP +' + nATP, cxs, 800, 88, C.hot, 'rgba(232,196,106,0.9)', 22, {
      font: FONT_N, weight: 700, alpha: tATP,
    });
    note(ctx, '每点亮一个线粒体', cxs, 866, S.t, C.dim, 'center', 0.75 * tATP);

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

    // 放大镜：5μm 膜
    const mt = enter(clamp01((a.localT - 6.6) / 0.55));
    if (mt > 0) {
      ctx.save();
      ctx.globalAlpha = mt;
      const mx = 356, my = 250, mr = 96;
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
      ctx.restore();
      ctx.strokeStyle = 'rgba(122,141,132,0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(mx, my, mr, 0, Math.PI * 2);
      ctx.stroke();
      num(ctx, '5μm', mx, my + mr + 30, S.s, C.hot, { align: 'center' });
      note(ctx, '交换只发生在这层膜上', mx, my + mr + 68, S.t, C.dim, 'center', 0.9);
      // 引线到第一个缸的水面
      ctx.strokeStyle = 'rgba(122,141,132,0.4)';
      ctx.lineWidth = 1;
      ctx.setLineDash([6, 7]);
      ctx.beginPath();
      ctx.moveTo(mx + mr, my + 40);
      ctx.lineTo(260, sy - 6);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    cutIn(ctx, a, 'T5', 0.24);
  };

  /* ------------------------------------------------------ 10 macro */
  draw.macro = function (ctx, a) {
    const X0 = 300, X1 = 1500, Y0 = 800, Y1 = 260;
    const TMAX = 35, DMAX = 14;
    const xOf = (T) => lerp(X0, X1, T / TMAX);
    const yOf = (v) => lerp(Y0, Y1, v / DMAX);
    const satur = (T) => 9.1 - 0.15 * (T - 20);
    const demand = (T) => 2.0 * Math.pow(2.2, (T - 20) / 10);

    // 网格
    for (let v = 0; v <= 14; v += 2) {
      hair(ctx, X0, X1, yOf(v), 'rgba(22,36,31,0.9)', 1);
      num(ctx, String(v), X0 - 22, yOf(v), S.t, C.dim, { align: 'right', alpha: 0.7 });
    }
    for (let T = 0; T <= 35; T += 5) {
      vhair(ctx, xOf(T), Y1, Y0, 'rgba(22,36,31,0.9)', 1);
      num(ctx, T + '°', xOf(T), Y0 + 28, S.t, C.dim, { align: 'center', alpha: 0.7 });
    }
    hair(ctx, X0, X1 + 20, Y0, 'rgba(122,141,132,0.5)', 1.2);
    vhair(ctx, X0, Y1, Y0, 'rgba(122,141,132,0.5)', 1.2);
    note(ctx, '水温 ℃', X1 + 8, Y0 + 28, S.t, C.dim, 'right', 0.8);
    note(ctx, 'mg/L', X0 - 22, Y1 - 26, S.t, C.dim, 'right', 0.8);

    const T = lerp(20, 30, easeIO(clamp01((a.localT - 1.0) / 3.2)));

    // 缺口阴影
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(xOf(20), yOf(satur(20)));
    for (let t = 20; t <= T; t += 0.4) ctx.lineTo(xOf(t), yOf(satur(t)));
    for (let t = T; t >= 20; t -= 0.4) ctx.lineTo(xOf(t), yOf(demand(t)));
    ctx.closePath();
    ctx.fillStyle = 'rgba(207,91,60,' + (0.10 + 0.16 * clamp01((T - 20) / 10)).toFixed(3) + ')';
    ctx.fill();
    ctx.restore();

    // 曲线 A
    ctx.save();
    ctx.strokeStyle = C.cool;
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    for (let t = 0; t <= 35; t += 0.4) {
      const x = xOf(t), y = yOf(satur(t));
      if (t === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    // 曲线 B
    ctx.strokeStyle = C.hot2;
    ctx.beginPath();
    for (let t = 0; t <= 35; t += 0.4) {
      const x = xOf(t), y = yOf(demand(t));
      if (t === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();

    // 曲线名
    txt(ctx, '饱和溶氧', xOf(3) + 10, yOf(11.2), S.r, C.cool, { font: FONT_H, weight: 500, align: 'left' });
    txt(ctx, '鱼的需求', xOf(28) - 10, yOf(2.6) - 30, S.r, C.hot2, { font: FONT_H, weight: 500, align: 'right' });

    // 竖指针
    const px = xOf(T);
    vhair(ctx, px, Y1 - 10, Y0, 'rgba(238,245,239,0.55)', 1.6, [7, 7]);
    num(ctx, T.toFixed(1) + '℃', px, Y1 - 34, S.r, C.text, { align: 'center' });

    // 两线上的点
    ctx.fillStyle = C.cool;
    ctx.beginPath();
    ctx.arc(px, yOf(satur(T)), 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = C.hot2;
    ctx.beginPath();
    ctx.arc(px, yOf(demand(T)), 7, 0, Math.PI * 2);
    ctx.fill();

    // 缺口标注
    const gy = (yOf(satur(T)) + yOf(demand(T))) / 2;
    if (T > 21) {
      note(ctx, '缺口', px + 34, gy, S.r, C.hot2, 'left', clamp01((T - 21) / 2));
    }

    // 右上两个读数
    softShade(ctx, 1640, 250, 200, 84, 0.9);
    num(ctx, satur(T).toFixed(1), 1620, 232, S.p, C.cool, { align: 'center' });
    note(ctx, '此时水能容纳', 1620, 288, S.t, C.dim, 'center', 0.9);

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

    for (let i = 0; i < 7; i++) {
      const cx = x0 + i * (tw + gap);
      const hit = !!(a.accentsHit && a.accentsHit[i]);
      const k = hit ? 1 : 0;
      // 命中白闪
      let flash = 0;
      if (hit && a.accentPulse > 0) flash = a.accentPulse;

      ctx.save();
      // 缸框
      ctx.strokeStyle = hit ? 'rgba(79,195,161,0.75)' : 'rgba(122,141,132,0.32)';
      ctx.lineWidth = hit ? 2 : 1.3;
      ctx.strokeRect(cx, tTop, tw, tBot - tTop);

      // 水：上亮下暗
      const wTop = tTop + 14;
      if (hit) {
        const g = ctx.createLinearGradient(0, wTop, 0, tBot);
        g.addColorStop(0, 'rgba(79,195,161,0.42)');
        g.addColorStop(1, 'rgba(79,195,161,0.13)');
        ctx.fillStyle = g;
        ctx.fillRect(cx + 2, wTop, tw - 4, tBot - wTop - 2);
      } else {
        ctx.fillStyle = 'rgba(24,44,39,0.55)';
        ctx.fillRect(cx + 2, wTop, tw - 4, tBot - wTop - 2);
      }
      // 水面线
      surface(ctx, {
        x0: cx + 2, x1: cx + tw - 2, y: wTop, amp: hit ? 6 : 1.5,
        phase: a.t * 1.5 + i, k: 1.4, color: hit ? C.cool : 'rgba(122,141,132,0.5)', lw: 2,
      });

      // 编号
      num(ctx, '0' + (i + 1), cx + tw / 2, wTop + 46, S.s, hit ? C.accent : C.dim, { align: 'center' });

      // 盖板
      if (hit) {
        const lidY = wTop - 18 * k;
        ctx.fillStyle = 'rgba(122,141,132,0.85)';
        ctx.fillRect(cx - 6, lidY, tw + 12, 18);
        ctx.strokeStyle = C.hot2;
        ctx.lineWidth = 1.4;
        ctx.strokeRect(cx - 6, lidY, tw + 12, 18);
      } else {
        // 氧箭头进入
        const ph = ((a.t * 0.9 + i * 0.2) % 1);
        arrow(ctx, cx + tw / 2, wTop - 30 - ph * 12, cx + tw / 2, wTop - 6 - ph * 6,
          'rgba(79,195,161,' + (0.75 * (1 - ph * 0.5)).toFixed(3) + ')', 1.8, 7, 1);
      }

      // 名称
      txt(ctx, names[i], cx + tw / 2, 742, names[i].length > 4 ? 22 : 24, hit ? C.text : C.dim,
        { font: FONT_H, weight: 500, align: 'center' });

      // 命中白闪
      if (flash > 0.01) {
        ctx.fillStyle = 'rgba(238,255,246,' + (0.5 * flash).toFixed(3) + ')';
        ctx.fillRect(cx - 4, tTop - 4, tw + 8, tBot - tTop + 8);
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
      const yy = lerp(sy + 130, sy + 30, ease(clamp01((lt - 0.6) / 2.4)));
      const rate = lerp(1.0, 1.9, close);
      fish(ctx, xx, yy, 1.15, -Math.PI / 2 + Math.sin(a.t * 0.5 + i) * 0.1, C.dim, 1, {
        detail: 1,
        mouth: 0.5 + 0.5 * Math.sin(a.t * 6.4 * rate + r() * 6.28),
        wave: a.t * 6 + i,
      });
    }
    ctx.restore();

    // ---- 薄膜（屏幕坐标）
    if (close > 0.01) {
      const half = (1920 / 2) * close + 40;
      ctx.save();
      ctx.fillStyle = 'rgba(150,168,158,0.55)';
      ctx.fillRect(0, 512, half, 15);
      ctx.fillRect(1920 - half, 512, half, 15);
      ctx.strokeStyle = 'rgba(210,228,218,0.6)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, 512); ctx.lineTo(half, 512);
      ctx.moveTo(1920 - half, 512); ctx.lineTo(1920, 512);
      ctx.stroke();
      ctx.restore();
    }

    // ---- 氧点：封上后撞膜弹回
    const nO2 = 26;
    for (let i = 0; i < nO2; i++) {
      const r = a.rngForId('d2o2', 'o' + i);
      const bx = 80 + r() * 1760;
      const ph = ((a.t * (0.28 + r() * 0.3) + r()) % 1);
      let yy;
      if (sealed) {
        // 弹回：往下走到膜前，然后返回
        const bounce = Math.abs(Math.sin(a.t * 1.2 + r() * 6.28));
        yy = 512 - 10 - bounce * 150;
      } else {
        yy = lerp(120, 512, ph);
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
    note(ctx, '交换停止，缸内只剩消耗', CX, 900, S.s, C.dim, 'center', 0.9 * tb);

    cutIn(ctx, a, 'T1', 0.16);
  };

  /* ------------------------------------------------------ 15 climax */
  draw.climax = function (ctx, a) {
    const sy = 430, fl = 810;
    // 左：滤桶
    const LA = { x0: 100, x1: 800 };
    // 右：滴流
    const RB = { x0: 1090, x1: 1810 };

    // ---- 左缸
    waterBody(ctx, { x0: LA.x0, x1: LA.x1, y: sy, amp: 2, phase: a.t * 0.6, k: 1 },
      fl, 'rgba(14,40,36,0.7)', 1);
    substrate(ctx, LA.x0, LA.x1, fl, 'rgba(24,38,33,0.9)');
    rocks(ctx, LA.x0, LA.x1, fl, 'rgba(36,54,47,0.95)', 1, 0.8);
    plants(ctx, a, LA.x0, LA.x1, fl, 'rgba(60,126,100,0.8)', 6, 0.7, 0.8);
    surface(ctx, { x0: LA.x0, x1: LA.x1, y: sy, amp: 2, phase: a.t * 0.6, k: 1, color: C.cool, lw: 2.2 });
    glass(ctx, LA.x0, LA.x1, 380, fl, 'rgba(122,141,132,0.5)', 1);
    // 滤桶
    canisterFilter(ctx, 830, 400, 150, 380, a, { pulse: a.bass });
    hose(ctx, [[950, 392], [950, 350], [812, 350], [790, 362]], a, 1);
    hose(ctx, [[770, fl - 60], [860, fl - 40], [900, 700], [905, 404]], a, 1);
    // 出水口沉在水下 60px，射流朝下
    outletBar(ctx, 560, 780, sy + 60, 'level', a, 1, C.accent);
    // 鱼：贴水面
    for (let i = 0; i < 3; i++) {
      fish(ctx, lerp(LA.x0 + 110, LA.x1 - 130, [0.22, 0.52, 0.78][i]), sy + 44 + i * 6,
        1.0, -Math.PI / 2, 'rgba(120,136,128,0.95)', 0.95, {
          detail: 0.9, mouth: 0.5 + 0.5 * Math.sin(a.t * 7 + i), wave: a.t * 6 + i,
        });
    }

    // ---- 右缸：滴流
    waterBody(ctx, { x0: RB.x0, x1: RB.x1, y: sy, amp: 11, phase: a.t * 2.1, k: 1.7 },
      fl, 'rgba(20,58,52,0.7)', 1);
    caustics(ctx, a, RB.x0, RB.x1, sy, fl, 0.75);
    substrate(ctx, RB.x0, RB.x1, fl, 'rgba(26,42,36,0.9)');
    rocks(ctx, RB.x0, RB.x1, fl, 'rgba(40,60,52,0.95)', 1, 0.8);
    plants(ctx, a, RB.x0, RB.x1, fl, 'rgba(72,156,122,0.9)', 16, 0.85, 0.8);
    surface(ctx, {
      x0: RB.x0, x1: RB.x1, y: sy, amp: 11, phase: a.t * 2.1, k: 1.7,
      color: C.cool, lw: 3, glow: true,
    });
    glass(ctx, RB.x0, RB.x1, 380, fl, 'rgba(122,141,132,0.5)', 1);
    // 三层滴流盒
    dripTray(ctx, 1180, 236, 520, a, 1, { layers: 3 });
    // 从最上层往下淋的水（进水管）
    hose(ctx, [[1440, 200], [1440, 232]], a, 1);
    // 空中水珠（40 个，带拖尾）
    for (let i = 0; i < 40; i++) {
      const r = a.rngForId('drop', 'd' + i);
      const dx = 1196 + r() * 488;
      const ph = ((a.t * (0.9 + r() * 0.5) + r()) % 1);
      const dy = 236 + ph * 200;
      ctx.fillStyle = 'rgba(168,216,255,' + (0.55 * (1 - ph * 0.5)).toFixed(3) + ')';
      ctx.fillRect(dx, dy, 2.6, 5 + ph * 6);
      ctx.fillStyle = 'rgba(168,216,255,0.16)';
      ctx.fillRect(dx, dy - 14, 2.6, 12);
    }
    // 鱼：活跃、分散
    for (let i = 0; i < 4; i++) {
      const r = a.rngForId('clf', 'f' + i);
      const xx = lerp(RB.x0 + 100, RB.x1 - 100, [0.2, 0.45, 0.66, 0.85][i]);
      const yy = lerp(sy + 80, fl - 60, [0.2, 0.55, 0.35, 0.72][i]);
      fish(ctx, xx + Math.sin(a.t * 0.7 + i) * 18, yy, 1.05,
        Math.sin(a.t * 0.8 + i * 1.4) * 0.16, C.accent, 1, {
          detail: 1, wave: a.t * 6 + i, mouth: 0.12,
        });
    }

    // ---- 读数与接触界面
    num(ctx, '5.4', 450, 856, S.n, C.hot, { align: 'center' });
    note(ctx, '接触界面 1 处（水面）', 450, 906, S.t, C.dim, 'center', 0.9);
    num(ctx, '8.2', 1450, 856, S.n, C.accent, { align: 'center' });
    note(ctx, '3 处（水面·水珠·滤材）', 1450, 906, S.t, C.dim, 'center', 0.9);

    // 中缝分隔
    vhair(ctx, 945, 220, 900, 'rgba(122,141,132,0.28)', 1, [6, 10]);

    // 顶部两行标识
    txt(ctx, '滤桶', 450, 236, S.r, C.hot, { font: FONT_H, weight: 700, align: 'center' });
    txt(ctx, '滴流', 1450, 196, S.r, C.accent, { font: FONT_H, weight: 700, align: 'center' });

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

    for (let i = 0; i < rows.length; i++) {
      const hit = a.accentsHit && a.accentsHit[i];
      if (!hit) continue;
      const r = rows[i];
      const t = enter(clamp01(a.accentPulse * 3));
      const y = ys[i];
      ctx.save();
      ctx.globalAlpha = t;

      // 左：图标框
      const bx = 300, bs = 132;
      ctx.strokeStyle = 'rgba(79,195,161,0.7)';
      ctx.lineWidth = 1.6;
      rrect(ctx, bx, y - bs / 2, bs, bs, 8);
      ctx.stroke();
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

