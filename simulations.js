/* ============================================================================
   宇宙・天体アトラス (Cosmos Atlas) — Interactive HTML5 Canvas Astronomy Engines
   1) Procedural 3D-lit Planet Sphere Renderer
   2) Real-time Solar System Orrery (Keplerian Angular Velocities)
   3) Interactive Galaxy Morphology Simulator (5 Hubble Types + Tilt Angle)
   4) True-to-Scale Planet Comparator Canvas
   5) Logarithmic Cosmic Scale Zoom Visualizer
   ============================================================================ */

(function () {
  const DATA = window.COSMOS_DATA;
  if (!DATA) return;

  function setupHiDPI(canvas) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(200, Math.round(rect.width));
    const h = Math.max(180, Math.round(rect.height));
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h };
  }

  function makeStarfield(count, seed) {
    let s = seed || 1337;
    function rand() {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    }
    const stars = [];
    for (let i = 0; i < count; i++) {
      const tint = rand();
      let color = "#f2efe9";
      if (tint > 0.78) color = "#a8d2f0";
      else if (tint < 0.16) color = "#f0c98a";
      stars.push({
        x: rand(),
        y: rand(),
        r: 0.45 + rand() * 1.35,
        a: 0.25 + rand() * 0.72,
        color
      });
    }
    return stars;
  }

  function drawStarfield(ctx, w, h, stars) {
    for (let i = 0; i < stars.length; i++) {
      const st = stars[i];
      ctx.globalAlpha = st.a;
      ctx.fillStyle = st.color;
      ctx.beginPath();
      ctx.arc(st.x * w, st.y * h, st.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  /* --------------------------------------------------------------------------
     1. Procedural Planet Renderer (used in Planet Dossier & Comparator)
     -------------------------------------------------------------------------- */
  function renderPlanetGlobe(ctx, cx, cy, r, style, phase) {
    const t = phase || 0;
    ctx.save();

    // Back ring half for Saturn / Uranus
    if (style === "saturn") {
      drawRingHalf(ctx, cx, cy, r, -0.32, 2.38, 1.32, true, "saturn");
    } else if (style === "uranus") {
      drawRingHalf(ctx, cx, cy, r, 1.38, 1.92, 1.48, true, "uranus");
    }

    // Subtle atmospheric outer glow
    if (style === "sun") {
      const corona = ctx.createRadialGradient(cx, cy, r * 0.85, cx, cy, r * 1.55);
      corona.addColorStop(0, "rgba(244, 185, 90, 0.55)");
      corona.addColorStop(0.5, "rgba(217, 119, 87, 0.2)");
      corona.addColorStop(1, "rgba(217, 119, 87, 0)");
      ctx.fillStyle = corona;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 1.55, 0, Math.PI * 2);
      ctx.fill();
    } else if (style === "earth" || style === "neptune" || style === "uranus" || style === "venus") {
      const glowColor =
        style === "earth"
          ? "rgba(94, 168, 220, 0.28)"
          : style === "neptune"
          ? "rgba(70, 119, 196, 0.3)"
          : style === "uranus"
          ? "rgba(141, 202, 212, 0.26)"
          : "rgba(223, 185, 124, 0.22)";
      const halo = ctx.createRadialGradient(cx, cy, r * 0.92, cx, cy, r * 1.24);
      halo.addColorStop(0, glowColor);
      halo.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 1.24, 0, Math.PI * 2);
      ctx.fill();
    }

    // Clip to sphere
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();

    // Base sphere fill
    const lx = cx - r * 0.36;
    const ly = cy - r * 0.34;
    const grad = ctx.createRadialGradient(lx, ly, r * 0.1, cx, cy, r * 1.22);

    if (style === "sun") {
      grad.addColorStop(0, "#fff8df");
      grad.addColorStop(0.35, "#f7c768");
      grad.addColorStop(0.75, "#e0873c");
      grad.addColorStop(1, "#a6451e");
    } else if (style === "mercury") {
      grad.addColorStop(0, "#cbc3b8");
      grad.addColorStop(0.55, "#8f877d");
      grad.addColorStop(1, "#3a3530");
    } else if (style === "venus") {
      grad.addColorStop(0, "#f5deb0");
      grad.addColorStop(0.55, "#cfa25c");
      grad.addColorStop(1, "#5c401c");
    } else if (style === "earth") {
      grad.addColorStop(0, "#6fb4e6");
      grad.addColorStop(0.55, "#2b6ca8");
      grad.addColorStop(1, "#0d2542");
    } else if (style === "mars") {
      grad.addColorStop(0, "#e58962");
      grad.addColorStop(0.55, "#b35232");
      grad.addColorStop(1, "#45190d");
    } else if (style === "jupiter") {
      grad.addColorStop(0, "#ecd2b0");
      grad.addColorStop(0.55, "#c79667");
      grad.addColorStop(1, "#4d331f");
    } else if (style === "saturn") {
      grad.addColorStop(0, "#f4e1b6");
      grad.addColorStop(0.58, "#cfa96c");
      grad.addColorStop(1, "#544123");
    } else if (style === "uranus") {
      grad.addColorStop(0, "#bce9ee");
      grad.addColorStop(0.6, "#7abac6");
      grad.addColorStop(1, "#274e59");
    } else if (style === "neptune") {
      grad.addColorStop(0, "#6ca0eb");
      grad.addColorStop(0.58, "#315fb0");
      grad.addColorStop(1, "#11224a");
    } else {
      // Pluto / Moon
      grad.addColorStop(0, "#dcd0c2");
      grad.addColorStop(0.58, "#9c8777");
      grad.addColorStop(1, "#3b2e26");
    }
    ctx.fillStyle = grad;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

    // Surface / Atmospheric features
    const shift = ((t * 18) % (r * 2.4)) - r * 1.2;

    if (style === "sun") {
      for (let i = 0; i < 18; i++) {
        const a = i * 1.7 + t * 0.25;
        const gx = cx + Math.cos(a) * r * (0.2 + (i % 5) * 0.14);
        const gy = cy + Math.sin(a * 1.2) * r * (0.18 + (i % 4) * 0.16);
        ctx.fillStyle = i % 3 === 0 ? "rgba(255,244,205,0.22)" : "rgba(186,74,28,0.18)";
        ctx.beginPath();
        ctx.arc(gx, gy, r * (0.09 + (i % 3) * 0.05), 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (style === "earth") {
      // Continents
      ctx.fillStyle = "rgba(67, 138, 92, 0.85)";
      const blobs = [
        [-0.38, -0.25, 0.34, 0.24],
        [0.24, -0.18, 0.38, 0.28],
        [0.08, 0.24, 0.26, 0.22],
        [-0.55, 0.22, 0.22, 0.18]
      ];
      blobs.forEach(([bx, by, rw, rh]) => {
        const px = cx + ((bx * r + shift * 0.5 + r * 2.4) % (r * 2.4)) - r * 1.2;
        ctx.beginPath();
        ctx.ellipse(px, cy + by * r, rw * r, rh * r, 0.3, 0, Math.PI * 2);
        ctx.fill();
      });
      // Polar ice cap
      ctx.fillStyle = "rgba(240, 246, 252, 0.72)";
      ctx.beginPath();
      ctx.ellipse(cx, cy - r * 0.92, r * 0.55, r * 0.18, 0, 0, Math.PI * 2);
      ctx.fill();
      // Cloud wisps
      ctx.fillStyle = "rgba(255, 255, 255, 0.32)";
      for (let i = 0; i < 5; i++) {
        const py = cy + (-0.55 + i * 0.28) * r;
        const px = cx + (((i * 0.52 - 0.8) * r + shift * 0.8 + r * 2.4) % (r * 2.4)) - r * 1.2;
        ctx.beginPath();
        ctx.ellipse(px, py, r * 0.45, r * 0.08, -0.08, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (style === "jupiter") {
      const bands = [
        [-0.65, 0.14, "rgba(130, 84, 52, 0.48)"],
        [-0.38, 0.16, "rgba(244, 224, 194, 0.45)"],
        [-0.12, 0.18, "rgba(166, 98, 59, 0.55)"],
        [0.14, 0.15, "rgba(246, 230, 204, 0.48)"],
        [0.36, 0.17, "rgba(153, 86, 52, 0.52)"],
        [0.62, 0.14, "rgba(110, 74, 48, 0.45)"]
      ];
      bands.forEach(([yOff, hBand, col]) => {
        ctx.fillStyle = col;
        ctx.fillRect(cx - r, cy + yOff * r, r * 2, hBand * r);
      });
      // Great Red Spot
      const spotX = cx + ((0.22 * r + shift * 0.6 + r * 2.4) % (r * 2.4)) - r * 1.2;
      ctx.fillStyle = "rgba(196, 86, 54, 0.9)";
      ctx.beginPath();
      ctx.ellipse(spotX, cy + r * 0.28, r * 0.22, r * 0.12, -0.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(248, 224, 192, 0.55)";
      ctx.lineWidth = Math.max(1, r * 0.025);
      ctx.stroke();
    } else if (style === "saturn") {
      const bands = [
        [-0.58, 0.14, "rgba(190, 154, 96, 0.34)"],
        [-0.25, 0.18, "rgba(248, 232, 192, 0.35)"],
        [0.08, 0.16, "rgba(176, 138, 84, 0.32)"],
        [0.42, 0.18, "rgba(138, 108, 66, 0.34)"]
      ];
      bands.forEach(([yOff, hBand, col]) => {
        ctx.fillStyle = col;
        ctx.fillRect(cx - r, cy + yOff * r, r * 2, hBand * r);
      });
    } else if (style === "mars") {
      // Polar ice cap
      ctx.fillStyle = "rgba(245, 240, 235, 0.65)";
      ctx.beginPath();
      ctx.ellipse(cx, cy - r * 0.9, r * 0.36, r * 0.13, 0, 0, Math.PI * 2);
      ctx.fill();
      // Dark basalt plains
      ctx.fillStyle = "rgba(92, 34, 18, 0.36)";
      ctx.beginPath();
      ctx.ellipse(cx - r * 0.15, cy + r * 0.12, r * 0.44, r * 0.22, 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(cx + r * 0.34, cy - r * 0.22, r * 0.28, r * 0.18, -0.3, 0, Math.PI * 2);
      ctx.fill();
    } else if (style === "venus") {
      ctx.strokeStyle = "rgba(255, 240, 202, 0.26)";
      ctx.lineWidth = Math.max(2, r * 0.1);
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(cx - r, cy + i * r * 0.32);
        ctx.quadraticCurveTo(cx, cy + (i * 0.32 - 0.16) * r, cx + r, cy + i * r * 0.32);
        ctx.stroke();
      }
    } else if (style === "neptune") {
      ctx.fillStyle = "rgba(170, 212, 255, 0.26)";
      ctx.beginPath();
      ctx.ellipse(cx - r * 0.1, cy - r * 0.26, r * 0.5, r * 0.06, -0.06, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(18, 36, 84, 0.55)";
      ctx.beginPath();
      ctx.ellipse(cx + r * 0.18, cy + r * 0.14, r * 0.22, r * 0.11, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (style === "mercury" || style === "pluto") {
      const craters = [
        [-0.35, -0.22, 0.16],
        [0.22, 0.18, 0.21],
        [-0.12, 0.36, 0.12],
        [0.34, -0.34, 0.11],
        [-0.44, 0.14, 0.09]
      ];
      craters.forEach(([ox, oy, cr]) => {
        ctx.fillStyle = "rgba(32, 26, 22, 0.28)";
        ctx.beginPath();
        ctx.arc(cx + ox * r, cy + oy * r, cr * r, 0, Math.PI * 2);
        ctx.fill();
      });
      if (style === "pluto") {
        // Tombaugh Regio heart-shaped bright nitrogen plain
        ctx.fillStyle = "rgba(244, 235, 224, 0.52)";
        ctx.beginPath();
        ctx.ellipse(cx + r * 0.14, cy + r * 0.06, r * 0.28, r * 0.22, -0.25, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Terminator shadow (skip for Sun)
    if (style !== "sun") {
      const shade = ctx.createRadialGradient(
        cx - r * 0.42,
        cy - r * 0.38,
        r * 0.22,
        cx + r * 0.15,
        cy + r * 0.15,
        r * 1.15
      );
      shade.addColorStop(0, "rgba(0,0,0,0)");
      shade.addColorStop(0.62, "rgba(0,0,0,0.08)");
      shade.addColorStop(1, "rgba(4,7,14,0.72)");
      ctx.fillStyle = shade;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    }

    ctx.restore();

    // Front ring half for Saturn / Uranus
    if (style === "saturn") {
      drawRingHalf(ctx, cx, cy, r, -0.32, 2.38, 1.32, false, "saturn");
    } else if (style === "uranus") {
      drawRingHalf(ctx, cx, cy, r, 1.38, 1.92, 1.48, false, "uranus");
    }

    ctx.restore();
  }

  function drawRingHalf(ctx, cx, cy, r, tilt, outerMult, innerMult, isBack, style) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(tilt);

    const startA = isBack ? Math.PI : 0;
    const endA = isBack ? Math.PI * 2 : Math.PI;
    const ryFactor = style === "saturn" ? 0.31 : 0.24;

    if (style === "saturn") {
      const rings = [
        [2.32, 0.18, "rgba(218, 194, 152, 0.42)"],
        [2.05, 0.22, "rgba(242, 224, 184, 0.72)"],
        [1.76, 0.12, "rgba(40, 32, 24, 0.55)"], // Cassini Division gap
        [1.56, 0.26, "rgba(232, 206, 158, 0.76)"],
        [1.32, 0.12, "rgba(186, 160, 122, 0.28)"]
      ];
      rings.forEach(([mult, widthFrac, strokeCol]) => {
        ctx.beginPath();
        ctx.ellipse(0, 0, r * mult, r * mult * ryFactor, 0, startA, endA);
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = Math.max(1.5, r * widthFrac * 0.45);
        ctx.stroke();
      });
    } else {
      ctx.beginPath();
      ctx.ellipse(0, 0, r * outerMult, r * outerMult * ryFactor, 0, startA, endA);
      ctx.strokeStyle = "rgba(170, 220, 232, 0.35)";
      ctx.lineWidth = Math.max(1.2, r * 0.06);
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(0, 0, r * innerMult, r * innerMult * ryFactor, 0, startA, endA);
      ctx.strokeStyle = "rgba(140, 198, 214, 0.22)";
      ctx.lineWidth = Math.max(1, r * 0.04);
      ctx.stroke();
    }
    ctx.restore();
  }

  /* --------------------------------------------------------------------------
     2. Interactive Solar System Orrery
     -------------------------------------------------------------------------- */
  function initSolarOrrery(onSelectPlanet) {
    const canvas = document.getElementById("orrery-canvas");
    if (!canvas) return;

    const pauseBtn = document.getElementById("orrery-pause-btn");
    const speedSlider = document.getElementById("orrery-speed-slider");
    const speedLabel = document.getElementById("orrery-speed-val");
    const viewButtons = document.querySelectorAll("[data-orrery-view]");
    const hudDateEl = document.getElementById("orrery-hud-days");
    const hudSelectedEl = document.getElementById("orrery-hud-selected");

    const planets = DATA.bodies.filter((b) => b.inOrrery);
    const stars = makeStarfield(130, 4219);
    const angles = planets.map((_, idx) => idx * 1.15 + 0.4);

    let running = true;
    let daysPerSec = 48;
    let elapsedDays = 0;
    let viewMode = "all"; // all | inner | outer
    let selectedId = "earth";
    let hoverId = null;
    let lastPositions = [];
    let lastTime = performance.now();

    function getOrbitRadius(planet, idx, maxR) {
      if (viewMode === "inner") {
        if (planet.distanceAu > 2) return null;
        return 38 + (planet.distanceAu / 1.65) * (maxR - 58);
      }
      if (viewMode === "outer") {
        if (planet.distanceAu < 1.2) {
          return 24 + planet.distanceAu * 18;
        }
        const frac = (Math.log(planet.distanceAu) - Math.log(1.2)) / (Math.log(32) - Math.log(1.2));
        return 52 + frac * (maxR - 72);
      }
      // Balanced logarithmic spacing for all 8 planets
      return 34 + ((idx + 0.65) / planets.length) * (maxR - 50);
    }

    function getDotRadius(planet) {
      if (planet.id === "jupiter") return 11;
      if (planet.id === "saturn") return 9.5;
      if (planet.id === "uranus" || planet.id === "neptune") return 7.5;
      if (planet.id === "earth" || planet.id === "venus") return 6;
      if (planet.id === "mars") return 5;
      return 4.2;
    }

    function drawFrame(now) {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      if (running) {
        const dDays = dt * daysPerSec;
        elapsedDays += dDays;
        for (let i = 0; i < planets.length; i++) {
          angles[i] += (Math.PI * 2 * dDays) / planets[i].orbitalPeriodDays;
        }
      }

      const { ctx, w, h } = setupHiDPI(canvas);
      ctx.fillStyle = "#06090f";
      ctx.fillRect(0, 0, w, h);

      drawStarfield(ctx, w, h, stars);

      const cx = w * 0.5;
      const cy = h * 0.5;
      const maxR = Math.min(w * 0.45, h * 0.45);
      const tiltY = 0.72;

      // Subtle asteroid belt indicator in "all" view
      if (viewMode === "all") {
        const beltR = 34 + (4.15 / planets.length) * (maxR - 50);
        ctx.save();
        ctx.setLineDash([2, 6]);
        ctx.strokeStyle = "rgba(216, 166, 87, 0.14)";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(cx, cy, beltR, beltR * tiltY, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Draw orbits
      lastPositions = [];
      for (let i = 0; i < planets.length; i++) {
        const p = planets[i];
        const r = getOrbitRadius(p, i, maxR);
        if (r === null) continue;

        const isSel = p.id === selectedId || p.id === hoverId;
        ctx.beginPath();
        ctx.ellipse(cx, cy, r, r * tiltY, 0, 0, Math.PI * 2);
        ctx.strokeStyle = isSel ? "rgba(216, 166, 87, 0.55)" : "rgba(226, 232, 240, 0.13)";
        ctx.lineWidth = isSel ? 1.5 : 1;
        ctx.stroke();

        const px = cx + Math.cos(angles[i]) * r;
        const py = cy + Math.sin(angles[i]) * r * tiltY;
        lastPositions.push({ planet: p, x: px, y: py, pr: getDotRadius(p) });
      }

      // Draw Sun
      const sunGlow = ctx.createRadialGradient(cx, cy, 4, cx, cy, 38);
      sunGlow.addColorStop(0, "#fff8e0");
      sunGlow.addColorStop(0.32, "rgba(244, 185, 90, 0.85)");
      sunGlow.addColorStop(0.7, "rgba(217, 119, 87, 0.2)");
      sunGlow.addColorStop(1, "rgba(217, 119, 87, 0)");
      ctx.fillStyle = sunGlow;
      ctx.beginPath();
      ctx.arc(cx, cy, 38, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#ffe5a3";
      ctx.beginPath();
      ctx.arc(cx, cy, 12.5, 0, Math.PI * 2);
      ctx.fill();

      // Draw planets sorted by Y for natural front/back layering
      lastPositions
        .slice()
        .sort((a, b) => a.y - b.y)
        .forEach(({ planet, x, y, pr }) => {
          const isSel = planet.id === selectedId;
          const isHov = planet.id === hoverId;

          if (isSel || isHov) {
            ctx.strokeStyle = isSel ? "#ebc37c" : "rgba(94, 168, 220, 0.85)";
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.arc(x, y, pr + 6, 0, Math.PI * 2);
            ctx.stroke();
          }

          // Saturn ring hint
          if (planet.id === "saturn") {
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(-0.3);
            ctx.strokeStyle = "rgba(232, 206, 158, 0.8)";
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.ellipse(0, 0, pr * 2.0, pr * 0.65, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }

          const pg = ctx.createRadialGradient(x - pr * 0.35, y - pr * 0.35, pr * 0.1, x, y, pr);
          pg.addColorStop(0, "#ffffff");
          pg.addColorStop(0.28, planet.color);
          pg.addColorStop(1, planet.accent);
          ctx.fillStyle = pg;
          ctx.beginPath();
          ctx.arc(x, y, pr, 0, Math.PI * 2);
          ctx.fill();

          // Planet label
          ctx.font = isSel ? "600 11.5px 'Noto Sans JP', sans-serif" : "500 10.5px 'Noto Sans JP', sans-serif";
          ctx.fillStyle = isSel ? "#ebc37c" : "rgba(226, 232, 240, 0.82)";
          ctx.textAlign = "center";
          ctx.fillText(planet.nameJa, x, y - pr - 8);
        });

      if (hudDateEl) {
        const yrs = (elapsedDays / 365.25).toFixed(2);
        hudDateEl.textContent = `${Math.floor(elapsedDays).toLocaleString("ja-JP")} 日（${yrs} 地球年）`;
      }

      window.requestAnimationFrame(drawFrame);
    }

    function findHit(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      let best = null;
      let bestDist = 26;
      for (let i = 0; i < lastPositions.length; i++) {
        const item = lastPositions[i];
        const d = Math.hypot(item.x - x, item.y - y);
        if (d < bestDist) {
          bestDist = d;
          best = item.planet;
        }
      }
      return best;
    }

    canvas.addEventListener("mousemove", (e) => {
      const hit = findHit(e.clientX, e.clientY);
      hoverId = hit ? hit.id : null;
      canvas.style.cursor = hit ? "pointer" : "default";
    });

    canvas.addEventListener("mouseleave", () => {
      hoverId = null;
    });

    canvas.addEventListener("click", (e) => {
      const hit = findHit(e.clientX, e.clientY);
      if (hit) {
        selectedId = hit.id;
        if (hudSelectedEl) hudSelectedEl.textContent = `${hit.nameJa}（${hit.distanceText}）`;
        if (typeof onSelectPlanet === "function") onSelectPlanet(hit.id);
      }
    });

    if (pauseBtn) {
      pauseBtn.addEventListener("click", () => {
        running = !running;
        pauseBtn.textContent = running ? "一時停止" : "再生する";
        pauseBtn.classList.toggle("is-active", !running);
      });
    }

    if (speedSlider) {
      speedSlider.addEventListener("input", () => {
        daysPerSec = Number(speedSlider.value) || 48;
        if (speedLabel) speedLabel.textContent = `${daysPerSec}日/秒`;
      });
    }

    viewButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        viewMode = btn.getAttribute("data-orrery-view") || "all";
        viewButtons.forEach((b) => b.classList.toggle("is-active", b === btn));
      });
    });

    window.requestAnimationFrame(drawFrame);

    return {
      highlightPlanet(id) {
        const found = planets.find((p) => p.id === id);
        if (found) {
          selectedId = id;
          if (hudSelectedEl) hudSelectedEl.textContent = `${found.nameJa}（${found.distanceText}）`;
        }
      }
    };
  }

  /* --------------------------------------------------------------------------
     3. Interactive Galaxy Morphology Simulator
     -------------------------------------------------------------------------- */
  function initGalaxySimulator() {
    const canvas = document.getElementById("galaxy-canvas");
    if (!canvas) return null;

    const tiltSlider = document.getElementById("galaxy-tilt-slider");
    const tiltVal = document.getElementById("galaxy-tilt-val");
    const speedSlider = document.getElementById("galaxy-speed-slider");

    let currentType = "barred";
    let tiltDeg = 46;
    let rotSpeed = 1.0;
    let simAngle = 0;
    let particles = [];
    const bgStars = makeStarfield(110, 9081);

    function buildParticles(type) {
      let s = 20261205;
      function rand() {
        s = (s * 48271) % 2147483647;
        return (s - 1) / 2147483646;
      }
      function gauss() {
        return (rand() + rand() + rand() - 1.5) * 0.9;
      }

      const arr = [];
      const count = 1350;
      for (let i = 0; i < count; i++) {
        let x = 0;
        let y = 0;
        let z = 0;
        let size = 0.8 + rand() * 1.4;
        let color = "#f2e5c6";
        let alpha = 0.4 + rand() * 0.55;

        if (type === "spiral" || type === "barred") {
          const isBulge = i < count * 0.24;
          if (isBulge) {
            const br = Math.pow(rand(), 1.8) * (type === "barred" ? 0.34 : 0.25);
            const ba = rand() * Math.PI * 2;
            if (type === "barred") {
              x = Math.cos(ba) * br * 1.45;
              y = Math.sin(ba) * br * 0.42;
            } else {
              x = Math.cos(ba) * br;
              y = Math.sin(ba) * br;
            }
            z = gauss() * 0.1;
            color = rand() > 0.3 ? "#f5d79c" : "#e3a45b";
          } else {
            const arm = i % 2;
            const r = (type === "barred" ? 0.28 : 0.1) + Math.pow(rand(), 0.78) * 0.72;
            const twist = r * 3.85;
            const baseA = arm * Math.PI + (type === "barred" ? 0.15 : 0);
            const spread = gauss() * (0.28 + r * 0.2);
            const a = baseA + twist + spread;
            x = Math.cos(a) * r;
            y = Math.sin(a) * r;
            z = gauss() * 0.035;

            const cRand = rand();
            if (cRand > 0.78 && Math.abs(spread) < 0.22) {
              color = "#74bde8"; // young O/B stars
              size = 1.1 + rand() * 1.5;
            } else if (cRand < 0.09 && Math.abs(spread) < 0.18) {
              color = "#df7b5b"; // H II star-forming knots
              size = 1.5 + rand() * 1.4;
            } else {
              color = "#e8e1d1";
            }
          }
        } else if (type === "elliptical") {
          const r = Math.pow(rand(), 1.6) * 0.92;
          const theta = rand() * Math.PI * 2;
          const phi = Math.acos(2 * rand() - 1);
          x = r * Math.sin(phi) * Math.cos(theta) * 1.18;
          y = r * Math.sin(phi) * Math.sin(theta) * 0.8;
          z = r * Math.cos(phi) * 0.72;
          color = rand() > 0.25 ? "#f0cfa0" : "#d99d59";
          alpha = 0.25 + (1 - r) * 0.65;
        } else if (type === "lenticular") {
          const isBulge = i < count * 0.4;
          const r = isBulge ? Math.pow(rand(), 1.8) * 0.36 : 0.18 + Math.pow(rand(), 0.9) * 0.78;
          const a = rand() * Math.PI * 2;
          x = Math.cos(a) * r;
          y = Math.sin(a) * r;
          z = gauss() * (isBulge ? 0.16 : 0.03);
          color = isBulge ? "#f7daa4" : "#d6c5a3";
        } else {
          // Irregular galaxy (clumpy starburst regions)
          const centers = [
            [-0.28, -0.14],
            [0.24, 0.12],
            [0.02, -0.26],
            [-0.12, 0.28],
            [0.36, -0.18]
          ];
          const c = centers[i % centers.length];
          x = c[0] + gauss() * 0.32;
          y = c[1] + gauss() * 0.28;
          z = gauss() * 0.16;
          const cr = rand();
          color = cr > 0.52 ? "#73bbe6" : cr < 0.22 ? "#e07b5c" : "#f2e6ce";
        }

        const radius2D = Math.hypot(x, y);
        arr.push({ x, y, z, r: radius2D, size, color, alpha });
      }
      return arr;
    }

    particles = buildParticles(currentType);
    let lastT = performance.now();

    function draw(now) {
      const dt = Math.min(0.05, (now - lastT) / 1000);
      lastT = now;
      simAngle += dt * 0.32 * rotSpeed;

      const { ctx, w, h } = setupHiDPI(canvas);
      ctx.fillStyle = "#06090f";
      ctx.fillRect(0, 0, w, h);
      drawStarfield(ctx, w, h, bgStars);

      const cx = w * 0.5;
      const cy = h * 0.5;
      const scale = Math.min(w, h) * 0.43;
      const tiltRad = (tiltDeg * Math.PI) / 180;
      const cosT = Math.cos(tiltRad);
      const sinT = Math.sin(tiltRad);

      // Core glow
      const coreR = currentType === "elliptical" ? scale * 0.72 : currentType === "irregular" ? scale * 0.35 : scale * 0.36;
      const coreGlow = ctx.createRadialGradient(cx, cy, 2, cx, cy, coreR);
      coreGlow.addColorStop(0, "rgba(255, 240, 204, 0.72)");
      coreGlow.addColorStop(0.4, "rgba(216, 166, 87, 0.22)");
      coreGlow.addColorStop(1, "rgba(216, 166, 87, 0)");
      ctx.fillStyle = coreGlow;
      ctx.beginPath();
      ctx.arc(cx, cy, coreR, 0, Math.PI * 2);
      ctx.fill();

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        // Slight differential rotation feel
        const omega = currentType === "elliptical" ? 0.35 : 0.75 + 0.45 / (0.35 + p.r);
        const a = simAngle * omega;
        const cosA = Math.cos(a);
        const sinA = Math.sin(a);

        const rx = p.x * cosA - p.y * sinA;
        const ry = p.x * sinA + p.y * cosA;
        const rz = p.z;

        const px = cx + rx * scale;
        const py = cy + (ry * cosT - rz * sinT) * scale;

        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(px, py, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      window.requestAnimationFrame(draw);
    }

    if (tiltSlider) {
      tiltSlider.addEventListener("input", () => {
        tiltDeg = Number(tiltSlider.value);
        if (tiltVal) tiltVal.textContent = `${tiltDeg}°`;
      });
    }
    if (speedSlider) {
      speedSlider.addEventListener("input", () => {
        rotSpeed = Number(speedSlider.value) / 10;
      });
    }

    window.requestAnimationFrame(draw);

    return {
      setType(type) {
        currentType = type;
        particles = buildParticles(type);
      }
    };
  }

  /* --------------------------------------------------------------------------
     4. Side-by-Side Planet Scale Comparator Canvas
     -------------------------------------------------------------------------- */
  function renderCompareCanvas(canvas, bodyA, bodyB) {
    if (!canvas || !bodyA || !bodyB) return;
    const { ctx, w, h } = setupHiDPI(canvas);
    ctx.fillStyle = "#06090f";
    ctx.fillRect(0, 0, w, h);
    drawStarfield(ctx, w, h, makeStarfield(70, 7711));

    const maxD = Math.max(bodyA.diameterKm, bodyB.diameterKm);
    const maxR = Math.min(h * 0.35, w * 0.18, 92);

    let rA = (bodyA.diameterKm / maxD) * maxR;
    let rB = (bodyB.diameterKm / maxD) * maxR;

    let note = "直径比：厳密スケール表示";
    if (Math.min(rA, rB) < 7) {
      // Keep tiny body visible while flagging exaggerated minimum size
      rA = Math.max(8, rA);
      rB = Math.max(8, rB);
      note = `直径比が ${(maxD / Math.min(bodyA.diameterKm, bodyB.diameterKm)).toFixed(1)}倍 と大きいため、小さい天体を見やすい最小半径で表示`;
    }

    const leftX = w * 0.28;
    const rightX = w * 0.72;
    const cy = h * 0.47;

    renderPlanetGlobe(ctx, leftX, cy, rA, bodyA.renderStyle, 0.8);
    renderPlanetGlobe(ctx, rightX, cy, rB, bodyB.renderStyle, 1.4);

    // Labels
    ctx.fillStyle = "#f2efe9";
    ctx.font = "600 13px 'Noto Sans JP', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(
      `${bodyA.nameJa}（直径 ${bodyA.diameterKm.toLocaleString("ja-JP")} km）`,
      leftX,
      h - 28
    );
    ctx.fillText(
      `${bodyB.nameJa}（直径 ${bodyB.diameterKm.toLocaleString("ja-JP")} km）`,
      rightX,
      h - 28
    );

    ctx.fillStyle = "#8b99ae";
    ctx.font = "500 11px 'JetBrains Mono', monospace";
    ctx.fillText(note, w * 0.5, 22);
  }

  /* --------------------------------------------------------------------------
     5. Logarithmic Cosmic Scale Zoom Canvas
     -------------------------------------------------------------------------- */
  function initScaleZoomCanvas() {
    const canvas = document.getElementById("scale-canvas");
    if (!canvas) return null;

    const stars = makeStarfield(120, 31415);
    let targetIndex = 0;
    let smoothIndex = 0;

    function draw() {
      smoothIndex += (targetIndex - smoothIndex) * 0.12;
      const { ctx, w, h } = setupHiDPI(canvas);
      ctx.fillStyle = "#06090f";
      ctx.fillRect(0, 0, w, h);
      drawStarfield(ctx, w, h, stars);

      const cx = w * 0.5;
      const cy = h * 0.5;
      const maxR = Math.min(w, h) * 0.4;
      const idx = Math.round(smoothIndex);
      const item = DATA.cosmicScales[idx] || DATA.cosmicScales[0];

      // Concentric scale reticle rings (logarithmic feel)
      const frac = smoothIndex - Math.floor(smoothIndex);
      for (let ring = -1; ring <= 3; ring++) {
        const rr = maxR * Math.pow(0.45, ring - frac * 0.45);
        if (rr < 10 || rr > maxR * 1.9) continue;
        ctx.beginPath();
        ctx.arc(cx, cy, rr, 0, Math.PI * 2);
        ctx.strokeStyle =
          ring === 0
            ? "rgba(216, 166, 87, 0.45)"
            : "rgba(94, 168, 220, 0.14)";
        ctx.lineWidth = ring === 0 ? 1.5 : 1;
        ctx.stroke();
      }

      // Visual signature per scale tier
      if (idx === 0) {
        renderPlanetGlobe(ctx, cx, cy, maxR * 0.56, "earth", performance.now() * 0.0005);
      } else if (idx === 1) {
        ctx.strokeStyle = "rgba(242, 239, 233, 0.28)";
        ctx.beginPath();
        ctx.arc(cx, cy, maxR * 0.72, 0, Math.PI * 2);
        ctx.stroke();
        renderPlanetGlobe(ctx, cx, cy, 18, "earth", 0.5);
        const a = performance.now() * 0.0007;
        renderPlanetGlobe(
          ctx,
          cx + Math.cos(a) * maxR * 0.72,
          cy + Math.sin(a) * maxR * 0.72,
          7,
          "mercury",
          0
        );
      } else if (idx === 2 || idx === 3) {
        const count = idx === 2 ? 4 : 8;
        ctx.fillStyle = "#f4c267";
        ctx.beginPath();
        ctx.arc(cx, cy, 8, 0, Math.PI * 2);
        ctx.fill();
        for (let i = 1; i <= count; i++) {
          const r = (i / count) * maxR * 0.9;
          ctx.strokeStyle = "rgba(216, 166, 87, 0.26)";
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.stroke();
          const a = performance.now() * (0.001 / Math.sqrt(i)) + i * 1.4;
          ctx.fillStyle = i === 3 ? "#5ea8dc" : i === 4 ? "#d97757" : "#e2c891";
          ctx.beginPath();
          ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, i > 4 ? 5 : 3.4, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (idx === 4 || idx === 5) {
        // Interstellar cloud & stars
        const g1 = ctx.createRadialGradient(cx - 25, cy - 10, 8, cx, cy, maxR * 0.9);
        g1.addColorStop(0, idx === 5 ? "rgba(217, 119, 87, 0.42)" : "rgba(235, 195, 124, 0.3)");
        g1.addColorStop(0.55, "rgba(94, 168, 220, 0.2)");
        g1.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g1;
        ctx.beginPath();
        ctx.arc(cx, cy, maxR * 0.95, 0, Math.PI * 2);
        ctx.fill();
        for (let i = 0; i < 16; i++) {
          const ang = i * 2.1;
          const dist = (0.15 + (i % 5) * 0.16) * maxR;
          ctx.fillStyle = i % 3 === 0 ? "#8dcdf5" : "#fff2d4";
          ctx.beginPath();
          ctx.arc(cx + Math.cos(ang) * dist, cy + Math.sin(ang) * dist, i === 0 ? 4.5 : 2.1, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (idx === 6) {
        // Milky Way spiral schematic
        const t = performance.now() * 0.00025;
        for (let i = 0; i < 420; i++) {
          const arm = i % 2;
          const rr = Math.pow((i / 420), 0.72) * maxR * 0.92;
          const ang = arm * Math.PI + (rr / maxR) * 3.9 + t + Math.sin(i * 12.3) * 0.25;
          ctx.fillStyle = i % 4 === 0 ? "rgba(94,168,220,0.75)" : "rgba(242,216,162,0.72)";
          ctx.beginPath();
          ctx.arc(cx + Math.cos(ang) * rr, cy + Math.sin(ang) * rr * 0.68, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
        // Mark Sun position
        ctx.strokeStyle = "#d97757";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(cx + maxR * 0.42, cy + maxR * 0.1, 6, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        // Local Group / Laniakea / Cosmic Web filaments
        const nodes = [];
        for (let i = 0; i < 24; i++) {
          const ang = i * 2.39996;
          const rad = Math.sqrt(i / 24) * maxR * 0.95;
          nodes.push({
            x: cx + Math.cos(ang + idx * 0.4) * rad,
            y: cy + Math.sin(ang + idx * 0.4) * rad * 0.84
          });
        }
        ctx.strokeStyle =
          idx === 9 ? "rgba(94, 168, 220, 0.34)" : "rgba(216, 166, 87, 0.28)";
        ctx.lineWidth = 1.1;
        for (let i = 0; i < nodes.length; i++) {
          for (let j = i + 1; j < nodes.length; j++) {
            const d = Math.hypot(nodes[i].x - nodes[j].x, nodes[i].y - nodes[j].y);
            if (d < maxR * 0.56) {
              ctx.beginPath();
              ctx.moveTo(nodes[i].x, nodes[i].y);
              ctx.lineTo(nodes[j].x, nodes[j].y);
              ctx.stroke();
            }
          }
        }
        nodes.forEach((n, i) => {
          ctx.fillStyle = i % 3 === 0 ? "#ebc37c" : "#87c4eb";
          ctx.beginPath();
          ctx.arc(n.x, n.y, i < 3 ? 4.2 : 2.4, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      // Scale bar readout
      ctx.fillStyle = "rgba(8, 12, 18, 0.78)";
      ctx.fillRect(14, h - 42, Math.min(w - 28, 320), 28);
      ctx.fillStyle = "#ebc37c";
      ctx.font = "600 11.5px 'JetBrains Mono', monospace";
      ctx.textAlign = "left";
      ctx.fillText(`10^${item.powerMeters.toFixed(1)} m  |  ${item.scaleText}`, 24, h - 24);

      window.requestAnimationFrame(draw);
    }

    window.requestAnimationFrame(draw);

    return {
      setScaleIndex(index) {
        targetIndex = Math.max(0, Math.min(DATA.cosmicScales.length - 1, index));
      }
    };
  }

  window.COSMOS_SIMS = {
    renderPlanetGlobe,
    setupHiDPI,
    makeStarfield,
    drawStarfield,
    initSolarOrrery,
    initGalaxySimulator,
    renderCompareCanvas,
    initScaleZoomCanvas
  };
})();
