/**
 * KaBuyo — Featured Editorial Showroom
 *
 * Powers the editorial showroom on index.html. Features a prominent
 * spotlight centerpiece with interactive companion queue navigation.
 */
(function () {
  'use strict';

  const grid = document.getElementById('featured-grid');
  if (!grid || !window.KabuyoApi) return;

  const esc = window.KabuyoApi.escapeHtml;
  const formatPeso = window.KabuyoApi.formatPeso;
  const escapeRegExp = (str) => String(str || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  let cars = [];
  let activeIndex = 0;
  let grainyCarousel = null;

  function toCutoutUrl(url) {
    if (window.KabuyoApi && window.KabuyoApi.cache && window.KabuyoApi.cache.toCutoutUrl) {
      return window.KabuyoApi.cache.toCutoutUrl(url);
    }
    const raw = url || 'assets/cars/car-innova.png';
    const base =
      raw.startsWith('assets/cars/') && !raw.includes('cutouts/')
        ? raw.replace('assets/cars/', 'assets/cars/cutouts/')
        : raw;
    return base + (base.includes('?') ? '&' : '?') + 'v=2';
  }

  function renderSpotlight(car) {
    const title = [car.brand, car.model].filter(Boolean).join(' ');
    const variant = car.variant ? esc(car.variant) : '';
    const image = toCutoutUrl(car.transparentImage || car.primaryImage);
    const status = car.status || 'available';
    const statusWord = car.statusLabel || status.charAt(0).toUpperCase() + status.slice(1);
    const assurance = car.assuranceLabel || 'Certified Pre-Owned';
    const depositRate =
      (window.KabuyoApi && window.KabuyoApi.business && window.KabuyoApi.business.depositRate) ||
      0.02;
    const deposit = Math.round(Number(car.price || 0) * depositRate);
    const depositLabel = formatPeso(deposit);
    const hub = car.cityHub ? esc(car.cityHub) : 'NCR Vault · Manila';
    const color = car.color ? esc(car.color) : 'Curated Finish';
    const desc = car.description
      ? esc(car.description)
      : 'Hand-inspected, verified maintenance history, available for immediate handover.';

    const displayVariant = variant && !(car.title || '').includes(car.variant);
    const modelWord = (
      car.model ||
      String(car.title || '')
        .replace(new RegExp('^\\d{4}\\s+' + escapeRegExp(car.brand || '') + '\\s*', 'i'), '')
        .split(' ')[0] ||
      car.brand ||
      ''
    ).toUpperCase();

    return (
      '<div class="spotlight-media-wrap">' +
      '<span class="spotlight-brand-kicker">' +
      esc(String(car.brand || '').toUpperCase()) +
      '</span>' +
      '<div class="spotlight-watermark" aria-hidden="true">' +
      esc(modelWord) +
      '</div>' +
      '<div class="spotlight-figure">' +
      '<img src="' +
      esc(image) +
      '" alt="' +
      esc(title) +
      '" class="spotlight-car-img" loading="eager">' +
      '</div>' +
      '<div class="spotlight-bottom-meta">' +
      '<span class="spotlight-hub"><i class="ph ph-map-pin ph-light"></i>' +
      hub +
      '</span>' +
      '<span class="spotlight-color"><i class="ph ph-paint-brush ph-light"></i>' +
      color +
      '</span>' +
      '</div>' +
      '</div>' +
      '<div class="spotlight-dossier">' +
      '<div class="spotlight-brand-row">' +
      '<span class="spotlight-make-pill">' +
      esc(car.brand) +
      '</span>' +
      '<span class="spotlight-sep">·</span>' +
      '<span class="spotlight-year-pill">' +
      esc(car.year) +
      '</span>' +
      '<span class="spotlight-sep">·</span>' +
      '<span class="spotlight-assurance-pill"><i class="ph ph-seal-check ph-light"></i>' +
      esc(assurance) +
      '</span>' +
      '<span class="spotlight-sep">·</span>' +
      '<span class="spotlight-status-pill is-' +
      esc(status) +
      '"><i class="spotlight-status-dot" aria-hidden="true"></i>' +
      esc(statusWord) +
      '</span>' +
      '</div>' +
      '<h3 class="spotlight-title">' +
      esc(car.title || title) +
      '</h3>' +
      (displayVariant ? '<div class="spotlight-variant">' + variant + '</div>' : '') +
      '<div class="spotlight-pricing-row">' +
      '<div class="spotlight-price">' +
      esc(car.priceLabel || formatPeso(car.price)) +
      '</div>' +
      '<div class="spotlight-deposit">' +
      '<i class="ph ph-shield-check ph-light"></i>' +
      '<span>' +
      esc(Number((depositRate * 100).toFixed(2)) + '% Hold Deposit: ' + depositLabel) +
      '</span>' +
      '</div>' +
      '</div>' +
      '<div class="spotlight-specs-grid">' +
      '<div class="spotlight-spec-capsule">' +
      '<span class="spec-label">Mileage</span>' +
      '<span class="spec-val"><i class="ph ph-gauge ph-light"></i>' +
      esc(car.mileageLabel || '—') +
      '</span>' +
      '</div>' +
      '<div class="spotlight-spec-capsule">' +
      '<span class="spec-label">Transmission</span>' +
      '<span class="spec-val"><i class="ph ph-gear-six ph-light"></i>' +
      esc(car.transmissionLabel || '—') +
      '</span>' +
      '</div>' +
      '<div class="spotlight-spec-capsule">' +
      '<span class="spec-label">Fuel</span>' +
      '<span class="spec-val"><i class="ph ph-gas-pump ph-light"></i>' +
      esc(car.fuelLabel || '—') +
      '</span>' +
      '</div>' +
      '<div class="spotlight-spec-capsule">' +
      '<span class="spec-label">Body Type</span>' +
      '<span class="spec-val"><i class="ph ph-car ph-light"></i>' +
      esc(car.bodyLabel || '—') +
      '</span>' +
      '</div>' +
      '</div>' +
      '<p class="spotlight-desc">' +
      desc +
      '</p>' +
      '<div class="spotlight-actions">' +
      '<a href="car-details.html?carId=' +
      encodeURIComponent(car.id) +
      '" class="btn-spotlight-primary">' +
      '<i class="ph ph-arrow-right ph-light"></i>' +
      '<span>View Vehicle Details</span>' +
      '</a>' +
      '<a href="compare.html?car1=' +
      encodeURIComponent(car.id) +
      '" class="btn-spotlight-secondary">' +
      '<i class="ph ph-scales ph-light"></i>' +
      '<span>Compare</span>' +
      '</a>' +
      '</div>' +
      '</div>'
    );
  }

  function renderThumb(car, index) {
    const title = [car.brand, car.model].filter(Boolean).join(' ');
    const image = toCutoutUrl(car.transparentImage || car.primaryImage);
    const isActive = index === activeIndex;
    const modelWord = (car.model || car.brand || '').split(' ')[0].toUpperCase();

    return (
      '<article class="showroom-thumb-card glass-spotlight-target' +
      (isActive ? ' is-active' : '') +
      '" data-index="' +
      index +
      '" tabindex="0" role="button" aria-pressed="' +
      isActive +
      '" aria-label="Showcase ' +
      esc(title) +
      '">' +
      '<div class="thumb-media">' +
      '<span class="thumb-watermark" aria-hidden="true">' +
      esc(modelWord) +
      '</span>' +
      '<img src="' +
      esc(image) +
      '" alt="' +
      esc(title) +
      '" class="thumb-car-img" loading="lazy">' +
      '</div>' +
      '<div class="thumb-meta">' +
      '<div class="thumb-title">' +
      esc(car.year) +
      ' ' +
      esc(title) +
      '</div>' +
      '<div class="thumb-price">' +
      esc(car.priceLabel || formatPeso(car.price)) +
      '</div>' +
      '<div class="thumb-specs">' +
      esc(car.mileageLabel || '') +
      ' · ' +
      esc(car.transmissionLabel || '') +
      '</div>' +
      '</div>' +
      '</article>'
    );
  }

  function updateActiveCar(index, syncCarousel) {
    if (index < 0 || index >= cars.length || index === activeIndex) return;

    const spotlight = document.getElementById('showroom-spotlight');
    const counter = document.getElementById('showroom-count');
    const carousel = document.getElementById('showroom-carousel');

    if (spotlight) {
      spotlight.classList.add('is-switching');
      setTimeout(function () {
        activeIndex = index;
        spotlight.innerHTML = renderSpotlight(cars[activeIndex]);
        spotlight.classList.remove('is-switching');

        if (counter) {
          counter.textContent = activeIndex + 1 + ' of ' + cars.length;
        }

        if (grainyCarousel && syncCarousel !== false) {
          grainyCarousel.setActiveIndex(activeIndex);
        } else if (carousel && !grainyCarousel) {
          const cards = carousel.querySelectorAll('.showroom-thumb-card');
          cards.forEach(function (card, i) {
            const active = i === activeIndex;
            card.classList.toggle('is-active', active);
            card.setAttribute('aria-pressed', String(active));
            if (active) {
              card.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
            }
          });
        }
        document.dispatchEvent(new CustomEvent('kb:content-rendered'));
      }, 160);
    }
  }

  function initShowroom(loadedCars) {
    cars = loadedCars;
    if (!cars.length) {
      grid.innerHTML =
        '<p class="featured-empty">No vehicles are currently listed in the curated collection.</p>';
      return;
    }

    grid.innerHTML =
      '<div class="showroom-stage">' +
      '<div class="showroom-spotlight lg-glass glass-spotlight-target" id="showroom-spotlight">' +
      renderSpotlight(cars[0]) +
      '</div>' +
      '<div class="showroom-gallery-wrap">' +
      '<div class="showroom-gallery-header">' +
      '<div class="showroom-gallery-title">' +
      '<span>CURATED VEHICLES</span>' +
      '<span class="showroom-gallery-count" id="showroom-count">1 of ' +
      cars.length +
      '</span>' +
      '</div>' +
      '<div class="showroom-nav-btns">' +
      '<button type="button" class="showroom-nav-btn prev" id="showroom-prev" aria-label="Previous vehicle">' +
      '<i class="ph ph-caret-left ph-light"></i>' +
      '</button>' +
      '<button type="button" class="showroom-nav-btn next" id="showroom-next" aria-label="Next vehicle">' +
      '<i class="ph ph-caret-right ph-light"></i>' +
      '</button>' +
      '</div>' +
      '</div>' +
      '<div class="showroom-carousel" id="showroom-carousel" role="region" tabindex="0" aria-label="Featured vehicles collection">' +
      cars.map(renderThumb).join('') +
      '</div>' +
      '</div>' +
      '</div>';

    // Hook up interactions
    const carousel = document.getElementById('showroom-carousel');
    if (carousel && window.GrainyCarousel) {
      carousel.classList.add('is-grainy');
      const carouselItems = cars.map(function (c, idx) {
        const title = [c.brand, c.model].filter(Boolean).join(' ');
        const image = toCutoutUrl(c.transparentImage || c.primaryImage);
        return {
          id: c.id,
          title: (c.year ? c.year + ' ' : '') + title,
          price: c.priceLabel || formatPeso(c.price),
          specs: [c.mileageLabel, c.transmissionLabel].filter(Boolean).join(' · '),
          image: image,
          index: idx,
        };
      });

      grainyCarousel = new window.GrainyCarousel(carousel, {
        items: carouselItems,
        activeIndex: activeIndex,
        onSelect: function (idx) {
          updateActiveCar(idx, false);
        },
      });
    } else if (carousel) {
      carousel.addEventListener('click', function (e) {
        const card = e.target.closest('.showroom-thumb-card');
        if (card && card.dataset.index !== undefined) {
          updateActiveCar(Number(card.dataset.index));
        }
      });
    }

    if (carousel) {
      carousel.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          if (grainyCarousel) {
            grainyCarousel.step(-1);
          } else {
            const nextIdx = (activeIndex - 1 + cars.length) % cars.length;
            updateActiveCar(nextIdx);
          }
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          if (grainyCarousel) {
            grainyCarousel.step(1);
          } else {
            const nextIdx = (activeIndex + 1) % cars.length;
            updateActiveCar(nextIdx);
          }
        } else if (e.key === 'Enter' || e.key === ' ') {
          const card = e.target.closest('.showroom-thumb-card');
          if (card && card.dataset.index !== undefined) {
            e.preventDefault();
            updateActiveCar(Number(card.dataset.index));
          }
        }
      });
    }

    const prevBtn = document.getElementById('showroom-prev');
    const nextBtn = document.getElementById('showroom-next');

    if (prevBtn) {
      prevBtn.addEventListener('click', function () {
        if (grainyCarousel) {
          grainyCarousel.step(-1);
        } else {
          const nextIdx = (activeIndex - 1 + cars.length) % cars.length;
          updateActiveCar(nextIdx);
        }
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', function () {
        if (grainyCarousel) {
          grainyCarousel.step(1);
        } else {
          const nextIdx = (activeIndex + 1) % cars.length;
          updateActiveCar(nextIdx);
        }
      });
    }

    document.dispatchEvent(new CustomEvent('kb:content-rendered'));
  }

  if (window.KabuyoApi.config) {
    window.KabuyoApi.config.get();
  }
  window.KabuyoApi.cars
    .list({ limit: 6, sort: 'newest' })
    .then(function (data) {
      const items = (data && data.items) || [];
      initShowroom(items);
    })
    .catch(function () {
      grid.innerHTML =
        '<p class="featured-empty">Could not load the curated showroom. Refresh to try again.</p>';
    });
})();
