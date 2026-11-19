/**
 * Featured cars on the landing pages.
 *
 * Reads the newest four listings from GET /api/cars, so the showroom strip
 * always matches the database instead of the four cards that used to be typed
 * into the HTML.
 */
(function () {
  'use strict';

  const grid = document.getElementById('featured-grid');
  if (!grid || !window.KabuyoApi) return;

  const esc = (value) => String(value === null || value === undefined ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

  const card = (car) => {
    const title = [car.brand, car.model].filter(Boolean).join(' ');
    const variant = car.variant ? '(' + esc(car.variant) + ')' : '';
    const image = car.primaryImage || 'assets/cars/car-innova.png';
    const status = car.status || 'available';
    const statusWord = car.statusLabel || status.charAt(0).toUpperCase() + status.slice(1);

    return '<article class="car-card">' +
      '<div class="car-image-container">' +
      '<img src="' + esc(image) + '" alt="' + esc(title) + '" loading="lazy">' +
      '<span class="car-badge is-' + esc(status) + '">' +
      '<i class="car-badge-dot" aria-hidden="true"></i>' + esc(statusWord) + '</span>' +
      '</div>' +
      '<span class="car-make">' + esc(car.brand) + '</span>' +
      '<div class="car-title-row">' +
      '<h3 class="car-title">' + esc(title) + '</h3>' +
      (variant ? '<span class="car-variant">' + variant + '</span>' : '') +
      '</div>' +
      '<div class="car-price">' + esc(car.priceLabel) + '</div>' +
      '<div class="car-specs-grid">' +
      '<div class="spec-item"><span class="spec-label">Year</span>' +
      '<span class="spec-val">' + esc(car.year) + '</span></div>' +
      '<div class="spec-item"><span class="spec-label">Mileage</span>' +
      '<span class="spec-val">' + esc(car.mileageLabel) + '</span></div>' +
      '<div class="spec-item"><span class="spec-label">Trans</span>' +
      '<span class="spec-val">' + esc(car.transmissionLabel) + '</span></div>' +
      '</div>' +
      '<a href="car-details.html?carId=' + encodeURIComponent(car.id) +
      '" class="btn-card-details" style="text-decoration: none;"><i class="ph ph-eye ph-light"></i><span>View Details</span></a>' +
      '</article>';
  };

  window.KabuyoApi.cars.list({ limit: 4, sort: 'newest' })
    .then((data) => {
      const items = (data && data.items) || [];
      if (!items.length) {
        grid.innerHTML = '<p class="featured-empty">No cars are listed right now.</p>';
        return;
      }
      grid.innerHTML = items.map(card).join('');
    })
    .catch(() => {
      grid.innerHTML = '<p class="featured-empty">Could not load the cars. Refresh to try again.</p>';
    });
})();
