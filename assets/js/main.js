/**
 * GhatGuard AI — Landing Page Interactions, Maps & Charts
 * All displayed telemetry, coordinates, and risk estimates are illustrative DEMO DATA.
 */

(function () {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* --------------------------------------------------------------------------
     Illustrative DEMO DATA for Karnataka's Western Ghats Corridors
     -------------------------------------------------------------------------- */
  const CORRIDORS = {
    shiradi: {
      id: 'shiradi',
      name: 'Shiradi Ghat',
      route: 'NH-75 · Sakleshpur – Gundya',
      shortRoute: 'NH-75',
      coords: [12.825, 75.772],
      coordsLabel: '12.83°N, 75.77°E',
      elevation: '880 m ASL (Illustrative)',
      corridorLength: '26 km Ghat Stretch',
      level: 'Elevated (Demo)',
      levelClass: 'elevated',
      color: '#dc2626',
      rainfall24h: '94 mm',
      rainfall72h: '248 mm',
      soilMoisture: '0.86 idx',
      slopeAngle: '38° avg',
      historicalCount: '14 logged records',
      sampleTimestamp: 'Demo Sample · 06:30 IST',
      terrainSummary:
        'Steep weathered basalt and lateritic slopes along the Bengaluru–Mangaluru freight corridor, characterized by intense monsoon orographic rainfall and engineered cut-slopes.',
      explanationNote:
        'Demo sample: heavy 72h rainfall and elevated soil moisture weigh highest alongside steep cut-slopes.',
      rainfallSeries: [28, 42, 36, 58, 64, 82, 94],
      saturationSeries: [46, 54, 59, 68, 74, 81, 86],
      factors: [
        { label: '72h Rainfall Accumulation', value: '+0.41', pct: 86, tone: 'red' },
        { label: 'Soil Moisture Index', value: '+0.29', pct: 74, tone: 'amber' },
        { label: 'Slope Gradient & Cut Geometry', value: '+0.19', pct: 62, tone: 'amber' },
        { label: 'Historical Instability Proximity', value: '+0.12', pct: 46, tone: 'emerald' }
      ],
      xaiWeights: [0.41, 0.29, 0.19, 0.12, -0.07]
    },
    charmadi: {
      id: 'charmadi',
      name: 'Charmadi Ghat',
      route: 'NH-73 · Mudigere – Kottigehara',
      shortRoute: 'NH-73',
      coords: [13.081, 75.443],
      coordsLabel: '13.08°N, 75.44°E',
      elevation: '1,040 m ASL (Illustrative)',
      corridorLength: '24 km Ghat Stretch',
      level: 'Moderate (Demo)',
      levelClass: 'moderate',
      color: '#d97706',
      rainfall24h: '61 mm',
      rainfall72h: '164 mm',
      soilMoisture: '0.71 idx',
      slopeAngle: '34° avg',
      historicalCount: '9 logged records',
      sampleTimestamp: 'Demo Sample · 06:30 IST',
      terrainSummary:
        'High-elevation pass linking Chikkamagaluru and Dakshina Kannada across fractured gneissic ridges, hairpin bends, and seasonal valley streams.',
      explanationNote:
        'Demo sample: moderate multi-day rainfall and hillside drainage load elevate routine inspection priority.',
      rainfallSeries: [18, 24, 31, 40, 48, 53, 61],
      saturationSeries: [38, 43, 49, 55, 62, 67, 71],
      factors: [
        { label: '72h Rainfall Accumulation', value: '+0.26', pct: 62, tone: 'amber' },
        { label: 'Soil Moisture Index', value: '+0.21', pct: 54, tone: 'amber' },
        { label: 'Slope Gradient & Cut Geometry', value: '+0.16', pct: 48, tone: 'emerald' },
        { label: 'Historical Instability Proximity', value: '+0.09', pct: 34, tone: 'emerald' }
      ],
      xaiWeights: [0.26, 0.21, 0.16, 0.09, -0.11]
    },
    agumbe: {
      id: 'agumbe',
      name: 'Agumbe Ghat',
      route: 'SH-27 · Thirthahalli – Someshwara',
      shortRoute: 'SH-27',
      coords: [13.503, 75.092],
      coordsLabel: '13.50°N, 75.09°E',
      elevation: '825 m ASL (Illustrative)',
      corridorLength: '14 km Ghat Stretch',
      level: 'Low (Demo)',
      levelClass: 'low',
      color: '#10b981',
      rainfall24h: '38 mm',
      rainfall72h: '118 mm',
      soilMoisture: '0.58 idx',
      slopeAngle: '29° avg',
      historicalCount: '6 logged records',
      sampleTimestamp: 'Demo Sample · 06:30 IST',
      terrainSummary:
        'Dense rainforest escarpment with 14 hairpin curves descending toward Udupi district; high annual precipitation balanced in this demo case by steady drainage.',
      explanationNote:
        'Demo sample: steady monsoon showers remain below simulated subsurface saturation thresholds.',
      rainfallSeries: [14, 19, 22, 26, 30, 34, 38],
      saturationSeries: [34, 38, 42, 46, 51, 55, 58],
      factors: [
        { label: '72h Rainfall Accumulation', value: '+0.14', pct: 38, tone: 'emerald' },
        { label: 'Soil Moisture Index', value: '+0.11', pct: 32, tone: 'emerald' },
        { label: 'Slope Gradient & Cut Geometry', value: '+0.12', pct: 36, tone: 'emerald' },
        { label: 'Historical Instability Proximity', value: '+0.05', pct: 20, tone: 'emerald' }
      ],
      xaiWeights: [0.14, 0.11, 0.12, 0.05, -0.16]
    }
  };

  const DAYS_LABELS = ['D-6', 'D-5', 'D-4', 'D-3', 'D-2', 'D-1', 'Sample'];

  let activeCorridorId = 'shiradi';
  let rainfallChart = null;
  let distributionChart = null;
  let xaiChart = null;
  let comparisonChart = null;
  let activeComparisonMetric = 'rainfall';
  let previewMap = null;
  let coverageMap = null;
  const previewMarkers = {};
  const coverageMarkers = {};

  /* --------------------------------------------------------------------------
     Navigation, Sticky Header & Accessible Mobile Menu
     -------------------------------------------------------------------------- */
  function initNavigation() {
    const header = document.getElementById('site-header');
    const toggle = document.getElementById('nav-toggle');
    const mobileMenu = document.getElementById('mobile-menu');

    if (header && !header.classList.contains('site-header--solid')) {
      const updateHeader = () => {
        if (window.scrollY > 36) {
          header.classList.add('is-scrolled');
        } else {
          header.classList.remove('is-scrolled');
        }
      };
      updateHeader();
      window.addEventListener('scroll', updateHeader, { passive: true });
    }

    if (toggle && mobileMenu) {
      const closeMenu = () => {
        mobileMenu.classList.remove('is-open');
        mobileMenu.setAttribute('aria-hidden', 'true');
        toggle.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
      };

      const openMenu = () => {
        mobileMenu.classList.add('is-open');
        mobileMenu.setAttribute('aria-hidden', 'false');
        toggle.setAttribute('aria-expanded', 'true');
        document.body.style.overflow = 'hidden';
      };

      toggle.addEventListener('click', () => {
        const isOpen = mobileMenu.classList.contains('is-open');
        if (isOpen) {
          closeMenu();
        } else {
          openMenu();
        }
      });

      mobileMenu.querySelectorAll('a').forEach((link) => {
        link.addEventListener('click', closeMenu);
      });

      document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && mobileMenu.classList.contains('is-open')) {
          closeMenu();
          toggle.focus();
        }
      });

      window.addEventListener('resize', () => {
        if (window.innerWidth > 820 && mobileMenu.classList.contains('is-open')) {
          closeMenu();
        }
      });
    }

    // Active Navigation Highlight (Click + Scroll-Spy)
    const navAnchorSelector = '.nav-links a[href^="#"], .mobile-menu__links a[href^="#"]';
    const navAnchors = Array.from(document.querySelectorAll(navAnchorSelector));
    if (navAnchors.length) {
      const sectionTargets = Array.from(
        new Set(navAnchors.map((a) => a.getAttribute('href')).filter((h) => h && h.length > 1))
      )
        .map((hash) => ({ hash, el: document.querySelector(hash) }))
        .filter((item) => item.el);

      let lockScrollSpyUntil = 0;

      const setActiveNav = (activeHash) => {
        navAnchors.forEach((link) => {
          const isMatch = link.getAttribute('href') === activeHash;
          link.classList.toggle('is-active', isMatch);
          if (isMatch) {
            link.setAttribute('aria-current', 'location');
          } else {
            link.removeAttribute('aria-current');
          }
        });
      };

      navAnchors.forEach((link) => {
        link.addEventListener('click', () => {
          const href = link.getAttribute('href');
          if (!href) return;
          setActiveNav(href);
          lockScrollSpyUntil = Date.now() + 750;
        });
      });

      const brandLogo = document.querySelector('.brand-logo[href="#top"]');
      if (brandLogo) {
        brandLogo.addEventListener('click', () => {
          setActiveNav('');
          lockScrollSpyUntil = Date.now() + 750;
        });
      }

      const updateScrollSpy = () => {
        if (Date.now() < lockScrollSpyUntil || !sectionTargets.length) return;
        const headerH = header ? header.offsetHeight : 68;
        const probeY = window.scrollY + headerH + 100;

        // Sort targets by document order
        const ordered = [...sectionTargets].sort((a, b) => a.el.offsetTop - b.el.offsetTop);
        let currentHash = '';
        for (const item of ordered) {
          if (probeY >= item.el.offsetTop) {
            currentHash = item.hash;
          }
        }
        setActiveNav(currentHash);
      };

      window.addEventListener('scroll', updateScrollSpy, { passive: true });
      if (window.location.hash) {
        setActiveNav(window.location.hash);
      } else {
        updateScrollSpy();
      }
    }
  }

  /* --------------------------------------------------------------------------
     Subtle Hero Image Parallax
     -------------------------------------------------------------------------- */
  function initParallax() {
    if (prefersReducedMotion) return;
    const heroImg = document.querySelector('.hero__image');
    const heroSection = document.querySelector('.hero');
    if (!heroImg || !heroSection) return;

    let ticking = false;
    const updateParallax = () => {
      const rect = heroSection.getBoundingClientRect();
      if (rect.bottom > 0 && rect.top < window.innerHeight) {
        const progress = Math.max(0, -rect.top);
        const offset = Math.min(48, progress * 0.14);
        heroImg.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
      }
      ticking = false;
    };

    window.addEventListener(
      'scroll',
      () => {
        if (!ticking) {
          window.requestAnimationFrame(updateParallax);
          ticking = true;
        }
      },
      { passive: true }
    );
  }

  /* --------------------------------------------------------------------------
     Scroll-Triggered Section Reveals
     -------------------------------------------------------------------------- */
  function initScrollReveals() {
    const items = Array.from(document.querySelectorAll('[data-reveal]'));
    if (!items.length) return;

    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      items.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const revealVisibleInViewport = () => {
      const vh = window.innerHeight || document.documentElement.clientHeight;
      items.forEach((el) => {
        if (el.classList.contains('is-visible')) return;
        const rect = el.getBoundingClientRect();
        if (rect.top <= vh * 0.96) {
          el.classList.add('is-visible');
        }
      });
    };

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.04, rootMargin: '0px 0px -20px 0px' }
    );

    items.forEach((el) => observer.observe(el));
    revealVisibleInViewport();
    window.addEventListener('scroll', revealVisibleInViewport, { passive: true });
  }

  /* --------------------------------------------------------------------------
     SVG Topographic Fallback Map (if Leaflet or external tiles fail/offline)
     -------------------------------------------------------------------------- */
  function renderFallbackMap(container, onSelectCorridor) {
    container.innerHTML = `
      <div class="map-fallback" role="region" aria-label="Illustrative Karnataka Western Ghats Corridor Map">
        <svg viewBox="0 0 560 320" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden="true" style="position:absolute;inset:0;width:100%;height:100%;">
          <defs>
            <pattern id="gridPattern" width="32" height="32" patternUnits="userSpaceOnUse">
              <path d="M 32 0 L 0 0 0 32" fill="none" stroke="rgba(17,36,27,0.06)" stroke-width="1"/>
            </pattern>
          </defs>
          <rect width="560" height="320" fill="url(#gridPattern)"/>
          <!-- Stylized Western Ghats Ridge Contours -->
          <path d="M120,-10 C155,70 185,120 220,180 C255,240 295,275 340,330" fill="none" stroke="#8fa396" stroke-width="2" stroke-dasharray="5 5"/>
          <path d="M90,20 C140,85 160,150 205,215 C245,270 275,295 310,330" fill="none" stroke="rgba(22,48,36,0.16)" stroke-width="1.2"/>
          <path d="M165,-10 C195,60 225,115 265,175 C305,235 340,275 385,330" fill="none" stroke="rgba(22,48,36,0.16)" stroke-width="1.2"/>
          <path d="M210,-10 C245,55 275,115 315,180 C345,230 375,275 415,330" fill="none" stroke="rgba(22,48,36,0.1)" stroke-width="1"/>
          <text x="24" y="34" fill="#4c6255" font-family="JetBrains Mono, monospace" font-size="11" font-weight="600">KARNATAKA · WESTERN GHATS ESCARPMENT (DEMO MAP)</text>
          <text x="24" y="294" fill="#57635d" font-family="JetBrains Mono, monospace" font-size="10">ARABIAN SEA BASIN ⟵ WEST</text>
          <text x="395" y="42" fill="#57635d" font-family="JetBrains Mono, monospace" font-size="10">DECCAN PLATEAU ⟶ EAST</text>
        </svg>
        <div style="position:relative;z-index:2;display:flex;flex-wrap:wrap;gap:0.65rem;margin-top:auto;">
          ${Object.values(CORRIDORS)
            .map(
              (c) => `
            <button type="button" class="btn btn--sm btn--outline fallback-marker-btn" data-corridor="${c.id}" style="background:rgba(252,251,248,0.92);">
              <span style="width:9px;height:9px;border-radius:50%;background:${c.color};display:inline-block;"></span>
              ${c.name} (${c.shortRoute})
            </button>`
            )
            .join('')}
        </div>
      </div>
    `;

    container.querySelectorAll('.fallback-marker-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        onSelectCorridor(btn.dataset.corridor);
      });
    });
  }

  /* --------------------------------------------------------------------------
     Leaflet Regional Maps (Self-Contained Karnataka Western Ghats GIS Layer)
     -------------------------------------------------------------------------- */
  function createLeafletMap(elementId, markerStore, onSelectCorridor) {
    const container = document.getElementById(elementId);
    if (!container) return null;

    if (typeof window.L === 'undefined') {
      renderFallbackMap(container, onSelectCorridor);
      return null;
    }

    const map = window.L.map(container, {
      center: [13.20, 75.46],
      zoom: 8,
      minZoom: 7,
      maxZoom: 11,
      scrollWheelZoom: false,
      attributionControl: false
    });

    // 1. Subtle Lat/Lon Graticule Grid
    for (let lat = 12.0; lat <= 14.5; lat += 0.5) {
      window.L.polyline([[lat, 73.5], [lat, 77.5]], {
        className: 'gis-grid',
        interactive: false
      }).addTo(map);
    }
    for (let lon = 74.0; lon <= 77.0; lon += 0.5) {
      window.L.polyline([[11.8, lon], [14.6, lon]], {
        className: 'gis-grid',
        interactive: false
      }).addTo(map);
    }

    // 2. Arabian Sea Coastline Polygon (West Karnataka Coast)
    const arabianSea = [
      [14.7, 73.0],
      [14.7, 74.34],
      [14.25, 74.44],
      [13.85, 74.61],
      [13.62, 74.68],
      [13.34, 74.71],
      [13.08, 74.77],
      [12.87, 74.82],
      [12.50, 74.98],
      [12.05, 75.18],
      [11.7, 75.35],
      [11.7, 73.0]
    ];
    window.L.polygon(arabianSea, {
      className: 'gis-sea',
      interactive: false
    }).addTo(map);

    // 3. Western Ghats Escarpment Foothills & Ridge Elevation Bands
    const ghatsOuter = [
      [14.2, 74.75],
      [13.9, 74.88],
      [13.6, 74.98],
      [13.3, 75.15],
      [13.0, 75.32],
      [12.7, 75.56],
      [12.35, 75.65],
      [12.15, 75.95],
      [12.55, 75.98],
      [12.95, 75.90],
      [13.35, 75.68],
      [13.75, 75.36],
      [14.2, 75.10]
    ];
    window.L.polygon(ghatsOuter, {
      className: 'gis-ghats-outer',
      interactive: false
    }).addTo(map);

    const ghatsRidge = [
      [13.85, 74.96],
      [13.55, 75.04],
      [13.25, 75.24],
      [13.05, 75.40],
      [12.82, 75.66],
      [12.52, 75.76],
      [12.68, 75.88],
      [12.92, 75.80],
      [13.20, 75.56],
      [13.55, 75.22],
      [13.85, 75.08]
    ];
    window.L.polygon(ghatsRidge, {
      className: 'gis-ghats-ridge',
      interactive: false
    }).addTo(map);

    // 4. Ghat Highway Corridors (NH-75, NH-73, SH-27)
    const highways = [
      // NH-75: Mangaluru -> Shiradi Ghat -> Hassan
      [[12.91, 74.86], [12.83, 75.25], [12.82, 75.56], [12.825, 75.772], [12.94, 75.78], [13.00, 76.10]],
      // NH-73: Mangaluru -> Charmadi Ghat -> Chikkamagaluru
      [[12.91, 74.86], [12.99, 75.27], [13.081, 75.443], [13.13, 75.55], [13.32, 75.77]],
      // SH-27: Udupi -> Agumbe -> Shivamogga
      [[13.34, 74.74], [13.46, 74.99], [13.503, 75.092], [13.69, 75.24], [13.93, 75.57]]
    ];
    highways.forEach((line) => {
      window.L.polyline(line, {
        className: 'gis-highway',
        interactive: false
      }).addTo(map);
    });

    // 5. Reference Towns & Geographic Labels
    const cities = [
      { name: 'Udupi', coords: [13.3409, 74.7421] },
      { name: 'Mangaluru', coords: [12.9141, 74.8560] },
      { name: 'Shivamogga', coords: [13.9299, 75.5681] },
      { name: 'Chikkamagaluru', coords: [13.3161, 75.7720] },
      { name: 'Hassan', coords: [13.0033, 76.1004] },
      { name: 'Madikeri', coords: [12.4244, 75.7382] }
    ];

    cities.forEach((city) => {
      window.L.marker(city.coords, {
        interactive: false,
        icon: window.L.divIcon({
          className: 'gis-city-label',
          html: `<span class="gis-city-dot"></span><span>${city.name}</span>`,
          iconSize: [110, 18],
          iconAnchor: [4, 9]
        })
      }).addTo(map);
    });

    // Sea & Region Labels
    window.L.marker([12.95, 74.45], {
      interactive: false,
      icon: window.L.divIcon({
        className: 'gis-water-label',
        html: 'ARABIAN SEA',
        iconSize: [96, 16],
        iconAnchor: [48, 8]
      })
    }).addTo(map);

    // 6. Ridge Spine Connecting Monitored Corridors
    const ridgeCoords = [
      CORRIDORS.agumbe.coords,
      CORRIDORS.charmadi.coords,
      CORRIDORS.shiradi.coords
    ];

    window.L.polyline(ridgeCoords, {
      className: 'gis-ridge-spine',
      interactive: false
    }).addTo(map);

    // 7. Interactive Ghat Corridor Markers
    Object.values(CORRIDORS).forEach((corridor) => {
      const marker = window.L.circleMarker(corridor.coords, {
        radius: corridor.id === activeCorridorId ? 10 : 8,
        color: '#11241b',
        weight: 2,
        fillColor: corridor.color,
        fillOpacity: 0.94
      }).addTo(map);

      marker.bindTooltip(`${corridor.name} · ${corridor.level}`, {
        direction: 'top',
        offset: [0, -8]
      });

      marker.bindPopup(
        `<div class="gis-map-popup">
          <div class="gis-map-popup__meta">DEMO DATA · ${corridor.shortRoute}</div>
          <strong class="gis-map-popup__title">${corridor.name}</strong>
          <div class="gis-map-popup__line">Illustrative Status: <strong>${corridor.level}</strong></div>
          <div class="gis-map-popup__sub">72h Sample Rainfall: ${corridor.rainfall72h}</div>
        </div>`
      );

      marker.on('click', () => {
        onSelectCorridor(corridor.id);
      });

      markerStore[corridor.id] = marker;
    });

    if (elementId === 'preview-map') {
      window.previewMap = map;
    }

    let initializedWithSize = container.clientWidth > 0 && container.clientHeight > 0;
    if (typeof window.ResizeObserver !== 'undefined') {
      const observer = new window.ResizeObserver(() => {
        if (container.clientWidth > 0 && container.clientHeight > 0) {
          map.invalidateSize({ pan: false });
          if (!initializedWithSize) {
            initializedWithSize = true;
            map.setView([13.20, 75.46], 8, { animate: false });
          }
        }
      });
      observer.observe(container);
    }

    return map;
  }

  function getChartThemeColors() {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    return {
      text: isDark ? '#b8c6be' : '#57635d',
      strongText: isDark ? '#e2e6e3' : '#1b201e',
      grid: isDark ? 'rgba(246, 245, 240, 0.08)' : 'rgba(27, 32, 30, 0.06)',
      surface: isDark ? '#14201a' : '#fcfbf8'
    };
  }

  function syncChartsTheme() {
    if (typeof window.Chart === 'undefined') return;
    const theme = getChartThemeColors();
    window.Chart.defaults.color = theme.text;

    if (rainfallChart) {
      rainfallChart.options.scales.y.grid.color = theme.grid;
      rainfallChart.options.scales.y.ticks.color = theme.text;
      rainfallChart.options.scales.y1.ticks.color = theme.text;
      rainfallChart.options.scales.x.ticks.color = theme.text;
      rainfallChart.options.plugins.legend.labels.color = theme.strongText;
      rainfallChart.update('none');
    }
    if (distributionChart) {
      distributionChart.options.scales.x.grid.color = theme.grid;
      distributionChart.options.scales.x.ticks.color = theme.text;
      distributionChart.options.scales.y.ticks.color = theme.strongText;
      distributionChart.update('none');
    }
    if (xaiChart) {
      xaiChart.options.scales.x.grid.color = theme.grid;
      xaiChart.options.scales.x.ticks.color = theme.text;
      xaiChart.options.scales.y.ticks.color = theme.strongText;
      xaiChart.update('none');
    }
    if (comparisonChart) {
      comparisonChart.options.scales.y.grid.color = theme.grid;
      comparisonChart.options.scales.y.ticks.color = theme.text;
      comparisonChart.options.scales.x.ticks.color = theme.text;
      comparisonChart.data.datasets.slice(0, 3).forEach((ds) => {
        ds.pointBackgroundColor = theme.surface;
      });
      comparisonChart.update('none');
    }
  }

  function initThemeToggle() {
    const toggleBtn = document.getElementById('theme-toggle');
    if (!toggleBtn) return;

    const applyThemeState = (isDark) => {
      document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
      toggleBtn.setAttribute('aria-pressed', String(isDark));
      toggleBtn.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
      const label = toggleBtn.querySelector('.theme-toggle__label');
      if (label) label.textContent = isDark ? 'Light' : 'Dark';
      syncChartsTheme();
    };

    const initialDark = document.documentElement.getAttribute('data-theme') === 'dark';
    applyThemeState(initialDark);

    toggleBtn.addEventListener('click', () => {
      const currentlyDark = document.documentElement.getAttribute('data-theme') === 'dark';
      const nextDark = !currentlyDark;
      try {
        localStorage.setItem('ghatguard-theme', nextDark ? 'dark' : 'light');
      } catch (e) {}
      applyThemeState(nextDark);
    });
  }

  /* --------------------------------------------------------------------------
     Charts (Chart.js)
     -------------------------------------------------------------------------- */
  function initCharts() {
    if (typeof window.Chart === 'undefined') return;

    const theme = getChartThemeColors();
    window.Chart.defaults.font.family = "'Inter', sans-serif";
    window.Chart.defaults.color = theme.text;

    const crosshairPlugin = {
      id: 'ghatCrosshair',
      afterDatasetsDraw(chart) {
        if (!chart.tooltip || !chart.tooltip._active || !chart.tooltip._active.length) return;
        const activePoint = chart.tooltip._active[0];
        const ctx = chart.ctx;
        const x = activePoint.element.x;
        const topY = chart.scales.y.top;
        const bottomY = chart.scales.y.bottom;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(x, topY);
        ctx.lineTo(x, bottomY);
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = 'rgba(16, 185, 129, 0.55)';
        ctx.stroke();
        ctx.restore();
      }
    };

    // 1. Sample Rainfall & Saturation Combo Chart
    const rainCanvas = document.getElementById('rainfall-trend-chart');
    if (rainCanvas) {
      const initial = CORRIDORS[activeCorridorId];
      rainfallChart = new window.Chart(rainCanvas, {
        type: 'bar',
        data: {
          labels: DAYS_LABELS,
          datasets: [
            {
              type: 'line',
              label: 'Saturation (%)',
              data: initial.saturationSeries,
              yAxisID: 'y1',
              borderColor: '#d97706',
              backgroundColor: 'rgba(217, 119, 6, 0.12)',
              borderWidth: 2,
              tension: 0.38,
              pointRadius: 2.8,
              pointHoverRadius: 4.5,
              pointBackgroundColor: '#d97706',
              order: 1
            },
            {
              type: 'bar',
              label: `${initial.shortRoute} Rainfall (mm)`,
              data: initial.rainfallSeries,
              yAxisID: 'y',
              backgroundColor: 'rgba(16, 185, 129, 0.34)',
              hoverBackgroundColor: 'rgba(16, 185, 129, 0.58)',
              borderColor: '#059669',
              borderWidth: 1,
              borderRadius: 4,
              barPercentage: 0.56,
              order: 2
            }
          ]
        },
        plugins: [crosshairPlugin],
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: { mode: 'index', intersect: false },
          animation: { duration: prefersReducedMotion ? 0 : 480 },
          plugins: {
            legend: {
              display: true,
              position: 'top',
              align: 'center',
              labels: { boxWidth: 9, boxHeight: 9, usePointStyle: true, padding: 12, font: { size: 10.5 }, color: theme.strongText }
            },
            tooltip: {
              backgroundColor: '#11241b',
              titleColor: '#fcfbf8',
              bodyColor: '#e2e8e4',
              padding: 10,
              callbacks: {
                label: (ctx) =>
                  ctx.dataset.yAxisID === 'y1'
                    ? ` Saturation: ${ctx.raw}% (Demo)`
                    : ` Rainfall: ${ctx.raw} mm (Demo)`
              }
            }
          },
          scales: {
            y: {
              position: 'left',
              beginAtZero: true,
              suggestedMax: 110,
              grid: { color: theme.grid },
              ticks: { font: { size: 10.5 }, color: theme.text, callback: (v) => `${v}mm` }
            },
            y1: {
              position: 'right',
              min: 20,
              max: 100,
              grid: { display: false },
              ticks: { font: { size: 10.5 }, color: theme.text, callback: (v) => `${v}%` }
            },
            x: {
              grid: { display: false },
              ticks: { font: { size: 10.5 }, color: theme.text }
            }
          }
        }
      });
    }

    // 2. Risk Distribution Chart
    const distCanvas = document.getElementById('risk-distribution-chart');
    if (distCanvas) {
      distributionChart = new window.Chart(distCanvas, {
        type: 'bar',
        data: {
          labels: ['Low (Demo)', 'Moderate (Demo)', 'Elevated (Demo)'],
          datasets: [
            {
              label: 'Simulated Corridor Segments (18 Total)',
              data: [10, 5, 3],
              backgroundColor: ['#10b981', '#d97706', '#dc2626'],
              borderRadius: 4,
              barThickness: 18
            }
          ]
        },
        options: {
          indexAxis: 'y',
          responsive: true,
          maintainAspectRatio: false,
          animation: { duration: prefersReducedMotion ? 0 : 500 },
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: '#11241b',
              callbacks: {
                label: (ctx) => ` ${ctx.raw} illustrative segments (DEMO DATA)`
              }
            }
          },
          scales: {
            x: {
              beginAtZero: true,
              max: 12,
              grid: { color: 'rgba(27, 32, 30, 0.06)' },
              ticks: { stepSize: 3, font: { size: 11 } }
            },
            y: {
              grid: { display: false },
              ticks: { font: { size: 11, weight: '600' }, color: '#1b201e' }
            }
          }
        }
      });
    }

    // 3. Explainable AI Feature Contribution Chart
    const xaiCanvas = document.getElementById('xai-contribution-chart');
    if (xaiCanvas) {
      const initial = CORRIDORS.shiradi;
      xaiChart = new window.Chart(xaiCanvas, {
        type: 'bar',
        data: {
          labels: [
            ['72h Rainfall', 'Observations'],
            ['Soil Moisture', 'Observations'],
            ['Terrain & Slope', 'Gradient'],
            ['Historical Event', 'Proximity'],
            ['Natural Drainage', 'Offset']
          ],
          datasets: [
            {
              label: 'Illustrative Feature Weight',
              data: initial.xaiWeights,
              backgroundColor: initial.xaiWeights.map((w) =>
                w >= 0.28 ? '#dc2626' : w >= 0.15 ? '#d97706' : w >= 0 ? '#059669' : '#4c6255'
              ),
              borderRadius: 4,
              barThickness: 22
            }
          ]
        },
        options: {
          indexAxis: 'y',
          responsive: true,
          maintainAspectRatio: false,
          layout: { padding: { left: 8, right: 8 } },
          animation: { duration: prefersReducedMotion ? 0 : 480 },
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: '#11241b',
              callbacks: {
                label: (ctx) => {
                  const val = Number(ctx.raw);
                  const sign = val > 0 ? '+' : '';
                  return ` ${sign}${val.toFixed(2)} illustrative weight (DEMO)`;
                }
              }
            }
          },
          scales: {
            x: {
              min: -0.25,
              max: 0.5,
              grid: { color: 'rgba(27, 32, 30, 0.08)' },
              ticks: { font: { size: 11 } }
            },
            y: {
              grid: { display: false },
              ticks: { font: { size: 12, weight: '500' }, color: '#1b201e' }
            }
          }
        }
      });
    }

    // 4. Multi-Corridor Environmental Comparison Chart
    const compCanvas = document.getElementById('corridor-comparison-chart');
    if (compCanvas) {
      const ctx = compCanvas.getContext('2d');
      const makeGrad = (rgbaTop) => {
        const g = ctx.createLinearGradient(0, 0, 0, 260);
        g.addColorStop(0, rgbaTop);
        g.addColorStop(1, 'rgba(16, 185, 129, 0)');
        return g;
      };

      comparisonChart = new window.Chart(compCanvas, {
        type: 'line',
        data: {
          labels: DAYS_LABELS,
          datasets: [
            {
              label: 'Shiradi Ghat (NH-75)',
              data: CORRIDORS.shiradi.rainfallSeries,
              borderColor: '#dc2626',
              backgroundColor: makeGrad('rgba(220, 38, 38, 0.14)'),
              borderWidth: 2.4,
              tension: 0.38,
              fill: true,
              pointRadius: 4,
              pointHoverRadius: 6,
              pointBorderWidth: 2,
              pointBorderColor: '#dc2626',
              pointBackgroundColor: theme.surface
            },
            {
              label: 'Charmadi Ghat (NH-73)',
              data: CORRIDORS.charmadi.rainfallSeries,
              borderColor: '#d97706',
              backgroundColor: makeGrad('rgba(217, 119, 6, 0.1)'),
              borderWidth: 2.4,
              tension: 0.38,
              fill: true,
              pointRadius: 4,
              pointHoverRadius: 6,
              pointBorderWidth: 2,
              pointBorderColor: '#d97706',
              pointBackgroundColor: theme.surface
            },
            {
              label: 'Agumbe (SH-27)',
              data: CORRIDORS.agumbe.rainfallSeries,
              borderColor: '#10b981',
              backgroundColor: makeGrad('rgba(16, 185, 129, 0.1)'),
              borderWidth: 2.4,
              tension: 0.38,
              fill: true,
              pointRadius: 4,
              pointHoverRadius: 6,
              pointBorderWidth: 2,
              pointBorderColor: '#10b981',
              pointBackgroundColor: theme.surface
            },
            {
              label: 'Illustrative Threshold',
              data: [70, 70, 70, 70, 70, 70, 70],
              borderColor: 'rgba(217, 119, 6, 0.65)',
              borderWidth: 1.4,
              borderDash: [5, 5],
              pointRadius: 0,
              pointHoverRadius: 0,
              fill: false
            }
          ]
        },
        plugins: [crosshairPlugin],
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: { mode: 'index', intersect: false },
          animation: { duration: prefersReducedMotion ? 0 : 480 },
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: '#11241b',
              titleColor: '#fcfbf8',
              bodyColor: '#e2e8e4',
              padding: 12,
              filter: (item) => item.datasetIndex < 3,
              callbacks: {
                label: (ctx) =>
                  activeComparisonMetric === 'saturation'
                    ? ` ${ctx.dataset.label}: ${ctx.raw}% saturation (Demo)`
                    : ` ${ctx.dataset.label}: ${ctx.raw} mm / 24h (Demo)`
              }
            }
          },
          scales: {
            y: {
              beginAtZero: true,
              max: 120,
              border: { display: false, dash: [3, 4] },
              grid: { color: theme.grid },
              ticks: {
                stepSize: 30,
                padding: 10,
                font: { size: 11 },
                color: theme.text,
                callback: (v) => `${v} mm`
              }
            },
            x: {
              border: { display: false },
              grid: { display: false },
              ticks: { padding: 8, font: { size: 11 }, color: theme.text }
            }
          }
        }
      });
    }
  }

  /* --------------------------------------------------------------------------
     Synchronize Selected Corridor Across Preview Table, Map, Chart & Coverage
     -------------------------------------------------------------------------- */
  function selectCorridor(corridorId, shouldPanMap = true) {
    const data = CORRIDORS[corridorId];
    if (!data) return;
    activeCorridorId = corridorId;

    document.querySelectorAll('.platform-corridor-btn[data-corridor]').forEach((btn) => {
      const isMatch = btn.dataset.corridor === corridorId;
      btn.classList.toggle('is-active', isMatch);
      btn.setAttribute('aria-pressed', String(isMatch));
    });
    document.querySelectorAll('.platform-observation-row[data-corridor]').forEach((row) => {
      const isMatch = row.dataset.corridor === corridorId;
      row.classList.toggle('is-selected', isMatch);
    });

    // 1. Update Preview Corridor Tabs
    document.querySelectorAll('.preview-tab[data-corridor]').forEach((btn) => {
      const isMatch = btn.dataset.corridor === corridorId;
      btn.classList.toggle('is-active', isMatch);
      btn.setAttribute('aria-pressed', String(isMatch));
    });

    // 2. Update Observations Table Rows
    document.querySelectorAll('.obs-row[data-corridor]').forEach((row) => {
      const isMatch = row.dataset.corridor === corridorId;
      row.classList.toggle('is-selected', isMatch);
      row.setAttribute('aria-selected', String(isMatch));
    });

    // 3. Update Compact Explanation Panel
    const explainTitle = document.getElementById('explain-target-name');
    const explainPill = document.getElementById('explain-target-pill');
    const explainFactors = document.getElementById('explain-factors-list');
    const explainNote = document.getElementById('explain-target-note');

    if (explainTitle) explainTitle.textContent = `${data.name} (${data.shortRoute})`;
    if (explainPill) {
      explainPill.className = `status-pill status-pill--${data.levelClass}`;
      explainPill.textContent = data.level;
    }
    if (explainFactors) {
      explainFactors.innerHTML = data.factors
        .map(
          (f) => `
        <div class="factor-row">
          <div class="factor-row__head">
            <span>${f.label}</span>
            <span class="factor-row__val">${f.value} weight</span>
          </div>
          <div class="factor-bar">
            <div class="factor-bar__fill factor-bar__fill--${f.tone}" style="width: ${f.pct}%"></div>
          </div>
        </div>`
        )
        .join('');
    }
    if (explainNote) explainNote.textContent = data.explanationNote;

    const platformName = document.getElementById('platform-corridor-name');
    const platformRoute = document.getElementById('platform-corridor-route');
    const platformStatus = document.getElementById('platform-corridor-status');
    const platformRainfall = document.getElementById('platform-rainfall');
    const platformSoil = document.getElementById('platform-soil');
    const platformMapStatus = document.getElementById('platform-map-status');
    const platformTime = document.getElementById('platform-sample-time');
    const platformAlertTitle = document.getElementById('platform-alert-title');
    const platformAlertText = document.getElementById('platform-alert-text');
    if (platformName) platformName.textContent = data.name;
    if (platformRoute) platformRoute.textContent = data.route;
    if (platformStatus) {
      platformStatus.className = `platform-risk platform-risk--${data.levelClass}`;
      platformStatus.textContent = data.level.replace(' (Demo)', '');
    }
    if (platformRainfall) platformRainfall.textContent = data.rainfall72h;
    if (platformSoil) platformSoil.textContent = data.soilMoisture;
    if (platformMapStatus) {
      platformMapStatus.className = `status-pill status-pill--${data.levelClass}`;
      platformMapStatus.textContent = data.level.replace(' (Demo)', '');
    }
    if (platformTime) platformTime.textContent = data.sampleTimestamp;
    if (platformAlertTitle) platformAlertTitle.textContent = `${data.name} · ${data.level.replace(' (Demo)', '')}`;
    if (platformAlertText) platformAlertText.textContent = data.explanationNote;

    // 4. Update Rainfall & Saturation Combo Chart
    if (rainfallChart) {
      rainfallChart.data.datasets[0].data = data.saturationSeries;
      rainfallChart.data.datasets[1].label = `${data.shortRoute} Rainfall (mm)`;
      rainfallChart.data.datasets[1].data = data.rainfallSeries;
      rainfallChart.update();
    }

    // 5. Update Preview Map Marker Emphasis
    if (previewMap) {
      Object.entries(previewMarkers).forEach(([id, marker]) => {
        marker.setRadius(id === corridorId ? 11 : 7);
      });
      if (shouldPanMap) {
        previewMap.panTo(data.coords, { animate: !prefersReducedMotion });
      }
    }

    // 6. Update Regional Coverage Cards & Detail Panel
    updateCoverageDetail(corridorId, shouldPanMap);
  }

  function updateCoverageDetail(corridorId, shouldPanMap = false) {
    const data = CORRIDORS[corridorId];
    if (!data) return;

    document.querySelectorAll('.corridor-card[data-corridor]').forEach((card) => {
      const isMatch = card.dataset.corridor === corridorId;
      card.classList.toggle('is-active', isMatch);
      card.setAttribute('aria-pressed', String(isMatch));
    });

    const titleEl = document.getElementById('coverage-detail-title');
    const pillEl = document.getElementById('coverage-detail-pill');
    const routeEl = document.getElementById('coverage-detail-route');
    const elevEl = document.getElementById('coverage-detail-elev');
    const lengthEl = document.getElementById('coverage-detail-length');
    const coordsEl = document.getElementById('coverage-detail-coords');
    const histEl = document.getElementById('coverage-detail-hist');
    const summaryEl = document.getElementById('coverage-detail-summary');

    if (titleEl) titleEl.textContent = data.name;
    if (pillEl) {
      pillEl.className = `status-pill status-pill--${data.levelClass}`;
      pillEl.textContent = data.level;
    }
    if (routeEl) routeEl.textContent = data.route;
    if (elevEl) elevEl.textContent = data.elevation;
    if (lengthEl) lengthEl.textContent = data.corridorLength;
    if (coordsEl) coordsEl.textContent = data.coordsLabel;
    if (histEl) histEl.textContent = data.historicalCount;
    if (summaryEl) summaryEl.textContent = data.terrainSummary;

    if (coverageMap) {
      Object.entries(coverageMarkers).forEach(([id, marker]) => {
        marker.setRadius(id === corridorId ? 11 : 7);
      });
      if (shouldPanMap) {
        coverageMap.panTo(data.coords, { animate: !prefersReducedMotion });
      }
    }
  }

  function initComparisonSwitcher() {
    const buttons = document.querySelectorAll('.comparison-tab[data-metric]');
    if (!buttons.length) return;

    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const metric = btn.dataset.metric;
        if (!metric || !comparisonChart) return;
        activeComparisonMetric = metric;

        buttons.forEach((b) => {
          const active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', String(active));
        });

        const isSat = metric === 'saturation';
        comparisonChart.data.datasets[0].data = isSat ? CORRIDORS.shiradi.saturationSeries : CORRIDORS.shiradi.rainfallSeries;
        comparisonChart.data.datasets[1].data = isSat ? CORRIDORS.charmadi.saturationSeries : CORRIDORS.charmadi.rainfallSeries;
        comparisonChart.data.datasets[2].data = isSat ? CORRIDORS.agumbe.saturationSeries : CORRIDORS.agumbe.rainfallSeries;
        comparisonChart.data.datasets[3].data = isSat ? [75, 75, 75, 75, 75, 75, 75] : [70, 70, 70, 70, 70, 70, 70];

        comparisonChart.options.scales.y.max = isSat ? 100 : 120;
        comparisonChart.options.scales.y.ticks.stepSize = isSat ? 25 : 30;
        comparisonChart.options.scales.y.ticks.callback = (v) => (isSat ? `${v}%` : `${v} mm`);
        comparisonChart.update();

        const valS = document.getElementById('comp-val-shiradi');
        const valC = document.getElementById('comp-val-charmadi');
        const valA = document.getElementById('comp-val-agumbe');
        const refL = document.getElementById('comp-ref-label');
        if (valS) valS.textContent = isSat ? '86%' : '94 mm';
        if (valC) valC.textContent = isSat ? '71%' : '61 mm';
        if (valA) valA.textContent = isSat ? '58%' : '38 mm';
        if (refL) refL.textContent = isSat ? 'Ref threshold (75%)' : 'Ref threshold (70 mm)';
      });
    });
  }

  /* --------------------------------------------------------------------------
     Explainable AI Scenario Switcher
     -------------------------------------------------------------------------- */
  function initXaiSwitcher() {
    const buttons = document.querySelectorAll('.xai-scenario-btn[data-scenario]');
    const summaryLabel = document.getElementById('xai-scenario-pill');
    const scenarioDesc = document.getElementById('xai-scenario-desc');

    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const scenarioId = btn.dataset.scenario;
        const data = CORRIDORS[scenarioId];
        if (!data) return;

        buttons.forEach((b) => {
          const active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', String(active));
        });

        if (summaryLabel) {
          summaryLabel.className = `status-pill status-pill--${data.levelClass}`;
          summaryLabel.textContent = `${data.name} · ${data.level}`;
        }

        if (scenarioDesc) {
          scenarioDesc.textContent = data.explanationNote;
        }

        if (xaiChart) {
          xaiChart.data.datasets[0].data = data.xaiWeights;
          xaiChart.data.datasets[0].backgroundColor = data.xaiWeights.map((w) =>
            w >= 0.28 ? '#dc2626' : w >= 0.15 ? '#d97706' : w >= 0 ? '#059669' : '#4c6255'
          );
          xaiChart.update();
        }
      });
    });
  }

  /* --------------------------------------------------------------------------
     Bind Interactive Listeners
     -------------------------------------------------------------------------- */
  function bindCorridorControls() {
    document.querySelectorAll('.preview-tab[data-corridor]').forEach((btn) => {
      btn.addEventListener('click', () => selectCorridor(btn.dataset.corridor, true));
    });

    document.querySelectorAll('.obs-row[data-corridor]').forEach((row) => {
      row.addEventListener('click', () => selectCorridor(row.dataset.corridor, true));
      row.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          selectCorridor(row.dataset.corridor, true);
        }
      });
    });

    document.querySelectorAll('.corridor-card[data-corridor]').forEach((card) => {
      card.addEventListener('click', () => {
        updateCoverageDetail(card.dataset.corridor, true);
      });
    });

    document.querySelectorAll('.platform-corridor-btn[data-corridor], .platform-observation-row[data-corridor]').forEach((control) => {
      control.addEventListener('click', () => selectCorridor(control.dataset.corridor, true));
      control.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          selectCorridor(control.dataset.corridor, true);
        }
      });
    });

    const reviewButton = document.getElementById('platform-review-button');
    if (reviewButton) {
      reviewButton.addEventListener('click', () => {
        const alert = document.getElementById('platform-alert');
        const count = document.getElementById('platform-review-count');
        const reviewed = reviewButton.dataset.reviewed === 'true';
        reviewButton.dataset.reviewed = String(!reviewed);
        reviewButton.textContent = reviewed ? 'Mark Reviewed' : 'Reviewed';
        if (count) count.textContent = reviewed ? '1 Open' : '0 Open';
        if (alert) alert.classList.toggle('is-reviewed', !reviewed);
      });
    }
  }

  function initFeedbackModal() {
    const modal = document.getElementById('feedback-modal');
    const form = document.getElementById('landing-feedback-form');
    if (!modal || !form) return;

    const STORAGE_KEY = 'terrasentinel-feedback-submissions';
    let selectedRating = 4;
    let lastTrigger = null;
    const ratingButtons = Array.from(modal.querySelectorAll('[data-rating]'));

    const syncRating = (rating) => {
      selectedRating = rating;
      ratingButtons.forEach((button) => {
        const val = Number(button.dataset.rating);
        const active = val === rating;
        button.classList.toggle('is-selected', active);
        button.classList.toggle('is-lit', val <= rating);
        button.setAttribute('aria-pressed', String(active));
      });
    };
    syncRating(4);

    ratingButtons.forEach((button) => {
      button.addEventListener('click', () => syncRating(Number(button.dataset.rating)));
    });

    const openModal = (trigger) => {
      lastTrigger = trigger || document.activeElement;
      const mobileMenu = document.getElementById('mobile-menu');
      if (mobileMenu && mobileMenu.classList.contains('is-open')) {
        mobileMenu.classList.remove('is-open');
        mobileMenu.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
      }
      modal.hidden = false;
      document.body.style.overflow = 'hidden';
      const firstInput = document.getElementById('landing-feedback-message');
      window.setTimeout(() => { if (firstInput) firstInput.focus(); }, 40);
    };

    const closeModal = () => {
      modal.hidden = true;
      document.body.style.overflow = '';
      if (lastTrigger && typeof lastTrigger.focus === 'function') lastTrigger.focus();
    };

    document.querySelectorAll('[data-open-feedback]').forEach((trigger) => {
      trigger.addEventListener('click', () => openModal(trigger));
    });
    modal.querySelectorAll('[data-close-feedback]').forEach((closer) => {
      closer.addEventListener('click', closeModal);
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !modal.hidden) closeModal();
    });

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const messageEl = document.getElementById('landing-feedback-message');
      const statusEl = document.getElementById('landing-feedback-status');
      const message = messageEl ? messageEl.value.trim() : '';
      if (message.length < 5) {
        if (statusEl) {
          statusEl.hidden = false;
          statusEl.className = 'feedback-modal__status is-error';
          statusEl.textContent = 'Please enter at least 5 characters before submitting.';
        }
        if (messageEl) messageEl.focus();
        return;
      }
      const entry = {
        id: `fb-${Date.now()}`,
        rating: selectedRating,
        category: document.getElementById('landing-feedback-category')?.value || 'General',
        corridor: 'Landing page',
        name: document.getElementById('landing-feedback-name')?.value.trim() || '',
        email: document.getElementById('landing-feedback-email')?.value.trim() || '',
        message,
        createdAt: new Date().toISOString()
      };
      try {
        const existing = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
        const next = [entry, ...(Array.isArray(existing) ? existing : [])].slice(0, 50);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {}
      if (messageEl) messageEl.value = '';
      if (statusEl) {
        statusEl.hidden = false;
        statusEl.className = 'feedback-modal__status is-success';
        statusEl.textContent = 'Thank you! Your feedback has been saved locally in this browser.';
      }
    });
  }

  /* --------------------------------------------------------------------------
     Boot Sequence
     -------------------------------------------------------------------------- */
  document.addEventListener('DOMContentLoaded', () => {
    initNavigation();
    initParallax();
    initScrollReveals();

    previewMap = createLeafletMap('preview-map', previewMarkers, (id) => selectCorridor(id, true));
    coverageMap = createLeafletMap('coverage-map', coverageMarkers, (id) => updateCoverageDetail(id, true));

    if (coverageMap || previewMap) {
      window.setTimeout(() => {
        if (previewMap) previewMap.invalidateSize();
        if (coverageMap) coverageMap.invalidateSize();
      }, 250);
    }

    initCharts();
    syncChartsTheme();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (rainfallChart) rainfallChart.update('none');
        if (comparisonChart) comparisonChart.update('none');
        if (xaiChart) xaiChart.update('none');
      });
    }
    initThemeToggle();
    bindCorridorControls();
    initComparisonSwitcher();
    initXaiSwitcher();
    initFeedbackModal();
    selectCorridor('shiradi', false);
  });
})();
