/**
 * KaBuyo admin console.
 *
 * Pages: public/admin/index.html · public/css/admin.css
 * Frames: inventory 8095:3152 · reservations 8097:3888 · test drives 8098:4398
 *
 * Rules:
 * 1. The server is the only source of truth. Every number comes from
 *    /api/admin/*, which reads the SQL views.
 * 2. An action reloads the screen it changed. No optimistic UI on a money page.
 * 3. Nothing renders for a non-admin, and the API refuses them anyway.
 */
(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const api = () => window.KabuyoApi;

  const state = {
    view: 'overview',
    metricMode: 'value',
    kpis: null,
    charts: null,
    images: {},
    cars: [],
    carPage: 1,
    carPerPage: 8,
    reservations: [],
    resPage: 1,
    resPerPage: 6,
    resSelected: null,
    testDrives: [],
    tdMonth: new Date(),
    tdFilter: 'active',
    tdDay: null,
    tdSelected: null,
    chartInstances: {},
    editId: null,
  };

  /* ── small helpers ───────────────────────────────────────────────────── */

  const esc = KabuyoApi.escapeHtml;
  const peso = KabuyoApi.formatPeso;
  const dateLabel = (iso) =>
    KabuyoApi.formatDate(iso, { day: '2-digit', month: 'short', year: 'numeric' });
  const shortDate = (iso) =>
    KabuyoApi.formatDate(iso, { day: '2-digit', month: 'short', year: '2-digit' });

  function monthName(month) {
    const [year, mon] = String(month).split('-');
    if (!year || !mon) return month;
    return new Intl.DateTimeFormat('en-PH', { month: 'short', year: '2-digit' }).format(
      new Date(Number(year), Number(mon) - 1, 1)
    );
  }

  let toastTimer = null;
  function toast(message, kind) {
    const box = $('toast');
    if (!box) return;
    box.textContent = message;
    box.className = 'toast is-visible' + (kind === 'error' ? ' is-error' : '');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      box.className = 'toast';
    }, 3000);
  }

  const STATUS_TONE = {
    available: 'is-good',
    active: 'is-good',
    confirmed: 'is-good',
    verified: 'is-good',
    published: 'is-good',
    replied: 'is-good',
    requested: 'is-warn',
    pending: 'is-warn',
    reserved: 'is-warn',
    inspection: 'is-warn',
    sold: 'is-info',
    completed: 'is-info',
    listed: 'is-info',
    cancelled: 'is-bad',
    rejected: 'is-bad',
    expired: 'is-neutral',
    hidden: 'is-neutral',
    new: 'is-warn',
    closed: 'is-neutral',
  };

  const STATUS_WORD = {
    available: 'Available',
    reserved: 'Reserved',
    sold: 'Sold',
    hidden: 'Hidden',
    active: 'Holding',
    completed: 'Finished',
    cancelled: 'Cancelled',
    expired: 'Expired',
    requested: 'Waiting',
    confirmed: 'Confirmed',
    pending: 'Waiting',
    inspection: 'Checking',
    verified: 'Approved',
    rejected: 'Rejected',
    listed: 'Listed',
    new: 'New',
    replied: 'Replied',
    closed: 'Closed',
    published: 'Live',
  };

  function pill(status) {
    return (
      '<span class="pill ' +
      (STATUS_TONE[status] || 'is-neutral') +
      '">' +
      esc(STATUS_WORD[status] || status) +
      '</span>'
    );
  }

  function iconButton(icon, action, id, label, isDanger) {
    const phClass = icon.startsWith('ph-') ? icon : 'ph-' + icon;
    const dangerClass = isDanger ? ' is-danger' : '';
    return (
      '<button type="button" class="row-btn' +
      dangerClass +
      '" data-action="' +
      action +
      '" data-id="' +
      esc(id) +
      '" aria-label="' +
      esc(label) +
      '" title="' +
      esc(label) +
      '">' +
      '<i class="ph ' +
      phClass +
      '" aria-hidden="true"></i></button>'
    );
  }

  function textButton(label, action, id, primary) {
    return (
      '<button type="button" class="row-btn row-btn--text' +
      (primary ? ' is-primary' : '') +
      '" data-action="' +
      action +
      '" data-id="' +
      esc(id) +
      '">' +
      esc(label) +
      '</button>'
    );
  }

  function kpiCard(card) {
    const iconHtml = card.icon
      ? '<div class="kpi-icon-wrap"><i class="ph ' + esc(card.icon) + '"></i></div>'
      : '';
    const badgeHtml = card.badge
      ? '<span class="kpi-trend-pill ' +
        esc(card.badgeTone || 'is-neutral') +
        '">' +
        esc(card.badge) +
        '</span>'
      : '';
    const jumpAttrs = card.jumpView
      ? ' data-jump-view="' +
        esc(card.jumpView) +
        '"' +
        (card.jumpSelector ? ' data-jump-selector="' + esc(card.jumpSelector) + '"' : '') +
        ' tabindex="0" role="button"'
      : '';
    return (
      '<article class="kpi' +
      (card.jumpView ? ' is-clickable' : '') +
      '"' +
      jumpAttrs +
      '>' +
      '<div class="kpi-head">' +
      '<span class="label">' +
      esc(card.label) +
      '</span>' +
      iconHtml +
      '</div>' +
      '<div class="kpi-body">' +
      '<span class="value">' +
      esc(card.value) +
      (card.unit ? '<small>' + esc(card.unit) + '</small>' : '') +
      '</span>' +
      badgeHtml +
      '</div>' +
      (card.hint ? '<span class="hint">' + esc(card.hint) + '</span>' : '') +
      '</article>'
    );
  }

  function renderKpis(target, cards) {
    const node = $(target);
    if (node) node.innerHTML = cards.map(kpiCard).join('');
  }

  /* ── charts ──────────────────────────────────────────────────────────── */

  const AXIS = {
    x: {
      grid: { color: 'rgba(255,255,255,0.04)', drawTicks: false },
      ticks: { color: '#8e959e', padding: 10, font: { family: 'Inter', size: 10 } },
      border: { display: false },
    },
    y: {
      beginAtZero: true,
      grid: { color: 'rgba(255,255,255,0.04)', drawTicks: false },
      ticks: { color: '#8e959e', padding: 10, font: { family: 'Inter', size: 10 } },
      border: { display: false },
    },
  };

  const plugin3dLine = {
    id: 'kabuyo3dLine',
    beforeDatasetsDraw(chart) {
      const { ctx } = chart;
      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.72)';
      ctx.shadowBlur = 14;
      ctx.shadowOffsetY = 8;
    },
    afterDatasetsDraw(chart) {
      const { ctx } = chart;
      ctx.restore();
      const meta = chart.getDatasetMeta(0);
      if (!meta || !meta.data) return;
      ctx.save();
      meta.data.forEach((pt) => {
        const g = ctx.createRadialGradient(pt.x - 1.5, pt.y - 1.5, 0.5, pt.x, pt.y, 4.5);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.65, '#cbd5e1');
        g.addColorStop(1, '#475569');
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 4.2, 0, Math.PI * 2);
        ctx.fillStyle = g;
        ctx.fill();
      });
      ctx.restore();
    },
  };

  const plugin3dBars = {
    id: 'kabuyo3dBars',
    beforeDatasetsDraw(chart) {
      const { ctx } = chart;
      const meta = chart.getDatasetMeta(0);
      if (!meta || !meta.data) return;
      ctx.save();
      meta.data.forEach((bar) => {
        const left = Math.min(bar.base, bar.x);
        const width = Math.abs(bar.x - bar.base);
        if (width < 2) return;
        const top = bar.y - bar.height / 2;
        const h = bar.height;
        const depth = 5;

        // Cast shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
        ctx.beginPath();
        ctx.roundRect(left + 2, top + depth + 2, width, h, 6);
        ctx.fill();

        // 3D bottom extrusion face
        ctx.fillStyle = 'rgba(20, 23, 30, 0.92)';
        ctx.beginPath();
        ctx.moveTo(left + 4, top + h);
        ctx.lineTo(left + width, top + h);
        ctx.lineTo(left + width + depth, top + h + depth);
        ctx.lineTo(left + 4 + depth, top + h + depth);
        ctx.closePath();
        ctx.fill();

        // 3D right side bevel
        ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
        ctx.beginPath();
        ctx.moveTo(left + width, top + 2);
        ctx.lineTo(left + width + depth, top + 2 + depth);
        ctx.lineTo(left + width + depth, top + h + depth);
        ctx.lineTo(left + width, top + h);
        ctx.closePath();
        ctx.fill();
      });
      ctx.restore();
    },
    afterDatasetsDraw(chart) {
      const { ctx } = chart;
      const meta = chart.getDatasetMeta(0);
      if (!meta || !meta.data) return;
      ctx.save();
      meta.data.forEach((bar) => {
        const left = Math.min(bar.base, bar.x);
        const width = Math.abs(bar.x - bar.base);
        if (width < 8) return;
        const top = bar.y - bar.height / 2;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(left + 6, top + 0.5);
        ctx.lineTo(left + width - 6, top + 0.5);
        ctx.stroke();
      });
      ctx.restore();
    },
  };

  const plugin3dDonut = {
    id: 'kabuyo3dDonut',
    beforeDatasetsDraw(chart) {
      const { ctx } = chart;
      const meta = chart.getDatasetMeta(0);
      if (!meta || !meta.data || !meta.data.length) return;
      const depth = 7;
      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 10;
      meta.data.forEach((arc) => {
        if (arc.circumference <= 0) return;
        ctx.beginPath();
        ctx.arc(arc.x, arc.y + depth, arc.outerRadius, arc.startAngle, arc.endAngle);
        ctx.arc(arc.x, arc.y + depth, arc.innerRadius, arc.endAngle, arc.startAngle, true);
        ctx.closePath();
        ctx.fillStyle = 'rgba(18, 21, 27, 0.95)';
        ctx.fill();
      });
      ctx.restore();
    },
  };

  const GLASS_TOOLTIP = {
    backgroundColor: 'rgba(12, 14, 18, 0.94)',
    titleColor: '#ffffff',
    titleFont: { family: 'Manrope', size: 12, weight: '700' },
    bodyColor: '#cbd5e1',
    bodyFont: { family: 'Inter', size: 11 },
    borderColor: 'rgba(255, 255, 255, 0.12)',
    borderWidth: 1,
    padding: 10,
    boxPadding: 6,
    cornerRadius: 8,
    displayColors: true,
  };

  function drawChart(key, canvasId, config) {
    if (typeof Chart === 'undefined') return;
    const canvas = $(canvasId);
    if (!canvas) return;
    if (state.chartInstances[key]) state.chartInstances[key].destroy();
    state.chartInstances[key] = new Chart(canvas, config);
    if (typeof ResizeObserver !== 'undefined' && !canvas.dataset.resizeObserved) {
      canvas.dataset.resizeObserved = '1';
      const ro = new ResizeObserver(() => {
        if (state.chartInstances[key]) state.chartInstances[key].resize();
      });
      if (canvas.parentElement) ro.observe(canvas.parentElement);
    }
  }

  function renderOverviewCharts(charts) {
    if (typeof Chart === 'undefined') return;

    const isValue = state.metricMode === 'value';

    // 1. Sales Velocity (Area line chart)
    const sales = charts.sales || [];
    const salesCanvas = $('ov-sales');
    let salesFill = 'rgba(255,255,255,0.06)';
    if (salesCanvas) {
      const ctx = salesCanvas.getContext('2d');
      const grad = ctx.createLinearGradient(0, 0, 0, 240);
      grad.addColorStop(0, 'rgba(255, 255, 255, 0.25)');
      grad.addColorStop(0.5, 'rgba(255, 255, 255, 0.08)');
      grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      salesFill = grad;
    }

    drawChart('sales', 'ov-sales', {
      type: 'line',
      data: {
        labels: sales.length ? sales.map((row) => monthName(row.month)) : ['No sales recorded'],
        datasets: [
          {
            label: isValue ? 'Revenue (₱)' : 'Deals Closed (Units)',
            data: sales.map((row) => (isValue ? row.revenue : row.deals)),
            borderColor: '#ffffff',
            borderWidth: 2,
            backgroundColor: salesFill,
            fill: true,
            tension: 0.38,
            pointRadius: 3,
            pointBackgroundColor: '#ffffff',
            pointHoverRadius: 6,
            pointHoverBackgroundColor: '#ffffff',
            pointHoverBorderColor: '#0a0b0e',
            pointHoverBorderWidth: 2,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            ...GLASS_TOOLTIP,
            callbacks: {
              label: (ctx) => {
                const s = sales[ctx.dataIndex] || {};
                return isValue
                  ? ' Revenue: ' + peso(ctx.parsed.y) + ' (' + (s.deals || 0) + ' deals)'
                  : ' Deals: ' +
                      ctx.parsed.y +
                      ' units (' +
                      (s.revenueLabel || peso(s.revenue || 0)) +
                      ')';
              },
            },
          },
        },
        scales: {
          x: AXIS.x,
          y: {
            ...AXIS.y,
            ticks: {
              ...AXIS.y.ticks,
              callback: (val) => {
                if (!isValue) return Number.isInteger(val) ? val : '';
                if (val >= 1000000) return '₱' + (val / 1000000).toFixed(1) + 'M';
                if (val >= 1000) return '₱' + (val / 1000).toFixed(0) + 'k';
                return '₱' + val;
              },
            },
          },
        },
      },
      plugins: [plugin3dLine],
    });

    // 2. Conversion Funnel (Horizontal bars)
    const steps = (charts.funnel && charts.funnel.steps) || [];
    const funnelColors = [
      'rgba(255, 255, 255, 0.95)',
      'rgba(255, 255, 255, 0.75)',
      'rgba(255, 255, 255, 0.55)',
      'rgba(255, 255, 255, 0.38)',
      'rgba(255, 255, 255, 0.22)',
    ];

    drawChart('funnel', 'ov-funnel', {
      type: 'bar',
      data: {
        labels: steps.length ? steps.map((step) => step.label) : ['No activity yet'],
        datasets: [
          {
            label: 'Count',
            data: steps.map((step) => step.value),
            backgroundColor: steps.map((_, i) => funnelColors[i % funnelColors.length]),
            hoverBackgroundColor: '#ffffff',
            borderRadius: 6,
            borderSkipped: false,
          },
        ],
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            ...GLASS_TOOLTIP,
            callbacks: {
              label: (ctx) => {
                const val = ctx.parsed.x;
                const top = steps[0]?.value || 1;
                const pct = Math.round((val / top) * 100);
                const step = steps[ctx.dataIndex];
                const convText =
                  step?.rateFromPrevious !== null && step?.rateFromPrevious !== undefined
                    ? ' · ' + step.rateFromPrevious + '% from prev'
                    : '';
                return ' ' + val + ' units (' + pct + '% of listings' + convText + ')';
              },
            },
          },
        },
        scales: {
          x: AXIS.x,
          y: {
            ...AXIS.y,
            ticks: { color: '#cbd5e1', font: { family: 'Inter', size: 11, weight: '500' } },
          },
        },
      },
      plugins: [plugin3dBars],
    });

    // 3. Inventory Distribution (Donut Chart)
    const inv = charts.inventory || [];
    const invCanvas = $('ov-inventory');
    if (invCanvas && inv.length) {
      const statusMap = {
        available: { label: 'Available', color: '#ffffff' },
        reserved: { label: 'Reserved', color: 'rgba(255, 255, 255, 0.68)' },
        sold: { label: 'Sold', color: 'rgba(255, 255, 255, 0.38)' },
        hidden: { label: 'Hidden', color: 'rgba(255, 255, 255, 0.16)' },
      };
      drawChart('inventory', 'ov-inventory', {
        type: 'doughnut',
        data: {
          labels: inv.map((row) => row.label || statusMap[row.status]?.label || row.status),
          datasets: [
            {
              data: inv.map((row) => (isValue ? row.stockValue : row.listings)),
              backgroundColor: inv.map(
                (row) => statusMap[row.status]?.color || 'rgba(255, 255, 255, 0.3)'
              ),
              borderColor: '#0b0c0e',
              borderWidth: 2,
              hoverOffset: 4,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          layout: { padding: { top: 18, bottom: 8, left: 24, right: 24 } },
          cutout: '70%',
          plugins: {
            legend: {
              position: 'bottom',
              labels: {
                color: '#94a3b8',
                font: { family: 'Inter', size: 11 },
                boxWidth: 10,
                boxHeight: 10,
                borderRadius: 5,
                useBorderRadius: true,
                padding: 14,
              },
            },
            tooltip: {
              ...GLASS_TOOLTIP,
              callbacks: {
                label: (ctx) => {
                  const row = inv[ctx.dataIndex];
                  return isValue
                    ? ' ' +
                        ctx.label +
                        ': ' +
                        peso(ctx.parsed) +
                        ' (' +
                        (row?.listings || 0) +
                        ' units)'
                    : ' ' +
                        ctx.label +
                        ': ' +
                        ctx.parsed +
                        ' units (' +
                        (row?.stockValueLabel || peso(row?.stockValue || 0)) +
                        ')';
                },
              },
            },
          },
        },
        plugins: [
          plugin3dDonut,
          {
            id: 'donutNumericLabels',
            afterDatasetsDraw(chart) {
              const { ctx } = chart;
              const meta = chart.getDatasetMeta(0);
              if (!meta || !meta.data) return;
              ctx.save();
              ctx.font = '600 11px Inter, sans-serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              meta.data.forEach((arc, i) => {
                const raw = chart.data.datasets[0].data[i];
                if (!raw) return;
                const angle = (arc.startAngle + arc.endAngle) / 2;
                const r = arc.outerRadius + 18;
                const lx = arc.x + Math.cos(angle) * r;
                const ly = arc.y + Math.sin(angle) * r;
                ctx.fillStyle = '#e2e8f0';
                const labelText = isValue
                  ? '₱' + (raw >= 1e6 ? (raw / 1e6).toFixed(1) + 'M' : Number(raw).toLocaleString('en-PH'))
                  : String(raw);
                ctx.fillText(labelText, lx, ly);
              });
              ctx.restore();
            },
          },
        ],
      });
    }

    // 4. Top Brands (Horizontal Bar Chart)
    const topBrands = (charts.topBrands || []).slice(0, 5);
    const brandsCanvas = $('ov-brands');
    if (brandsCanvas && topBrands.length) {
      drawChart('brands', 'ov-brands', {
        type: 'bar',
        data: {
          labels: topBrands.map((b) => b.brand),
          datasets: [
            {
              label: isValue ? 'Stock Value (₱)' : 'Listings',
              data: topBrands.map((b) => (isValue ? b.listings * (b.avgPrice || 0) : b.listings)),
              backgroundColor: 'rgba(255, 255, 255, 0.45)',
              hoverBackgroundColor: '#ffffff',
              borderRadius: 6,
              borderSkipped: false,
            },
          ],
        },
        options: {
          indexAxis: 'y',
          responsive: true,
          maintainAspectRatio: false,
          layout: { padding: { right: 16 } },
          plugins: {
            legend: { display: false },
            tooltip: {
              ...GLASS_TOOLTIP,
              callbacks: {
                label: (ctx) => {
                  const b = topBrands[ctx.dataIndex];
                  return isValue
                    ? ' ' +
                        b.brand +
                        ': ' +
                        peso(ctx.parsed.x) +
                        ' (' +
                        b.listings +
                        ' listings · Avg ' +
                        (b?.avgPriceLabel || peso(b?.avgPrice || 0)) +
                        ')'
                    : ' ' +
                        ctx.parsed.x +
                        ' listings · Avg: ' +
                        (b?.avgPriceLabel || peso(b?.avgPrice || 0));
                },
              },
            },
          },
          scales: {
            x: {
              ...AXIS.x,
              ticks: {
                ...AXIS.x.ticks,
                callback: (val) => {
                  if (!isValue) return Number.isInteger(val) ? val : '';
                  if (val >= 1000000) return '₱' + (val / 1000000).toFixed(1) + 'M';
                  if (val >= 1000) return '₱' + (val / 1000).toFixed(0) + 'k';
                  return '₱' + val;
                },
              },
            },
            y: {
              ...AXIS.y,
              ticks: { color: '#cbd5e1', font: { family: 'Inter', size: 11, weight: '500' } },
            },
          },
        },
        plugins: [plugin3dBars],
      });
    }
  }

  /* ── data ────────────────────────────────────────────────────────────── */

  async function loadSummary() {
    const data = await api().admin.summary();
    state.kpis = data.kpis;
    state.charts = data.charts;

    renderKpis('ov-kpis', [
      {
        label: 'Listed cars',
        value: data.kpis.listed,
        hint:
          (data.kpis.available || 0) +
          ' ready to buy · ' +
          (data.kpis.availableValueLabel || peso(data.kpis.availableValue || 0)) +
          ' total value',
        icon: 'ph-car',
        badge: data.kpis.available + ' available',
        badgeTone: 'is-good',
        jumpView: 'inventory',
      },
      {
        label: 'Active 48h holds',
        value: data.kpis.activeHolds,
        hint: peso(data.kpis.depositsHeld) + ' held in buyer deposits',
        icon: 'ph-hourglass-high',
        badge: '48h Hold',
        badgeTone: data.kpis.activeHolds > 0 ? 'is-warn' : 'is-neutral',
        jumpView: 'reservations',
      },
      {
        label: 'Completed sales',
        value: data.kpis.completedSales,
        hint: peso(data.kpis.revenue) + ' total sales closed',
        icon: 'ph-trend-up',
        badge: peso(data.kpis.revenue),
        badgeTone: 'is-good',
        jumpView: 'reservations',
      },
      {
        label: 'Avg. sale price',
        value: data.kpis.atvLabel || peso(data.kpis.atv || 0),
        hint:
          (data.kpis.sellThrough !== null && data.kpis.sellThrough !== undefined
            ? data.kpis.sellThrough + '%'
            : '0%') + ' of listed cars sold',
        icon: 'ph-chart-line-up',
        badge:
          (data.kpis.sellThrough !== null && data.kpis.sellThrough !== undefined
            ? data.kpis.sellThrough + '%'
            : '0%') + ' sold',
        badgeTone: 'is-good',
      },
      {
        label: 'Action queue',
        value:
          data.kpis.newTestDrives +
          data.kpis.pendingConsignments +
          data.kpis.newInquiries +
          data.kpis.pendingReviews,
        hint: 'Test drives, consignments, inquiries and reviews',
        icon: 'ph-bell-ringing',
        badge:
          data.kpis.newTestDrives +
            data.kpis.pendingConsignments +
            data.kpis.newInquiries +
            data.kpis.pendingReviews >
          0
            ? 'Action required'
            : 'All clear',
        badgeTone:
          data.kpis.newTestDrives +
            data.kpis.pendingConsignments +
            data.kpis.newInquiries +
            data.kpis.pendingReviews >
          0
            ? 'is-warn'
            : 'is-good',
      },
    ]);

    renderKpis('inv-kpis', [
      {
        label: 'All cars',
        value: data.kpis.listed,
        hint: 'In the system right now',
        icon: 'ph-car',
      },
      {
        label: 'Ready to sell',
        value: data.kpis.available,
        hint: 'On the website',
        icon: 'ph-check-circle',
        badge: 'Retail',
        badgeTone: 'is-good',
      },
      {
        label: 'On hold',
        value: data.kpis.reserved,
        hint: 'Deposit paid, 48 hours',
        icon: 'ph-hourglass-high',
        badge: 'Reserved',
        badgeTone: 'is-warn',
      },
      {
        label: 'Sold',
        value: data.kpis.sold,
        hint: 'Handed over',
        icon: 'ph-check-square-offset',
        badge: 'Sold',
        badgeTone: 'is-info',
      },
    ]);

    renderKpis('res-kpis', [
      {
        label: 'All reservations',
        value: data.kpis.activeHolds + data.kpis.completedSales,
        hint: 'Holding or finished',
        icon: 'ph-calendar-check',
      },
      {
        label: 'Holding now',
        value: data.kpis.activeHolds,
        hint: '48-hour clock running',
        icon: 'ph-hourglass-high',
        badge: '48h Active',
        badgeTone: 'is-warn',
      },
      {
        label: 'Deposits held',
        value: peso(data.kpis.depositsHeld),
        hint: 'Protected customer deposits',
        icon: 'ph-shield-check',
        badge: 'Safe Hold',
        badgeTone: 'is-good',
      },
    ]);

    renderTodo(data.kpis);
    setCounts(data.kpis);

    if (state.view === 'overview' && state.charts) renderOverviewCharts(state.charts);
  }

  function setCounts(kpis) {
    const set = (id, value) => {
      const node = $(id);
      if (!node) return;
      node.textContent = String(value || '');
      node.classList.toggle('is-zero', !value);
    };
    set('count-reservations', kpis.activeHolds);
    set('count-testdrives', kpis.newTestDrives);
    set('count-sellers', kpis.pendingConsignments);
  }

  function renderTodo(kpis) {
    const rows = [
      {
        count: kpis.newTestDrives,
        label: 'Test drive requests waiting for review and confirmation',
        view: 'testdrives',
        icon: 'ph-calendar-check',
        priority: 'high',
      },
      {
        count: kpis.pendingConsignments,
        label: 'Seller car offers waiting for price review',
        view: 'sellers',
        icon: 'ph-tag',
        priority: 'high',
      },
    ];

    const open = rows.filter((row) => row.count > 0);
    const node = $('ov-todo');

    if (!open.length) {
      node.innerHTML =
        '<div class="todo-item is-clear"><i class="ph ph-check-circle" style="color: #34d399; font-size: 18px;"></i><span style="color: #94a3b8; font-size: 13px;">Nothing is waiting. All action queues are completely up to date.</span></div>';
      return;
    }

    node.innerHTML = open
      .map(
        (row) =>
          '<a class="todo-item" href="#' +
          esc(row.view) +
          '" data-view="' +
          esc(row.view) +
          '">' +
          '<div class="todo-priority ' +
          esc(row.priority) +
          '"></div>' +
          '<div class="todo-text">' +
          '<strong>' +
          esc(row.count) +
          ' ' +
          (row.count === 1 ? 'task' : 'tasks') +
          ' · ' +
          esc(row.label) +
          '</strong>' +
          '</div>' +
          '<span class="todo-action-badge">Review <i class="ph ph-arrow-right"></i></span></a>'
      )
      .join('');
  }

  async function loadImages() {
    try {
      const rows = await api().cars.list({ limit: 60 });
      const items = rows.items || rows || [];
      items.forEach((car) => {
        if (car && car.primaryImage) state.images[car.id] = car.primaryImage;
      });
    } catch (error) {
      /* pictures are decoration; the page works without them */
    }
  }

  const thumbFor = (carId) => {
    const raw = state.images[carId];
    if (!raw) return '/assets/cars/cutouts/car-innova.png?v=2';
    const resolved =
      window.KabuyoApi && window.KabuyoApi.cache ? window.KabuyoApi.cache.toCutoutUrl(raw) : raw;
    if (resolved.startsWith('http://') || resolved.startsWith('https://') || resolved.startsWith('/')) {
      return resolved;
    }
    return '/' + resolved;
  };

  /* ── inventory ───────────────────────────────────────────────────────── */

  function carMatches(car) {
    const term = ($('inv-search').value || '').trim().toLowerCase();
    if (!term) return true;
    return [car.title, car.brand, car.model, car.stockNo, car.variant]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(term));
  }

  function sortRows(rows, sortState) {
    if (!sortState || !sortState.key) return rows;
    const dir = sortState.dir === 'desc' ? -1 : 1;
    const key = sortState.key;
    return rows.slice().sort((a, b) => {
      const av = a[key];
      const bv = b[key];
      if (av === bv) return 0;
      if (av === null || av === undefined) return 1;
      if (bv === null || bv === undefined) return -1;
      if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * dir;
      return String(av).localeCompare(String(bv)) * dir;
    });
  }

  function renderInventory() {
    const rows = sortRows(state.cars.filter(carMatches), state.invSort);
    const per = state.carPerPage;
    const pages = Math.max(1, Math.ceil(rows.length / per));
    if (state.carPage > pages) state.carPage = pages;
    const start = (state.carPage - 1) * per;
    const slice = rows.slice(start, start + per);

    const statusText = $('inv-status').value
      ? $('inv-status').selectedOptions[0].textContent.toLowerCase()
      : 'all cars';
    const searchTerm = $('inv-search').value.trim();

    $('inv-query').textContent =
      'Showing ' + statusText + (searchTerm ? ' matching "' + searchTerm + '"' : '');
    $('inv-count').textContent = rows.length
      ? start + 1 + '–' + (start + slice.length) + ' of ' + rows.length
      : '0 cars';

    const body = $('inv-body');
    if (!slice.length) {
      body.innerHTML =
        '<tr class="empty-row"><td colspan="9">No cars match that. Try another word or reset.</td></tr>';
    } else {
      body.innerHTML = slice
        .map(
          (car) =>
            '<tr>' +
            '<td data-label="Car"><div class="unit-cell">' +
            '<img class="unit-thumb" src="' +
            esc(thumbFor(car.id)) +
            '" alt="" loading="lazy" onerror="this.onerror=null;this.src=\'/assets/cars/car-innova.png\';">' +
            '<div><span class="unit-name">' +
            esc(car.title) +
            '</span>' +
            '<span class="unit-meta">' +
            esc(car.brand) +
            ' · ' +
            esc(car.bodyLabel) +
            '</span></div></div></td>' +
            '<td class="num" data-label="Stock #">' +
            esc(car.stockNo) +
            '</td>' +
            '<td class="num" data-label="Year">' +
            esc(car.year) +
            '</td>' +
            '<td class="num" data-label="Price">' +
            esc(car.priceLabel) +
            '</td>' +
            '<td data-label="Gearbox">' +
            esc(car.transmissionLabel) +
            '<span class="cell-muted">' +
            esc(car.fuelLabel) +
            '</span></td>' +
            '<td class="num" data-label="Mileage">' +
            esc(car.mileageLabel) +
            '</td>' +
            '<td data-label="Status">' +
            pill(car.status) +
            '</td>' +
            '<td class="num" data-label="Added">' +
            esc(shortDate(car.createdAt)) +
            '</td>' +
            '<td class="ta-right" data-label="Actions"><div class="row-actions">' +
            '<a class="row-btn" href="../car-details.html?carId=' +
            encodeURIComponent(car.id) +
            '" target="_blank" rel="noopener" aria-label="Open the public page" title="Open the public page">' +
            '<i class="ph ph-arrow-square-out" aria-hidden="true"></i></a>' +
            iconButton('pencil-simple', 'car-edit', car.id, 'Edit vehicle') +
            (car.status !== 'hidden'
              ? iconButton('eye-slash', 'car-hide', car.id, 'Hide listing', true)
              : '') +
            '</div></td></tr>'
        )
        .join('');
    }

    renderPager('inv-pager', state.carPage, pages, (page) => {
      state.carPage = page;
      renderInventory();
    });
  }

  async function loadInventory() {
    const params = {};
    if ($('inv-status').value) params.status = $('inv-status').value;
    const carData = await api().admin.cars(params);
    state.cars =
      carData && Array.isArray(carData.items)
        ? carData.items
        : Array.isArray(carData)
          ? carData
          : [];
    state.carPage = 1;
    renderInventory();
  }

  async function exportCars() {
    if (!state.cars.length) await loadInventory();
    const rows = state.cars.filter(carMatches);
    const header = [
      'Stock',
      'Car',
      'Brand',
      'Model',
      'Year',
      'Price',
      'Gearbox',
      'Fuel',
      'Mileage',
      'Status',
    ];
    const lines = [header.join(',')].concat(
      rows.map((car) =>
        [
          car.stockNo,
          car.title,
          car.brand,
          car.model,
          car.year,
          car.price,
          car.transmissionLabel,
          car.fuelLabel,
          car.mileageKm,
          STATUS_WORD[car.status] || car.status,
        ]
          .map(
            (cell) =>
              '"' +
              String(cell === null || cell === undefined ? '' : cell).replace(/"/g, '""') +
              '"'
          )
          .join(',')
      )
    );

    const blob = new Blob([lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'kabuyo-cars-' + new Date().toISOString().slice(0, 10) + '.csv';
    link.click();
    URL.revokeObjectURL(link.href);
    toast('List downloaded');
  }

  /* ── reservations ────────────────────────────────────────────────────── */

  function reservationMatches(row) {
    const term = ($('res-search').value || '').trim().toLowerCase();
    if (!term) return true;
    return [row.ref, row.buyerName, row.buyerEmail, row.carTitle]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(term));
  }

  function formatCountdown(iso) {
    if (!iso) return '00:00:00';
    const diff = Math.max(0, Math.floor((new Date(iso).getTime() - Date.now()) / 1000));
    const h = String(Math.floor(diff / 3600)).padStart(2, '0');
    const m = String(Math.floor((diff % 3600) / 60)).padStart(2, '0');
    const s = String(diff % 60).padStart(2, '0');
    return h + ':' + m + ':' + s;
  }

  function renderReservations() {
    const rows = sortRows(state.reservations.filter(reservationMatches), state.resSort);
    const per = state.resPerPage;
    const pages = Math.max(1, Math.ceil(rows.length / per));
    if (state.resPage > pages) state.resPage = pages;
    const start = (state.resPage - 1) * per;
    const slice = rows.slice(start, start + per);

    $('res-range').textContent = rows.length
      ? start + 1 + '–' + (start + slice.length) + ' of ' + rows.length + ' reservations'
      : 'No reservations';

    const body = $('res-body');
    if (!slice.length) {
      body.innerHTML =
        '<tr class="empty-row"><td colspan="6">Nothing here. Try clearing the search.</td></tr>';
    } else {
      body.innerHTML = slice
        .map((row) => {
          const selected = state.resSelected === row.id ? ' class="is-selected"' : '';
          return (
            '<tr data-res="' +
            row.id +
            '" tabindex="0"' +
            selected +
            ' style="cursor:pointer">' +
            '<td class="num" data-label="Reference">' +
            esc(row.ref) +
            '</td>' +
            '<td data-label="Customer"><span class="cell-strong">' +
            esc(row.buyerName) +
            '</span>' +
            '<span class="cell-muted">' +
            esc(row.buyerPhone) +
            '</span></td>' +
            '<td data-label="Car"><span class="cell-strong">' +
            esc(row.carTitle) +
            '</span>' +
            '<span class="cell-muted">' +
            esc(row.priceLabel) +
            '</span></td>' +
            '<td class="num" data-label="Booked">' +
            esc(dateLabel(row.createdAt)) +
            '</td>' +
            '<td data-label="Status">' +
            pill(row.status) +
            (row.status === 'active' && row.expiresAt
              ? '<span class="cell-muted num res-countdown" data-expires="' +
                esc(row.expiresAt) +
                '">' +
                formatCountdown(row.expiresAt) +
                ' left</span>'
              : '') +
            '</td>' +
            '<td class="ta-right" data-label="Actions"><div class="row-actions">' +
            textButton('Open', 'res-view', row.id) +
            (row.status === 'active'
              ? textButton('10s Demo', 'res-simulate-expiry', row.id) +
                textButton('Finish', 'res-complete', row.id, true) +
                textButton('Release', 'res-cancel', row.id)
              : '') +
            '</div></td></tr>'
          );
        })
        .join('');
    }

    renderPager('res-pager', state.resPage, pages, (page) => {
      state.resPage = page;
      renderReservations();
    });

    renderResDossier();
  }

  function syncDrawerBackdrop() {
    const backdrop = $('adm-drawer-backdrop');
    if (!backdrop) return;
    const resOpen = $('res-dossier') && !$('res-dossier').hidden;
    const tdOpen = $('td-dossier') && !$('td-dossier').hidden;
    backdrop.hidden = !(resOpen || tdOpen);
  }

  function closeDossiers() {
    if (state.resSelected !== null) {
      state.resSelected = null;
      renderReservations();
    }
    if (state.tdSelected !== null) {
      state.tdSelected = null;
      renderTestDriveList();
      renderTdDossier();
    }
    syncDrawerBackdrop();
  }

  function renderResDossier() {
    const panel = $('res-dossier');
    const row = state.reservations.find((r) => r.id === state.resSelected);
    if (!row) {
      panel.hidden = true;
      syncDrawerBackdrop();
      return;
    }

    panel.hidden = false;
    syncDrawerBackdrop();
    const statusPill = $('res-dossier-status');
    statusPill.className = 'pill ' + (STATUS_TONE[row.status] || 'is-neutral');
    statusPill.textContent = STATUS_WORD[row.status] || row.status;

    $('res-dossier-body').innerHTML =
      '<div class="dossier-vehicle">' +
      '<img src="' +
      esc(thumbFor(row.carId)) +
      '" alt="">' +
      '<div><strong>' +
      esc(row.carTitle) +
      '</strong>' +
      '<span>' +
      esc(row.priceLabel) +
      '</span></div></div>' +
      '<h3>Customer</h3><dl>' +
      '<dt>Name</dt><dd>' +
      esc(row.buyerName) +
      '</dd>' +
      '<dt>Email</dt><dd>' +
      esc(row.buyerEmail) +
      '</dd>' +
      '<dt>Phone</dt><dd>' +
      esc(row.buyerPhone) +
      '</dd></dl>' +
      '<h3>Hold</h3><dl>' +
      '<dt>Reference</dt><dd>' +
      esc(row.ref) +
      '</dd>' +
      '<dt>Booked</dt><dd>' +
      esc(dateLabel(row.createdAt)) +
      '</dd>' +
      '<dt>Ends</dt><dd>' +
      esc(dateLabel(row.expiresAt)) +
      '</dd>' +
      '<dt>Time left</dt><dd>' +
      (row.status === 'active' ? esc(row.hoursLeft) + ' hours' : '—') +
      '</dd>' +
      '<dt>Deposit</dt><dd>' +
      esc(row.depositLabel) +
      '</dd></dl>';

    $('res-approve').disabled = row.status !== 'active';
    $('res-cancel').disabled = row.status !== 'active';
    if ($('res-demo-expire')) $('res-demo-expire').disabled = row.status !== 'active';
  }

  async function loadReservations() {
    const params = {};
    if ($('res-status').value) params.status = $('res-status').value;
    const resData = await api().admin.reservations(params);
    state.reservations =
      resData && Array.isArray(resData.items)
        ? resData.items
        : Array.isArray(resData)
          ? resData
          : [];
    state.resPage = 1;
    if (state.resSelected && !state.reservations.some((r) => r.id === state.resSelected)) {
      state.resSelected = null;
    }
    renderReservations();
  }

  /* ── test drives ─────────────────────────────────────────────────────── */

  function renderTestDriveKpis() {
    const rows = state.testDrives;
    const confirmed = rows.filter((row) => row.status === 'confirmed').length;
    renderKpis('td-kpis', [
      { label: 'Confirmed', value: confirmed, hint: 'Locked in, customer knows when to come' },
      {
        label: 'Waiting',
        value: state.kpis ? state.kpis.newTestDrives : 0,
        hint: 'Needs a yes from you',
      },
      { label: 'All requests', value: rows.length, hint: 'Every booking on record' },
    ]);
  }

  const tdMatches = (row) => {
    if (!state.tdFilter) return true;
    if (state.tdFilter === 'active') return row.status === 'requested' || row.status === 'confirmed';
    return row.status === state.tdFilter;
  };

  function renderCalendar() {
    const month = state.tdMonth;
    const year = month.getFullYear();
    const mon = month.getMonth();

    $('td-month').textContent = new Intl.DateTimeFormat('en-PH', {
      month: 'long',
      year: 'numeric',
    }).format(new Date(year, mon, 1));

    const offset = (new Date(year, mon, 1).getDay() + 6) % 7;
    const days = new Date(year, mon + 1, 0).getDate();
    const now = new Date();
    const todayIso =
      now.getFullYear() +
      '-' +
      String(now.getMonth() + 1).padStart(2, '0') +
      '-' +
      String(now.getDate()).padStart(2, '0');

    const byDate = {};
    state.testDrives.filter(tdMatches).forEach((row) => {
      if (!row.preferredDate) return;
      (byDate[row.preferredDate] = byDate[row.preferredDate] || []).push(row);
    });

    let html = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
      .map((day) => '<div class="cal-col-label">' + day + '</div>')
      .join('');

    for (let i = 0; i < offset; i++) html += '<div class="cal-day is-empty"></div>';

    for (let day = 1; day <= days; day++) {
      const iso =
        year + '-' + String(mon + 1).padStart(2, '0') + '-' + String(day).padStart(2, '0');
      const events = byDate[iso] || [];
      const classes = ['cal-day'];
      if (events.length) classes.push('has-appt');
      if (iso === todayIso) classes.push('is-today');

      html +=
        '<button type="button" class="' +
        classes.join(' ') +
        '" data-day="' +
        iso +
        '">' +
        '<span class="cal-day-num">' +
        day +
        '</span>' +
        events
          .slice(0, 2)
          .map(
            (event) =>
              '<span class="cal-event is-' + esc(event.status) + '">' + esc(event.name) + '</span>'
          )
          .join('') +
        (events.length > 2
          ? '<span class="cal-event">+' + (events.length - 2) + ' more</span>'
          : '') +
        '</button>';
    }

    $('td-grid').innerHTML = html;
  }

  function renderTestDriveList() {
    const rows = state.testDrives
      .filter(tdMatches)
      .filter((row) => !state.tdDay || row.preferredDate === state.tdDay)
      .sort((a, b) => String(a.preferredDate || '').localeCompare(String(b.preferredDate || '')));

    $('td-appt-title').textContent = state.tdDay
      ? 'Appointments on ' + dateLabel(state.tdDay)
      : 'Appointments';

    const list = $('td-list');
    if (!rows.length) {
      list.innerHTML =
        '<div class="appt"><div class="appt-main"><strong>Nothing booked</strong>' +
        '<span>No test drives match this filter.</span></div></div>';
      return;
    }

    list.innerHTML = rows
      .map(
        (row) =>
          '<div class="appt' +
          (state.tdSelected === row.id ? ' is-selected' : '') +
          '" data-td="' +
          row.id +
          '" tabindex="0">' +
          '<div class="appt-time">' +
          esc(shortDate(row.preferredDate)) +
          '<strong>' +
          esc(row.preferredTime || '—') +
          '</strong></div>' +
          '<div class="appt-main"><strong>' +
          esc(row.name) +
          '</strong>' +
          '<span>' +
          esc(row.carTitle || 'No car chosen') +
          ' · ' +
          esc(row.ref) +
          '</span></div>' +
          '<div class="appt-actions">' +
          pill(row.status) +
          '</div></div>'
      )
      .join('');
  }

  function renderTdDossier() {
    const panel = $('td-dossier');
    const row = state.testDrives.find((r) => r.id === state.tdSelected);
    if (!row) {
      panel.hidden = true;
      syncDrawerBackdrop();
      return;
    }

    panel.hidden = false;
    syncDrawerBackdrop();
    const statusPill = $('td-dossier-status');
    statusPill.className = 'pill ' + (STATUS_TONE[row.status] || 'is-neutral');
    statusPill.textContent = STATUS_WORD[row.status] || row.status;

    $('td-dossier-body').innerHTML =
      '<div class="dossier-vehicle">' +
      (row.carId ? '<img src="' + esc(thumbFor(row.carId)) + '" alt="">' : '') +
      '<div><strong>' +
      esc(row.carTitle || 'No car chosen') +
      '</strong>' +
      '<span>' +
      esc(row.ref) +
      '</span></div></div>' +
      '<h3>Customer</h3><dl>' +
      '<dt>Name</dt><dd>' +
      esc(row.name) +
      '</dd>' +
      '<dt>Email</dt><dd>' +
      esc(row.email) +
      '</dd>' +
      '<dt>Phone</dt><dd>' +
      esc(row.phone) +
      '</dd></dl>' +
      '<h3>Appointment</h3><dl>' +
      '<dt>Date</dt><dd>' +
      esc(dateLabel(row.preferredDate)) +
      '</dd>' +
      '<dt>Time</dt><dd>' +
      esc(row.preferredTime || '—') +
      '</dd>' +
      '<dt>Where</dt><dd>' +
      esc(row.location || '—') +
      '</dd>' +
      '<dt>Asked on</dt><dd>' +
      esc(dateLabel(row.createdAt)) +
      '</dd></dl>' +
      (row.notes
        ? '<h3>Notes from the customer</h3><p class="cell-muted">' + esc(row.notes) + '</p>'
        : '');

    $('td-confirm').disabled = row.status === 'confirmed' || row.status === 'completed';
    $('td-complete').disabled = row.status !== 'confirmed';
    $('td-cancel').disabled = row.status === 'cancelled' || row.status === 'completed';
  }

  async function loadTestDrives() {
    const tdData = await api().admin.testDrives({});
    state.testDrives =
      tdData && Array.isArray(tdData.items) ? tdData.items : Array.isArray(tdData) ? tdData : [];
    if (state.tdSelected && !state.testDrives.some((r) => r.id === state.tdSelected)) {
      state.tdSelected = null;
    }
    renderTestDriveKpis();
    renderCalendar();
    renderTestDriveList();
    renderTdDossier();
  }

  /* ── mailbox queues ──────────────────────────────────────────────────── */

  const QUEUES = {
    sellers: {
      body: 'sell-body',
      columns: 7,
      labels: ['Reference', 'Vehicle', 'Asking', 'Commission', 'Seller', 'Status', 'Actions'],
      load: () => api().admin.consignments({}),
      row: (row) => [
        '<span class="cell-strong num">' +
          esc(row.ref) +
          '</span><span class="cell-muted">' +
          esc(dateLabel(row.createdAt)) +
          '</span>',
        '<span class="cell-strong">' + esc(row.vehicle) + '</span>',
        '<span class="num">' + esc(row.askingPriceLabel) + '</span>',
        '<span class="num">' +
          esc(row.commissionAmountLabel) +
          '</span><span class="cell-muted">they get ' +
          esc(row.netPayoutLabel) +
          '</span>',
        esc(row.sellerName) + '<span class="cell-muted">' + esc(row.sellerContact) + '</span>',
        pill(row.status),
        '<div class="row-actions">' +
          textButton('Approve', 'sell-verified', row.id, true) +
          textButton('Reject', 'sell-rejected', row.id) +
          textButton('Clean', 'sell-clean', row.id) +
          '</div>',
      ],
    },
  };

  async function loadQueue(name) {
    const queue = QUEUES[name];
    if (!queue) return;

    $(queue.body).innerHTML =
      '<tr class="empty-row"><td colspan="' + queue.columns + '">Loading&hellip;</td></tr>';

    try {
      const raw = await queue.load();
      const items = raw && Array.isArray(raw.items) ? raw.items : Array.isArray(raw) ? raw : [];
      $(queue.body).innerHTML = items.length
        ? items
            .map(
              (item) =>
                '<tr>' +
                queue
                  .row(item)
                  .map((cell, idx) => {
                    const lbl = queue.labels && queue.labels[idx] ? ' data-label="' + esc(queue.labels[idx]) + '"' : '';
                    return '<td' + lbl + '>' + cell + '</td>';
                  })
                  .join('') +
                '</tr>'
            )
            .join('')
        : '<tr class="empty-row"><td colspan="' +
          queue.columns +
          '">Nothing here right now.</td></tr>';
    } catch (error) {
      $(queue.body).innerHTML =
        '<tr class="empty-row"><td colspan="' +
        queue.columns +
        '">' +
        esc(error.message || 'Could not load this page.') +
        '</td></tr>';
    }
  }

  /* ── pager ───────────────────────────────────────────────────────────── */

  function renderPager(target, current, pages, onGo) {
    const node = $(target);
    if (!node) return;

    const parts = [
      '<button type="button" data-page="' +
        (current - 1) +
        '"' +
        (current === 1 ? ' disabled' : '') +
        ' aria-label="Previous page">&larr;</button>',
    ];

    for (let page = 1; page <= pages; page++) {
      parts.push(
        '<button type="button" data-page="' +
          page +
          '"' +
          (page === current ? ' class="is-active"' : '') +
          '>' +
          page +
          '</button>'
      );
    }

    parts.push(
      '<button type="button" data-page="' +
        (current + 1) +
        '"' +
        (current === pages ? ' disabled' : '') +
        ' aria-label="Next page">&rarr;</button>'
    );

    node.innerHTML = parts.join('');
    node.onclick = (event) => {
      const button = event.target.closest('button[data-page]');
      if (!button || button.disabled) return;
      const page = Number(button.getAttribute('data-page'));
      if (page >= 1 && page <= pages) onGo(page);
    };
  }

  /* ── view switching (hash based) ─────────────────────────────────────── */

  const VIEWS = [
    'overview',
    'inventory',
    'reservations',
    'testdrives',
    'sellers',
  ];

  const LOADERS = {
    inventory: loadInventory,
    reservations: loadReservations,
    testdrives: loadTestDrives,
    sellers: () => loadQueue('sellers'),
  };

  let switching = false;

  async function showView(name, pushHash) {
    if (!VIEWS.includes(name)) name = 'overview';
    state.view = name;

    document.querySelectorAll('[data-view-panel]').forEach((panel) => {
      panel.hidden = panel.getAttribute('data-view-panel') !== name;
    });
    document.querySelectorAll('.adm-nav-item[data-view]').forEach((item) => {
      item.classList.toggle('is-active', item.getAttribute('data-view') === name);
    });
    document.title = name.charAt(0).toUpperCase() + name.slice(1) + ' | KaBuyo Admin';

    if (pushHash !== false && window.location.hash.slice(1) !== name) {
      window.location.hash = name;
    }

    if (name === 'overview' && state.charts) renderOverviewCharts(state.charts);

    const loader = LOADERS[name];
    if (!loader) return;

    switching = true;
    try {
      await loader();
    } catch (error) {
      toast(error.message || 'Could not load that page.', 'error');
    } finally {
      switching = false;
    }
  }

  /* ── actions ─────────────────────────────────────────────────────────── */

  const ACTIONS = {
    'res-view': (id) => {
      state.resSelected = Number(id);
      renderReservations();
    },
    'res-complete': (id) => api().admin.setReservationStatus(id, 'completed'),
    'res-cancel': (id) => api().admin.setReservationStatus(id, 'cancelled'),
    'res-simulate-expiry': async (id) => {
      await api().admin.simulateReservationExpiry(id);
      toast('Hold set to expire in 10s');
    },
    'car-edit': (id) => {
      openCarDialog(Number(id));
    },
    'car-hide': (id) => api().admin.hideCar(id),
    'sell-verified': (id) => api().admin.setConsignmentStatus(id, 'verified'),
    'sell-rejected': (id) =>
      api().admin.setConsignmentStatus(id, 'rejected', 'Rejected from the admin page.'),
    'sell-clean': (id) => api().admin.deleteConsignment(id),
    'inq-replied': (id) => api().admin.setInquiryStatus(id, 'replied'),
    'inq-closed': (id) => api().admin.setInquiryStatus(id, 'closed'),
    'rev-published': (id) => api().admin.setReviewStatus(id, 'published'),
    'rev-hidden': (id) => api().admin.setReviewStatus(id, 'hidden'),
  };

  const CONFIRM = {
    'car-hide': {
      title: 'Hide Vehicle Listing?',
      message:
        'Hide this vehicle from the public showroom? The listing and its transaction history will be preserved.',
      confirmText: 'Hide Vehicle',
      tone: 'danger',
      icon: 'ph-eye-slash',
      confirmIcon: 'ph-eye-slash',
    },
    'td-cancel': {
      title: 'Cancel Test Drive?',
      message: 'Cancel this scheduled test drive appointment? The customer will be informed.',
      confirmText: 'Cancel Appointment',
      tone: 'danger',
      icon: 'ph-calendar-x',
      confirmIcon: 'ph-x',
    },
    'res-complete': {
      title: 'Complete Vehicle Sale?',
      message: 'Finish this sale? The car is marked sold and removed from active inventory.',
      confirmText: 'Mark Sold',
      tone: 'primary',
      icon: 'ph-check-circle',
      confirmIcon: 'ph-check',
    },
    'res-cancel': {
      title: 'Release Vehicle Hold?',
      message:
        'Release this car? The reservation hold is cancelled and the vehicle returns to the showroom.',
      confirmText: 'Release Car',
      tone: 'danger',
      icon: 'ph-warning-circle',
      confirmIcon: 'ph-arrow-counter-clockwise',
    },
    'sell-rejected': {
      title: 'Reject Consignment Request?',
      message:
        'Reject this seller consignment submission? The seller will be notified of the decision.',
      confirmText: 'Reject Submission',
      tone: 'danger',
      icon: 'ph-x-circle',
      confirmIcon: 'ph-x',
    },
    'sell-clean': {
      title: 'Clean Seller Request?',
      message: 'Permanently remove this seller request from the queue? This cannot be undone.',
      confirmText: 'Clean Request',
      tone: 'danger',
      icon: 'ph-trash',
      confirmIcon: 'ph-trash',
    },
    'inq-closed': {
      title: 'Close Inquiry?',
      message: 'Mark this customer message as closed? You can still view it in the ledger.',
      confirmText: 'Close Message',
      tone: 'danger',
      icon: 'ph-x-circle',
      confirmIcon: 'ph-x',
    },
  };

  async function promptAdminConfirm(key) {
    const config = CONFIRM[key];
    if (!config) return true;
    if (window.KabuyoModal && window.KabuyoModal.confirm) {
      return await window.KabuyoModal.confirm(config);
    }
    return false;
  }

  async function runAction(button) {
    const action = button.getAttribute('data-action');
    const id = button.getAttribute('data-id');
    const handler = ACTIONS[action];
    if (!handler) return;

    if (CONFIRM[action]) {
      const ok = await promptAdminConfirm(action);
      if (!ok) return;
    }

    button.disabled = true;
    try {
      await handler(id);
      if (CONFIRM[action]) toast('Saved');
      await loadSummary();
      if (LOADERS[state.view]) await LOADERS[state.view]();
    } catch (error) {
      toast(error.message || 'That did not save.', 'error');
    } finally {
      button.disabled = false;
    }
  }

  async function setReservation(status) {
    if (!state.resSelected) return;
    const actionKey = status === 'completed' ? 'res-complete' : 'res-cancel';
    const ok = await promptAdminConfirm(actionKey);
    if (!ok) return;
    try {
      await api().admin.setReservationStatus(state.resSelected, status);
      toast('Saved');
      await loadSummary();
      await loadReservations();
    } catch (error) {
      toast(error.message || 'That did not save.', 'error');
    }
  }

  async function setTestDrive(status) {
    if (!state.tdSelected) return;
    if (status === 'cancelled') {
      const ok = await promptAdminConfirm('td-cancel');
      if (!ok) return;
    }
    try {
      await api().admin.setTestDriveStatus(state.tdSelected, status);
      toast('Saved');
      await loadSummary();
      await loadTestDrives();
    } catch (error) {
      toast(error.message || 'That did not save.', 'error');
    }
  }

  /* ── add / edit car ──────────────────────────────────────────────────── */

  function openCarDialog(id) {
    const dialog = $('car-dialog');
    const form = $('car-form');
    const car = id ? state.cars.find((row) => row.id === id) : null;

    state.editId = car ? car.id : null;
    form.reset();
    $('car-error').textContent = '';
    $('car-dialog-title').textContent = car ? 'Edit ' + car.title : 'Add a car';
    $('car-submit').textContent = car ? 'Save changes' : 'Save car';

    if (car) {
      form.elements.stockNo.value = car.stockNo || '';
      form.elements.brand.value = car.brand || '';
      form.elements.model.value = car.model || '';
      form.elements.variant.value = car.variant || '';
      form.elements.year.value = car.year || '';
      form.elements.price.value = car.price || '';
      form.elements.mileageKm.value = car.mileageKm || 0;
      form.elements.bodyType.value = (car.bodyType || 'sedan').toLowerCase();
      form.elements.transmission.value = car.transmission || 'automatic';
      form.elements.fuel.value = car.fuel || 'gasoline';
      form.elements.status.value = car.status || 'available';
    }

    dialog.showModal();
  }

  function bindCarDialog() {
    const dialog = $('car-dialog');
    const form = $('car-form');

    for (const id of ['car-dialog-close', 'car-cancel']) {
      $(id).addEventListener('click', () => dialog.close());
    }

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const submit = $('car-submit');
      const data = new FormData(form);
      const payload = {
        stockNo: String(data.get('stockNo') || '').trim(),
        brand: String(data.get('brand') || '').trim(),
        model: String(data.get('model') || '').trim(),
        variant: String(data.get('variant') || '').trim() || null,
        year: Number(data.get('year')),
        price: Number(data.get('price')),
        mileageKm: Number(data.get('mileageKm') || 0),
        bodyType: String(data.get('bodyType') || '').toLowerCase(),
        transmission: data.get('transmission'),
        fuel: data.get('fuel'),
        status: data.get('status'),
      };

      submit.disabled = true;
      $('car-error').textContent = '';

      try {
        if (state.editId) {
          await api().admin.updateCar(state.editId, payload);
          toast('Car updated');
        } else {
          await api().admin.createCar(payload);
          toast('Car added');
        }
        dialog.close();
        await loadSummary();
        await loadInventory();
      } catch (error) {
        $('car-error').textContent = error.message || 'Could not save that car.';
      } finally {
        submit.disabled = false;
      }
    });
  }

  /* ── wiring ──────────────────────────────────────────────────────────── */

  function bindEvents() {
    document.addEventListener('click', (event) => {
      const nav = event.target.closest('[data-view]');
      if (nav && !nav.closest('.todo-row')) {
        event.preventDefault();
        showView(nav.getAttribute('data-view'));
        return;
      }
    });

    $('ov-todo').addEventListener('click', (event) => {
      const row = event.target.closest('[data-view]');
      if (!row) return;
      event.preventDefault();
      showView(row.getAttribute('data-view'));
    });

    $('overview-export').addEventListener('click', exportCars);
    const metricToggle = $('overview-metric-toggle');
    if (metricToggle) {
      metricToggle.addEventListener('click', (event) => {
        const btn = event.target.closest('.metric-toggle-btn');
        if (!btn) return;
        const mode = btn.getAttribute('data-metric');
        if (state.metricMode === mode) return;
        state.metricMode = mode;
        metricToggle.querySelectorAll('.metric-toggle-btn').forEach((b) => {
          b.classList.toggle('is-active', b === btn);
        });
        if (state.charts) renderOverviewCharts(state.charts);
      });
    }
    $('inv-export').addEventListener('click', exportCars);

    // inventory
    $('inv-search').addEventListener('input', () => {
      state.carPage = 1;
      renderInventory();
    });
    $('inv-status').addEventListener('change', () =>
      loadInventory().catch((e) => toast(e.message, 'error'))
    );
    $('inv-reset').addEventListener('click', () => {
      $('inv-search').value = '';
      $('inv-status').value = '';
      loadInventory().catch((e) => toast(e.message, 'error'));
    });
    $('inv-perpage').addEventListener('change', (event) => {
      state.carPerPage = Number(event.target.value) || 8;
      state.carPage = 1;
      renderInventory();
    });
    $('inv-add').addEventListener('click', () => openCarDialog(null));
    $('inv-body').addEventListener('click', (event) => {
      const button = event.target.closest('[data-action]');
      if (button) runAction(button);
    });

    // reservations
    $('res-search').addEventListener('input', () => {
      state.resPage = 1;
      renderReservations();
    });
    $('res-status').addEventListener('change', () =>
      loadReservations().catch((e) => toast(e.message, 'error'))
    );
    $('res-reset').addEventListener('click', () => {
      $('res-search').value = '';
      $('res-status').value = '';
      state.resSelected = null;
      loadReservations().catch((e) => toast(e.message, 'error'));
    });
    $('res-body').addEventListener('click', (event) => {
      const button = event.target.closest('[data-action]');
      if (button) {
        runAction(button);
        return;
      }
      const row = event.target.closest('[data-res]');
      if (row) {
        state.resSelected = Number(row.getAttribute('data-res'));
        renderReservations();
      }
    });
    $('res-body').addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      const row = event.target.closest('[data-res]');
      if (!row) return;
      event.preventDefault();
      state.resSelected = Number(row.getAttribute('data-res'));
      renderReservations();
    });
    $('res-approve').addEventListener('click', () => setReservation('completed'));
    $('res-cancel').addEventListener('click', () => setReservation('cancelled'));
    if ($('res-demo-expire')) {
      $('res-demo-expire').addEventListener('click', async () => {
        if (!state.resSelected) return;
        try {
          await api().admin.demoExpireReservation(state.resSelected);
          toast('Hold set to expire in 10 seconds (Demo)');
          await loadReservations();
        } catch (err) {
          toast((err && err.message) || 'Could not fast-forward hold.');
        }
      });
    }

    // test drives
    $('td-tabs').addEventListener('click', (event) => {
      const tab = event.target.closest('[data-td-view]');
      if (!tab) return;
      event.preventDefault();
      document
        .querySelectorAll('#td-tabs [data-td-view]')
        .forEach((node) => node.classList.toggle('is-active', node === tab));
      const mode = tab.getAttribute('data-td-view');
      $('td-calendar').hidden = mode !== 'calendar';
    });
    $('td-chips').addEventListener('click', (event) => {
      const chip = event.target.closest('[data-td-filter]');
      if (!chip) return;
      document
        .querySelectorAll('#td-chips .chip')
        .forEach((node) => node.classList.toggle('is-active', node === chip));
      state.tdFilter = chip.getAttribute('data-td-filter');
      renderCalendar();
      renderTestDriveList();
    });
    $('td-prev').addEventListener('click', () => {
      state.tdMonth = new Date(state.tdMonth.getFullYear(), state.tdMonth.getMonth() - 1, 1);
      renderCalendar();
    });
    $('td-next').addEventListener('click', () => {
      state.tdMonth = new Date(state.tdMonth.getFullYear(), state.tdMonth.getMonth() + 1, 1);
      renderCalendar();
    });
    $('td-today').addEventListener('click', () => {
      state.tdMonth = new Date();
      state.tdDay = null;
      renderCalendar();
      renderTestDriveList();
    });
    $('td-grid').addEventListener('click', (event) => {
      const day = event.target.closest('[data-day]');
      if (!day) return;
      state.tdDay = day.getAttribute('data-day');
      renderTestDriveList();
    });
    $('td-list').addEventListener('click', (event) => {
      const row = event.target.closest('[data-td]');
      if (!row) return;
      state.tdSelected = Number(row.getAttribute('data-td'));
      renderTestDriveList();
      renderTdDossier();
      const chosen = state.testDrives.find((r) => r.id === state.tdSelected);
      if (chosen && chosen.preferredDate && chosen.preferredDate.includes('-')) {
        const parts = chosen.preferredDate.split('-');
        if (parts.length >= 2 && !isNaN(Number(parts[0])) && !isNaN(Number(parts[1]))) {
          state.tdMonth = new Date(Number(parts[0]), Number(parts[1]) - 1, 1);
          renderCalendar();
        }
      }
    });
    $('td-list').addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      const row = event.target.closest('[data-td]');
      if (!row) return;
      event.preventDefault();
      state.tdSelected = Number(row.getAttribute('data-td'));
      renderTestDriveList();
      renderTdDossier();
    });
    $('td-confirm').addEventListener('click', () => setTestDrive('confirmed'));
    $('td-complete').addEventListener('click', () => setTestDrive('completed'));
    $('td-cancel').addEventListener('click', () => setTestDrive('cancelled'));

    // queue tables
    ['sell-body'].forEach((id) => {
      const tbody = $(id);
      if (!tbody) return;
      tbody.addEventListener('click', (event) => {
        const button = event.target.closest('[data-action]');
        if (button) runAction(button);
      });
    });

    // dialog
    bindCarDialog();

    // sign out
    const handleSignOut = async (e) => {
      if (e) e.preventDefault();
      let ok = false;
      if (window.KabuyoModal && window.KabuyoModal.confirm) {
        ok = await window.KabuyoModal.confirm({
          title: 'Sign Out of Admin Console?',
          message: 'Are you sure you want to log out of your administrative session?',
          confirmText: 'Sign Out',
          cancelText: 'Stay Signed In',
          tone: 'neutral',
          icon: 'ph-sign-out',
          confirmIcon: 'ph-sign-out',
        });
      }
      if (!ok) return;

      try {
        await api().auth.logout();
      } finally {
        window.location.href = '../signin.html';
      }
    };

    const sideSignout = $('admin-signout');
    if (sideSignout) sideSignout.addEventListener('click', handleSignOut);
    const topSignout = $('admin-top-signout');
    if (topSignout) topSignout.addEventListener('click', handleSignOut);

    const demoResetBtn = $('adm-demo-reset');
    if (demoResetBtn) {
      demoResetBtn.addEventListener('click', async () => {
        let ok = false;
        if (window.KabuyoModal && window.KabuyoModal.confirm) {
          ok = await window.KabuyoModal.confirm({
            title: 'Reset Demo Data?',
            message:
              'Restore all cars, reservations, test drives, and analytics to the clean starter seed?',
            confirmText: 'Reset Demo',
            cancelText: 'Cancel',
            tone: 'danger',
            icon: 'ph-arrows-counter-clockwise',
            confirmIcon: 'ph-arrows-counter-clockwise',
          });
        }
        if (!ok) return;
        demoResetBtn.disabled = true;
        try {
          await api().admin.resetDemoData();
          toast('Demo data restored');
          await loadSummary();
          if (LOADERS[state.view]) await LOADERS[state.view]();
        } catch (err) {
          toast(err.message || 'Could not reset demo data.', 'error');
        } finally {
          demoResetBtn.disabled = false;
        }
      });
    }

    // Collapsible desktop sidebar
    const admRoot = document.querySelector('.adm');
    const collapseBtn = $('adm-collapse-toggle');
    try {
      if (admRoot && window.localStorage.getItem('kb:adm-collapsed') === '1') {
        admRoot.classList.add('is-collapsed');
      }
    } catch {
      /* ignore */
    }
    if (collapseBtn && admRoot) {
      collapseBtn.addEventListener('click', () => {
        const collapsed = admRoot.classList.toggle('is-collapsed');
        collapseBtn.setAttribute('aria-pressed', collapsed ? 'true' : 'false');
        try {
          window.localStorage.setItem('kb:adm-collapsed', collapsed ? '1' : '0');
        } catch {
          /* ignore */
        }
      });
    }

    // Click-to-jump KPI cards
    document.addEventListener('click', (e) => {
      const kpi = e.target.closest('.kpi[data-jump-view]');
      if (!kpi) return;
      const view = kpi.getAttribute('data-jump-view');
      if (view) showView(view);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeDossiers();
      if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.kpi[data-jump-view]')) {
        e.preventDefault();
        const view = e.target.getAttribute('data-jump-view');
        if (view) showView(view);
      }
    });

    // Slide-over drawer close & backdrop (mount at body root so no view stacking context traps them)
    ['adm-drawer-backdrop', 'res-dossier', 'td-dossier'].forEach((id) => {
      const node = $(id);
      if (node && node.parentElement !== document.body) {
        document.body.appendChild(node);
      }
    });
    document.querySelectorAll('[data-dossier-close]').forEach((btn) => {
      btn.addEventListener('click', closeDossiers);
    });
    const drawerBackdrop = $('adm-drawer-backdrop');
    if (drawerBackdrop) drawerBackdrop.addEventListener('click', closeDossiers);

    // Sortable table headers (Inventory & Reservations)
    document.querySelectorAll('.th-sort[data-sort-table]').forEach((th) => {
      th.addEventListener('click', () => {
        const table = th.getAttribute('data-sort-table');
        const key = th.getAttribute('data-sort');
        const prop = table === 'inv' ? 'invSort' : 'resSort';
        const prev = state[prop] || {};
        const dir = prev.key === key && prev.dir === 'asc' ? 'desc' : 'asc';
        state[prop] = { key, dir };
        document.querySelectorAll('.th-sort[data-sort-table="' + table + '"]').forEach((node) => {
          node.classList.remove('is-asc', 'is-desc');
        });
        th.classList.add(dir === 'asc' ? 'is-asc' : 'is-desc');
        if (table === 'inv') renderInventory();
        else renderReservations();
      });
    });

    // Keyboard presenter shortcuts: 1-6 switches views when not typing in inputs
    document.addEventListener('keydown', (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const keyMap = {
        1: 'overview',
        2: 'inventory',
        3: 'reservations',
        4: 'testdrives',
        5: 'sellers',
      };
      if (keyMap[e.key]) {
        e.preventDefault();
        showView(keyMap[e.key]);
      }
    });

    window.addEventListener('hashchange', () => {
      const name = window.location.hash.slice(1) || 'overview';
      if (!switching && name !== state.view) showView(name, false);
    });
  }

  async function init() {
    if (!api()) {
      $('admin-loading').textContent =
        'The KaBuyo service could not be reached. Refresh to try again.';
      return;
    }

    try {
      const session = await api().auth.me();
      const user = session && session.user;
      if (!user) {
        window.location.href =
          '../signin.html?next=' + encodeURIComponent(window.location.pathname);
        return;
      }
      if (user.role !== 'admin') {
        $('admin-loading').textContent = 'This page is for administrators.';
        window.setTimeout(() => {
          window.location.href = '../my-reservations.html';
        }, 1200);
        return;
      }
      $('admin-who').textContent = user.fullName;
    } catch (error) {
      $('admin-loading').textContent = 'Could not check your session. Refresh to try again.';
      return;
    }

    bindEvents();

    try {
      await Promise.all([loadSummary(), loadImages()]);
    } catch (error) {
      toast(error.message || 'Could not load the numbers.', 'error');
    }

    $('admin-loading').hidden = true;
    $('admin-content').hidden = false;

    let sweeping = false;
    let liveSyncing = false;
    const LIVE_VIEWS = new Set([
      'overview',
      'inventory',
      'reservations',
      'sellers',
      'testdrives',
      'inquiries',
    ]);

    async function refreshLiveAdmin() {
      if (liveSyncing || document.visibilityState !== 'visible') return;
      if (document.querySelector('dialog[open]')) return;
      liveSyncing = true;
      try {
        await loadSummary();
        if (LIVE_VIEWS.has(state.view) && typeof LOADERS[state.view] === 'function') {
          await LOADERS[state.view]();
        }
      } catch {
        /* next tick retries */
      } finally {
        liveSyncing = false;
      }
    }

    if (api() && api().live) {
      api().live.subscribe(() => {
        refreshLiveAdmin();
      });
    }

    if (typeof window.EventSource === 'function') {
      const es = new window.EventSource('/api/admin/events', { withCredentials: true });
      es.addEventListener('update', async (ev) => {
        await refreshLiveAdmin();
        let payload = {};
        try {
          payload = JSON.parse(ev.data || '{}');
        } catch {
          payload = {};
        }
        const type = payload.type;
        if (document.querySelector('dialog[open]') || !window.KabuyoModal || !window.KabuyoModal.confirm) {
          return;
        }
        const EVENT_META = {
          sellers: {
            title: 'New Seller Request',
            message: 'A new vehicle sell request just arrived in the queue.',
            icon: 'ph-tag',
            view: 'sellers',
          },
          testdrives: {
            title: 'New Test Drive Booking',
            message: 'A customer just booked a new test drive appointment.',
            icon: 'ph-calendar',
            view: 'testdrives',
          },
          reservations: {
            title: 'New Vehicle Reservation',
            message: 'A buyer just placed a 48-hour hold on a vehicle.',
            icon: 'ph-calendar-check',
            view: 'reservations',
          },
          inquiries: {
            title: 'New Customer Inquiry',
            message: 'A customer just sent a new inquiry message.',
            icon: 'ph-envelope-simple',
            view: 'inquiries',
          },
        };
        const meta = EVENT_META[type] || null;
        if (!meta) return;
        const go = await window.KabuyoModal.confirm({
          title: meta.title,
          message: meta.message,
          confirmText: 'View Now',
          cancelText: 'Dismiss',
          tone: 'primary',
          icon: meta.icon,
          confirmIcon: 'ph-arrow-right',
        });
        if (go) showView(meta.view);
      });
    }
    window.setInterval(async () => {
      const nodes = document.querySelectorAll('.res-countdown[data-expires]');
      if (!nodes.length) return;
      let hitZero = false;
      nodes.forEach((el) => {
        const iso = el.getAttribute('data-expires');
        const label = formatCountdown(iso);
        el.textContent = label + ' left';
        if (label === '00:00:00') hitZero = true;
      });
      if (hitZero && !sweeping) {
        sweeping = true;
        try {
          const res = await api().admin.sweepReservations();
          if (res && res.released > 0) {
            toast('Hold expired — car returned to Available');
            await loadSummary();
            if (state.view === 'reservations' || state.view === 'inventory') {
              await LOADERS[state.view]();
            }
          }
        } catch {
          /* next tick retries if needed */
        } finally {
          sweeping = false;
        }
      }
    }, 1000);

    await showView(window.location.hash.slice(1) || 'overview');
  }

  document.addEventListener('DOMContentLoaded', init);
})();
