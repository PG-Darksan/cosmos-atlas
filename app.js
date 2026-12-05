/* ============================================================================
   宇宙・天体アトラス (Cosmos Atlas) — Main Interactive Controller
   ============================================================================ */

(function () {
  const DATA = window.COSMOS_DATA;
  const SIMS = window.COSMOS_SIMS;
  if (!DATA || !SIMS) return;

  function escHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatLightTime(sec) {
    if (!sec || sec <= 0) return "0 秒（地球上）";
    if (sec < 60) return `片道 約 ${sec.toFixed(2)} 秒`;
    if (sec < 3600) {
      const m = Math.floor(sec / 60);
      const s = Math.round(sec % 60);
      return `片道 約 ${m}分${s}秒`;
    }
    const h = Math.floor(sec / 3600);
    const m = Math.round((sec % 3600) / 60);
    return `片道 約 ${h}時間${m}分`;
  }

  /* --------------------------------------------------------------------------
     Theme Toggle (Deep Observatory Dark default / Archival Ivory Light)
     -------------------------------------------------------------------------- */
  function initTheme() {
    const btn = document.getElementById("theme-toggle-btn");
    const sunIcon = document.getElementById("theme-icon-sun");
    const moonIcon = document.getElementById("theme-icon-moon");
    const STORAGE_KEY = "cosmos_atlas_theme_v1";

    function apply(theme) {
      document.documentElement.setAttribute("data-theme", theme);
      if (sunIcon && moonIcon) {
        sunIcon.style.display = theme === "dark" ? "block" : "none";
        moonIcon.style.display = theme === "light" ? "block" : "none";
      }
      try {
        window.localStorage.setItem(STORAGE_KEY, theme);
      } catch (_) {}
    }

    let saved = "dark";
    try {
      const s = window.localStorage.getItem(STORAGE_KEY);
      if (s === "light" || s === "dark") saved = s;
    } catch (_) {}
    apply(saved);

    if (btn) {
      btn.addEventListener("click", () => {
        const cur = document.documentElement.getAttribute("data-theme") || "dark";
        apply(cur === "dark" ? "light" : "dark");
      });
    }
  }

  /* --------------------------------------------------------------------------
     Navigation, Scroll Progress, Mobile Menu, Back-to-Top
     -------------------------------------------------------------------------- */
  function initNavigation() {
    const progressEl = document.getElementById("scroll-progress");
    const backTopBtn = document.getElementById("back-to-top-btn");
    const menuBtn = document.getElementById("mobile-menu-btn");
    const drawer = document.getElementById("mobile-nav-drawer");
    const navLinks = Array.from(document.querySelectorAll(".main-nav .nav-link"));
    const sections = navLinks
      .map((a) => {
        const href = a.getAttribute("href");
        return href && href.startsWith("#") ? document.querySelector(href) : null;
      })
      .filter(Boolean);

    function onScroll() {
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const docH = document.documentElement.scrollHeight - window.innerHeight;
      if (progressEl && docH > 0) {
        progressEl.style.width = `${Math.min(100, (scrollTop / docH) * 100)}%`;
      }
      if (backTopBtn) {
        backTopBtn.classList.toggle("is-visible", scrollTop > 520);
      }
      let currentId = "";
      for (let i = 0; i < sections.length; i++) {
        if (sections[i].offsetTop - 130 <= scrollTop) {
          currentId = sections[i].id;
        }
      }
      navLinks.forEach((a) => {
        a.classList.toggle("is-active", a.getAttribute("href") === `#${currentId}`);
      });
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    if (backTopBtn) {
      backTopBtn.addEventListener("click", () => {
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    }

    if (menuBtn && drawer) {
      menuBtn.addEventListener("click", () => {
        const open = drawer.classList.toggle("is-open");
        menuBtn.setAttribute("aria-expanded", String(open));
      });
      drawer.addEventListener("click", (e) => {
        if (e.target.closest("a")) {
          drawer.classList.remove("is-open");
          menuBtn.setAttribute("aria-expanded", "false");
        }
      });
    }
  }

  /* --------------------------------------------------------------------------
     Chapter 1: Solar System Orrery + Interactive Planet Dossier
     -------------------------------------------------------------------------- */
  let selectPlanetGlobal = null;

  function initPlanetsSection() {
    const strip = document.getElementById("planet-strip");
    const dossierEl = document.getElementById("planet-dossier");
    if (!strip || !dossierEl) return;

    const dossierBodies = DATA.bodies.filter((b) => b.id !== "moon");
    let activeBody = dossierBodies.find((b) => b.id === "earth") || dossierBodies[0];
    let animPhase = 0;
    let planetCanvas = null;
    const miniStars = SIMS.makeStarfield(55, 5150);

    const orrery = SIMS.initSolarOrrery((planetId) => {
      selectBody(planetId, false);
    });

    function buildTabs() {
      strip.innerHTML = dossierBodies
        .map(
          (b) => `
          <button
            type="button"
            class="planet-tab ${b.id === activeBody.id ? "is-active" : ""}"
            data-planet-id="${escHtml(b.id)}"
            role="tab"
            aria-selected="${b.id === activeBody.id ? "true" : "false"}"
          >
            <span class="planet-swatch" style="background:radial-gradient(circle at 35% 30%, #fff, ${b.color} 45%, ${b.accent});"></span>
            <span>${escHtml(b.nameJa)}</span>
          </button>
        `
        )
        .join("");
    }

    function renderDossier(body) {
      dossierEl.innerHTML = `
        <div class="planet-visual-col">
          <canvas id="planet-render-canvas" class="planet-render-canvas" aria-label="${escHtml(body.nameJa)}のビジュアルモデル"></canvas>
          <div class="planet-visual-meta mono">
            <span>地球比 ${body.earthDiameterRatio >= 10 ? body.earthDiameterRatio.toFixed(1) : body.earthDiameterRatio.toFixed(2)}×</span>
            <span>赤道傾斜 ${body.axialTiltDeg}°</span>
          </div>
        </div>
        <div>
          <div class="planet-head-row">
            <div>
              <h3 class="planet-name-jp">
                ${escHtml(body.nameJa)}
                <span class="planet-name-en">${escHtml(body.nameEn)}</span>
              </h3>
            </div>
            <span class="planet-class-tag">${escHtml(body.category)}</span>
          </div>
          <p class="planet-summary">${escHtml(body.summary)}</p>

          <div class="telemetry-grid">
            <div class="telemetry-item">
              <span class="telemetry-label">太陽からの距離</span>
              <span class="telemetry-val">${escHtml(body.distanceText)}</span>
            </div>
            <div class="telemetry-item">
              <span class="telemetry-label">赤道直径</span>
              <span class="telemetry-val">${body.diameterKm.toLocaleString("ja-JP")} km</span>
            </div>
            <div class="telemetry-item">
              <span class="telemetry-label">公転周期</span>
              <span class="telemetry-val">${escHtml(body.orbitalPeriodText)}</span>
            </div>
            <div class="telemetry-item">
              <span class="telemetry-label">自転周期</span>
              <span class="telemetry-val">${escHtml(body.rotationText)}</span>
            </div>
            <div class="telemetry-item">
              <span class="telemetry-label">表面・雲頂温度</span>
              <span class="telemetry-val">${escHtml(body.tempText)}</span>
            </div>
            <div class="telemetry-item">
              <span class="telemetry-label">表面重力</span>
              <span class="telemetry-val">${body.gravityMs2.toFixed(2)} m/s²</span>
            </div>
            <div class="telemetry-item">
              <span class="telemetry-label">衛星数</span>
              <span class="telemetry-val">${escHtml(body.moonsText)}</span>
            </div>
            <div class="telemetry-item">
              <span class="telemetry-label">地球からの光到達</span>
              <span class="telemetry-val">${escHtml(formatLightTime(body.lightTimeFromEarthSec))}</span>
            </div>
          </div>

          <div class="planet-details-cols">
            <div class="detail-block">
              <h4>大気・組成と環境</h4>
              <p>${escHtml(body.atmosphere)}</p>
            </div>
            <div class="detail-block">
              <h4>見どころ・探査トピック</h4>
              <p>${escHtml(body.highlights)}</p>
            </div>
          </div>

          <div class="detail-block" style="margin-top:16px;">
            <h4>内部構造レイヤー（中心 → 外側）</h4>
            <div class="layer-list">
              ${body.layers.map((l) => `<span class="layer-chip">${escHtml(l)}</span>`).join("")}
            </div>
          </div>
        </div>
      `;

      planetCanvas = document.getElementById("planet-render-canvas");
    }

    function animatePlanetCanvas() {
      animPhase += 0.014;
      if (planetCanvas && activeBody) {
        const { ctx, w, h } = SIMS.setupHiDPI(planetCanvas);
        ctx.fillStyle = "#070b12";
        ctx.fillRect(0, 0, w, h);
        SIMS.drawStarfield(ctx, w, h, miniStars);
        const radius = activeBody.renderStyle === "saturn" ? 50 : 76;
        SIMS.renderPlanetGlobe(ctx, w * 0.5, h * 0.5, radius, activeBody.renderStyle, animPhase);
      }
      window.requestAnimationFrame(animatePlanetCanvas);
    }

    function selectBody(id, syncOrrery = true) {
      const found = dossierBodies.find((b) => b.id === id);
      if (!found) return;
      activeBody = found;
      buildTabs();
      renderDossier(found);
      if (syncOrrery && orrery) orrery.highlightPlanet(found.id);
    }

    selectPlanetGlobal = selectBody;

    strip.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-planet-id]");
      if (!btn) return;
      selectBody(btn.getAttribute("data-planet-id"), true);
    });

    buildTabs();
    renderDossier(activeBody);
    window.requestAnimationFrame(animatePlanetCanvas);
  }

  /* --------------------------------------------------------------------------
     Chapter 2: Nebulae Types & Filterable 12-Item Catalog
     -------------------------------------------------------------------------- */
  function initNebulaeSection() {
    const typesGrid = document.getElementById("nebula-types-grid");
    const catalogGrid = document.getElementById("nebula-catalog-grid");
    const filterButtons = document.querySelectorAll("[data-nebula-filter]");
    if (!typesGrid || !catalogGrid) return;

    typesGrid.innerHTML = DATA.nebulaTypes
      .map(
        (t) => `
        <article class="nebula-type-card">
          <div class="nebula-plate-wrap">
            <img src="${escHtml(t.image)}" alt="${escHtml(t.imageAlt)}" loading="lazy" decoding="async" />
            <span class="nebula-plate-badge">${escHtml(t.badge)}</span>
          </div>
          <div class="nebula-type-body">
            <h3>${escHtml(t.title)}</h3>
            <p>${escHtml(t.summary)}</p>
            <p style="font-size:0.86rem;color:var(--text-muted);margin-bottom:14px;">
              <strong style="color:var(--gold);">発光のしくみ：</strong>${escHtml(t.mechanism)}
            </p>
            <div class="spectral-strip">
              ${t.spectra.map((s) => `<span class="spectral-pill">${escHtml(s)}</span>`).join("")}
            </div>
          </div>
        </article>
      `
      )
      .join("");

    function renderCatalog(filter) {
      const items =
        filter === "all"
          ? DATA.nebulaCatalog
          : DATA.nebulaCatalog.filter((n) => n.type === filter);

      catalogGrid.innerHTML = items
        .map((n) => {
          const pillCls =
            n.type === "emission" || n.type === "supernova"
              ? "is-warm"
              : n.type === "dark"
              ? "is-gold"
              : "";
          return `
            <article class="catalog-card" data-search-id="${escHtml(n.code)}">
              <div class="catalog-top">
                <span class="catalog-code">${escHtml(n.code)}</span>
                <span class="catalog-type-pill ${pillCls}">${escHtml(n.typeLabel)}</span>
              </div>
              <h4>${escHtml(n.name)}</h4>
              <p>${escHtml(n.desc)}</p>
              <div class="catalog-meta">
                <span>${escHtml(n.constellation)}</span>
                <span>距離 ${escHtml(n.distance)} ／ 径 ${escHtml(n.diameter)}</span>
              </div>
            </article>
          `;
        })
        .join("");
    }

    filterButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const f = btn.getAttribute("data-nebula-filter") || "all";
        filterButtons.forEach((b) => b.classList.toggle("is-active", b === btn));
        renderCatalog(f);
      });
    });

    renderCatalog("all");
  }

  /* --------------------------------------------------------------------------
     Chapter 3: Galaxies Morphology Simulator & Catalog
     -------------------------------------------------------------------------- */
  function initGalaxiesSection() {
    const tabsWrap = document.getElementById("galaxy-type-tabs");
    const infoWrap = document.getElementById("galaxy-type-info");
    const catalogWrap = document.getElementById("galaxy-catalog-grid");
    if (!tabsWrap || !infoWrap || !catalogWrap) return;

    const sim = SIMS.initGalaxySimulator();
    let activeId = "barred";

    function renderTypeInfo(id) {
      const g = DATA.galaxyTypes.find((t) => t.id === id) || DATA.galaxyTypes[0];
      activeId = g.id;
      tabsWrap.innerHTML = DATA.galaxyTypes
        .map(
          (t) => `
          <button
            type="button"
            class="pill-btn ${t.id === activeId ? "is-active" : ""}"
            data-galaxy-type="${escHtml(t.id)}"
          >
            ${escHtml(t.name.split("（")[0])}
          </button>
        `
        )
        .join("");

      infoWrap.innerHTML = `
        <span class="galaxy-desc-code">HUBBLE CLASS · ${escHtml(g.code)}</span>
        <h3 class="galaxy-desc-title">${escHtml(g.name)}</h3>
        <p style="margin:0;font-size:0.92rem;color:var(--text-secondary);">${escHtml(g.desc)}</p>
        <div class="galaxy-stats-list">
          <div class="telemetry-item">
            <span class="telemetry-label">宇宙での割合・特徴</span>
            <span class="telemetry-val" style="font-size:0.83rem;">${escHtml(g.share)}</span>
          </div>
          <div class="telemetry-item">
            <span class="telemetry-label">星間ガス・星形成</span>
            <span class="telemetry-val" style="font-size:0.83rem;">${escHtml(g.gasRichness)}</span>
          </div>
          <div class="telemetry-item" style="grid-column:1 / -1;">
            <span class="telemetry-label">主な恒星種族</span>
            <span class="telemetry-val" style="font-size:0.83rem;">${escHtml(g.starAge)}</span>
          </div>
          <div class="telemetry-item" style="grid-column:1 / -1;">
            <span class="telemetry-label">代表銀河</span>
            <span class="telemetry-val" style="font-size:0.83rem;">${escHtml(g.examples)}</span>
          </div>
        </div>
      `;

      if (sim) sim.setType(g.id);
    }

    tabsWrap.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-galaxy-type]");
      if (!btn) return;
      renderTypeInfo(btn.getAttribute("data-galaxy-type"));
    });

    catalogWrap.innerHTML = DATA.galaxyCatalog
      .map(
        (g) => `
        <article class="catalog-card">
          <div class="catalog-top">
            <span class="catalog-code">${escHtml(g.code)}</span>
            <span class="catalog-type-pill is-gold">${escHtml(g.type)}</span>
          </div>
          <h4>${escHtml(g.name)}</h4>
          <p>${escHtml(g.desc)}</p>
          <div class="catalog-meta">
            <span>距離 ${escHtml(g.distance)}</span>
            <span>径 ${escHtml(g.diameter)}</span>
          </div>
        </article>
      `
      )
      .join("");

    renderTypeInfo("barred");
  }

  /* --------------------------------------------------------------------------
     Chapter 4: Stellar Lifecycle Track Switcher
     -------------------------------------------------------------------------- */
  function initLifecycleSection() {
    const btns = document.querySelectorAll("[data-lifecycle-track]");
    const headerEl = document.getElementById("lifecycle-track-head");
    const gridEl = document.getElementById("lifecycle-track-grid");
    if (!headerEl || !gridEl) return;

    function render(key) {
      const track = DATA.starLifecycle[key] || DATA.starLifecycle.low;
      headerEl.innerHTML = `
        <h3 style="font-family:var(--font-serif);font-size:1.18rem;margin:0 0 4px;">${escHtml(track.title)}</h3>
        <p style="margin:0;font-size:0.88rem;color:var(--text-muted);">${escHtml(track.subtitle)}</p>
      `;
      gridEl.innerHTML = track.stages
        .map(
          (st) => `
          <div class="stage-card">
            <div class="stage-index">${escHtml(st.step)}</div>
            <div class="stage-orb" style="background:${st.orb};"></div>
            <h4>${escHtml(st.name)}</h4>
            <div class="stage-span">${escHtml(st.span)}</div>
            <p>${escHtml(st.desc)}</p>
          </div>
        `
        )
        .join("");
    }

    btns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const k = btn.getAttribute("data-lifecycle-track") || "low";
        btns.forEach((b) => b.classList.toggle("is-active", b === btn));
        render(k);
      });
    });

    render("low");
  }

  /* --------------------------------------------------------------------------
     Chapter 5: Interactive Cosmic Labs (Comparator + Scale Zoom)
     -------------------------------------------------------------------------- */
  function initCosmicLabs() {
    const tabBtns = document.querySelectorAll("[data-lab-tab]");
    const panelCompare = document.getElementById("lab-panel-compare");
    const panelScale = document.getElementById("lab-panel-scale");

    // 1) Comparator setup
    const selA = document.getElementById("compare-select-a");
    const selB = document.getElementById("compare-select-b");
    const weightInput = document.getElementById("compare-weight-input");
    const compareCanvas = document.getElementById("compare-canvas");
    const compareTbody = document.getElementById("compare-table-body");

    if (selA && selB) {
      const optionsHtml = DATA.bodies
        .map((b) => `<option value="${escHtml(b.id)}">${escHtml(b.nameJa)}（${escHtml(b.nameEn)}）</option>`)
        .join("");
      selA.innerHTML = optionsHtml;
      selB.innerHTML = optionsHtml;
      selA.value = "earth";
      selB.value = "jupiter";

      function updateCompare() {
        const bodyA = DATA.bodies.find((b) => b.id === selA.value) || DATA.bodies[3];
        const bodyB = DATA.bodies.find((b) => b.id === selB.value) || DATA.bodies[5];
        const earthKg = Math.max(1, Math.min(500, Number(weightInput ? weightInput.value : 60) || 60));

        SIMS.renderCompareCanvas(compareCanvas, bodyA, bodyB);

        const weightA = ((earthKg * bodyA.gravityMs2) / 9.81).toFixed(1);
        const weightB = ((earthKg * bodyB.gravityMs2) / 9.81).toFixed(1);
        const ratio = (bodyB.diameterKm / bodyA.diameterKm).toFixed(2);

        if (compareTbody) {
          compareTbody.innerHTML = `
            <tr>
              <th>赤道直径（直径比 B / A = ${ratio}倍）</th>
              <td class="mono">${bodyA.diameterKm.toLocaleString("ja-JP")} km</td>
              <td class="mono">${bodyB.diameterKm.toLocaleString("ja-JP")} km</td>
            </tr>
            <tr>
              <th>表面・雲頂重力</th>
              <td class="mono">${bodyA.gravityMs2.toFixed(2)} m/s²（地球の ${(bodyA.gravityMs2 / 9.81).toFixed(2)}倍）</td>
              <td class="mono">${bodyB.gravityMs2.toFixed(2)} m/s²（地球の ${(bodyB.gravityMs2 / 9.81).toFixed(2)}倍）</td>
            </tr>
            <tr>
              <th>地球で ${earthKg} kg の人の見かけの重さ</th>
              <td class="mono" style="color:var(--gold);">${weightA} kg</td>
              <td class="mono" style="color:var(--cerulean);">${weightB} kg</td>
            </tr>
            <tr>
              <th>太陽からの距離</th>
              <td class="mono">${escHtml(bodyA.distanceText)}</td>
              <td class="mono">${escHtml(bodyB.distanceText)}</td>
            </tr>
            <tr>
              <th>公転周期（1年）</th>
              <td class="mono">${escHtml(bodyA.orbitalPeriodText)}</td>
              <td class="mono">${escHtml(bodyB.orbitalPeriodText)}</td>
            </tr>
            <tr>
              <th>地球との光速通信（片道）</th>
              <td class="mono">${escHtml(formatLightTime(bodyA.lightTimeFromEarthSec))}</td>
              <td class="mono">${escHtml(formatLightTime(bodyB.lightTimeFromEarthSec))}</td>
            </tr>
          `;
        }
      }

      selA.addEventListener("change", updateCompare);
      selB.addEventListener("change", updateCompare);
      if (weightInput) weightInput.addEventListener("input", updateCompare);
      window.addEventListener("resize", updateCompare);
      updateCompare();
    }

    // 2) Logarithmic Scale Zoom Lab
    const scaleSlider = document.getElementById("scale-zoom-slider");
    const scaleReadout = document.getElementById("scale-detail-card");
    const scaleCanvasCtrl = SIMS.initScaleZoomCanvas();

    function renderScaleStep(idx) {
      const item = DATA.cosmicScales[idx] || DATA.cosmicScales[0];
      if (scaleCanvasCtrl) scaleCanvasCtrl.setScaleIndex(idx);
      if (scaleReadout) {
        scaleReadout.innerHTML = `
          <span class="chapter-eyebrow" style="margin-bottom:6px;display:block;">STEP ${String(idx + 1).padStart(2, "0")} / ${DATA.cosmicScales.length} · ${escHtml(item.en)}</span>
          <h3 style="font-family:var(--font-serif);font-size:1.38rem;margin:0 0 10px;">${escHtml(item.title)}</h3>
          <div class="telemetry-grid" style="grid-template-columns:1fr 1fr;margin-bottom:16px;">
            <div class="telemetry-item">
              <span class="telemetry-label">スケール規模</span>
              <span class="telemetry-val" style="font-size:0.84rem;">${escHtml(item.scaleText)}</span>
            </div>
            <div class="telemetry-item">
              <span class="telemetry-label">光の到達時間</span>
              <span class="telemetry-val" style="font-size:0.84rem;color:var(--gold);">${escHtml(item.lightTravel)}</span>
            </div>
          </div>
          <p style="margin:0 0 14px;font-size:0.93rem;color:var(--text-secondary);">${escHtml(item.summary)}</p>
          <div style="padding:12px 14px;border-radius:10px;background:var(--surface-subtle);border:1px solid var(--border);font-size:0.85rem;color:var(--text-secondary);">
            <strong style="color:var(--cerulean);">スケール豆知識：</strong>${escHtml(item.fact)}
          </div>
        `;
      }
    }

    if (scaleSlider) {
      scaleSlider.addEventListener("input", () => {
        renderScaleStep(Number(scaleSlider.value) || 0);
      });
      renderScaleStep(0);
    }

    tabBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.getAttribute("data-lab-tab");
        tabBtns.forEach((b) => b.classList.toggle("is-active", b === btn));
        if (panelCompare) panelCompare.hidden = target !== "compare";
        if (panelScale) panelScale.hidden = target !== "scale";
        if (target === "compare" && selA) {
          selA.dispatchEvent(new Event("change"));
        }
      });
    });
  }

  /* --------------------------------------------------------------------------
     Chapter 6: Astronomy Quiz & Searchable Glossary
     -------------------------------------------------------------------------- */
  function initQuizAndGlossary() {
    const quizBox = document.getElementById("quiz-stage");
    const glossaryGrid = document.getElementById("glossary-grid");
    const glossaryInput = document.getElementById("glossary-filter-input");
    const glossaryCatBtns = document.querySelectorAll("[data-glossary-cat]");

    // Quiz
    if (quizBox) {
      let current = 0;
      let score = 0;
      let answered = false;

      function renderQuiz() {
        if (current >= DATA.quizQuestions.length) {
          const pct = Math.round((score / DATA.quizQuestions.length) * 100);
          let rank = "見習い星空観測員";
          if (pct >= 90) rank = "宇宙物理・天体観測マスター";
          else if (pct >= 75) rank = "銀河系天文学者";
          else if (pct >= 50) rank = "太陽系探査パイロット";

          quizBox.innerHTML = `
            <div style="text-align:center;padding:12px 0;">
              <p class="chapter-eyebrow">COSMOS QUIZ COMPLETE</p>
              <h3 style="font-family:var(--font-serif);font-size:1.6rem;margin:6px 0 10px;">
                ${score} / ${DATA.quizQuestions.length} 問正解（${pct}%）
              </h3>
              <p style="font-size:1.05rem;color:var(--gold);font-weight:700;margin:0 0 18px;">認定称号：${escHtml(rank)}</p>
              <button type="button" class="btn btn-primary" id="quiz-restart-btn">もう一度チャレンジする</button>
            </div>
          `;
          const restartBtn = document.getElementById("quiz-restart-btn");
          if (restartBtn) {
            restartBtn.addEventListener("click", () => {
              current = 0;
              score = 0;
              answered = false;
              renderQuiz();
            });
          }
          return;
        }

        const item = DATA.quizQuestions[current];
        const progressPct = ((current + (answered ? 1 : 0)) / DATA.quizQuestions.length) * 100;
        quizBox.innerHTML = `
          <div class="quiz-progress-row mono">
            <span>QUESTION ${current + 1} / ${DATA.quizQuestions.length}</span>
            <span>正解数：${score}</span>
          </div>
          <div class="quiz-bar"><div class="quiz-bar-fill" style="width:${progressPct}%;"></div></div>
          <h3 class="quiz-question">${escHtml(item.q)}</h3>
          <div class="quiz-options">
            ${item.options
              .map(
                (opt, i) => `
              <button type="button" class="quiz-opt" data-opt-idx="${i}">
                <span class="mono" style="color:var(--gold);margin-right:8px;">${String.fromCharCode(65 + i)}.</span>
                ${escHtml(opt)}
              </button>
            `
              )
              .join("")}
          </div>
          <div class="quiz-feedback" id="quiz-feedback" hidden></div>
          <div class="quiz-actions" id="quiz-actions" hidden>
            <button type="button" class="btn btn-primary btn-sm" id="quiz-next-btn">
              ${current + 1 === DATA.quizQuestions.length ? "結果を見る" : "次の問題へ →"}
            </button>
          </div>
        `;

        const optBtns = quizBox.querySelectorAll(".quiz-opt");
        const fbEl = document.getElementById("quiz-feedback");
        const actEl = document.getElementById("quiz-actions");
        const nextBtn = document.getElementById("quiz-next-btn");

        optBtns.forEach((btn) => {
          btn.addEventListener("click", () => {
            if (answered) return;
            answered = true;
            const chosen = Number(btn.getAttribute("data-opt-idx"));
            const isCorrect = chosen === item.answer;
            if (isCorrect) score++;

            optBtns.forEach((b, idx) => {
              b.disabled = true;
              if (idx === item.answer) b.classList.add("is-correct");
              else if (idx === chosen) b.classList.add("is-wrong");
            });

            if (fbEl) {
              fbEl.hidden = false;
              fbEl.innerHTML = `
                <strong style="color:${isCorrect ? "var(--emerald)" : "var(--terracotta)"};display:block;margin-bottom:4px;">
                  ${isCorrect ? "正解！" : "惜しい！ 正解は " + String.fromCharCode(65 + item.answer) + " です。"}
                </strong>
                ${escHtml(item.explain)}
              `;
            }
            if (actEl) actEl.hidden = false;
          });
        });

        if (nextBtn) {
          nextBtn.addEventListener("click", () => {
            current++;
            answered = false;
            renderQuiz();
          });
        }
      }

      renderQuiz();
    }

    // Glossary
    if (glossaryGrid) {
      let activeCat = "all";

      function renderGlossary() {
        const q = (glossaryInput ? glossaryInput.value : "").trim().toLowerCase();
        const filtered = DATA.glossary.filter((g) => {
          if (activeCat !== "all" && g.cat !== activeCat) return false;
          if (!q) return true;
          return (
            g.term.toLowerCase().includes(q) ||
            g.en.toLowerCase().includes(q) ||
            g.def.toLowerCase().includes(q) ||
            g.cat.toLowerCase().includes(q)
          );
        });

        if (!filtered.length) {
          glossaryGrid.innerHTML = `<p style="color:var(--text-muted);grid-column:1/-1;">該当する天文用語が見つかりませんでした。</p>`;
          return;
        }

        glossaryGrid.innerHTML = filtered
          .map(
            (g) => `
            <article class="glossary-item">
              <div class="glossary-item-head">
                <span class="glossary-term">${escHtml(g.term)}</span>
                <span class="glossary-en">${escHtml(g.en)}</span>
              </div>
              <p class="glossary-def">${escHtml(g.def)}</p>
            </article>
          `
          )
          .join("");
      }

      if (glossaryInput) {
        glossaryInput.addEventListener("input", renderGlossary);
      }

      glossaryCatBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
          activeCat = btn.getAttribute("data-glossary-cat") || "all";
          glossaryCatBtns.forEach((b) => b.classList.toggle("is-active", b === btn));
          renderGlossary();
        });
      });

      renderGlossary();
    }
  }

  /* --------------------------------------------------------------------------
     Global Search Modal (Shortcut: '/')
     -------------------------------------------------------------------------- */
  function initGlobalSearch() {
    const openBtn = document.getElementById("open-search-btn");
    const closeBtn = document.getElementById("close-search-btn");
    const backdrop = document.getElementById("search-modal-backdrop");
    const input = document.getElementById("global-search-input");
    const resultsEl = document.getElementById("global-search-results");
    if (!backdrop || !input || !resultsEl) return;

    const index = [];
    DATA.bodies.forEach((b) => {
      if (b.id === "moon") return;
      index.push({
        title: `${b.nameJa}（${b.nameEn}）`,
        sub: b.category + " — " + b.distanceText,
        cat: "太陽系",
        action: () => {
          if (selectPlanetGlobal) selectPlanetGlobal(b.id, true);
          const el = document.getElementById("planet-dossier");
          if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      });
    });
    DATA.nebulaCatalog.forEach((n) => {
      index.push({
        title: `${n.name}（${n.code}）`,
        sub: `${n.typeLabel} · ${n.constellation} · ${n.distance}`,
        cat: "星雲",
        action: () => {
          const sec = document.getElementById("nebulae-catalog");
          if (sec) sec.scrollIntoView({ behavior: "smooth" });
        }
      });
    });
    DATA.galaxyCatalog.forEach((g) => {
      index.push({
        title: `${g.name}（${g.code}）`,
        sub: `${g.type} · 距離 ${g.distance}`,
        cat: "銀河",
        action: () => {
          const sec = document.getElementById("galaxies");
          if (sec) sec.scrollIntoView({ behavior: "smooth" });
        }
      });
    });
    DATA.glossary.forEach((g) => {
      index.push({
        title: `${g.term}（${g.en}）`,
        sub: g.def.slice(0, 68) + "…",
        cat: "用語",
        term: g.term,
        action: () => {
          const gInput = document.getElementById("glossary-filter-input");
          if (gInput) {
            gInput.value = g.term;
            gInput.dispatchEvent(new Event("input"));
          }
          const sec = document.getElementById("glossary-block");
          if (sec) sec.scrollIntoView({ behavior: "smooth" });
        }
      });
    });

    function renderResults(q) {
      const needle = q.trim().toLowerCase();
      const hits = needle
        ? index.filter(
            (item) =>
              item.title.toLowerCase().includes(needle) ||
              item.sub.toLowerCase().includes(needle) ||
              item.cat.toLowerCase().includes(needle)
          )
        : index.slice(0, 10);

      if (!hits.length) {
        resultsEl.innerHTML = `<p style="padding:18px;color:var(--text-muted);text-align:center;margin:0;">一致する天体や用語が見つかりません。</p>`;
        return;
      }

      resultsEl.innerHTML = hits
        .slice(0, 16)
        .map(
          (item, i) => `
          <button type="button" class="search-result-btn" data-hit-idx="${i}">
            <span>
              <span class="search-result-title">${escHtml(item.title)}</span>
              <span class="search-result-sub">${escHtml(item.sub)}</span>
            </span>
            <span class="search-result-cat">${escHtml(item.cat)}</span>
          </button>
        `
        )
        .join("");

      resultsEl._hits = hits.slice(0, 16);
    }

    function openModal() {
      backdrop.hidden = false;
      input.value = "";
      renderResults("");
      window.setTimeout(() => input.focus(), 20);
    }

    function closeModal() {
      backdrop.hidden = true;
    }

    if (openBtn) openBtn.addEventListener("click", openModal);
    if (closeBtn) closeBtn.addEventListener("click", closeModal);
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) closeModal();
    });
    input.addEventListener("input", () => renderResults(input.value));
    resultsEl.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-hit-idx]");
      if (!btn || !resultsEl._hits) return;
      const item = resultsEl._hits[Number(btn.getAttribute("data-hit-idx"))];
      closeModal();
      if (item && typeof item.action === "function") item.action();
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !backdrop.hidden) {
        closeModal();
        return;
      }
      if (
        e.key === "/" &&
        backdrop.hidden &&
        !/INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || "")
      ) {
        e.preventDefault();
        openModal();
      }
    });
  }

  /* --------------------------------------------------------------------------
     Live Visitor Counter (Abacus Global API + Personal Local Visit History)
     -------------------------------------------------------------------------- */
  function initVisitorCounter() {
    const VISITOR_API_BASE = "https://abacus.jasoncameron.dev";
    const VISITOR_NAMESPACE = "pg-darksan.github.io";
    const VISITOR_KEY = "cosmos-atlas-visits";
    const PERSONAL_KEY = "cosmos_atlas_personal_visits_v1";
    const DAY_KEY = "cosmos_atlas_counted_day_v1";
    const CACHE_KEY = "cosmos_atlas_cached_global_v1";

    const headerCountEl = document.getElementById("header-visitor-count");
    const footerCountEl = document.getElementById("footer-visitor-count");
    const personalCountEl = document.getElementById("personal-visit-count");
    const statusDot = document.getElementById("vc-status-dot");
    const statusNote = document.getElementById("vc-status-note");

    // 1) Increment personal visit counter in localStorage
    let personalVisits = 1;
    try {
      const prev = parseInt(window.localStorage.getItem(PERSONAL_KEY) || "0", 10);
      personalVisits = Number.isFinite(prev) && prev >= 0 ? prev + 1 : 1;
      window.localStorage.setItem(PERSONAL_KEY, String(personalVisits));
    } catch (_) {
      personalVisits = 1;
    }
    if (personalCountEl) {
      personalCountEl.textContent = personalVisits.toLocaleString("ja-JP");
    }

    function renderGlobalCount(num, isLive, noteText) {
      const formatted = Number(num).toLocaleString("ja-JP");
      if (headerCountEl) headerCountEl.textContent = formatted;
      if (footerCountEl) footerCountEl.textContent = formatted;
      if (statusDot) statusDot.classList.toggle("is-fallback", !isLive);
      if (statusNote) statusNote.textContent = noteText;
    }

    // 2) Global counter via Abacus API (once per browser per calendar day on live site)
    const now = new Date();
    const today = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
    let lastDay = null;
    let cachedCount = null;
    try {
      lastDay = window.localStorage.getItem(DAY_KEY);
      const rawCache = parseInt(window.localStorage.getItem(CACHE_KEY) || "", 10);
      if (Number.isFinite(rawCache) && rawCache > 0) cachedCount = rawCache;
    } catch (_) {
      lastDay = null;
    }

    const isLocalHost =
      !/^https?:$/.test(window.location.protocol) ||
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1";
    const alreadyCountedToday = lastDay === today;

    function applyFallback() {
      const fallbackVal = cachedCount ? Math.max(cachedCount, personalVisits) : personalVisits;
      renderGlobalCount(
        fallbackVal,
        false,
        isLocalHost ? "ローカル環境（公開後に全体集計）" : "オフライン記録（ローカル表示）"
      );
    }

    if (typeof window.fetch !== "function" || !/^https?:$/.test(window.location.protocol)) {
      applyFallback();
      return;
    }

    function callAbacus(mode) {
      const url = `${VISITOR_API_BASE}/${mode}/${VISITOR_NAMESPACE}/${VISITOR_KEY}`;
      const controller = typeof AbortController === "function" ? new AbortController() : null;
      const timer = controller ? window.setTimeout(() => controller.abort(), 7000) : 0;

      return window
        .fetch(url, {
          cache: "no-store",
          credentials: "omit",
          signal: controller ? controller.signal : undefined
        })
        .then((res) => {
          if (res.status === 404 && mode === "get" && !isLocalHost) {
            return callAbacus("hit");
          }
          if (!res.ok) return null;
          return res.json();
        })
        .then((data) => {
          if (!data) {
            applyFallback();
            return;
          }
          const raw = data.value !== undefined ? data.value : data.count;
          const n = Number(raw);
          if (!Number.isFinite(n) || n < 0) {
            applyFallback();
            return;
          }
          const displayNum = Math.max(1, Math.floor(n));
          renderGlobalCount(
            displayNum,
            true,
            isLocalHost ? "全体集計（ローカル閲覧は非加算）" : "全訪問者リアルタイム集計"
          );
          try {
            window.localStorage.setItem(CACHE_KEY, String(displayNum));
            if (mode === "hit" && !alreadyCountedToday) {
              window.localStorage.setItem(DAY_KEY, today);
            }
          } catch (_) {}
        })
        .catch(() => {
          applyFallback();
        })
        .finally(() => {
          if (timer) window.clearTimeout(timer);
        });
    }

    const initialMode = isLocalHost || alreadyCountedToday ? "get" : "hit";
    callAbacus(initialMode);
  }

  /* --------------------------------------------------------------------------
     Boot
     -------------------------------------------------------------------------- */
  document.addEventListener("DOMContentLoaded", () => {
    initTheme();
    initNavigation();
    initPlanetsSection();
    initNebulaeSection();
    initGalaxiesSection();
    initLifecycleSection();
    initCosmicLabs();
    initQuizAndGlossary();
    initGlobalSearch();
    initVisitorCounter();
  });
})();
