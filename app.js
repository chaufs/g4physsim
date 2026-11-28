(() => {
  "use strict";

  // =========================================================================
  // CONSTANTS & MATERIAL / FLUID TABLES
  // =========================================================================
  const MATERIALS = {
    styrofoam: { name: "Styrofoam", density: 0.15, color: "#f8fafc", stroke: "#94a3b8", text: "#0f172a" },
    wood:      { name: "Wood",      density: 0.60, color: "#c2854c", stroke: "#78350f", text: "#ffffff" },
    ice:       { name: "Ice",       density: 0.92, color: "#bae6fd", stroke: "#0284c7", text: "#0c4a6e" },
    pvc:       { name: "PVC",       density: 1.38, color: "#e2e8f0", stroke: "#475569", text: "#0f172a" },
    brick:     { name: "Brick",     density: 2.00, color: "#b91c1c", stroke: "#7f1d1d", text: "#ffffff" },
    aluminum:  { name: "Aluminum",  density: 2.70, color: "#94a3b8", stroke: "#334155", text: "#0f172a" },
    copper:    { name: "Copper",    density: 8.96, color: "#d97706", stroke: "#78350f", text: "#ffffff" },
    custom:    { name: "Custom",    density: null, color: "#8b5cf6", stroke: "#4c1d95", text: "#ffffff" }
  };

  const FLUIDS = {
    gasoline: { name: "Gasoline", density: 0.70, top: "rgba(250, 204, 21, 0.42)", bottom: "rgba(234, 179, 8, 0.68)", line: "#ca8a04" },
    oil:      { name: "Olive Oil", density: 0.92, top: "rgba(163, 230, 53, 0.45)", bottom: "rgba(132, 204, 22, 0.70)", line: "#65a30d" },
    water:    { name: "Water",    density: 1.00, top: "rgba(56, 189, 248, 0.42)", bottom: "rgba(2, 132, 199, 0.70)", line: "#0284c7" },
    seawater: { name: "Seawater", density: 1.03, top: "rgba(45, 212, 191, 0.42)", bottom: "rgba(13, 148, 136, 0.72)", line: "#0f766e" },
    honey:    { name: "Honey",    density: 1.42, top: "rgba(245, 158, 11, 0.55)", bottom: "rgba(180, 83, 9, 0.80)", line: "#b45309" },
    mercury:  { name: "Mercury",  density: 13.60, top: "rgba(148, 163, 184, 0.78)", bottom: "rgba(71, 85, 105, 0.94)", line: "#475569" },
    custom:   { name: "Custom",   density: null, top: "rgba(99, 102, 241, 0.40)", bottom: "rgba(67, 56, 202, 0.68)", line: "#4338ca" }
  };

  const CB_FLUIDS = {
    "0.80":  { name: "Alcohol / Oil", top: "rgba(163, 230, 53, 0.45)", bottom: "rgba(132, 204, 22, 0.70)", line: "#65a30d" },
    "1.00":  { name: "Fresh Water",   top: "rgba(56, 189, 248, 0.42)", bottom: "rgba(2, 132, 199, 0.70)", line: "#0284c7" },
    "1.03":  { name: "Seawater",      top: "rgba(45, 212, 191, 0.42)", bottom: "rgba(13, 148, 136, 0.72)", line: "#0f766e" },
    "1.42":  { name: "Honey",         top: "rgba(245, 158, 11, 0.55)", bottom: "rgba(180, 83, 9, 0.80)", line: "#b45309" },
    "13.60": { name: "Liquid Mercury",top: "rgba(148, 163, 184, 0.78)", bottom: "rgba(71, 85, 105, 0.94)", line: "#475569" }
  };

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  function getFluidStyle(density, selectedKey) {
    if (FLUIDS[selectedKey] && selectedKey !== "custom") return FLUIDS[selectedKey];
    if (density >= 10) return FLUIDS.mercury;
    if (density >= 1.3) return FLUIDS.honey;
    if (density < 0.8) return FLUIDS.gasoline;
    return FLUIDS.water;
  }

  // Shared HiDPI canvas helper (logical 900 x 490)
  const LOGICAL_W = 900;
  const LOGICAL_H = 490;

  function setupCanvas(canvas) {
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const targetW = Math.max(1, Math.round(rect.width * dpr));
    const targetH = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(targetW / LOGICAL_W, 0, 0, targetH / LOGICAL_H, 0, 0);
    return ctx;
  }

  function clientToLogical(canvas, clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * LOGICAL_W,
      y: ((clientY - rect.top) / rect.height) * LOGICAL_H
    };
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  }

  function drawVectorArrow(ctx, x, y, dy, color, label, labelSide = "right") {
    if (Math.abs(dy) < 2) return;
    const dir = dy > 0 ? 1 : -1;
    const endY = y + dy;
    const headSize = 9;

    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 3.2;
    ctx.lineCap = "round";

    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, endY - dir * (headSize * 0.6));
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x, endY);
    ctx.lineTo(x - 6, endY - dir * headSize);
    ctx.lineTo(x + 6, endY - dir * headSize);
    ctx.closePath();
    ctx.fill();

    if (label) {
      ctx.font = "bold 12px Segoe UI, system-ui, sans-serif";
      const padX = 6;
      const tw = ctx.measureText(label).width + padX * 2;
      const lx = labelSide === "left" ? x - 10 - tw : x + 10;
      const ly = endY - (dir > 0 ? 18 : 2);
      ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.2;
      drawRoundedRect(ctx, lx, ly, tw, 18, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(label, lx + padX, ly + 9.5);
    }
    ctx.restore();
  }

  function drawScale(ctx, cx, platformY, readingNewtons, label, subLabel) {
    ctx.save();
    // Base body
    const w = 104;
    const h = 38;
    const bx = cx - w / 2;
    const by = platformY + 6;

    // Platform plate
    ctx.fillStyle = "#64748b";
    drawRoundedRect(ctx, cx - 54, platformY, 108, 7, 3);
    ctx.fill();

    // Scale housing
    ctx.fillStyle = "#1e293b";
    drawRoundedRect(ctx, bx, by, w, h, 8);
    ctx.fill();

    // LCD Display
    ctx.fillStyle = "#dcfce7";
    drawRoundedRect(ctx, bx + 10, by + 6, w - 20, 22, 4);
    ctx.fill();

    ctx.fillStyle = "#064e3b";
    ctx.font = "bold 13px Consolas, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`${readingNewtons.toFixed(1)} N`, cx, by + 17.5);

    // Label below
    ctx.fillStyle = "#475569";
    ctx.font = "bold 11px Segoe UI, sans-serif";
    ctx.fillText(label, cx, by + h + 13);
    if (subLabel) {
      ctx.font = "10.5px Segoe UI, sans-serif";
      ctx.fillStyle = "#64748b";
      ctx.fillText(subLabel, cx, by + h + 26);
    }
    ctx.restore();
  }

  // =========================================================================
  // TAB NAVIGATION
  // =========================================================================
  let activeTab = "lab";
  const tabBtns = document.querySelectorAll(".tab-btn");
  const tabPanels = document.querySelectorAll(".tab-panel");

  tabBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.tab;
      activeTab = target;
      tabBtns.forEach((b) => {
        const isOn = b === btn;
        b.classList.toggle("active", isOn);
        b.setAttribute("aria-selected", String(isOn));
      });
      tabPanels.forEach((panel) => {
        panel.classList.toggle("active", panel.id === `tab-${target}`);
      });
    });
  });

  // =========================================================================
  // TAB 1: BUOYANCY LAB SIMULATION
  // =========================================================================
  const labCanvas = document.getElementById("lab-canvas");
  const LAB_TANK = { left: 235, right: 675, top: 112, bottom: 432, baseWaterY: 232 };
  const LAB_AIR_SCALE = { cx: 110, platformY: 394 };
  const LAB_GROUND_Y = 432;
  const LAB_SUB_SCALE = { cx: 595, minY: 258, maxY: 404 };

  const labState = {
    twoBlocks: false,
    fluidKey: "water",
    fluidDensity: 1.00,
    gravity: 9.81,
    showFg: true,
    showFb: true,
    showFn: true,
    showValues: true,
    showDepth: false,
    subScaleFrac: 0, // 0 = bottom, 1 = raised
    waterY: LAB_TANK.baseWaterY,
    totalDisplacedL: 0,
    draggingId: null,
    dragOffsetX: 0,
    dragOffsetY: 0,
    blocks: {
      A: createLabBlock("A", "wood", 3.0, 5.0, 340, 150),
      B: createLabBlock("B", "brick", 6.0, 3.0, 465, 150)
    }
  };

  function createLabBlock(id, matKey, mass, volume, x, y) {
    return {
      id,
      material: matKey,
      mass,
      volume,
      x,
      y,
      vx: 0,
      vy: 0,
      fg: 0,
      fb: 0,
      fn: 0,
      subFrac: 0,
      onAirScale: false,
      onSubScale: false
    };
  }

  function getBlockSizePx(volume) {
    const side = 40 + Math.cbrt(volume) * 28;
    return { w: side, h: side };
  }

  function getSubScaleY() {
    return LAB_SUB_SCALE.maxY - labState.subScaleFrac * (LAB_SUB_SCALE.maxY - LAB_SUB_SCALE.minY);
  }

  function syncLabInputs() {
    ["A", "B"].forEach((id) => {
      const b = labState.blocks[id];
      const lower = id.toLowerCase();
      document.getElementById(`lab-mat-${lower}`).value = b.material;
      document.getElementById(`lab-mass-${lower}`).value = b.mass.toFixed(1);
      document.getElementById(`lab-vol-${lower}`).value = b.volume.toFixed(1);
      document.getElementById(`lab-mass-${lower}-val`).textContent = `${b.mass.toFixed(2)} kg`;
      document.getElementById(`lab-vol-${lower}-val`).textContent = `${b.volume.toFixed(2)} L`;
      document.getElementById(`lab-density-${lower}-pill`).textContent = `${(b.mass / b.volume).toFixed(2)} kg/L`;
    });

    document.getElementById("lab-fluid-select").value = labState.fluidKey;
    document.getElementById("lab-fluid-density").value = labState.fluidDensity.toFixed(2);
    document.getElementById("lab-fluid-density-val").textContent = `${labState.fluidDensity.toFixed(2)} kg/L`;
    document.getElementById("lab-fluid-pill").textContent = `${labState.fluidDensity.toFixed(2)} kg/L`;
  }

  // Bind Lab UI controls
  ["A", "B"].forEach((id) => {
    const lower = id.toLowerCase();
    const matSel = document.getElementById(`lab-mat-${lower}`);
    const massSlider = document.getElementById(`lab-mass-${lower}`);
    const volSlider = document.getElementById(`lab-vol-${lower}`);

    matSel.addEventListener("change", () => {
      const b = labState.blocks[id];
      b.material = matSel.value;
      const mat = MATERIALS[b.material];
      if (mat && mat.density !== null) {
        b.mass = clamp(Number((b.volume * mat.density).toFixed(1)), 0.5, 25);
        // If mass clamped, adjust volume to preserve exact density
        if (Math.abs(b.mass / b.volume - mat.density) > 0.02) {
          b.volume = clamp(Number((b.mass / mat.density).toFixed(1)), 1.0, 10.0);
        }
      }
      syncLabInputs();
    });

    massSlider.addEventListener("input", () => {
      const b = labState.blocks[id];
      b.mass = parseFloat(massSlider.value);
      b.material = "custom";
      syncLabInputs();
    });

    volSlider.addEventListener("input", () => {
      const b = labState.blocks[id];
      b.volume = parseFloat(volSlider.value);
      b.material = "custom";
      syncLabInputs();
    });
  });

  document.getElementById("lab-fluid-select").addEventListener("change", (e) => {
    labState.fluidKey = e.target.value;
    const f = FLUIDS[labState.fluidKey];
    if (f && f.density !== null) {
      labState.fluidDensity = f.density;
    }
    syncLabInputs();
  });

  document.getElementById("lab-fluid-density").addEventListener("input", (e) => {
    labState.fluidDensity = parseFloat(e.target.value);
    labState.fluidKey = "custom";
    syncLabInputs();
  });

  document.getElementById("lab-gravity-select").addEventListener("change", (e) => {
    labState.gravity = parseFloat(e.target.value);
  });

  document.getElementById("lab-show-fg").addEventListener("change", (e) => (labState.showFg = e.target.checked));
  document.getElementById("lab-show-fb").addEventListener("change", (e) => (labState.showFb = e.target.checked));
  document.getElementById("lab-show-fn").addEventListener("change", (e) => (labState.showFn = e.target.checked));
  document.getElementById("lab-show-values").addEventListener("change", (e) => (labState.showValues = e.target.checked));
  document.getElementById("lab-show-depth").addEventListener("change", (e) => (labState.showDepth = e.target.checked));

  document.getElementById("lab-subscale-height").addEventListener("input", (e) => {
    const val = parseInt(e.target.value, 10);
    labState.subScaleFrac = val / 100;
    document.getElementById("lab-subscale-val").textContent = val === 0 ? "Bottom" : val === 100 ? "Top" : `${val}%`;
  });

  const twoBlocksBtn = document.getElementById("lab-two-blocks-btn");
  twoBlocksBtn.addEventListener("click", () => {
    labState.twoBlocks = !labState.twoBlocks;
    twoBlocksBtn.setAttribute("aria-pressed", String(labState.twoBlocks));
    twoBlocksBtn.textContent = labState.twoBlocks ? "✓ Comparing 2 Blocks" : "+ Compare 2 Blocks";
    document.getElementById("lab-panel-b").classList.toggle("hidden", !labState.twoBlocks);
  });

  document.getElementById("lab-reset-btn").addEventListener("click", () => {
    labState.blocks.A = createLabBlock("A", "wood", 3.0, 5.0, 340, 140);
    labState.blocks.B = createLabBlock("B", "brick", 6.0, 3.0, 465, 140);
    labState.fluidKey = "water";
    labState.fluidDensity = 1.00;
    labState.gravity = 9.81;
    labState.subScaleFrac = 0;
    document.getElementById("lab-gravity-select").value = "9.81";
    document.getElementById("lab-subscale-height").value = "0";
    document.getElementById("lab-subscale-val").textContent = "Bottom";
    syncLabInputs();
  });

  // Lab pointer dragging
  labCanvas.addEventListener("pointerdown", (e) => {
    const pt = clientToLogical(labCanvas, e.clientX, e.clientY);
    const ids = labState.twoBlocks ? ["B", "A"] : ["A"];
    for (const id of ids) {
      const b = labState.blocks[id];
      const { w, h } = getBlockSizePx(b.volume);
      if (pt.x >= b.x && pt.x <= b.x + w && pt.y >= b.y && pt.y <= b.y + h) {
        labState.draggingId = id;
        labState.dragOffsetX = pt.x - b.x;
        labState.dragOffsetY = pt.y - b.y;
        b.vx = 0;
        b.vy = 0;
        labCanvas.classList.add("dragging");
        labCanvas.setPointerCapture(e.pointerId);
        break;
      }
    }
  });

  labCanvas.addEventListener("pointermove", (e) => {
    if (!labState.draggingId) return;
    const pt = clientToLogical(labCanvas, e.clientX, e.clientY);
    const b = labState.blocks[labState.draggingId];
    const { w, h } = getBlockSizePx(b.volume);
    b.x = clamp(pt.x - labState.dragOffsetX, 12, 685 - w);
    b.y = clamp(pt.y - labState.dragOffsetY, 16, LAB_GROUND_Y - h);
  });

  const endLabDrag = () => {
    labState.draggingId = null;
    labCanvas.classList.remove("dragging");
  };
  labCanvas.addEventListener("pointerup", endLabDrag);
  labCanvas.addEventListener("pointercancel", endLabDrag);

  function stepLabPhysics(dt) {
    const activeIds = labState.twoBlocks ? ["A", "B"] : ["A"];
    const subScaleY = getSubScaleY();

    let totalSubL = 0;
    for (const id of activeIds) {
      const b = labState.blocks[id];
      const { w, h } = getBlockSizePx(b.volume);
      const cx = b.x + w / 2;
      const inTankHoriz = cx >= LAB_TANK.left + 6 && cx <= LAB_TANK.right - 6;

      if (inTankHoriz && b.y + h > labState.waterY) {
        b.subFrac = clamp((b.y + h - labState.waterY) / h, 0, 1);
      } else {
        b.subFrac = 0;
      }
      totalSubL += b.volume * b.subFrac;
    }

    labState.totalDisplacedL = totalSubL;
    const targetWaterY = LAB_TANK.baseWaterY - totalSubL * 4.4;
    labState.waterY += (targetWaterY - labState.waterY) * Math.min(1, dt * 10);

    for (const id of activeIds) {
      const b = labState.blocks[id];
      const { w, h } = getBlockSizePx(b.volume);
      const cx = b.x + w / 2;

      b.fg = b.mass * labState.gravity;
      b.fb = labState.fluidDensity * (b.volume * b.subFrac) * labState.gravity;
      b.fn = 0;
      b.onAirScale = false;
      b.onSubScale = false;

      if (labState.draggingId === id) {
        // Keep block out of tank walls when dragged around
        b.vx = 0;
        b.vy = 0;
        continue;
      }

      // Vertical net force (downward positive in screen Y)
      const fNetDown = b.fg - b.fb;
      const accelY = fNetDown / b.mass;
      // Stronger damping in fluid
      const damping = 1.1 + b.subFrac * 7.5;
      b.vy += accelY * 26 * dt; // scaled pixels/s^2 for responsive visual motion
      b.vy *= Math.exp(-damping * dt);
      b.y += b.vy * dt;

      // Support collisions
      // 1. Air Scale on left
      const onAirHoriz = cx >= LAB_AIR_SCALE.cx - 52 && cx <= LAB_AIR_SCALE.cx + 52;
      const onSubHoriz = cx >= LAB_SUB_SCALE.cx - 52 && cx <= LAB_SUB_SCALE.cx + 52;
      const inTank = cx >= LAB_TANK.left + w * 0.25 && cx <= LAB_TANK.right - w * 0.25;

      // Keep horizontally out of tank side walls if below rim
      if (b.y + h > LAB_TANK.top + 4) {
        if (cx < LAB_TANK.left && b.x + w > LAB_TANK.left) {
          b.x = LAB_TANK.left - w - 2;
        } else if (cx >= LAB_TANK.left && b.x < LAB_TANK.left + 4) {
          b.x = LAB_TANK.left + 4;
        } else if (cx <= LAB_TANK.right && b.x + w > LAB_TANK.right - 4) {
          b.x = LAB_TANK.right - w - 4;
        }
      }

      if (onAirHoriz && b.y + h >= LAB_AIR_SCALE.platformY) {
        b.y = LAB_AIR_SCALE.platformY - h;
        if (b.vy > 0) b.vy = 0;
        b.onAirScale = true;
        b.fn = Math.max(0, b.fg - b.fb);
      } else if (onSubHoriz && inTank && b.y + h >= subScaleY && b.y + h <= subScaleY + 34 && b.vy >= -8) {
        b.y = subScaleY - h;
        if (b.vy > 0) b.vy = 0;
        b.onSubScale = true;
        b.fn = Math.max(0, b.fg - b.fb);
      } else if (b.y + h >= LAB_GROUND_Y) {
        b.y = LAB_GROUND_Y - h;
        if (b.vy > 0) b.vy = 0;
        b.fn = Math.max(0, b.fg - b.fb);
      }
      if (b.y < 14) {
        b.y = 14;
        if (b.vy < 0) b.vy = 0;
      }
    }

    updateLabReadouts();
  }

  function updateLabReadouts() {
    ["A", "B"].forEach((id) => {
      const b = labState.blocks[id];
      const lower = id.toLowerCase();
      document.getElementById(`lab-fg-${lower}`).textContent = `${b.fg.toFixed(1)} N`;
      document.getElementById(`lab-fb-${lower}`).textContent = `${b.fb.toFixed(1)} N`;
      document.getElementById(`lab-sub-${lower}`).textContent = `${(b.subFrac * 100).toFixed(0)}%`;
    });

    // Live explanation for Block A
    const a = labState.blocks.A;
    const densA = a.mass / a.volume;
    const fDens = labState.fluidDensity;
    const maxFbA = fDens * a.volume * labState.gravity;
    const maxDispKg = fDens * a.volume;

    const banner = document.getElementById("lab-explanation");
    const badge = document.getElementById("lab-exp-badge");
    const title = document.getElementById("lab-exp-title");
    const text = document.getElementById("lab-exp-text");

    banner.classList.remove("is-sinking", "is-neutral");
    if (a.subFrac === 0) {
      badge.textContent = "OUT OF FLUID";
      title.textContent = "Drag Block A into the fluid to test buoyancy!";
      text.innerHTML = `Block A has mass <strong>${a.mass.toFixed(2)} kg</strong> and volume <strong>${a.volume.toFixed(2)} L</strong> (density <strong>${densA.toFixed(2)} kg/L</strong>). ` +
        `If fully submerged, it would displace <strong>${maxDispKg.toFixed(2)} kg</strong> of fluid (max buoyancy = <strong>${maxFbA.toFixed(1)} N</strong> vs. weight <strong>${a.fg.toFixed(1)} N</strong>).`;
    } else if (Math.abs(densA - fDens) < 0.02) {
      banner.classList.add("is-neutral");
      badge.textContent = "NEUTRAL BUOYANCY";
      title.textContent = "Why is Block A hovering underwater?";
      text.innerHTML = `Block A's density (<strong>${densA.toFixed(2)} kg/L</strong>) matches the fluid's density (<strong>${fDens.toFixed(2)} kg/L</strong>). ` +
        `Its weight (<strong>${a.fg.toFixed(1)} N</strong>) equals the weight of the fluid it displaces (<strong>${a.fb.toFixed(1)} N</strong>), so net force is zero anywhere underwater.`;
    } else if (densA < fDens) {
      badge.textContent = "FLOATING";
      title.textContent = `Why is Block A floating (${(a.subFrac * 100).toFixed(0)}% submerged)?`;
      text.innerHTML = `Block A's weight is <strong>${a.fg.toFixed(1)} N</strong> (${a.mass.toFixed(2)} kg), which is <strong>lighter</strong> than the max fluid it can displace (<strong>${maxFbA.toFixed(1)} N</strong> / ${maxDispKg.toFixed(2)} kg). ` +
        `It settles when ${(a.subFrac * 100).toFixed(0)}% submerged because at that depth, displaced fluid weight equals its weight (<strong>${a.fb.toFixed(1)} N = ${a.fg.toFixed(1)} N</strong>).`;
    } else {
      banner.classList.add("is-sinking");
      badge.textContent = "SINKING";
      title.textContent = "Why does Block A sink to the bottom?";
      text.innerHTML = `Even 100% submerged, Block A only displaces <strong>${a.volume.toFixed(2)} L</strong> of fluid, weighing <strong>${maxFbA.toFixed(1)} N</strong> (${maxDispKg.toFixed(2)} kg). ` +
        `Because Block A's weight (<strong>${a.fg.toFixed(1)} N</strong>) is <strong>heavier than the fluid it displaces</strong> (density ${densA.toFixed(2)} &gt; ${fDens.toFixed(2)} kg/L), gravity wins and it sinks.`;
    }
  }

  function renderLab() {
    const ctx = setupCanvas(labCanvas);
    ctx.clearRect(0, 0, LOGICAL_W, LOGICAL_H);

    // Background bench
    ctx.fillStyle = "#e2e8f0";
    ctx.fillRect(0, LAB_GROUND_Y, LOGICAL_W, LOGICAL_H - LAB_GROUND_Y);
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, LAB_GROUND_Y);
    ctx.lineTo(LOGICAL_W, LAB_GROUND_Y);
    ctx.stroke();

    // Air Scale reading
    const activeIds = labState.twoBlocks ? ["A", "B"] : ["A"];
    let airScaleReading = 0;
    let subScaleReading = 0;
    for (const id of activeIds) {
      if (labState.blocks[id].onAirScale) airScaleReading += labState.blocks[id].fn;
      if (labState.blocks[id].onSubScale) subScaleReading += labState.blocks[id].fn;
    }
    drawScale(ctx, LAB_AIR_SCALE.cx, LAB_AIR_SCALE.platformY, airScaleReading, "Air Scale", "(True Weight)");

    // Tank interior & fluid
    const fStyle = getFluidStyle(labState.fluidDensity, labState.fluidKey);
    const fluidTop = labState.waterY;
    const grad = ctx.createLinearGradient(0, fluidTop, 0, LAB_TANK.bottom);
    grad.addColorStop(0, fStyle.top);
    grad.addColorStop(1, fStyle.bottom);

    ctx.fillStyle = grad;
    ctx.fillRect(LAB_TANK.left, fluidTop, LAB_TANK.right - LAB_TANK.left, LAB_TANK.bottom - fluidTop);

    // Fluid surface line
    ctx.strokeStyle = fStyle.line;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(LAB_TANK.left, fluidTop);
    ctx.lineTo(LAB_TANK.right, fluidTop);
    ctx.stroke();

    // Depth lines
    if (labState.showDepth) {
      ctx.save();
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = "rgba(15, 23, 42, 0.25)";
      ctx.lineWidth = 1;
      for (let y = fluidTop + 40; y < LAB_TANK.bottom; y += 40) {
        ctx.beginPath();
        ctx.moveTo(LAB_TANK.left + 6, y);
        ctx.lineTo(LAB_TANK.right - 6, y);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Submerged scale inside tank
    const subY = getSubScaleY();
    // Vertical guide rod for submerged scale
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(LAB_SUB_SCALE.cx, LAB_TANK.top + 20);
    ctx.lineTo(LAB_SUB_SCALE.cx, LAB_TANK.bottom);
    ctx.stroke();
    drawScale(ctx, LAB_SUB_SCALE.cx, subY, subScaleReading, "Submerged Scale", "(Apparent Weight)");

    // Tank Glass Walls
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(LAB_TANK.left, LAB_TANK.top);
    ctx.lineTo(LAB_TANK.left, LAB_TANK.bottom);
    ctx.lineTo(LAB_TANK.right, LAB_TANK.bottom);
    ctx.lineTo(LAB_TANK.right, LAB_TANK.top);
    ctx.stroke();

    // Volume level marker on left wall
    const totalLiters = 100 + labState.totalDisplacedL;
    ctx.fillStyle = "#0f172a";
    ctx.font = "bold 12px Segoe UI, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(`${totalLiters.toFixed(2)} L ▶`, LAB_TANK.left - 6, fluidTop + 4);
    ctx.fillStyle = "#64748b";
    ctx.font = "11px Segoe UI, sans-serif";
    ctx.fillText(`Baseline: 100.00 L`, LAB_TANK.left - 8, LAB_TANK.baseWaterY + 18);

    // Overflow Displaced Fluid Beaker on right
    const dispL = labState.totalDisplacedL;
    const dispWeightN = dispL * labState.fluidDensity * labState.gravity;
    const beakerX = 728;
    const beakerW = 112;
    const beakerBottom = 394;
    const beakerTop = 215;
    const beakerH = beakerBottom - beakerTop;
    const fillH = clamp((dispL / 15) * beakerH, 0, beakerH - 4);

    // Title above beaker
    ctx.fillStyle = "#0f172a";
    ctx.font = "bold 13px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Displaced Fluid", beakerX + beakerW / 2, 185);
    ctx.font = "11.5px Segoe UI, sans-serif";
    ctx.fillStyle = "#0369a1";
    ctx.fillText(`${dispL.toFixed(2)} L (${(dispL * labState.fluidDensity).toFixed(2)} kg)`, beakerX + beakerW / 2, 202);

    if (fillH > 0.5) {
      ctx.fillStyle = fStyle.bottom;
      ctx.fillRect(beakerX + 3, beakerBottom - fillH, beakerW - 6, fillH);
    }
    ctx.strokeStyle = "#475569";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(beakerX, beakerTop);
    ctx.lineTo(beakerX, beakerBottom);
    ctx.lineTo(beakerX + beakerW, beakerBottom);
    ctx.lineTo(beakerX + beakerW, beakerTop);
    ctx.stroke();

    drawScale(ctx, beakerX + beakerW / 2, beakerBottom, dispWeightN, "Displaced Weight", "(= Total Buoyancy)");

    // Draw blocks
    for (const id of activeIds) {
      const b = labState.blocks[id];
      const { w, h } = getBlockSizePx(b.volume);
      const mat = MATERIALS[b.material] || MATERIALS.custom;

      ctx.save();
      ctx.fillStyle = mat.color;
      ctx.strokeStyle = labState.draggingId === id ? "#2563eb" : mat.stroke;
      ctx.lineWidth = labState.draggingId === id ? 3 : 2;
      drawRoundedRect(ctx, b.x, b.y, w, h, 6);
      ctx.fill();
      ctx.stroke();

      // Label inside block
      ctx.fillStyle = mat.text;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "bold 14px Segoe UI, sans-serif";
      ctx.fillText(`${id}`, b.x + w / 2, b.y + h / 2 - 9);
      ctx.font = "bold 11.5px Segoe UI, sans-serif";
      ctx.fillText(`${b.mass.toFixed(1)} kg`, b.x + w / 2, b.y + h / 2 + 8);
      ctx.restore();

      // Force vectors
      const cx = b.x + w / 2;
      const cy = b.y + h / 2;
      const vecScale = 1.15 * (9.81 / Math.max(4, labState.gravity));
      const maxArrow = 135;

      if (labState.showFg) {
        const len = clamp(b.fg * vecScale, 8, maxArrow);
        drawVectorArrow(ctx, cx + 6, cy, len, "#2563eb", labState.showValues ? `Fg ${b.fg.toFixed(1)} N` : "Fg", "right");
      }
      if (labState.showFb && b.fb > 0.1) {
        const len = clamp(b.fb * vecScale, 8, maxArrow);
        drawVectorArrow(ctx, cx - 10, cy, -len, "#db2777", labState.showValues ? `Fb ${b.fb.toFixed(1)} N` : "Fb", "left");
      }
      if (labState.showFn && b.fn > 0.1) {
        const len = clamp(b.fn * vecScale, 8, maxArrow);
        drawVectorArrow(ctx, cx + 10, cy, -len, "#d97706", labState.showValues ? `Fn ${b.fn.toFixed(1)} N` : "Fn", "right");
      }
    }
  }

  // =========================================================================
  // TAB 2: COIN VS. BOAT SIMULATION
  // =========================================================================
  const cbCanvas = document.getElementById("cb-canvas");
  const CB_TANK = { left: 165, right: 860, top: 105, bottom: 432, baseWaterY: 205 };
  const CB_SCALE = { cx: 82, platformY: 394 };

  const cbState = {
    fluidDensity: 1.00,
    showVectors: true,
    showDisplaced: true,
    dragging: null, // "coin" or "boat"
    dragOffsetX: 0,
    dragOffsetY: 0,
    coin: {
      mass: 10,         // grams
      metalDensity: 8.96, // g/cm3
      x: 270,
      y: 120,
      vy: 0,
      subFrac: 0,
      onScale: false
    },
    boat: {
      hullMass: 500,    // grams
      hullVolume: 1000, // mL (when hollow)
      cargoCoins: 0,    // each 25 g
      crushed: false,
      flooded: false,
      x: 470,
      y: 145,
      vy: 0,
      subFrac: 0,
      onScale: false
    }
  };

  function getCoinMetrics() {
    const c = cbState.coin;
    const volumeMl = c.mass / c.metalDensity;
    const maxDispGrams = volumeMl * cbState.fluidDensity;
    const curDispGrams = maxDispGrams * c.subFrac;
    const fg = (c.mass / 1000) * 9.81;
    const fb = (curDispGrams / 1000) * 9.81;
    return { volumeMl, maxDispGrams, curDispGrams, fg, fb };
  }

  function getBoatMetrics() {
    const b = cbState.boat;
    const cargoMass = b.cargoCoins * 25;
    const totalMass = b.hullMass + cargoMass;
    // Solid metal density of boat hull ~7.8 g/cm3 (steel) + copper cargo ~8.96 g/cm3
    const solidMetalVol = b.hullMass / 7.8 + cargoMass / 8.96;
    const effectiveVol = b.crushed || b.flooded ? solidMetalVol : b.hullVolume;
    const maxDispGrams = effectiveVol * cbState.fluidDensity;
    const curDispGrams = maxDispGrams * b.subFrac;
    const fg = (totalMass / 1000) * 9.81;
    const fb = (curDispGrams / 1000) * 9.81;
    const avgDensity = totalMass / effectiveVol;
    return { cargoMass, totalMass, solidMetalVol, effectiveVol, maxDispGrams, curDispGrams, fg, fb, avgDensity };
  }

  function getBoatBox() {
    if (cbState.boat.crushed) {
      return { w: 72, h: 52 };
    }
    const w = 135 + (cbState.boat.hullVolume - 250) * 0.085;
    const h = 76 + (cbState.boat.hullVolume - 250) * 0.022;
    return { w, h };
  }

  function syncCbUI() {
    const cm = getCoinMetrics();
    const bm = getBoatMetrics();

    document.getElementById("cb-coin-dens-pill").textContent = `${cbState.coin.metalDensity.toFixed(2)} g/cm³`;
    document.getElementById("cb-coin-mass-val").textContent = `${cbState.coin.mass} g`;

    document.getElementById("cb-boat-mass-val").textContent = `${cbState.boat.hullMass} g`;
    document.getElementById("cb-boat-vol-val").textContent = `${cbState.boat.hullVolume} mL`;
    document.getElementById("cb-boat-eff-pill").textContent = `${bm.avgDensity.toFixed(2)} g/cm³ avg`;
    document.getElementById("cb-cargo-count").textContent = String(cbState.boat.cargoCoins);
    document.getElementById("cb-cargo-mass").textContent = `${bm.cargoMass} g`;
    document.getElementById("cb-fluid-pill").textContent = `${cbState.fluidDensity.toFixed(2)} g/mL`;

    const crushBtn = document.getElementById("cb-crush-btn");
    crushBtn.classList.toggle("is-crushed", cbState.boat.crushed);
    crushBtn.textContent = cbState.boat.crushed
      ? "⛵ Reshape Lump Back into Hollow Boat"
      : "🔨 Crush Boat into Solid Lump";

    // Comparison Proof Cards
    const coinFloats = cm.maxDispGrams >= cbState.coin.mass;
    const coinCard = document.getElementById("cb-coin-card");
    const coinStatus = document.getElementById("cb-coin-status");
    coinCard.className = `proof-card ${coinFloats ? "proof-float" : "proof-sink"}`;
    coinStatus.className = `status-tag ${coinFloats ? "tag-float" : "tag-sink"}`;
    coinStatus.textContent = coinFloats ? "FLOATS" : "SINKS";

    const maxCoinScale = Math.max(cbState.coin.mass, cm.maxDispGrams, 1);
    document.getElementById("cb-coin-w-bar").style.width = `${(cbState.coin.mass / maxCoinScale) * 100}%`;
    document.getElementById("cb-coin-d-bar").style.width = `${(cm.maxDispGrams / maxCoinScale) * 100}%`;
    document.getElementById("cb-coin-w-text").textContent = `${cbState.coin.mass.toFixed(1)} g (${cm.fg.toFixed(3)} N)`;
    document.getElementById("cb-coin-d-text").textContent = `${cm.maxDispGrams.toFixed(1)} g (${((cm.maxDispGrams / 1000) * 9.81).toFixed(3)} N)`;

    document.getElementById("cb-coin-verdict").innerHTML = coinFloats
      ? `In this ultra-dense liquid (${cbState.fluidDensity.toFixed(2)} g/mL), the coin's displaced liquid weighs <strong>${cm.maxDispGrams.toFixed(1)} g</strong>, which is heavier than the coin (<strong>${cbState.coin.mass} g</strong>) → <strong>Floats!</strong>`
      : `Even fully underwater, the tiny coin only pushes aside <strong>${cm.volumeMl.toFixed(1)} mL (${cm.maxDispGrams.toFixed(1)} g)</strong> of liquid. Since <strong>${cbState.coin.mass} g &gt; ${cm.maxDispGrams.toFixed(1)} g</strong>, the coin is heavier than the water it displaces → <strong>Sinks!</strong>`;

    const boatFloats = !cbState.boat.crushed && !cbState.boat.flooded && bm.maxDispGrams >= bm.totalMass;
    const boatCard = document.getElementById("cb-boat-card");
    const boatStatus = document.getElementById("cb-boat-status");
    document.getElementById("cb-boat-card-title").textContent = cbState.boat.crushed
      ? "🪨 Crushed Solid Metal Lump"
      : "⛵ Hollow Metal Boat";
    boatCard.className = `proof-card ${boatFloats ? "proof-float" : "proof-sink"}`;
    boatStatus.className = `status-tag ${boatFloats ? "tag-float" : "tag-sink"}`;
    boatStatus.textContent = cbState.boat.flooded ? "FLOODED & SUNK" : boatFloats ? "FLOATS" : "SINKS";

    const maxBoatScale = Math.max(bm.totalMass, bm.maxDispGrams, 1);
    document.getElementById("cb-boat-w-bar").style.width = `${(bm.totalMass / maxBoatScale) * 100}%`;
    document.getElementById("cb-boat-d-bar").style.width = `${(bm.maxDispGrams / maxBoatScale) * 100}%`;
    document.getElementById("cb-boat-w-text").textContent = `${bm.totalMass} g (${bm.fg.toFixed(2)} N)`;
    document.getElementById("cb-boat-d-text").textContent = `${bm.curDispGrams.toFixed(0)} g / ${bm.maxDispGrams.toFixed(0)} g max`;

    if (cbState.boat.crushed) {
      document.getElementById("cb-boat-verdict").innerHTML =
        `Crushing removed the trapped air! Now the <strong>exact same ${bm.totalMass} g of metal</strong> only has volume <strong>${bm.effectiveVol.toFixed(0)} mL</strong> (max displaced liquid: <strong>${bm.maxDispGrams.toFixed(0)} g</strong>). Since <strong>${bm.totalMass} g &gt; ${bm.maxDispGrams.toFixed(0)} g</strong> → <strong>Sinks!</strong>`;
    } else if (cbState.boat.flooded || !boatFloats) {
      document.getElementById("cb-boat-verdict").innerHTML =
        `Total weight (<strong>${bm.totalMass} g</strong>) exceeded the hull's maximum displaced liquid (<strong>${bm.maxDispGrams.toFixed(0)} g</strong>). Water poured over the rim, replacing the air → <strong>Flooded &amp; Sunk!</strong>`;
    } else {
      const pct = ((bm.totalMass / bm.maxDispGrams) * 100).toFixed(0);
      document.getElementById("cb-boat-verdict").innerHTML =
        `Even though the boat weighs <strong>${bm.totalMass} g</strong> (${(bm.totalMass / cbState.coin.mass).toFixed(0)}× heavier than the coin!), its hollow shape can displace up to <strong>${bm.maxDispGrams.toFixed(0)} g</strong> of liquid. It floats at <strong>${pct}% submerged</strong> where displaced liquid = <strong>${bm.totalMass} g</strong>!`;
    }
  }

  // Bind Coin vs Boat controls
  document.getElementById("cb-coin-mat").addEventListener("change", (e) => {
    cbState.coin.metalDensity = parseFloat(e.target.value);
    syncCbUI();
  });
  document.getElementById("cb-coin-mass").addEventListener("input", (e) => {
    cbState.coin.mass = parseInt(e.target.value, 10);
    syncCbUI();
  });
  document.getElementById("cb-boat-mass").addEventListener("input", (e) => {
    cbState.boat.hullMass = parseInt(e.target.value, 10);
    cbState.boat.flooded = false;
    syncCbUI();
  });
  document.getElementById("cb-boat-vol").addEventListener("input", (e) => {
    cbState.boat.hullVolume = parseInt(e.target.value, 10);
    cbState.boat.flooded = false;
    syncCbUI();
  });
  document.getElementById("cb-add-coin-btn").addEventListener("click", () => {
    if (cbState.boat.cargoCoins < 40) {
      cbState.boat.cargoCoins += 1;
      syncCbUI();
    }
  });
  document.getElementById("cb-remove-coin-btn").addEventListener("click", () => {
    if (cbState.boat.cargoCoins > 0) {
      cbState.boat.cargoCoins -= 1;
      const bm = getBoatMetrics();
      if (!cbState.boat.crushed && bm.totalMass <= cbState.boat.hullVolume * cbState.fluidDensity) {
        cbState.boat.flooded = false;
      }
      syncCbUI();
    }
  });
  document.getElementById("cb-crush-btn").addEventListener("click", () => {
    cbState.boat.crushed = !cbState.boat.crushed;
    cbState.boat.flooded = false;
    syncCbUI();
  });
  document.getElementById("cb-fluid-select").addEventListener("change", (e) => {
    cbState.fluidDensity = parseFloat(e.target.value);
    const bm = getBoatMetrics();
    if (!cbState.boat.crushed && bm.totalMass <= cbState.boat.hullVolume * cbState.fluidDensity) {
      cbState.boat.flooded = false;
    }
    syncCbUI();
  });
  document.getElementById("cb-show-vectors").addEventListener("change", (e) => (cbState.showVectors = e.target.checked));
  document.getElementById("cb-show-displaced").addEventListener("change", (e) => (cbState.showDisplaced = e.target.checked));

  document.getElementById("cb-drop-both-btn").addEventListener("click", () => {
    cbState.coin.x = 270;
    cbState.coin.y = 115;
    cbState.coin.vy = 0;
    cbState.boat.x = 480;
    cbState.boat.y = 120;
    cbState.boat.vy = 0;
  });

  document.getElementById("cb-reset-btn").addEventListener("click", () => {
    cbState.fluidDensity = 1.00;
    document.getElementById("cb-fluid-select").value = "1.00";
    cbState.coin = { mass: 10, metalDensity: 8.96, x: 270, y: 125, vy: 0, subFrac: 0, onScale: false };
    cbState.boat = { hullMass: 500, hullVolume: 1000, cargoCoins: 0, crushed: false, flooded: false, x: 480, y: 145, vy: 0, subFrac: 0, onScale: false };
    document.getElementById("cb-coin-mat").value = "8.96";
    document.getElementById("cb-coin-mass").value = "10";
    document.getElementById("cb-boat-mass").value = "500";
    document.getElementById("cb-boat-vol").value = "1000";
    syncCbUI();
  });

  // Coin vs Boat dragging
  cbCanvas.addEventListener("pointerdown", (e) => {
    const pt = clientToLogical(cbCanvas, e.clientX, e.clientY);
    const coinR = 22 + (cbState.coin.mass - 10) * 0.18;
    const dx = pt.x - cbState.coin.x;
    const dy = pt.y - cbState.coin.y;
    if (dx * dx + dy * dy <= (coinR + 8) * (coinR + 8)) {
      cbState.dragging = "coin";
      cbState.dragOffsetX = dx;
      cbState.dragOffsetY = dy;
      cbState.coin.vy = 0;
      cbCanvas.classList.add("dragging");
      cbCanvas.setPointerCapture(e.pointerId);
      return;
    }

    const box = getBoatBox();
    if (pt.x >= cbState.boat.x && pt.x <= cbState.boat.x + box.w && pt.y >= cbState.boat.y && pt.y <= cbState.boat.y + box.h) {
      cbState.dragging = "boat";
      cbState.dragOffsetX = pt.x - cbState.boat.x;
      cbState.dragOffsetY = pt.y - cbState.boat.y;
      cbState.boat.vy = 0;
      cbCanvas.classList.add("dragging");
      cbCanvas.setPointerCapture(e.pointerId);
    }
  });

  cbCanvas.addEventListener("pointermove", (e) => {
    if (!cbState.dragging) return;
    const pt = clientToLogical(cbCanvas, e.clientX, e.clientY);
    if (cbState.dragging === "coin") {
      const r = 22 + (cbState.coin.mass - 10) * 0.18;
      cbState.coin.x = clamp(pt.x - cbState.dragOffsetX, r + 10, LOGICAL_W - r - 10);
      cbState.coin.y = clamp(pt.y - cbState.dragOffsetY, r + 10, CB_TANK.bottom - r);
    } else if (cbState.dragging === "boat") {
      const box = getBoatBox();
      cbState.boat.x = clamp(pt.x - cbState.dragOffsetX, 10, LOGICAL_W - box.w - 10);
      cbState.boat.y = clamp(pt.y - cbState.dragOffsetY, 15, CB_TANK.bottom - box.h);
    }
  });

  const endCbDrag = () => {
    cbState.dragging = null;
    cbCanvas.classList.remove("dragging");
  };
  cbCanvas.addEventListener("pointerup", endCbDrag);
  cbCanvas.addEventListener("pointercancel", endCbDrag);

  function stepCbPhysics(dt) {
    const waterY = CB_TANK.baseWaterY;

    // 1. Coin physics
    const c = cbState.coin;
    const coinR = 22 + (c.mass - 10) * 0.18;
    const coinInTank = c.x >= CB_TANK.left + coinR && c.x <= CB_TANK.right - coinR;
    c.subFrac = coinInTank && c.y + coinR > waterY ? clamp((c.y + coinR - waterY) / (2 * coinR), 0, 1) : 0;
    c.onScale = false;

    const cm = getCoinMetrics();
    if (cbState.dragging !== "coin") {
      const fNet = cm.fg - cm.fb;
      const accel = (fNet / (c.mass / 1000)) * 22;
      const damp = 1.2 + c.subFrac * 8.0;
      c.vy += accel * dt;
      c.vy *= Math.exp(-damp * dt);
      c.y += c.vy * dt;

      // Wall constraint
      if (c.y + coinR > CB_TANK.top && c.x < CB_TANK.left && c.x + coinR > CB_TANK.left) {
        c.x = CB_TANK.left - coinR - 2;
      } else if (c.y + coinR > CB_TANK.top && c.x >= CB_TANK.left && c.x - coinR < CB_TANK.left + 4) {
        c.x = CB_TANK.left + coinR + 4;
      }

      if (c.x >= CB_SCALE.cx - 52 && c.x <= CB_SCALE.cx + 52 && c.y + coinR >= CB_SCALE.platformY) {
        c.y = CB_SCALE.platformY - coinR;
        if (c.vy > 0) c.vy = 0;
        c.onScale = true;
      } else if (c.y + coinR >= CB_TANK.bottom) {
        c.y = CB_TANK.bottom - coinR;
        if (c.vy > 0) c.vy = 0;
      }
    }

    // 2. Boat physics
    const b = cbState.boat;
    const box = getBoatBox();
    const bxCenter = b.x + box.w / 2;
    const boatInTank = bxCenter >= CB_TANK.left + 25 && bxCenter <= CB_TANK.right - 25;
    b.subFrac = boatInTank && b.y + box.h > waterY ? clamp((b.y + box.h - waterY) / box.h, 0, 1) : 0;
    b.onScale = false;

    const bm = getBoatMetrics();
    if (!b.crushed && !b.flooded && boatInTank && b.subFrac >= 0.99 && bm.totalMass > b.hullVolume * cbState.fluidDensity) {
      b.flooded = true;
      syncCbUI();
    }

    if (cbState.dragging !== "boat") {
      const bmNow = getBoatMetrics();
      const fNet = bmNow.fg - bmNow.fb;
      const accel = (fNet / (bmNow.totalMass / 1000)) * 22;
      const damp = 1.4 + b.subFrac * 9.0;
      b.vy += accel * dt;
      b.vy *= Math.exp(-damp * dt);
      b.y += b.vy * dt;

      if (b.y + box.h > CB_TANK.top && bxCenter < CB_TANK.left && b.x + box.w > CB_TANK.left) {
        b.x = CB_TANK.left - box.w - 2;
      } else if (b.y + box.h > CB_TANK.top && bxCenter >= CB_TANK.left && b.x < CB_TANK.left + 4) {
        b.x = CB_TANK.left + 4;
      }

      if (bxCenter >= CB_SCALE.cx - 52 && bxCenter <= CB_SCALE.cx + 52 && b.y + box.h >= CB_SCALE.platformY) {
        b.y = CB_SCALE.platformY - box.h;
        if (b.vy > 0) b.vy = 0;
        b.onScale = true;
      } else if (b.y + box.h >= CB_TANK.bottom) {
        b.y = CB_TANK.bottom - box.h;
        if (b.vy > 0) b.vy = 0;
      }
    }
  }

  function renderCb() {
    const ctx = setupCanvas(cbCanvas);
    ctx.clearRect(0, 0, LOGICAL_W, LOGICAL_H);

    // Bench
    ctx.fillStyle = "#e2e8f0";
    ctx.fillRect(0, CB_TANK.bottom, LOGICAL_W, LOGICAL_H - CB_TANK.bottom);
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, CB_TANK.bottom);
    ctx.lineTo(LOGICAL_W, CB_TANK.bottom);
    ctx.stroke();

    // Scale on left
    let scaleN = 0;
    if (cbState.coin.onScale) scaleN += getCoinMetrics().fg;
    if (cbState.boat.onScale) scaleN += getBoatMetrics().fg;
    drawScale(ctx, CB_SCALE.cx, CB_SCALE.platformY, scaleN, "Weight Scale", `${((scaleN / 9.81) * 1000).toFixed(0)} g`);

    // Fluid in tank
    const fStyle = CB_FLUIDS[cbState.fluidDensity.toFixed(2)] || CB_FLUIDS["1.00"];
    const waterY = CB_TANK.baseWaterY;
    const grad = ctx.createLinearGradient(0, waterY, 0, CB_TANK.bottom);
    grad.addColorStop(0, fStyle.top);
    grad.addColorStop(1, fStyle.bottom);
    ctx.fillStyle = grad;
    ctx.fillRect(CB_TANK.left, waterY, CB_TANK.right - CB_TANK.left, CB_TANK.bottom - waterY);

    ctx.strokeStyle = fStyle.line;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(CB_TANK.left, waterY);
    ctx.lineTo(CB_TANK.right, waterY);
    ctx.stroke();

    // Waterline label
    ctx.fillStyle = "#0369a1";
    ctx.font = "bold 11.5px Segoe UI, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(`${fStyle.name} (${cbState.fluidDensity.toFixed(2)} g/mL)`, CB_TANK.right - 12, waterY - 8);

    // Tank walls
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(CB_TANK.left, CB_TANK.top);
    ctx.lineTo(CB_TANK.left, CB_TANK.bottom);
    ctx.lineTo(CB_TANK.right, CB_TANK.bottom);
    ctx.lineTo(CB_TANK.right, CB_TANK.top);
    ctx.stroke();

    // ---- Draw Coin ----
    const c = cbState.coin;
    const cm = getCoinMetrics();
    const coinR = 22 + (c.mass - 10) * 0.18;

    if (cbState.showDisplaced && c.subFrac > 0.05) {
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = "#0284c7";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(c.x, c.y, coinR + 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#0c4a6e";
      ctx.font = "bold 11px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`Displaced: ${cm.curDispGrams.toFixed(1)} g`, c.x, c.y + coinR + 18);
      ctx.restore();
    }

    ctx.save();
    const coinColor = c.metalDensity > 15 ? "#facc15" : c.metalDensity < 4 ? "#cbd5e1" : "#d97706";
    const coinBorder = c.metalDensity > 15 ? "#a16207" : c.metalDensity < 4 ? "#475569" : "#78350f";
    ctx.fillStyle = coinColor;
    ctx.strokeStyle = cbState.dragging === "coin" ? "#2563eb" : coinBorder;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(c.x, c.y, coinR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Inner coin rim
    ctx.strokeStyle = "rgba(255,255,255,0.45)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(c.x, c.y, coinR - 5, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = c.metalDensity < 4 ? "#0f172a" : "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "bold 11.5px Segoe UI, sans-serif";
    ctx.fillText(`${c.mass} g`, c.x, c.y);
    ctx.restore();

    if (cbState.showVectors) {
      drawVectorArrow(ctx, c.x + 6, c.y, clamp(cm.fg * 280, 12, 85), "#2563eb", `Weight ${c.mass}g`, "right");
      if (cm.fb > 0.0005) {
        drawVectorArrow(ctx, c.x - 10, c.y, -clamp(cm.fb * 280, 6, 85), "#db2777", `Buoy ${cm.curDispGrams.toFixed(1)}g`, "left");
      }
    }

    // ---- Draw Boat (or Crushed Lump) ----
    const b = cbState.boat;
    const bm = getBoatMetrics();
    const box = getBoatBox();

    // Displaced water outline around submerged part
    if (cbState.showDisplaced && b.subFrac > 0.05) {
      const subTop = Math.max(b.y, waterY);
      const subH = b.y + box.h - subTop;
      if (subH > 2) {
        ctx.save();
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = "#0369a1";
        ctx.fillStyle = "rgba(14, 165, 233, 0.14)";
        ctx.lineWidth = 2;
        ctx.fillRect(b.x - 6, subTop, box.w + 12, subH + 4);
        ctx.strokeRect(b.x - 6, subTop, box.w + 12, subH + 4);
        ctx.fillStyle = "#0c4a6e";
        ctx.font = "bold 11.5px Segoe UI, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(`Displaced Water: ${bm.curDispGrams.toFixed(0)} g (${(bm.curDispGrams / cbState.fluidDensity).toFixed(0)} mL)`, b.x + box.w / 2, b.y - 26);
        ctx.restore();
      }
    }

    ctx.save();
    if (b.crushed) {
      // Crushed solid metal lump
      ctx.fillStyle = "#475569";
      ctx.strokeStyle = cbState.dragging === "boat" ? "#2563eb" : "#1e293b";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(b.x + 12, b.y + 8);
      ctx.lineTo(b.x + box.w - 10, b.y + 4);
      ctx.lineTo(b.x + box.w, b.y + box.h - 10);
      ctx.lineTo(b.x + box.w - 16, b.y + box.h);
      ctx.lineTo(b.x + 8, b.y + box.h - 4);
      ctx.lineTo(b.x, b.y + 22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.font = "bold 12px Segoe UI, sans-serif";
      ctx.fillText(`Solid Lump`, b.x + box.w / 2, b.y + box.h / 2 - 4);
      ctx.font = "11px Segoe UI, sans-serif";
      ctx.fillText(`${bm.totalMass} g`, b.x + box.w / 2, b.y + box.h / 2 + 12);
    } else {
      // Hollow U-shaped Boat Hull
      const topInset = 18;
      const wallThick = 11;
      // Air pocket inside hull (or flooded water)
      ctx.fillStyle = b.flooded ? fStyle.bottom : "rgba(255, 255, 255, 0.85)";
      ctx.beginPath();
      ctx.moveTo(b.x + wallThick, b.y + 4);
      ctx.lineTo(b.x + box.w - wallThick, b.y + 4);
      ctx.lineTo(b.x + box.w - topInset - wallThick + 4, b.y + box.h - wallThick);
      ctx.lineTo(b.x + topInset + wallThick - 4, b.y + box.h - wallThick);
      ctx.closePath();
      ctx.fill();

      // Label air inside hull
      ctx.fillStyle = b.flooded ? "#ffffff" : "#64748b";
      ctx.textAlign = "center";
      ctx.font = "bold 11px Segoe UI, sans-serif";
      ctx.fillText(b.flooded ? "FLOODED!" : "AIR CAVITY (adds volume)", b.x + box.w / 2, b.y + 24);

      // Cargo coins stacked in bottom of boat
      const maxDrawCoins = Math.min(b.cargoCoins, 24);
      for (let i = 0; i < maxDrawCoins; i++) {
        const col = i % 6;
        const row = Math.floor(i / 6);
        const cx = b.x + box.w / 2 - 38 + col * 15;
        const cy = b.y + box.h - wallThick - 7 - row * 9;
        ctx.fillStyle = "#f59e0b";
        ctx.strokeStyle = "#78350f";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 6.5, 3.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Metal Hull Outer Shell
      ctx.fillStyle = "#64748b";
      ctx.strokeStyle = cbState.dragging === "boat" ? "#2563eb" : "#1e293b";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(b.x + wallThick, b.y);
      ctx.lineTo(b.x + topInset + wallThick, b.y + box.h - wallThick);
      ctx.lineTo(b.x + box.w - topInset - wallThick, b.y + box.h - wallThick);
      ctx.lineTo(b.x + box.w - wallThick, b.y);
      ctx.lineTo(b.x + box.w, b.y);
      ctx.lineTo(b.x + box.w - topInset, b.y + box.h);
      ctx.lineTo(b.x + topInset, b.y + box.h);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Boat mass label above
      ctx.fillStyle = "#0f172a";
      ctx.font = "bold 12px Segoe UI, sans-serif";
      ctx.fillText(`Metal Boat: ${bm.totalMass} g`, b.x + box.w / 2, b.y - 10);
    }
    ctx.restore();

    if (cbState.showVectors) {
      const bcx = b.x + box.w / 2;
      const bcy = b.y + box.h / 2;
      const scale = 12;
      drawVectorArrow(ctx, bcx + 16, bcy, clamp(bm.fg * scale, 16, 100), "#2563eb", `Weight ${bm.totalMass}g`, "right");
      if (bm.fb > 0.05) {
        drawVectorArrow(ctx, bcx - 16, bcy, -clamp(bm.fb * scale, 16, 100), "#db2777", `Buoy ${bm.curDispGrams.toFixed(0)}g`, "left");
      }
    }
  }

  // =========================================================================
  // TAB 3: INTERACTIVE CONCEPT CHECK QUIZ
  // =========================================================================
  const QUIZ_DATA = [
    {
      q: "1. Why does a 10 g copper coin sink in water while a 500 g metal boat floats?",
      options: [
        "Because 10 g is denser than 500 g",
        "Because the coin is heavier than the water it displaces, while the hollow boat displaces enough water to match its weight",
        "Because water pushes harder on curved shapes than flat shapes",
        "Because the boat weighs less than the coin"
      ],
      correct: 1,
      explain: "Correct! Total weight doesn't decide floating. The solid coin only displaces ~1.1 g of water (10 g > 1.1 g, so it sinks), whereas the hollow boat can displace up to 1,000 g of water (500 g ≤ 1,000 g, so it floats)."
    },
    {
      q: "2. What happens if you crush that 500 g metal boat into a tight solid metal lump with no air inside?",
      options: [
        "It still floats because its mass is still 500 g",
        "It floats higher because it takes up less space",
        "It sinks because its volume shrank and it can no longer displace 500 g of water",
        "It hovers halfway down the tank"
      ],
      correct: 2,
      explain: "Spot on! Crushing removes the trapped air pocket, reducing displaced water volume from 1,000 mL down to ~64 mL (~64 g of water). Since 500 g > 64 g, the exact same metal sinks!"
    },
    {
      q: "3. According to Archimedes' Principle, what equals the upward Buoyant Force on an object?",
      options: [
        "The weight of the object itself",
        "The weight of the fluid displaced by the submerged part of the object",
        "The total weight of all water in the entire tank",
        "The mass of the object divided by gravity"
      ],
      correct: 1,
      explain: "Exactly! Buoyant Force = Weight of Displaced Fluid (ρ_fluid × V_submerged × g)."
    },
    {
      q: "4. Will a solid copper coin (density 8.96 g/cm³) float in liquid mercury (density 13.60 g/cm³)?",
      options: [
        "No, all metals sink in all liquids",
        "Yes, because the mercury it displaces weighs more than the coin",
        "Only if you drop it gently"
      ],
      correct: 1,
      explain: "Yes! Even 1 mL of mercury weighs 13.6 g, which is heavier than 1 mL of copper (8.96 g). Try selecting Liquid Mercury in Tab 1 or Tab 2 to see it!"
    }
  ];

  function buildQuiz() {
    const container = document.getElementById("quiz-container");
    container.innerHTML = "";
    QUIZ_DATA.forEach((item, idx) => {
      const qDiv = document.createElement("div");
      qDiv.className = "quiz-question";

      const title = document.createElement("div");
      title.className = "quiz-q-title";
      title.textContent = item.q;
      qDiv.appendChild(title);

      const optsDiv = document.createElement("div");
      optsDiv.className = "quiz-options";

      const feedback = document.createElement("div");
      feedback.className = "quiz-feedback hidden";

      item.options.forEach((optText, oIdx) => {
        const btn = document.createElement("button");
        btn.className = "quiz-opt-btn";
        btn.textContent = optText;
        btn.addEventListener("click", () => {
          optsDiv.querySelectorAll(".quiz-opt-btn").forEach((b, bIdx) => {
            b.classList.remove("correct", "wrong");
            if (bIdx === item.correct) b.classList.add("correct");
          });
          if (oIdx === item.correct) {
            feedback.className = "quiz-feedback ok";
            feedback.textContent = item.explain;
          } else {
            btn.classList.add("wrong");
            feedback.className = "quiz-feedback no";
            feedback.textContent = "Not quite — try thinking about the weight of the displaced water!";
          }
          feedback.classList.remove("hidden");
        });
        optsDiv.appendChild(btn);
      });

      qDiv.appendChild(optsDiv);
      qDiv.appendChild(feedback);
      container.appendChild(qDiv);
    });
  }

  // =========================================================================
  // ANIMATION LOOP
  // =========================================================================
  syncLabInputs();
  syncCbUI();
  buildQuiz();

  let lastTime = performance.now();
  function loop(now) {
    const dt = Math.min(0.035, (now - lastTime) / 1000);
    lastTime = now;

    if (activeTab === "lab") {
      stepLabPhysics(dt);
      renderLab();
    } else if (activeTab === "coin-boat") {
      stepCbPhysics(dt);
      renderCb();
    }

    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
