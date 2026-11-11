/**
 * KaBuyo operations console.
 *
 * Owned by: bitancutiepie
 * Page:     public/admin/index.html
 * Styles:   public/css/admin.css
 *
 * Three rules this page follows:
 *
 * 1. The server is the only source of truth. Nothing is summarised twice here —
 *    every figure comes from `/api/admin/analytics/summary`, which reads the
 *    SQL views directly.
 * 2. An admin action reloads the queue it changed. Optimistic UI on a money
 *    screen would let a manager believe a car was marked sold when it was not.
 * 3. The page refuses to render for anyone who is not an admin, and the API
 *    refuses to answer them anyway.
 */
(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const api = () => window.KabuyoApi;

  const CHART_COLORS = ['#ffffff', '#9ca3af', '#6b7280', '#4b5563', '#374151', '#22c55e'];

  let charts = {};
  let activeTab = 'inventory';

  /* ── helpers ─────────────────────────────────────────────────────────── */

  function esc(value) {
    return String(value === null || value === undefined ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  const peso = (value) =>
    '₱' + Number(value || 0).toLocaleString('en-PH', { maximumFractionDigits: 0 });

  function dateLabel(iso) {
    if (!iso) return '—';
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '—';
    return new Intl.DateTimeFormat('en-PH', {
      day: '2-digit',
      month: 'short',
      year: '2-digit',
    }).format(date);
  }

  function monthLabel(month) {
    const [year, mon] = String(month).split('-');
    if (!year || !mon) return month;
    const date = new Date(Number(year), Number(mon) - 1, 1);
    return new Intl.DateTimeFormat('en-PH', { month: 'short', year: '2-digit' }).format(date);
  }

  function alertBox(message, kind) {
    const box = $('admin-alert');
    if (!box) return;
    box.textContent = message || '';
    box.className = message
      ? 'admin-alert is-visible ' + (kind === 'ok' ? 'is-ok' : 'is-error')
      : 'admin-alert';
    if (message && kind !== 'ok') window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const PILL = {
    available: 'is-good',
    reserved: 'is-warn',
    sold: 'is-info',
    hidden: 'is-neutral',
    active: 'is-good',
    completed: 'is-info',
    cancelled: 'is-bad',
    expired: 'is-neutral',
    pending: 'is-warn',
    inspection: 'is-warn',
    verified: 'is-good',
    rejected: 'is-bad',
    listed: 'is-info',
    new: 'is-warn',
    replied: 'is-good',
    closed: 'is-neutral',
    requested: 'is-warn',
    confirmed: 'is-good',
    published: 'is-good',
  };

  function pill(status) {
    const tone = PILL[status] || 'is-neutral';
    return '<span class="pill ' + tone + '">' + esc(status) + '</span>';
  }

  function actionButton(label, action, id, extra) {
    const cls = 'row-btn' + (extra && extra.danger ? ' is-danger' : '') + (extra && extra.primary ? ' is-primary' : '');
    return (
      '<button type="button" class="' + cls + '" data-action="' + action + '" data-id="' + esc(id) + '">' +
      esc(label) +
      '</button>'
    );
  }

  /* ── charts ──────────────────────────────────────────────────────────── */

  const AXIS = {
    x: {
      grid: { color: 'rgba(255,255,255,0.05)' },
      ticks: { color: '#6b7280', font: { size: 10 } },
      border: { display: false },
    },
    y: {
      beginAtZero: true,
      grid: { color: 'rgba(255,255,255,0.05)' },
      ticks: { color: '#6b7280', font: { size: 10 } },
      border: { display: false },
    },
  };

  function drawChart(key, canvasId, config) {
    if (typeof Chart === 'undefined') return;
    if (charts[key]) charts[key].destroy();
    const canvas = $(canvasId);
    if (!canvas) return;
    charts[key] = new Chart(canvas, config);
  }

  function renderCharts(chartsData) {
    const sales = chartsData.sales || [];
    drawChart('sales', 'chart-sales', {
      type: 'line',
      data: {
        labels: sales.length ? sales.map((row) => monthLabel(row.month)) : ['No sales yet'],
        datasets: [
          {
            label: 'Revenue',
            data: sales.map((row) => row.revenue),
            borderColor: '#ffffff',
            backgroundColor: 'rgba(255,255,255,0.10)',
            fill: true,
            tension: 0.35,
            pointBackgroundColor: '#ffffff',
            pointRadius: 3,
            borderWidth: 2,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (item) => peso(item.raw),
            },
          },
        },
        scales: {
          x: AXIS.x,
          y: {
            ...AXIS.y,
            ticks: { color: '#6b7280', font: { size: 10 }, callback: (v) => peso(v) },
          },
        },
      },
    });

    const inventory = chartsData.inventory || [];
    drawChart('inventory', 'chart-inventory', {
      type: 'doughnut',
      data: {
        labels: inventory.map((row) => row.label),
        datasets: [
          {
            data: inventory.map((row) => row.listings),
            backgroundColor: CHART_COLORS,
            borderColor: '#111317',
            borderWidth: 2,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '62%',
        plugins: {
          legend: {
            position: 'bottom',
            labels: { color: '#9ca3af', font: { size: 11 }, boxWidth: 10, padding: 12 },
          },
        },
      },
    });

    const brands = chartsData.topBrands || [];
    drawChart('brands', 'chart-brands', {
      type: 'bar',
      data: {
        labels: brands.map((row) => row.brand),
        datasets: [
          {
            label: 'Listings',
            data: brands.map((row) => row.listings),
            backgroundColor: 'rgba(255,255,255,0.72)',
            borderRadius: 6,
            maxBarThickness: 42,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: { x: AXIS.x, y: AXIS.y },
      },
    });

    const funnel = (chartsData.funnel && chartsData.funnel.steps) || [];
    drawChart('funnel', 'chart-funnel', {
      type: 'bar',
      data: {
        labels: funnel.map((step) => step.label),
        datasets: [
          {
            data: funnel.map((step) => step.value),
            backgroundColor: ['#4b5563', '#6b7280', '#9ca3af', '#d1d5db', '#ffffff'],
            borderRadius: 6,
            maxBarThickness: 26,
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
            callbacks: {
              afterLabel: (item) => {
                const step = funnel[item.dataIndex];
                return step && step.rateFromPrevious != null
                  ? step.rateFromPrevious + '% of the previous step'
                  : '';
              },
            },
          },
        },
        scales: {
          x: { ...AXIS.y, beginAtZero: true, ticks: { color: '#6b7280', precision: 0 } },
          y: { ...AXIS.x, grid: { display: false } },
        },
      },
    });

    const sellThrough = (chartsData.funnel && chartsData.funnel.sellThrough) || 0;
    const subtitle = $('funnel-sellthrough');
    if (subtitle) subtitle.textContent = sellThrough + '% sell-through';
  }

  /* ── KPI strip ───────────────────────────────────────────────────────── */

  function renderKpis(kpis) {
    const cards = [
      { label: 'Listed vehicles', value: kpis.listed, hint: kpis.available + ' available now', accent: true },
      { label: 'Active holds', value: kpis.activeHolds, hint: peso(kpis.depositsHeld) + ' in deposits' },
      { label: 'Available value', value: peso(kpis.availableValue), hint: 'Cash list price on the floor' },
      { label: 'Revenue', value: peso(kpis.revenue), hint: kpis.completedSales + ' completed sale(s)' },
      { label: 'New inquiries', value: kpis.newInquiries, hint: 'Waiting for a reply' },
      { label: 'Test drives', value: kpis.newTestDrives, hint: 'Requested, not confirmed' },
      { label: 'Consignments', value: kpis.pendingConsignments, hint: 'Pending review' },
      { label: 'Reviews', value: kpis.pendingReviews, hint: 'Awaiting moderation' },
    ];

    $('admin-kpis').innerHTML = cards
      .map(
        (card) =>
          '<article class="admin-kpi' + (card.accent ? ' is-accent' : '') + '">' +
          '<span class="label">' + esc(card.label) + '</span>' +
          '<span class="value">' + esc(card.value) + '</span>' +
          '<span class="hint">' + esc(card.hint) + '</span>' +
          '</article>'
      )
      .join('');
  }

  /* ── overview ────────────────────────────────────────────────────────── */

  async function loadOverview() {
    const data = await api().admin.summary();
    renderKpis(data.kpis);
    renderCharts(data.charts);
    $('admin-loading').hidden = true;
    $('admin-content').hidden = false;

    const counts = {
      inventory: data.kpis.listed,
      reservations: data.kpis.activeHolds,
      consignments: data.kpis.pendingConsignments,
      inbox: data.kpis.newInquiries + data.kpis.newTestDrives,
      reviews: data.kpis.pendingReviews,
    };
    Object.entries(counts).forEach(([key, value]) => {
      const node = document.querySelector('[data-count-for="' + key + '"]');
      if (node) node.textContent = String(value);
    });
  }

  /* ── queues ──────────────────────────────────────────────────────────── */

  const QUEUES = {
    inventory: {
      title: 'Inventory',
      note: 'Hide a car to take it off the showroom floor without losing its history.',
      columns: ['Vehicle', 'Stock no.', 'Price', 'Status', 'Actions'],
      load: () => api().admin.cars({}),
      rows: (items) =>
        items.map((car) => ({
          cells: [
            '<span class="strong">' + esc(car.title) + '</span><br><span class="muted">' +
              esc(car.brand) + ' &middot; ' + esc(car.bodyLabel) + ' &middot; ' + esc(car.mileageLabel) + '</span>',
            '<span class="num">' + esc(car.stockNo) + '</span>',
            '<span class="num">' + esc(car.priceLabel) + '</span>',
            pill(car.status),
            '<div class="row-actions">' +
              (car.status === 'hidden'
                ? actionButton('Relist', 'car-status', car.id, { primary: true })
                : actionButton('Sold', 'car-sold', car.id, { primary: true }) +
                  actionButton('Hide', 'car-hide', car.id, { danger: true })) +
              '</div>',
          ],
        })),
    },

    reservations: {
      title: 'Reservations',
      note: 'The hold ledger. Completing a reservation marks the car sold; cancelling returns it to the floor.',
      columns: ['Reference', 'Vehicle', 'Buyer', 'Deposit', 'Time left', 'Status', 'Actions'],
      load: () => api().admin.reservations({}),
      rows: (items) =>
        items.map((row) => ({
          cells: [
            '<span class="num strong">' + esc(row.ref) + '</span><br><span class="muted">' +
              esc(dateLabel(row.createdAt)) + '</span>',
            '<span class="strong">' + esc(row.carTitle) + '</span><br><span class="muted">' +
              esc(row.priceLabel) + '</span>',
            esc(row.buyerName) + '<br><span class="muted">' + esc(row.buyerPhone) + '</span>',
            '<span class="num">' + esc(row.depositLabel) + '</span>',
            row.status === 'active'
              ? '<span class="num">' + row.hoursLeft + 'h</span>'
              : '<span class="muted">&mdash;</span>',
            pill(row.status),
            row.status === 'active'
              ? '<div class="row-actions">' +
                actionButton('Complete', 'res-complete', row.id, { primary: true }) +
                actionButton('Cancel', 'res-cancel', row.id, { danger: true }) +
                '</div>'
              : '<span class="muted">&mdash;</span>',
          ],
        })),
    },

    consignments: {
      title: 'Consignment review',
      note: 'Sellers waiting to hear back. The commission shown is what the API stored, not what the page claimed.',
      columns: ['Reference', 'Vehicle', 'Asking', 'Commission', 'Seller', 'Status', 'Actions'],
      load: () => api().admin.consignments({}),
      rows: (items) =>
        items.map((row) => ({
          cells: [
            '<span class="num strong">' + esc(row.ref) + '</span><br><span class="muted">' +
              esc(dateLabel(row.createdAt)) + '</span>',
            '<span class="strong">' + esc(row.vehicle) + '</span>',
            '<span class="num">' + esc(row.askingPriceLabel) + '</span>',
            '<span class="num">' + esc(row.commissionAmountLabel) + '</span><br><span class="muted">net ' +
              esc(row.netPayoutLabel) + '</span>',
            esc(row.sellerName) + '<br><span class="muted">' + esc(row.sellerContact) + '</span>',
            pill(row.status),
            '<div class="row-actions">' +
              (row.status === 'pending'
                ? actionButton('Inspect', 'sell-inspection', row.id) +
                  actionButton('Verify', 'sell-verified', row.id, { primary: true }) +
                  actionButton('Reject', 'sell-rejected', row.id, { danger: true })
                : '<span class="muted">&mdash;</span>') +
              '</div>',
          ],
        })),
    },

    inbox: {
      title: 'Inbox',
      note: 'Contact-form messages and test-drive requests, newest first.',
      columns: ['Kind', 'Who', 'Vehicle / subject', 'Message', 'When', 'Actions'],
      load: async () => {
        const [inquiries, drives] = await Promise.all([
          api().admin.inquiries({}),
          api().admin.testDrives({}),
        ]);
        return { inquiries: inquiries.items || [], drives: drives.items || [] };
      },
      rows: (data) => {
        const items = [];

        (data.inquiries || []).forEach((row) => {
          items.push({
            cells: [
              '<span class="pill is-info">' + esc(row.type.replace(/_/g, ' ')) + '</span>',
              esc(row.name) + '<br><span class="muted">' + esc(row.email) + '</span>',
              row.carTitle ? esc(row.carTitle) : '<span class="muted">General</span>',
              '<span class="muted">' + esc(String(row.message).slice(0, 120)) + '</span>',
              '<span class="num">' + esc(dateLabel(row.createdAt)) + '</span>',
              '<div class="row-actions">' +
                (row.status === 'new'
                  ? actionButton('Replied', 'inq-replied', row.id, { primary: true }) +
                    actionButton('Close', 'inq-closed', row.id)
                  : pill(row.status)) +
                '</div>',
            ],
          });
        });

        (data.drives || []).forEach((row) => {
          items.push({
            cells: [
              '<span class="pill is-warn">test drive</span>',
              esc(row.name) + '<br><span class="muted">' + esc(row.phone) + '</span>',
              row.carTitle ? esc(row.carTitle) : '<span class="muted">Any vehicle</span>',
              '<span class="muted">' +
                (row.preferredDate ? esc(row.preferredDate) : 'No date given') +
                (row.preferredTime ? ' &middot; ' + esc(row.preferredTime) : '') +
                '</span>',
              '<span class="num">' + esc(dateLabel(row.createdAt)) + '</span>',
              '<div class="row-actions">' +
                (row.status === 'requested'
                  ? actionButton('Confirm', 'td-confirmed', row.id, { primary: true }) +
                    actionButton('Done', 'td-completed', row.id) +
                    actionButton('Cancel', 'td-cancelled', row.id, { danger: true })
                  : pill(row.status)) +
                '</div>',
            ],
          });
        });

        return items;
      },
    },

    reviews: {
      title: 'Review moderation',
      note: 'New reviews stay invisible on the site until you publish them here.',
      columns: ['Vehicle', 'Author', 'Rating', 'Review', 'When', 'Status', 'Actions'],
      load: () => api().admin.reviews({}),
      rows: (items) =>
        items.map((row) => ({
          cells: [
            '<span class="strong">' + esc(row.carTitle) + '</span>',
            esc(row.authorName),
            '<span class="num">' + '★'.repeat(row.rating) + '</span>',
            '<span class="muted">' + esc(String(row.body || '').slice(0, 140) || '—') + '</span>',
            '<span class="num">' + esc(dateLabel(row.createdAt)) + '</span>',
            pill(row.status),
            '<div class="row-actions">' +
              (row.status !== 'published' ? actionButton('Publish', 'rev-published', row.id, { primary: true }) : '') +
              (row.status !== 'hidden' ? actionButton('Hide', 'rev-hidden', row.id, { danger: true }) : '') +
              '</div>',
          ],
        })),
    },
  };

  function renderTable(queue, items) {
    $('panel-title').textContent = queue.title;
    $('panel-note').textContent = queue.note;

    $('panel-head').innerHTML =
      '<tr>' + queue.columns.map((column) => '<th>' + esc(column) + '</th>').join('') + '</tr>';

    const rows = queue.rows(items) || [];
    const body = $('panel-body');
    const empty = $('panel-empty');

    if (!rows.length) {
      body.innerHTML = '';
      empty.hidden = false;
      return;
    }

    empty.hidden = true;
    body.innerHTML = rows
      .map(
        (row) =>
          '<tr>' + row.cells.map((cell) => '<td>' + cell + '</td>').join('') + '</tr>'
      )
      .join('');
  }

  async function loadQueue(tab) {
    const queue = QUEUES[tab];
    if (!queue) return;

    activeTab = tab;
    $('panel-body').innerHTML =
      '<tr><td colspan="' + queue.columns.length + '"><div class="admin-loading">Loading&hellip;</div></td></tr>';

    try {
      renderTable(queue, await queue.load());
    } catch (error) {
      $('panel-body').innerHTML = '';
      $('panel-empty').hidden = false;
      alertBox(error.message || 'Could not load that queue.');
    }
  }

  /* ── admin actions ───────────────────────────────────────────────────── */

  const ACTIONS = {
    'car-status': (id) => api().admin.setCarStatus(id, 'available'),
    'car-sold': (id) => api().admin.setCarStatus(id, 'sold'),
    'car-hide': (id) => api().admin.hideCar(id),
    'res-complete': (id) => api().admin.setReservationStatus(id, 'completed'),
    'res-cancel': (id) => api().admin.setReservationStatus(id, 'cancelled'),
    'sell-inspection': (id) => api().admin.setConsignmentStatus(id, 'inspection'),
    'sell-verified': (id) => api().admin.setConsignmentStatus(id, 'verified'),
    'sell-rejected': (id) => api().admin.setConsignmentStatus(id, 'rejected', 'Rejected from the console.'),
    'inq-replied': (id) => api().admin.setInquiryStatus(id, 'replied'),
    'inq-closed': (id) => api().admin.setInquiryStatus(id, 'closed'),
    'td-confirmed': (id) => api().admin.setTestDriveStatus(id, 'confirmed'),
    'td-completed': (id) => api().admin.setTestDriveStatus(id, 'completed'),
    'td-cancelled': (id) => api().admin.setTestDriveStatus(id, 'cancelled'),
    'rev-published': (id) => api().admin.setReviewStatus(id, 'published'),
    'rev-hidden': (id) => api().admin.setReviewStatus(id, 'hidden'),
  };

  const CONFIRM = {
    'car-hide': 'Hide this listing? It leaves the showroom but keeps its history.',
    'car-sold': 'Mark this car as sold? It disappears from the public showroom.',
    'res-complete': 'Finalise this sale? The hold closes and the car is marked sold.',
    'res-cancel': 'Cancel this hold? The deposit is voided and the car returns to the floor.',
    'sell-rejected': 'Reject this consignment?',
  };

  async function runAction(button) {
    const action = button.getAttribute('data-action');
    const id = button.getAttribute('data-id');
    const handler = ACTIONS[action];
    if (!handler) return;

    if (CONFIRM[action] && !window.confirm(CONFIRM[action])) return;

    const original = button.textContent;
    button.disabled = true;
    button.textContent = 'Working…';

    try {
      await handler(id);
      alertBox('Saved.', 'ok');
      await Promise.all([loadOverview(), loadQueue(activeTab)]);
    } catch (error) {
      alertBox(error.message || 'That change could not be saved.');
      button.disabled = false;
      button.textContent = original;
    }
  }

  /* ── boot ────────────────────────────────────────────────────────────── */

  function bindEvents() {
    $('admin-tabs').addEventListener('click', (event) => {
      const tab = event.target.closest('.admin-tab');
      if (!tab) return;

      Array.prototype.forEach.call(document.querySelectorAll('.admin-tab'), (node) => {
        node.classList.toggle('is-active', node === tab);
      });

      loadQueue(tab.getAttribute('data-tab'));
    });

    $('panel-body').addEventListener('click', (event) => {
      const button = event.target.closest('[data-action]');
      if (button) runAction(button);
    });

    $('panel-refresh').addEventListener('click', () => {
      loadOverview().catch(() => {});
      loadQueue(activeTab);
    });

    $('admin-signout').addEventListener('click', async () => {
      try {
        await api().auth.logout();
      } finally {
        window.location.href = '../signin.html';
      }
    });
  }

  async function init() {
    if (!api()) {
      $('admin-loading').textContent = 'The KaBuyo service could not be reached. Refresh to try again.';
      return;
    }

    try {
      const session = await api().auth.me();
      const user = session && session.user;

      if (!user) {
        const next = encodeURIComponent(window.location.pathname);
        window.location.href = '../signin.html?next=' + next;
        return;
      }

      if (user.role !== 'admin') {
        $('admin-loading').textContent = 'This console is for administrators.';
        window.setTimeout(() => {
          window.location.href = '../my-reservations.html';
        }, 1200);
        return;
      }

      $('admin-who').textContent = user.fullName + ' · ' + user.email;
    } catch (error) {
      $('admin-loading').textContent = 'Could not verify your session. Refresh to try again.';
      return;
    }

    bindEvents();

    try {
      await loadOverview();
    } catch (error) {
      alertBox(error.message || 'Could not load the dashboard figures.');
      $('admin-loading').hidden = true;
    }

    loadQueue(activeTab);
  }

  document.addEventListener('DOMContentLoaded', init);
})();
