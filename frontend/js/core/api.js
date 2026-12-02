/**
 * KaBuyo API client — the ONE way any page talks to the backend.
 *
 * Include it before your page script:
 *   <script src="js/api.js"></script>
 *
 * Then use the namespaced helpers:
 *   const { items } = await KabuyoApi.cars.list({ brand: 'Toyota' });
 *   await KabuyoApi.reservations.create({ carId: 4, buyerName: '…' });
 *
 * Why a wrapper: cookies are sent automatically, the error envelope is turned
 * into a real Error with `.fields` for form highlighting, and every request
 * carries the X-Requested-With header the API expects on writes.
 *
 * Style rule for the team: no bare `fetch('/api/…')` anywhere else.
 */
(function (global) {
  'use strict';

  const BASE = global.KABUYO_API_BASE || '/api';

  class ApiError extends Error {
    constructor(payload, status) {
      const detail = (payload && payload.error) || {};
      super(detail.message || `Request failed (${status})`);
      this.name = 'ApiError';
      this.status = status;
      this.code = detail.code || 'UNKNOWN';
      /** Field-level messages, e.g. { email: 'Already registered' } */
      this.fields = detail.fields || null;
    }
  }

  async function request(path, options) {
    const opts = options || {};
    const isForm = typeof FormData !== 'undefined' && opts.body instanceof FormData;

    const headers = Object.assign(
      { 'X-Requested-With': 'fetch', Accept: 'application/json' },
      opts.headers || {}
    );
    if (opts.body !== undefined && !isForm) headers['Content-Type'] = 'application/json';

    const response = await fetch(BASE + path, {
      method: opts.method || 'GET',
      credentials: 'same-origin',
      headers,
      signal: opts.signal,
      body: opts.body === undefined ? undefined : isForm ? opts.body : JSON.stringify(opts.body),
    });

    let payload = null;
    const text = await response.text();
    if (text) {
      try {
        payload = JSON.parse(text);
      } catch {
        payload = null;
      }
    }

    if (!response.ok || (payload && payload.ok === false)) {
      throw new ApiError(payload, response.status);
    }
    if ((opts.method || 'GET').toUpperCase() !== 'GET') {
      cache.clear();
    }
    return payload ? payload.data : null;
  }

  /* ── Short-TTL session cache + background preloader ───────────────────── */
  const CACHE_PREFIX = 'kb:api-cache:';
  const DEFAULT_TTL_MS = 60 * 1000;
  const inflight = Object.create(null);
  const warmedImages = Object.create(null);

  function toCutoutUrl(rawImg) {
    const raw = rawImg || 'assets/cars/car-innova.png';
    const base =
      raw.startsWith('assets/cars/') && !raw.includes('cutouts/')
        ? raw.replace('assets/cars/', 'assets/cars/cutouts/')
        : raw;
    return base + (base.includes('?') ? '&' : '?') + 'v=2';
  }

  function warmImageUrl(url) {
    if (!url || warmedImages[url] || typeof Image === 'undefined') return;
    warmedImages[url] = true;
    const img = new Image();
    img.decoding = 'async';
    img.src = url.startsWith('assets/') ? '/' + url : url;
  }

  const cache = {
    toCutoutUrl,
    get: function (key) {
      try {
        const raw = global.sessionStorage.getItem(CACHE_PREFIX + key);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (!parsed || (parsed.exp && Date.now() > parsed.exp)) {
          global.sessionStorage.removeItem(CACHE_PREFIX + key);
          return null;
        }
        return parsed.data;
      } catch {
        return null;
      }
    },
    set: function (key, data, ttlMs) {
      try {
        global.sessionStorage.setItem(
          CACHE_PREFIX + key,
          JSON.stringify({ data: data, exp: Date.now() + (ttlMs || DEFAULT_TTL_MS) })
        );
      } catch {
        /* quota or private mode */
      }
    },
    clear: function () {
      try {
        const toRemove = [];
        for (let i = 0; i < global.sessionStorage.length; i += 1) {
          const k = global.sessionStorage.key(i);
          if (k && k.startsWith(CACHE_PREFIX)) toRemove.push(k);
        }
        toRemove.forEach((k) => global.sessionStorage.removeItem(k));
      } catch {
        /* ignore */
      }
    },
    warmInventory: function () {
      const existing = cache.get('cars:list:60');
      if (existing && existing.items) {
        existing.items.forEach((c) => warmImageUrl(toCutoutUrl(c.transparentImage || c.primaryImage)));
        return Promise.resolve(existing);
      }
      if (inflight['cars:list:60']) return inflight['cars:list:60'];
      inflight['cars:list:60'] = api.cars
        .list({ limit: 60 })
        .then((data) => {
          if (data) {
            cache.set('cars:list:60', data);
            (data.items || []).forEach((c) =>
              warmImageUrl(toCutoutUrl(c.transparentImage || c.primaryImage))
            );
          }
          return data;
        })
        .catch(() => null)
        .finally(() => {
          delete inflight['cars:list:60'];
        });
      return inflight['cars:list:60'];
    },
    prefetchCar: function (id) {
      if (!id) return Promise.resolve(null);
      const key = 'cars:detail:' + id;
      const existing = cache.get(key);
      if (existing) {
        warmImageUrl(toCutoutUrl(existing.transparentImage || existing.primaryImage));
        return Promise.resolve(existing);
      }
      if (inflight[key]) return inflight[key];
      inflight[key] = api.cars
        .get(id)
        .then((car) => {
          if (car) {
            cache.set(key, car);
            warmImageUrl(toCutoutUrl(car.transparentImage || car.primaryImage));
          }
          return car;
        })
        .catch(() => null)
        .finally(() => {
          delete inflight[key];
        });
      return inflight[key];
    },
  };

  function qs(params) {
    if (!params) return '';
    const search = new URLSearchParams();
    Object.entries(params).forEach(function (entry) {
      const value = entry[1];
      if (value === undefined || value === null || value === '') return;
      search.append(entry[0], value);
    });
    const text = search.toString();
    return text ? `?${text}` : '';
  }

  const api = {
    ApiError,
    cache,

    /** Raw access, for anything the namespaces below do not cover yet. */
    request,

    health: function () {
      return request('/health');
    },

    cars: {
      /** list({ brand, body, fuel, transmission, assurance, minPrice, maxPrice, yearFrom, yearTo, q, sort, page, limit }) */
      list: function (params) {
        return request('/cars' + qs(params));
      },
      /** Sidebar counts: { total, available, brands, bodyTypes, fuels, transmissions, assurances, priceBands, years } */
      facets: function () {
        return request('/cars/facets');
      },
      get: function (id) {
        return request('/cars/' + encodeURIComponent(id));
      },
      compare: function (ids) {
        return request('/cars/compare?ids=' + encodeURIComponent([].concat(ids).join(',')));
      },
      reviews: function (id) {
        return request('/cars/' + encodeURIComponent(id) + '/reviews');
      },
    },

    auth: {
      /** { user: null } when signed out */
      me: function () {
        return request('/auth/me');
      },
      login: function (credentials) {
        return request('/auth/login', { method: 'POST', body: credentials });
      },
      register: function (payload) {
        return request('/auth/register', { method: 'POST', body: payload });
      },
      logout: async function () {
        const result = await request('/auth/logout', { method: 'POST' });
        global.dispatchEvent(new CustomEvent('kabuyo:auth-changed', { detail: { user: null } }));
        return result;
      },
    },

    reservations: {
      /** { carId, buyerName, buyerEmail, buyerPhone, contactMethod, notes } */
      create: function (payload) {
        return request('/reservations', { method: 'POST', body: payload });
      },
      mine: function () {
        return request('/reservations/me');
      },
      cancel: function (id) {
        return request('/reservations/' + encodeURIComponent(id) + '/cancel', { method: 'PATCH' });
      },
      complete: function (id) {
        return request('/reservations/' + encodeURIComponent(id) + '/complete', {
          method: 'PATCH',
        });
      },
      receipt: function (ref) {
        return request('/reservations/' + encodeURIComponent(ref) + '/receipt');
      },
    },

    sell: {
      /** Accepts a FormData (fields + photos[]) — multipart, never JSON. */
      submit: function (formData) {
        return request('/sell-submissions', { method: 'POST', body: formData });
      },
      mine: function () {
        return request('/sell-submissions/me');
      },
    },

    inquiries: {
      create: function (payload) {
        return request('/inquiries', { method: 'POST', body: payload });
      },
    },

    testDrives: {
      create: function (payload) {
        return request('/test-drives', { method: 'POST', body: payload });
      },
    },

    admin: {
      /** Everything the dashboard overview needs, in one round trip. */
      summary: function () {
        return request('/admin/analytics/summary');
      },
      analytics: function (chart) {
        return request('/admin/analytics/' + encodeURIComponent(chart));
      },
      cars: function (params) {
        return request('/admin/cars' + qs(params));
      },
      createCar: function (payload) {
        return request('/admin/cars', { method: 'POST', body: payload });
      },
      updateCar: function (id, payload) {
        return request('/admin/cars/' + encodeURIComponent(id), { method: 'PATCH', body: payload });
      },
      setCarStatus: function (id, status) {
        return request('/admin/cars/' + encodeURIComponent(id) + '/status', {
          method: 'PATCH',
          body: { status: status },
        });
      },
      hideCar: function (id) {
        return request('/admin/cars/' + encodeURIComponent(id), { method: 'DELETE' });
      },
      reservations: function (params) {
        return request('/admin/reservations' + qs(params));
      },
      setReservationStatus: function (id, status) {
        return request('/admin/reservations/' + encodeURIComponent(id), {
          method: 'PATCH',
          body: { status: status },
        });
      },
      simulateReservationExpiry: function (id) {
        return request('/admin/reservations/' + encodeURIComponent(id) + '/simulate-expiry', {
          method: 'POST',
        });
      },
      sweepReservations: function () {
        return request('/admin/reservations/sweep', { method: 'POST' });
      },
      resetDemoData: function () {
        return request('/admin/demo/reset', { method: 'POST' });
      },
      consignments: function (params) {
        return request('/admin/sell-submissions' + qs(params));
      },
      setConsignmentStatus: function (id, status, adminNotes) {
        return request('/admin/sell-submissions/' + encodeURIComponent(id), {
          method: 'PATCH',
          body: { status: status, adminNotes: adminNotes },
        });
      },
      deleteConsignment: function (id) {
        return request('/admin/sell-submissions/' + encodeURIComponent(id), {
          method: 'DELETE',
        });
      },
      inquiries: function (params) {
        return request('/admin/inquiries' + qs(params));
      },
      setInquiryStatus: function (id, status) {
        return request('/admin/inquiries/' + encodeURIComponent(id), {
          method: 'PATCH',
          body: { status: status },
        });
      },
      testDrives: function (params) {
        return request('/admin/test-drives' + qs(params));
      },
      setTestDriveStatus: function (id, status) {
        return request('/admin/test-drives/' + encodeURIComponent(id), {
          method: 'PATCH',
          body: { status: status },
        });
      },
      reviews: function (params) {
        return request('/admin/reviews' + qs(params));
      },
      setReviewStatus: function (id, status) {
        return request('/admin/reviews/' + encodeURIComponent(id), {
          method: 'PATCH',
          body: { status: status },
        });
      },
      demoExpireReservation: function (id) {
        return request('/admin/reservations/' + encodeURIComponent(id) + '/demo-expire', {
          method: 'POST',
        });
      },
      simulateReservationExpiry: function (id) {
        return api.admin.demoExpireReservation(id);
      },
    },

    config: {
      get: function () {
        return request('/config')
          .then(function (res) {
            if (res && res.business) {
              Object.assign(api.business, res.business);
            }
            return res;
          })
          .catch(function () {
            return { business: api.business };
          });
      },
    },
  };

  // ── business numbers with safe fallbacks ───────────────────────────────
  api.business = {
    reservationHours: 48,
    depositRate: 0.02,
    commissionRate: 0.065,
  };

  // ── small shared display helpers ───────────────────────────────────────
  api.formatPeso = function (value) {
    return '₱' + Number(value || 0).toLocaleString('en-PH', { maximumFractionDigits: 0 });
  };

  api.escapeHtml = function (value) {
    return String(value === null || value === undefined ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  };

  api.formatDate = function (iso, options) {
    if (!iso) return '—';
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '—';
    const opts = options || { day: '2-digit', month: 'short', year: 'numeric' };
    return new Intl.DateTimeFormat('en-PH', opts).format(date);
  };

  /** Paints field-level errors from a 400/409 onto the form. */
  api.showFieldErrors = function (form, error) {
    if (!form) return;
    form.querySelectorAll('[data-error]').forEach(function (node) {
      node.textContent = '';
    });
    if (!error || !error.fields) return;
    Object.entries(error.fields).forEach(function (entry) {
      const name = entry[0];
      const node = form.querySelector('[data-error="' + name + '"]');
      if (node) node.textContent = entry[1];
    });
  };

  api.clearCache = function () {
    cache.clear();
  };

  // ── Live SSE updates across devices ────────────────────────────────────
  let liveSource = null;
  const liveListeners = new Set();

  function ensureLiveSource() {
    if (liveSource || typeof global.EventSource !== 'function') return;
    liveSource = new global.EventSource(BASE + '/events');
    liveSource.addEventListener('car:updated', function (ev) {
      cache.clear();
      let payload = null;
      try {
        payload = JSON.parse(ev.data || '{}');
      } catch {
        payload = {};
      }
      liveListeners.forEach(function (fn) {
        try {
          fn(payload);
        } catch (err) {
          console.warn('Live event listener error:', err);
        }
      });
    });
  }

  api.live = {
    subscribe: function (fn) {
      if (typeof fn !== 'function') return function () {};
      liveListeners.add(fn);
      ensureLiveSource();
      return function () {
        liveListeners.delete(fn);
      };
    },
  };

  global.KabuyoApi = api;
  global.KabuyoApiError = ApiError;
})(window);
