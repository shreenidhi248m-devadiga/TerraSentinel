import { getSupabaseClient, isSupabaseConfigured } from '../../src/auth-client.js';

(() => {
  'use strict';

  const PAGE_NAMES = {
    dashboard: 'Dashboard',
    map: 'Live Risk Map',
    prediction: 'AI Prediction',
    analytics: 'Analytics',
    alerts: 'Alerts',
    history: 'Historical Data',
    reports: 'Reports',
    settings: 'Settings',
    feedback: 'Feedback'
  };
  const SAMPLE_DATES = Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - index));
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  });
  const ALERTS = [
    { id: 'DEMO-104', title: 'Elevated sample screening', corridor: 'shiradi', severity: 'elevated', description: 'Illustrative rainfall and moisture inputs exceed the demonstration review threshold.', timestamp: 'Demo record · 06:30 IST' },
    { id: 'DEMO-103', title: 'Review sample observation', corridor: 'charmadi', severity: 'moderate', description: 'A sample corridor observation is included for workflow demonstration.', timestamp: 'Demo record · Previous sample interval' },
    { id: 'DEMO-102', title: 'Routine sample update', corridor: 'agumbe', severity: 'low', description: 'Low-category example record; no field action or warning is implied.', timestamp: 'Demo record · Previous sample interval' }
  ];
  const RISK_COLORS = { low: '#16835d', moderate: '#c17a15', elevated: '#bf4741' };
  const STORAGE = {
    alertState: 'terrasentinel-demo-alert-state',
    profile: 'terrasentinel-demo-profile',
    sidebar: 'terrasentinel-workspace-sidebar',
    feedback: 'terrasentinel-feedback-submissions'
  };

  let locations = [];
  let historyRows = [];
  let mapInstance = null;
  let mapMarkers = new Map();
  let mapTileLayer = null;
  let selectedLocationId = '';
  let historyPage = 1;
  let historySort = { key: 'date', direction: 'desc' };
  let analyticsCharts = [];
  let reportChart = null;
  let reportRows = [];
  let alertStates = {};
  const pageSize = 8;

  const byId = (id) => document.getElementById(id);
  const readStore = (key) => {
    try {
      return localStorage.getItem(key);
    } catch (error) {
      console.warn(`TerraSentinel: could not read local preference "${key}".`, error);
      return null;
    }
  };
  const writeStore = (key, value) => {
    try {
      localStorage.setItem(key, value);
      return true;
    } catch (error) {
      console.warn(`TerraSentinel: could not save local preference "${key}".`, error);
      return false;
    }
  };
  const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);
  const readNumber = (element, fallback) => {
    const value = Number(element && element.value);
    return Number.isFinite(value) ? value : fallback;
  };
  const formatDate = (date) => new Date(`${date}T12:00:00`).toLocaleDateString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric'
  });
  const riskLabel = (risk) => risk.charAt(0).toUpperCase() + risk.slice(1);
  const riskPill = (risk, suffix = 'sample') => `<span class="status-pill status-pill--${risk}">${riskLabel(risk)}${suffix ? ` · ${suffix}` : ''}</span>`;
  const getLocation = (id) => locations.find((location) => location.id === id);
  const getFilteredLocations = (region = 'all') => region === 'all' ? locations : locations.filter((location) => location.id === region);

  function readLocations() {
    return Array.from(document.querySelectorAll('.platform-observation-row[data-corridor]')).map((row) => {
      const nameCell = row.querySelector('td strong');
      const routeCell = row.querySelector('td span');
      const riskPillElement = row.querySelector('.status-pill');
      const riskClass = Array.from(riskPillElement ? riskPillElement.classList : []).find((name) => name.startsWith('status-pill--'));
      return {
        id: row.dataset.corridor,
        name: nameCell ? nameCell.textContent.trim() : row.dataset.corridor,
        route: routeCell ? routeCell.textContent.trim() : 'Sample route',
        latitude: Number(row.dataset.lat),
        longitude: Number(row.dataset.lng),
        rainfall24: Number(row.dataset.rainfall24),
        rainfall72: Number(row.dataset.rainfall72),
        moisture: Number(row.dataset.moisture),
        slope: Number(row.dataset.slope),
        historicalRefs: Number(row.dataset.historical),
        rainfallSeries: row.dataset.rainfallSeries.split(',').map(Number),
        saturationSeries: row.dataset.saturationSeries.split(',').map(Number),
        risk: (riskClass || 'status-pill--low').replace('status-pill--', ''),
        row
      };
    }).filter((location) => (
      location.id && Number.isFinite(location.latitude) && Number.isFinite(location.longitude) &&
      Number.isFinite(location.rainfall24) && Number.isFinite(location.rainfall72)
    ));
  }

  function buildHistoryRows() {
    const rows = [];
    locations.forEach((location) => {
      location.rainfallSeries.forEach((rainfall24, index) => {
        const rainfall72 = location.rainfallSeries
          .slice(Math.max(0, index - 2), index + 1)
          .reduce((sum, value) => sum + value, 0);
        const moisture = Number((location.saturationSeries[index] / 100).toFixed(2));
        const rowRisk = rainfall72 >= 200 || moisture >= 0.8 ? 'elevated' : rainfall72 >= 130 || moisture >= 0.65 ? 'moderate' : 'low';
        rows.push({
          id: `${location.id}-${SAMPLE_DATES[index]}`,
          date: SAMPLE_DATES[index],
          location: location.name,
          route: location.route,
          locationId: location.id,
          rainfall24,
          rainfall72,
          moisture,
          recordType: 'Simulated sample',
          risk: rowRisk,
          slope: location.slope
        });
      });
    });
    return rows;
  }

  function initNavigation() {
    const shell = byId('workspace-shell');
    const menuButton = byId('workspace-menu-toggle');
    const collapseButton = byId('workspace-collapse-toggle');
    const backdrop = byId('workspace-backdrop');
    const links = Array.from(document.querySelectorAll('[data-workspace-link]'));

    function setMobileMenu(open) {
      if (!shell || !menuButton) return;
      shell.classList.toggle('is-mobile-open', open);
      menuButton.setAttribute('aria-expanded', String(open));
      menuButton.setAttribute('aria-label', open ? 'Close workspace navigation' : 'Open workspace navigation');
    }

    function showPage(pageName) {
      const page = PAGE_NAMES[pageName] ? pageName : 'dashboard';
      document.querySelectorAll('[data-workspace-page]').forEach((section) => {
        const active = section.dataset.workspacePage === page;
        section.hidden = !active;
        section.classList.toggle('is-visible', active);
      });
      links.forEach((link) => {
        const active = link.dataset.workspaceLink === page;
        link.classList.toggle('is-active', active);
        if (active) link.setAttribute('aria-current', 'page');
        else link.removeAttribute('aria-current');
      });
      document.querySelectorAll('.workspace-shortcuts[open]').forEach((menu) => {
        menu.open = false;
      });
      const breadcrumb = byId('workspace-current-page');
      if (breadcrumb) breadcrumb.textContent = PAGE_NAMES[page];
      document.title = `${PAGE_NAMES[page]} — TerraSentinel`;
      setMobileMenu(false);

      if (page === 'map') initializeMap();
      if (page === 'analytics') renderAnalytics();
      if (page === 'reports') renderReport();
      if (page === 'feedback') renderFeedbackList();
      if (page === 'dashboard' && window.previewMap && typeof window.previewMap.invalidateSize === 'function') {
        window.setTimeout(() => {
          window.previewMap.invalidateSize({ pan: false });
        }, 60);
      }
    }

    function routeFromHash() {
      const page = window.location.hash.replace(/^#/, '') || 'dashboard';
      showPage(page);
    }

    links.forEach((link) => {
      link.addEventListener('click', (event) => {
        const page = link.dataset.workspaceLink;
        if (!PAGE_NAMES[page]) return;
        if (window.location.hash === `#${page}`) showPage(page);
        else if (!window.location.hash) showPage(page);
      });
    });
    window.addEventListener('hashchange', routeFromHash);
    if (menuButton) menuButton.addEventListener('click', () => setMobileMenu(!shell.classList.contains('is-mobile-open')));
    if (backdrop) backdrop.addEventListener('click', () => setMobileMenu(false));
    if (collapseButton && shell) {
      const collapseMedia = window.matchMedia('(max-width: 900px)');
      const applyDesktopCollapse = () => {
        shell.classList.toggle('is-collapsed', !collapseMedia.matches && readStore(STORAGE.sidebar) === 'collapsed');
      };
      applyDesktopCollapse();
      if (collapseMedia.addEventListener) collapseMedia.addEventListener('change', applyDesktopCollapse);
      else if (collapseMedia.addListener) collapseMedia.addListener(applyDesktopCollapse);
      collapseButton.addEventListener('click', () => {
        const collapsed = shell.classList.toggle('is-collapsed');
        collapseButton.setAttribute('aria-label', collapsed ? 'Expand sidebar' : 'Collapse sidebar');
        writeStore(STORAGE.sidebar, collapsed ? 'collapsed' : 'expanded');
      });
    }
    routeFromHash();
  }

  function populateSelects() {
    ['map-region-filter', 'analytics-region', 'report-region', 'prediction-location', 'history-region'].forEach((id) => {
      const select = byId(id);
      if (!select) return;
      const existing = select.value;
      locations.forEach((location) => {
        const option = document.createElement('option');
        option.value = id === 'prediction-location' ? location.id : location.id;
        option.textContent = location.name;
        select.appendChild(option);
      });
      if (existing) select.value = existing;
    });
    const predictionLocation = byId('prediction-location');
    if (predictionLocation && !predictionLocation.value && locations[0]) predictionLocation.value = locations[0].id;
  }

  function readDateRange(fromId, toId) {
    const rawFrom = byId(fromId) ? byId(fromId).value : '';
    const rawTo = byId(toId) ? byId(toId).value : '';
    if (rawFrom && rawTo && rawFrom > rawTo) return { from: rawTo, to: rawFrom };
    return { from: rawFrom, to: rawTo };
  }

  function selectLocation(locationId, panMap = true) {
    const location = getLocation(locationId);
    if (!location) return;
    selectedLocationId = location.id;
    const fields = {
      'map-detail-name': location.name,
      'map-detail-route': `${location.route} · ${location.latitude.toFixed(2)}°N, ${location.longitude.toFixed(2)}°E`,
      'map-detail-rain24': `${location.rainfall24} mm`,
      'map-detail-rain72': `${location.rainfall72} mm`,
      'map-detail-moisture': location.moisture.toFixed(2),
      'map-detail-slope': `${location.slope}°`,
      'map-detail-history': `${location.historicalRefs} refs`,
      'map-detail-time': 'Static sample'
    };
    Object.keys(fields).forEach((id) => {
      const element = byId(id);
      if (element) element.textContent = fields[id];
    });
    const risk = byId('map-detail-risk');
    if (risk) {
      risk.className = `status-pill status-pill--${location.risk}`;
      risk.textContent = riskLabel(location.risk);
    }
    document.querySelectorAll('.workspace-location-button').forEach((button) => {
      const active = button.dataset.locationId === location.id;
      button.classList.toggle('is-selected', active);
      button.setAttribute('aria-pressed', String(active));
    });
    document.querySelectorAll('.platform-observation-row').forEach((row) => row.classList.toggle('is-selected', row.dataset.corridor === location.id));
    const predictionLocation = byId('prediction-location');
    if (predictionLocation) predictionLocation.value = location.id;
    if (panMap && mapInstance && mapMarkers.has(location.id)) {
      mapInstance.setView([location.latitude, location.longitude], 9);
      mapMarkers.get(location.id).openPopup();
    }
  }

  function filteredMapLocations() {
    const query = (byId('map-search') ? byId('map-search').value : '').trim().toLowerCase();
    const region = byId('map-region-filter') ? byId('map-region-filter').value : 'all';
    const risk = byId('map-risk-filter') ? byId('map-risk-filter').value : 'all';
    return locations.filter((location) => {
      const matchesSearch = `${location.name} ${location.route}`.toLowerCase().includes(query);
      const matchesRegion = region === 'all' || location.id === region;
      const matchesRisk = risk === 'all' || location.risk === risk;
      return matchesSearch && matchesRegion && matchesRisk;
    });
  }

  function renderMapList() {
    const list = byId('map-location-list');
    if (!list) return;
    const visible = filteredMapLocations();
    list.innerHTML = visible.length ? visible.map((location) => `
      <button class="workspace-location-button${location.id === selectedLocationId ? ' is-selected' : ''}" type="button" data-location-id="${escapeHtml(location.id)}" aria-pressed="${location.id === selectedLocationId}">
        <i class="risk-dot risk-dot--${location.risk}" aria-hidden="true"></i>
        <span><strong>${escapeHtml(location.name)}</strong><small>${escapeHtml(location.route)}</small></span>
        ${riskPill(location.risk, '')}
      </button>`).join('') : '<p class="workspace-empty-state">No sample location matches these filters.</p>';
    list.querySelectorAll('[data-location-id]').forEach((button) => {
      button.addEventListener('click', () => selectLocation(button.dataset.locationId));
    });
  }

  function initializeMap() {
    const container = byId('workspace-map');
    if (!container) return;
    renderMapList();
    if (!window.L) {
      container.innerHTML = '<div class="workspace-empty-state">The interactive map is unavailable because the Leaflet library did not load. Sample locations remain available in the list.</div>';
      return;
    }
    if (!mapInstance) {
      try {
        mapInstance = window.L.map(container, {
          center: [13.2, 75.46],
          zoom: 8,
          minZoom: 7,
          maxZoom: 12,
          scrollWheelZoom: false
        });
        mapTileLayer = window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 19,
          attribution: '&copy; OpenStreetMap contributors'
        }).addTo(mapInstance);
        mapTileLayer.on('tileerror', () => {
          const fallback = byId('workspace-map-fallback');
          if (fallback) fallback.hidden = false;
        });
        locations.forEach((location) => {
          const marker = window.L.circleMarker([location.latitude, location.longitude], {
            radius: 9,
            color: '#fcfbf8',
            weight: 2,
            fillColor: RISK_COLORS[location.risk] || RISK_COLORS.low,
            fillOpacity: 0.94
          });
          marker.bindPopup(`<div class="workspace-map-popup"><strong>${escapeHtml(location.name)}</strong><span>${riskLabel(location.risk)} sample category · ${location.rainfall72} mm illustrative 72h rainfall</span></div>`);
          marker.on('click', () => selectLocation(location.id, false));
          mapMarkers.set(location.id, marker);
        });
        if (typeof window.ResizeObserver !== 'undefined') {
          const observer = new window.ResizeObserver(() => {
            if (container.clientWidth > 0 && container.clientHeight > 0 && mapInstance) {
              mapInstance.invalidateSize({ pan: false });
            }
          });
          observer.observe(container);
        }
      } catch (error) {
        console.error('TerraSentinel: unable to initialize the regional map.', error);
        container.innerHTML = '<div class="workspace-empty-state">The interactive map could not be initialized. Sample locations remain available in the list.</div>';
        return;
      }
    }
    const visibleIds = new Set(filteredMapLocations().map((location) => location.id));
    mapMarkers.forEach((marker, id) => {
      if (visibleIds.has(id)) marker.addTo(mapInstance);
      else mapInstance.removeLayer(marker);
    });
    window.setTimeout(() => {
      if (mapInstance) mapInstance.invalidateSize();
    }, 80);
    renderMapList();
  }

  function setupMapFilters() {
    ['map-search', 'map-region-filter', 'map-risk-filter'].forEach((id) => {
      const control = byId(id);
      if (!control) return;
      control.addEventListener('input', initializeMap);
      control.addEventListener('change', initializeMap);
    });
  }

  function buildPrediction() {
    const form = byId('prediction-form');
    if (!form) return;
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      const inputs = [
        { name: '24-hour rainfall', value: readNumber(byId('prediction-rain24'), 0), normalized: readNumber(byId('prediction-rain24'), 0) / 300, weight: 0.25, unit: 'mm' },
        { name: '72-hour rainfall', value: readNumber(byId('prediction-rain72'), 0), normalized: readNumber(byId('prediction-rain72'), 0) / 500, weight: 0.25, unit: 'mm' },
        { name: 'Soil moisture', value: readNumber(byId('prediction-moisture'), 0), normalized: readNumber(byId('prediction-moisture'), 0), weight: 0.25, unit: 'index' },
        { name: 'Slope angle', value: readNumber(byId('prediction-slope'), 0), normalized: readNumber(byId('prediction-slope'), 0) / 60, weight: 0.15, unit: 'degrees' },
        { name: 'Historical references', value: readNumber(byId('prediction-history'), 0), normalized: readNumber(byId('prediction-history'), 0) / 25, weight: 0.10, unit: 'sample count' }
      ];
      const score = Math.round(inputs.reduce((total, input) => total + Math.min(1, Math.max(0, input.normalized)) * input.weight * 100, 0));
      const category = score >= 65 ? 'elevated' : score >= 38 ? 'moderate' : 'low';
      const scoreElement = byId('prediction-score');
      const categoryElement = byId('prediction-category');
      const meter = byId('prediction-score-meter');
      const factorList = byId('prediction-factors');
      if (scoreElement) scoreElement.textContent = String(score);
      if (categoryElement) {
        categoryElement.className = `status-pill status-pill--${category}`;
        categoryElement.textContent = riskLabel(category);
      }
      if (meter) meter.style.width = `${score}%`;
      if (factorList) {
        factorList.innerHTML = inputs.map((input) => {
          const contribution = Math.round(Math.min(1, Math.max(0, input.normalized)) * input.weight * 100);
          const barWidth = Math.round(Math.min(1, Math.max(0, input.normalized)) * 100);
          return `<div class="workspace-factor-row"><div class="workspace-factor-row__head"><span>${input.name}</span><strong>${contribution} index points</strong></div><div class="workspace-factor-row__bar"><span style="width:${barWidth}%"></span></div></div>`;
        }).join('');
      }
      const location = getLocation(byId('prediction-location').value);
      const summary = byId('prediction-summary');
      if (summary) {
        summary.textContent = `${location ? location.name : 'Unspecified sample location'} · ${inputs.map((input) => `${input.name.toLowerCase()}: ${input.value} ${input.unit}`).join(' · ')}.`;
      }
    });
    const locationSelect = byId('prediction-location');
    if (locationSelect) locationSelect.addEventListener('change', () => {
      const location = getLocation(locationSelect.value);
      if (!location) return;
      byId('prediction-rain24').value = location.rainfall24;
      byId('prediction-rain72').value = location.rainfall72;
      byId('prediction-moisture').value = location.moisture;
      byId('prediction-slope').value = location.slope;
      byId('prediction-history').value = location.historicalRefs;
    });
  }

  function getChartTextColor() {
    return document.documentElement.getAttribute('data-theme') === 'dark' ? '#cad5ce' : '#57635d';
  }

  function chartOptions(extra = {}) {
    const text = getChartTextColor();
    return {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { labels: { color: text, usePointStyle: true, boxWidth: 8, padding: 14 } },
        tooltip: { callbacks: { footer: () => 'Illustrative sample data · not verified measurements' } }
      },
      scales: {
        x: { ticks: { color: text }, grid: { display: false } },
        y: { beginAtZero: true, ticks: { color: text }, grid: { color: document.documentElement.getAttribute('data-theme') === 'dark' ? 'rgba(246,245,240,.1)' : 'rgba(27,32,30,.08)' } }
      },
      ...extra
    };
  }

  function selectedHistoryRows() {
    const region = byId('analytics-region') ? byId('analytics-region').value : 'all';
    const { from, to } = readDateRange('analytics-from', 'analytics-to');
    return historyRows.filter((row) => (
      (region === 'all' || row.locationId === region) &&
      (!from || row.date >= from) &&
      (!to || row.date <= to)
    ));
  }

  function renderAnalytics() {
    const fallback = byId('analytics-chart-fallback');
    if (!window.Chart) {
      if (fallback) fallback.hidden = false;
      return;
    }
    if (fallback) fallback.hidden = true;
    analyticsCharts.forEach((chart) => chart.destroy());
    analyticsCharts = [];
    const filteredRows = selectedHistoryRows();
    const { from, to } = readDateRange('analytics-from', 'analytics-to');
    const dates = SAMPLE_DATES.filter((date) => (!from || date >= from) && (!to || date <= to));
    const visibleLocations = getFilteredLocations(byId('analytics-region') ? byId('analytics-region').value : 'all');
    const rainfallCanvas = byId('analytics-rainfall-chart');
    const riskCanvas = byId('analytics-risk-chart');
    const historyCanvas = byId('analytics-history-chart');
    if (rainfallCanvas) {
      analyticsCharts.push(new window.Chart(rainfallCanvas, {
        type: 'line',
        data: {
          labels: dates.map(formatDate),
          datasets: visibleLocations.map((location, index) => ({
            label: `${location.name} · sample`,
            data: dates.map((date) => {
              const row = historyRows.find((item) => item.locationId === location.id && item.date === date);
              return row ? row.rainfall24 : null;
            }),
            borderColor: ['#047857', '#c17a15', '#476d91'][index % 3],
            backgroundColor: ['rgba(4,120,87,.1)', 'rgba(193,122,21,.1)', 'rgba(71,109,145,.1)'][index % 3],
            tension: 0.3,
            fill: false,
            spanGaps: false
          }))
        },
        options: chartOptions({ interaction: { mode: 'index', intersect: false } })
      }));
    }
    if (riskCanvas) {
      analyticsCharts.push(new window.Chart(riskCanvas, {
        type: 'bar',
        data: {
          labels: visibleLocations.map((location) => location.name),
          datasets: [{ label: 'Illustrative category index', data: visibleLocations.map((location) => ({ low: 25, moderate: 52, elevated: 78 }[location.risk])), backgroundColor: visibleLocations.map((location) => RISK_COLORS[location.risk]), borderRadius: 5 }]
        },
        options: chartOptions({
          plugins: {
            legend: { display: false },
            tooltip: { callbacks: { footer: () => 'Category illustration, not a probability' } }
          },
          scales: { y: { max: 100 } }
        })
      }));
    }
    if (historyCanvas) {
      analyticsCharts.push(new window.Chart(historyCanvas, {
        type: 'bar',
        data: {
          labels: visibleLocations.map((location) => location.name),
          datasets: [{ label: 'Sample records in selected dates', data: visibleLocations.map((location) => filteredRows.filter((row) => row.locationId === location.id).length), backgroundColor: '#0f8b65', borderRadius: 5 }]
        },
        options: chartOptions({ plugins: { legend: { display: false } } })
      }));
    }
    const table = byId('analytics-observations');
    if (table) {
      table.innerHTML = locations.map((location) => `
        <tr><td><strong>${escapeHtml(location.name)}</strong></td><td>${location.rainfall24} mm</td><td>${location.rainfall72} mm</td><td>${location.moisture.toFixed(2)}</td><td>${riskPill(location.risk)}</td><td>Sample record · no live timestamp</td></tr>`).join('');
    }
  }

  function bindAnalyticsFilters() {
    ['analytics-region', 'analytics-from', 'analytics-to'].forEach((id) => {
      const input = byId(id);
      if (input) input.addEventListener('change', renderAnalytics);
    });
    const reset = document.querySelector('[data-action="analytics-reset"]');
    if (reset) reset.addEventListener('click', () => {
      if (byId('analytics-region')) byId('analytics-region').value = 'all';
      ['analytics-from', 'analytics-to'].forEach((id) => { if (byId(id)) byId(id).value = ''; });
      renderAnalytics();
    });
  }

  function getAlertStates() {
    const saved = readStore(STORAGE.alertState);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return Object.fromEntries(ALERTS.map((alert) => [alert.id, ['New', 'Acknowledged', 'Resolved'].includes(parsed[alert.id]) ? parsed[alert.id] : 'New']));
      } catch (error) {
        console.warn('TerraSentinel: saved demonstration alert states were invalid; using defaults.', error);
      }
    }
    return Object.fromEntries(ALERTS.map((alert) => [alert.id, 'New']));
  }

  function alertSeverityIcon(severity) {
    if (severity === 'elevated') {
      return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>';
    }
    if (severity === 'moderate') {
      return '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M12 8v4.5"/><path d="M12 16h.01"/></svg>';
    }
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/></svg>';
  }

  function renderAlerts() {
    const summary = byId('alert-summary');
    const list = byId('alerts-list');
    const matchCount = byId('alerts-match-count');
    const search = (byId('alerts-search') ? byId('alerts-search').value : '').trim().toLowerCase();
    const severity = byId('alerts-severity-filter') ? byId('alerts-severity-filter').value : 'all';
    const status = byId('alerts-status-filter') ? byId('alerts-status-filter').value : 'all';
    const selected = ALERTS.filter((alert) => {
      const location = getLocation(alert.corridor);
      return (
        (severity === 'all' || alert.severity === severity) &&
        (status === 'all' || alertStates[alert.id] === status) &&
        `${alert.id} ${alert.title} ${location ? location.name : ''} ${location ? location.route : ''}`.toLowerCase().includes(search)
      );
    });
    const counts = ['New', 'Acknowledged', 'Resolved'].map((state) => [state, ALERTS.filter((alert) => alertStates[alert.id] === state).length]);
    if (summary) {
      summary.innerHTML = counts.map(([state, count]) => `<div class="workspace-alert-summary__item"><span>${state}</span><strong>${count}</strong></div>`).join('') +
        `<div class="workspace-alert-summary__item"><span>Total records</span><strong>${ALERTS.length}</strong></div>`;
    }
    if (matchCount) {
      matchCount.textContent = `${selected.length} of ${ALERTS.length} alerts`;
    }
    if (list) {
      list.innerHTML = selected.length ? selected.map((alert) => {
        const location = getLocation(alert.corridor);
        const currentState = alertStates[alert.id];
        return `<article class="workspace-alert-card${currentState === 'Resolved' ? ' is-resolved' : ''}" data-severity="${alert.severity}">
          <div class="workspace-alert-card__icon" aria-hidden="true">${alertSeverityIcon(alert.severity)}</div>
          <div class="workspace-alert-card__details">
            <div class="workspace-alert-card__title-row">
              <h2>${escapeHtml(alert.title)}</h2>
              ${riskPill(alert.severity, '')}
              <span class="workspace-alert-id">${escapeHtml(alert.id)}</span>
            </div>
            <p>${escapeHtml(alert.description)}</p>
            <div class="workspace-alert-card__meta">
              <span class="workspace-alert-chip">
                <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 14s4.5-4.2 4.5-7.8a4.5 4.5 0 1 0-9 0C3.5 9.8 8 14 8 14Z"/><circle cx="8" cy="6.2" r="1.5"/></svg>
                ${escapeHtml(location ? `${location.name} · ${location.route}` : 'Sample corridor')}
              </span>
              <span class="workspace-alert-chip">
                <svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6"/><path d="M8 4.8V8l2.2 1.4"/></svg>
                ${escapeHtml(alert.timestamp)}
              </span>
              ${location ? `<a href="#map" class="workspace-alert-inspect" data-alert-corridor="${escapeHtml(location.id)}">Inspect on map →</a>` : ''}
            </div>
          </div>
          <div class="workspace-alert-card__actions">
            <label for="status-${alert.id}">Review state</label>
            <select id="status-${alert.id}" data-alert-id="${alert.id}">
              <option${currentState === 'New' ? ' selected' : ''}>New</option>
              <option${currentState === 'Acknowledged' ? ' selected' : ''}>Acknowledged</option>
              <option${currentState === 'Resolved' ? ' selected' : ''}>Resolved</option>
            </select>
          </div>
        </article>`;
      }).join('') : '<p class="workspace-empty-state">No simulated alerts match these filters.</p>';
      list.querySelectorAll('[data-alert-id]').forEach((select) => {
        select.addEventListener('change', () => {
          alertStates[select.dataset.alertId] = select.value;
          const saved = writeStore(STORAGE.alertState, JSON.stringify(alertStates));
          renderAlerts();
          renderDashboardAlerts();
          updateSidebarAlertCount();
          if (!saved) console.warn('TerraSentinel: alert status changed for this session but could not be persisted.');
        });
      });
      list.querySelectorAll('[data-alert-corridor]').forEach((link) => {
        link.addEventListener('click', () => {
          selectLocation(link.dataset.alertCorridor, true);
        });
      });
    }
    updateSidebarAlertCount();
  }

  function renderDashboardAlerts() {
    const preview = byId('dashboard-alert-preview');
    if (!preview) return;
    const visible = ALERTS.filter((alert) => alertStates[alert.id] !== 'Resolved').slice(0, 3);
    preview.innerHTML = visible.length ? visible.map((alert) => {
      const location = getLocation(alert.corridor);
      return `<div class="workspace-alert-preview__item"><i class="risk-dot risk-dot--${alert.severity}" aria-hidden="true"></i><div><strong>${escapeHtml(alert.title)}</strong><small>${escapeHtml(location ? location.name : '')} · ${alertStates[alert.id]} · simulated</small></div>${riskPill(alert.severity)}</div>`;
    }).join('') : '<p class="workspace-empty-state">No open simulated alerts.</p>';
  }

  function updateSidebarAlertCount() {
    const counter = byId('sidebar-alert-count');
    const open = ALERTS.filter((alert) => alertStates[alert.id] !== 'Resolved').length;
    if (counter) counter.textContent = String(open);
    const headerCounter = byId('workspace-alert-count');
    const headerLink = byId('workspace-alerts-link');
    if (headerCounter) {
      headerCounter.textContent = String(open);
      headerCounter.hidden = open === 0;
    }
    if (headerLink) {
      headerLink.setAttribute('aria-label', open ? `Open alerts, ${open} open sample alerts` : 'Open alerts, no open sample alerts');
    }
  }

  function bindAlertFilters() {
    ['alerts-search', 'alerts-severity-filter', 'alerts-status-filter'].forEach((id) => {
      const control = byId(id);
      if (control) {
        control.addEventListener('input', renderAlerts);
        control.addEventListener('change', renderAlerts);
      }
    });
    const reset = document.querySelector('[data-action="alerts-reset"]');
    if (reset) reset.addEventListener('click', () => {
      if (byId('alerts-search')) byId('alerts-search').value = '';
      if (byId('alerts-severity-filter')) byId('alerts-severity-filter').value = 'all';
      if (byId('alerts-status-filter')) byId('alerts-status-filter').value = 'all';
      renderAlerts();
    });
  }

  function filteredHistoryRows() {
    const region = byId('history-region') ? byId('history-region').value : 'all';
    const { from, to } = readDateRange('history-from', 'history-to');
    const search = (byId('history-search') ? byId('history-search').value : '').trim().toLowerCase();
    return historyRows.filter((row) => (
      (region === 'all' || row.locationId === region) &&
      (!from || row.date >= from) &&
      (!to || row.date <= to) &&
      `${row.id} ${row.location} ${row.recordType}`.toLowerCase().includes(search)
    )).sort((a, b) => {
      const left = a[historySort.key];
      const right = b[historySort.key];
      const comparison = typeof left === 'number' && typeof right === 'number' ? left - right : String(left).localeCompare(String(right));
      return historySort.direction === 'asc' ? comparison : -comparison;
    });
  }

  function renderHistory() {
    const rows = filteredHistoryRows();
    const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
    historyPage = Math.min(historyPage, pageCount);
    const pageRows = rows.slice((historyPage - 1) * pageSize, historyPage * pageSize);
    const table = byId('history-table-body');
    const empty = byId('history-empty');
    document.querySelectorAll('[data-sort]').forEach((button) => {
      const active = button.dataset.sort === historySort.key;
      button.classList.toggle('is-sorted', active);
      const indicator = button.querySelector('span');
      if (indicator) indicator.textContent = active ? (historySort.direction === 'asc' ? '↑' : '↓') : '↕';
    });
    if (table) {
      table.innerHTML = pageRows.map((row) => `
        <tr title="Sample record ID: ${row.id}">
          <td class="workspace-date-cell">${formatDate(row.date)}</td>
          <td><strong>${escapeHtml(row.location)}</strong><span class="workspace-table-sub">${escapeHtml(row.route || '')}</span></td>
          <td class="is-numeric"><span class="workspace-metric-val">${row.rainfall24}</span> <span class="workspace-metric-unit">mm</span></td>
          <td class="is-numeric"><span class="workspace-metric-val">${row.rainfall72}</span> <span class="workspace-metric-unit">mm</span></td>
          <td>
            <div class="workspace-moisture-cell">
              <span class="workspace-metric-val">${row.moisture.toFixed(2)}</span>
              <span class="workspace-moisture-bar" aria-hidden="true"><span class="workspace-moisture-bar__fill workspace-moisture-bar__fill--${row.risk}" style="width:${Math.round(row.moisture * 100)}%"></span></span>
            </div>
          </td>
          <td>${riskPill(row.risk, '')}</td>
        </tr>`).join('');
    }
    if (empty) empty.hidden = rows.length > 0;
    const count = byId('history-count');
    if (count) count.textContent = `${rows.length ? (historyPage - 1) * pageSize + 1 : 0}–${Math.min(historyPage * pageSize, rows.length)} of ${rows.length} simulated records`;
    const pageLabel = byId('history-page');
    if (pageLabel) pageLabel.textContent = `Page ${historyPage} of ${pageCount}`;
    if (byId('history-prev')) byId('history-prev').disabled = historyPage <= 1;
    if (byId('history-next')) byId('history-next').disabled = historyPage >= pageCount;
  }

  function csvCell(value) {
    const text = String(value == null ? '' : value);
    return `"${text.replace(/"/g, '""')}"`;
  }

  function downloadCsv(filename, headers, rows) {
    const content = [headers, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n');
    const blob = new Blob([`\uFEFF${content}`], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function bindHistory() {
    ['history-region', 'history-from', 'history-to', 'history-search'].forEach((id) => {
      const control = byId(id);
      if (control) {
        control.addEventListener('input', () => { historyPage = 1; renderHistory(); });
        control.addEventListener('change', () => { historyPage = 1; renderHistory(); });
      }
    });
    document.querySelectorAll('[data-sort]').forEach((button) => {
      button.addEventListener('click', () => {
        const key = button.dataset.sort;
        historySort = { key, direction: historySort.key === key && historySort.direction === 'asc' ? 'desc' : 'asc' };
        historyPage = 1;
        renderHistory();
      });
    });
    if (byId('history-prev')) byId('history-prev').addEventListener('click', () => { historyPage -= 1; renderHistory(); });
    if (byId('history-next')) byId('history-next').addEventListener('click', () => { historyPage += 1; renderHistory(); });
    const exportButton = document.querySelector('[data-action="export-history"]');
    if (exportButton) exportButton.addEventListener('click', () => {
      const rows = filteredHistoryRows().map((row) => [row.date, row.location, row.rainfall24, row.rainfall72, row.moisture, row.recordType, row.id]);
      downloadCsv('terrasentinel-simulated-history.csv', ['Sample date', 'Location', '24h rainfall (mm)', '72h rainfall (mm)', 'Moisture index', 'Record type', 'Record ID'], rows);
    });
  }

  function filteredReportRows() {
    const region = byId('report-region') ? byId('report-region').value : 'all';
    const { from, to } = readDateRange('report-from', 'report-to');
    return historyRows.filter((row) => (
      (region === 'all' || row.locationId === region) &&
      (!from || row.date >= from) &&
      (!to || row.date <= to)
    ));
  }

  function renderReport() {
    const rows = filteredReportRows();
    reportRows = rows;
    const regionValue = byId('report-region') ? byId('report-region').value : 'all';
    const selectedLocations = getFilteredLocations(regionValue);
    const metrics = byId('report-metrics');
    const title = byId('report-preview-title');
    const period = byId('report-period-label');
    if (title) title.textContent = regionValue !== 'all'
      ? `${getLocation(regionValue).name} corridor summary`
      : 'Western Ghats regional summary';
    const { from, to } = readDateRange('report-from', 'report-to');
    if (period) period.textContent = `${from ? formatDate(from) : formatDate(SAMPLE_DATES[0])} – ${to ? formatDate(to) : formatDate(SAMPLE_DATES[SAMPLE_DATES.length - 1])} · Illustrative sample series`;
    if (metrics) {
      const totalRecords = rows.length;
      const averageRainfall = totalRecords ? Math.round(rows.reduce((sum, row) => sum + row.rainfall24, 0) / totalRecords) : 0;
      const meanMoisture = totalRecords ? (rows.reduce((sum, row) => sum + row.moisture, 0) / totalRecords).toFixed(2) : '—';
      const elevatedCount = selectedLocations.filter((location) => location.risk === 'elevated').length;
      const values = [
        ['Corridors included', selectedLocations.length],
        ['Records in range', totalRecords],
        ['Mean 24h rainfall', totalRecords ? `${averageRainfall} mm` : '—'],
        [selectedLocations.length === 1 ? 'Mean moisture index' : 'Elevated corridors', selectedLocations.length === 1 ? meanMoisture : elevatedCount]
      ];
      metrics.innerHTML = values.map(([label, value]) => `<div class="workspace-report-metric"><span>${label}</span><strong>${value}</strong></div>`).join('');
    }
    const table = byId('report-location-rows');
    if (table) {
      table.innerHTML = selectedLocations.map((location) => {
        const localRows = rows.filter((row) => row.locationId === location.id);
        const rain72 = localRows.length ? Math.round(localRows.reduce((sum, row) => sum + row.rainfall72, 0) / localRows.length) : null;
        const peak24 = localRows.length ? Math.max(...localRows.map((row) => row.rainfall24)) : null;
        const moistureNum = localRows.length ? localRows.reduce((sum, row) => sum + row.moisture, 0) / localRows.length : null;
        const moistureCell = moistureNum !== null
          ? `<div class="workspace-moisture-cell"><span class="workspace-metric-val">${moistureNum.toFixed(2)}</span><span class="workspace-moisture-bar" aria-hidden="true"><span class="workspace-moisture-bar__fill workspace-moisture-bar__fill--${location.risk}" style="width:${Math.round(moistureNum * 100)}%"></span></span></div>`
          : '—';
        return `<tr>
          <td><strong>${escapeHtml(location.name)}</strong><span class="workspace-table-sub">${escapeHtml(location.route)}</span></td>
          <td>${riskPill(location.risk, '')}</td>
          <td class="is-numeric">${rain72 !== null ? `<span class="workspace-metric-val">${rain72}</span> <span class="workspace-metric-unit">mm</span>` : '—'}</td>
          <td class="is-numeric">${peak24 !== null ? `<span class="workspace-metric-val">${peak24}</span> <span class="workspace-metric-unit">mm</span>` : '—'}</td>
          <td>${moistureCell}</td>
        </tr>`;
      }).join('');
    }
    const dates = SAMPLE_DATES.filter((date) => (!from || date >= from) && (!to || date <= to));
    const chartWrap = byId('report-chart-wrap');
    const chartEmpty = byId('report-chart-empty');
    if (reportChart) {
      reportChart.destroy();
      reportChart = null;
    }
    if (!dates.length || !rows.length) {
      if (chartWrap) chartWrap.hidden = true;
      if (chartEmpty) chartEmpty.hidden = false;
      return;
    }
    if (chartWrap) chartWrap.hidden = false;
    if (chartEmpty) chartEmpty.hidden = true;
    if (!window.Chart) return;
    const canvas = byId('report-rainfall-chart');
    if (!canvas) return;
    const palette = [
      { line: '#047857', fill: 'rgba(16, 185, 129, 0.14)' },
      { line: '#c17a15', fill: 'rgba(217, 119, 6, 0.14)' },
      { line: '#2b6cb0', fill: 'rgba(59, 130, 246, 0.14)' }
    ];
    reportChart = new window.Chart(canvas, {
      type: 'line',
      data: {
        labels: dates.map(formatDate),
        datasets: selectedLocations.map((location, index) => {
          const style = palette[index % palette.length];
          return {
            label: location.name,
            data: dates.map((date) => {
              const record = rows.find((row) => row.locationId === location.id && row.date === date);
              return record ? record.rainfall24 : null;
            }),
            borderColor: style.line,
            backgroundColor: style.fill,
            pointBackgroundColor: style.line,
            pointBorderColor: document.documentElement.getAttribute('data-theme') === 'dark' ? '#0f1b15' : '#ffffff',
            pointBorderWidth: 1.5,
            pointRadius: 4,
            pointHoverRadius: 6,
            borderWidth: 2.5,
            fill: selectedLocations.length === 1,
            tension: 0.32,
            spanGaps: false
          };
        })
      },
      options: chartOptions({
        interaction: { mode: 'index', intersect: false },
        scales: {
          x: { ticks: { color: getChartTextColor() }, grid: { display: false } },
          y: {
            beginAtZero: true,
            suggestedMax: 100,
            ticks: {
              color: getChartTextColor(),
              callback: (value) => `${value} mm`
            },
            grid: { color: document.documentElement.getAttribute('data-theme') === 'dark' ? 'rgba(246,245,240,.1)' : 'rgba(27,32,30,.08)' }
          }
        }
      })
    });
  }

  function bindReport() {
    const form = byId('report-form');
    if (form) form.addEventListener('submit', (event) => {
      event.preventDefault();
      renderReport();
    });
    ['report-region', 'report-from', 'report-to'].forEach((id) => {
      const control = byId(id);
      if (control) control.addEventListener('change', renderReport);
    });
    document.querySelectorAll('[data-action="report-reset"]').forEach((button) => {
      button.addEventListener('click', () => {
        if (byId('report-region')) byId('report-region').value = 'all';
        if (byId('report-from')) byId('report-from').value = '';
        if (byId('report-to')) byId('report-to').value = '';
        renderReport();
      });
    });
    const exportCsv = document.querySelector('[data-action="report-csv"]');
    if (exportCsv) exportCsv.addEventListener('click', () => {
      const rows = reportRows.map((row) => [row.date, row.location, row.rainfall24, row.rainfall72, row.moisture, row.recordType, row.id]);
      downloadCsv('terrasentinel-sample-report.csv', ['Sample date', 'Location', '24h rainfall (mm)', '72h rainfall (mm)', 'Moisture index', 'Record type', 'Record ID'], rows);
    });
    const print = document.querySelector('[data-action="report-print"]');
    if (print) print.addEventListener('click', () => window.print());
  }

  function initProfile() {
    const profileForm = byId('profile-form');
    const profileName = byId('profile-name');
    const profileEmail = byId('profile-email');
    const saved = readStore(STORAGE.profile);
    if (saved) {
      try {
        const profile = JSON.parse(saved);
        if (profileName && typeof profile.name === 'string') profileName.value = profile.name;
        if (profileEmail && typeof profile.email === 'string') profileEmail.value = profile.email;
        if (!isSupabaseConfigured() && typeof profile.name === 'string' && profile.name.trim()) {
          const cleanName = profile.name.trim();
          const headerName = document.querySelector('.workspace-profile__name');
          const avatar = document.querySelector('.workspace-profile__avatar');
          if (headerName) headerName.textContent = cleanName;
          if (avatar) avatar.textContent = cleanName.split(/\s+/).slice(0, 2).map((part) => part.charAt(0).toUpperCase()).join('');
        }
      } catch (error) {
        console.warn('TerraSentinel: saved local profile preferences were invalid.', error);
      }
    }
    if (profileForm) profileForm.addEventListener('submit', (event) => {
      event.preventDefault();
      if (!profileForm.reportValidity()) return;
      const name = profileName.value.trim() || 'Demo analyst';
      const email = profileEmail.value.trim();
      const status = byId('profile-save-status');
      const savedSuccessfully = writeStore(STORAGE.profile, JSON.stringify({ name, email }));
      const headerName = document.querySelector('.workspace-profile__name');
      const avatar = document.querySelector('.workspace-profile__avatar');
      if (headerName) headerName.textContent = name;
      if (avatar) avatar.textContent = name.split(/\s+/).slice(0, 2).map((part) => part.charAt(0).toUpperCase()).join('');
      if (status) status.textContent = savedSuccessfully
        ? 'Preferences saved in this browser only. They are not tied to an authenticated account.'
        : 'Preferences changed for this session, but browser storage is unavailable.';
    });
  }

  function readFeedbackItems() {
    const raw = readStore(STORAGE.feedback);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      console.warn('TerraSentinel: could not parse saved feedback items.', error);
      return [];
    }
  }

  function renderFeedbackList() {
    const container = byId('workspace-feedback-list');
    const clearBtn = byId('workspace-feedback-clear');
    if (!container) return;
    const items = readFeedbackItems();
    if (clearBtn) clearBtn.hidden = items.length === 0;
    if (!items.length) {
      container.innerHTML = '<div class="workspace-empty-state">No feedback notes submitted yet. Use the form to record your observations.</div>';
      return;
    }
    container.innerHTML = items.map((item) => {
      const stars = '★'.repeat(Math.max(1, Math.min(5, Number(item.rating) || 4))) + '☆'.repeat(Math.max(0, 5 - (Number(item.rating) || 4)));
      const author = item.name ? escapeHtml(item.name) : 'Anonymous';
      const timeLabel = item.createdAt ? new Date(item.createdAt).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'Recent';
      return `<article class="workspace-feedback-item">
        <div class="workspace-feedback-item__head">
          <div class="workspace-feedback-item__badges">
            <span class="workspace-feedback-stars" aria-label="${Number(item.rating) || 4} out of 5 stars">${stars}</span>
            <span class="demo-badge">${escapeHtml(item.category || 'General')}</span>
            ${item.corridor ? `<span class="workspace-alert-chip">${escapeHtml(item.corridor)}</span>` : ''}
          </div>
          <button type="button" class="workspace-feedback-delete" data-feedback-delete="${escapeHtml(item.id)}" aria-label="Delete feedback note">×</button>
        </div>
        <p>${escapeHtml(item.message || '')}</p>
        <div class="workspace-feedback-item__meta">
          <span>${author}${item.email ? ` · ${escapeHtml(item.email)}` : ''}</span>
          <span>${escapeHtml(timeLabel)}</span>
        </div>
      </article>`;
    }).join('');
    container.querySelectorAll('[data-feedback-delete]').forEach((button) => {
      button.addEventListener('click', () => {
        const next = readFeedbackItems().filter((entry) => entry.id !== button.dataset.feedbackDelete);
        writeStore(STORAGE.feedback, JSON.stringify(next));
        renderFeedbackList();
      });
    });
  }

  function initFeedback() {
    const form = byId('workspace-feedback-form');
    if (!form) return;
    let selectedRating = 4;
    const ratingButtons = Array.from(document.querySelectorAll('#workspace-feedback-rating [data-rating]'));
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

    const savedProfile = readStore(STORAGE.profile);
    if (savedProfile) {
      try {
        const profile = JSON.parse(savedProfile);
        if (byId('workspace-feedback-name') && !byId('workspace-feedback-name').value && profile.name) {
          byId('workspace-feedback-name').value = profile.name;
        }
        if (byId('workspace-feedback-email') && !byId('workspace-feedback-email').value && profile.email) {
          byId('workspace-feedback-email').value = profile.email;
        }
      } catch {}
    }

    const clearBtn = byId('workspace-feedback-clear');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        writeStore(STORAGE.feedback, JSON.stringify([]));
        renderFeedbackList();
      });
    }

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const messageEl = byId('workspace-feedback-message');
      const statusEl = byId('workspace-feedback-status');
      const message = messageEl ? messageEl.value.trim() : '';
      if (message.length < 5) {
        if (statusEl) {
          statusEl.hidden = false;
          statusEl.className = 'workspace-feedback-status is-error';
          statusEl.textContent = 'Please enter at least 5 characters of feedback before submitting.';
        }
        if (messageEl) messageEl.focus();
        return;
      }
      const entry = {
        id: `fb-${Date.now()}`,
        rating: selectedRating,
        category: byId('workspace-feedback-category') ? byId('workspace-feedback-category').value : 'General',
        corridor: byId('workspace-feedback-corridor') ? byId('workspace-feedback-corridor').value : 'General workspace',
        name: byId('workspace-feedback-name') ? byId('workspace-feedback-name').value.trim() : '',
        email: byId('workspace-feedback-email') ? byId('workspace-feedback-email').value.trim() : '',
        message,
        createdAt: new Date().toISOString()
      };
      const items = [entry, ...readFeedbackItems()].slice(0, 50);
      const saved = writeStore(STORAGE.feedback, JSON.stringify(items));
      if (messageEl) messageEl.value = '';
      if (statusEl) {
        statusEl.hidden = false;
        statusEl.className = 'workspace-feedback-status is-success';
        statusEl.textContent = saved
          ? 'Thank you — your feedback note has been saved to this browser.'
          : 'Thank you — note recorded for this view (browser storage unavailable).';
      }
      renderFeedbackList();
    });
    renderFeedbackList();
  }

  function initThemeSync() {
    const button = byId('theme-toggle');
    if (!button) return;
    button.addEventListener('click', () => {
      window.setTimeout(() => {
        analyticsCharts.forEach((chart) => {
          const text = getChartTextColor();
          if (chart.options.scales && chart.options.scales.x) chart.options.scales.x.ticks.color = text;
          if (chart.options.scales && chart.options.scales.y) {
            chart.options.scales.y.ticks.color = text;
            chart.options.scales.y.grid.color = document.documentElement.getAttribute('data-theme') === 'dark' ? 'rgba(246,245,240,.1)' : 'rgba(27,32,30,.08)';
          }
          chart.update('none');
        });
        if (reportChart) renderReport();
      }, 0);
    });
  }

  function initActivity() {
    const list = byId('dashboard-activity-list');
    if (!list) return;
    list.innerHTML = [
      ['Sample observation set loaded for three corridors.', 'Demo dataset'],
      ['Alert workflow initialized with simulated records.', 'This browser'],
      ['Prediction service status checked: not connected.', 'Configuration']
    ].map(([message, time]) => `<li><span>${message}</span><small>${time}</small></li>`).join('');
  }

  function bindKeyboardLocationSelection() {
    document.querySelectorAll('.platform-observation-row[data-corridor]').forEach((row) => {
      row.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          selectLocation(row.dataset.corridor);
          if (window.location.hash !== '#map') window.location.hash = 'map';
        }
      });
    });
  }

  function showAuthFailure() {
    document.body.classList.remove('auth-pending');
    document.body.classList.add('auth-blocked');
    const overlay = document.createElement('div');
    overlay.className = 'workspace-auth-overlay';
    overlay.innerHTML = '<section role="alert"><h1>Session verification unavailable</h1><p>TerraSentinel could not verify your account with Supabase. Check your connection and try again.</p><button type="button">Retry</button></section>';
    overlay.querySelector('button').addEventListener('click', () => window.location.reload());
    document.body.appendChild(overlay);
  }

  function bindAuthenticatedActions(clients) {
    const signOutButtons = document.querySelectorAll('[data-action="sign-out"]');
    signOutButtons.forEach((signOutButton) => {
      signOutButton.hidden = false;
      signOutButton.addEventListener('click', async () => {
        signOutButtons.forEach((btn) => { btn.disabled = true; });
        try {
          const results = await Promise.all(clients.map((client) => client.auth.signOut()));
          const failed = results.find((result) => result.error);
          if (failed) throw failed.error;
          window.location.replace('/auth.html?mode=signup');
        } catch (error) {
          console.error('TerraSentinel: could not sign out from Supabase.', error);
          signOutButtons.forEach((btn) => { btn.disabled = false; });
          window.alert('Sign-out could not be completed. Check your connection and try again.');
        }
      });
    });
    clients.forEach((client) => {
      client.auth.onAuthStateChange((event) => {
        if (event === 'SIGNED_OUT') window.location.replace('/auth.html?mode=signup');
      });
    });
  }

  function bindDemoSignOut() {
    const signOutButtons = document.querySelectorAll('[data-action="sign-out"]');
    signOutButtons.forEach((signOutButton) => {
      signOutButton.hidden = false;
      signOutButton.addEventListener('click', () => {
        try {
          window.localStorage.removeItem(STORAGE.profile);
        } catch (error) {
          console.warn('TerraSentinel: could not clear active profile on sign out.', error);
        }
        window.location.replace('/auth.html');
      });
    });
  }

  async function startWorkspace() {
    if (!isSupabaseConfigured()) {
      init();
      bindDemoSignOut();
      return;
    }
    document.body.classList.add('auth-pending');
    try {
      const clients = [getSupabaseClient(true), getSupabaseClient(false)].filter(Boolean);
      let authenticatedUser = null;
      for (const client of clients) {
        const { data, error } = await client.auth.getSession();
        if (error) throw error;
        if (!data.session) continue;
        const verified = await client.auth.getUser(data.session.access_token);
        if (verified.error) {
          if (verified.error.status === 401) {
            await client.auth.signOut();
            continue;
          }
          throw verified.error;
        }
        authenticatedUser = verified.data.user;
        if (authenticatedUser) break;
      }

      if (!authenticatedUser) {
        window.location.replace('/auth.html?next=%2Fplatform.html');
        return;
      }

      const displayName = authenticatedUser.user_metadata && authenticatedUser.user_metadata.full_name
        ? authenticatedUser.user_metadata.full_name
        : authenticatedUser.email || 'TerraSentinel user';
      const nameElement = document.querySelector('.workspace-profile__name');
      const avatar = document.querySelector('.workspace-profile__avatar');
      if (nameElement) nameElement.textContent = displayName;
      if (avatar) avatar.textContent = displayName.split(/\s+/).slice(0, 2).map((part) => part.charAt(0).toUpperCase()).join('');
      document.body.classList.remove('auth-pending');
      init();
      bindAuthenticatedActions(clients);
    } catch (error) {
      console.error('TerraSentinel: session verification failed.', error);
      showAuthFailure();
    }
  }

  function init() {
    locations = readLocations();
    if (!locations.length) {
      console.error('TerraSentinel: no valid sample corridor rows were found; workspace data views cannot be initialized.');
    }
    historyRows = buildHistoryRows();
    alertStates = getAlertStates();
    populateSelects();
    initNavigation();
    setupMapFilters();
    buildPrediction();
    bindAnalyticsFilters();
    bindAlertFilters();
    renderAlerts();
    renderDashboardAlerts();
    bindHistory();
    renderHistory();
    bindReport();
    renderReport();
    initProfile();
    initFeedback();
    initThemeSync();
    initActivity();
    bindKeyboardLocationSelection();
    if (locations[0]) selectLocation(locations[0].id, false);

    document.querySelectorAll('[data-workspace-link="map"]').forEach((link) => {
      link.addEventListener('click', () => window.setTimeout(() => selectLocation(selectedLocationId || locations[0].id), 100));
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startWorkspace, { once: true });
  else startWorkspace();
})();
