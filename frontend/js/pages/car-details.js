/**
 * Vehicle detail page.
 *
 * Everything on this page comes from GET /api/cars/:id — the headline, price,
 * specs, gallery and the three similar cars. No car data is typed into the
 * HTML any more; ?carId picks the car.
 */
(function () {
  'use strict';

  if (!window.KabuyoApi) return;

  const $ = (id) => document.getElementById(id);
  const esc = (value) => String(value === null || value === undefined ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

  const params = new URLSearchParams(window.location.search);
  const requested = Number(params.get('carId')) || null;

  let images = [];
  let active = 0;

  function paint() {
    const hero = $('cd-hero');
    if (!hero) return;
    const image = images[active] || '';

    if (window.gsap) {
      window.gsap.to(hero, {
        opacity: 0.25,
        scale: 0.98,
        duration: 0.16,
        ease: 'power2.in',
        onComplete: function () {
          hero.src = image;
          hero.alt = images.length ? 'Photo ' + (active + 1) : '';
          window.gsap.to(hero, {
            opacity: 1,
            scale: 1,
            duration: 0.35,
            ease: 'power2.out'
          });
        }
      });
    } else {
      hero.src = image;
      hero.alt = images.length ? 'Photo ' + (active + 1) : '';
    }

    const counter = $('cd-counter');
    if (counter) counter.textContent = String(active + 1).padStart(2, '0') + ' / ' +
      String(Math.max(1, images.length)).padStart(2, '0');

    const angleBtns = document.querySelectorAll('.angle-selector-chip');
    angleBtns.forEach(function (btn, idx) {
      btn.classList.toggle('is-active', idx === active);
    });

    const thumbs = $('cd-thumbs');
    if (thumbs) {
      thumbs.innerHTML = images.slice(0, 5).map((url, index) =>
        '<div data-shot="' + index + '" style="height: 68px; border-radius: 10px; overflow: hidden; cursor: pointer;' +
        ' border: ' + (index === active ? '2px solid #fff' : '1px solid rgba(255,255,255,0.1)') + ';' +
        ' opacity: ' + (index === active ? '1' : '0.6') + ';">' +
        '<img src="' + esc(url) + '" alt="" style="width: 100%; height: 100%; object-fit: cover;"></div>').join('');
    }
  }

  function specRow(label, value) {
    if (!value) return '';
    return '<div class="detail-spec"><span>' + esc(label) + '</span><strong>' + esc(value) + '</strong></div>';
  }

  function renderFacts(car) {
    const grid = $('cd-facts');
    if (!grid) return;

    const facts = [
      ['Assurance', car.assuranceLabel || 'Listed'],
      ['Condition', car.conditionType === 'new' ? 'Brand new' : 'Used'],
      ['Viewing hub', car.cityHub || 'Batangas'],
    ];

    grid.innerHTML = facts.map((fact) =>
      '<div class="detail-condition-item">' +
      '<div style="font-weight: 600; color: #fff; font-size: 13px; margin-bottom: 4px;">' + esc(fact[0]) + '</div>' +
      '<div style="font-size: 11px; color: #6b7280;">' + esc(fact[1]) + '</div></div>').join('');
  }

  /* The estimator is arithmetic on the car's own price — no stored numbers. */
  function renderCalculator(car) {
    const price = Number(car.price) || 0;
    const dp = $('cd-dp');
    const term = $('cd-term');
    const rate = $('cd-rate');
    if (!dp || !term || !rate) return;

    const fmt = (value) => '₱' + Math.round(value).toLocaleString('en-PH');

    function update() {
      const downPct = Number(dp.value);
      const months = Number(term.value);
      const annual = Number(rate.value);

      const principal = Math.round(price * (1 - downPct / 100));
      const monthlyRate = annual / 100 / 12;
      const monthly = monthlyRate === 0
        ? principal / months
        : principal * monthlyRate / (1 - Math.pow(1 + monthlyRate, -months));

      if ($('cd-dp-label')) $('cd-dp-label').textContent = fmt(price * downPct / 100) + ' (' + downPct + '%)';
      if ($('cd-term-label')) $('cd-term-label').textContent = months + ' Months';
      if ($('cd-rate-label')) $('cd-rate-label').textContent = annual.toFixed(1) + '% p.a.';
      if ($('cd-principal')) $('cd-principal').textContent = fmt(principal);
      if ($('cd-monthly')) {
        $('cd-monthly').innerHTML = fmt(monthly) +
          ' <span style="font-size: 14px; font-weight: 400; color: #9ca3af;">/ month</span>';
      }
    }

    [dp, term, rate].forEach((input) => input.addEventListener('input', update));
    update();
  }

  function renderOverview(car) {
    const box = $('cd-description');
    if (!box) return;
    const lead = car.description ||
      [car.title, 'listed at', car.priceLabel, 'with', car.mileageLabel, 'on the clock.'].join(' ');
    box.innerHTML = '<p style="margin: 0 0 8px;">' + esc(lead) + '</p>';
  }

  function renderSpecs(car) {
    const grid = $('cd-specs');
    if (!grid) return;
    grid.innerHTML = [
      specRow('Model year', car.year),
      specRow('Mileage', car.mileageLabel),
      specRow('Gearbox', car.transmissionLabel),
      specRow('Fuel', car.fuelLabel),
      specRow('Body type', car.bodyLabel),
      specRow('Colour', car.color),
      specRow('Stock number', car.stockNo),
      specRow('Where to view', car.cityHub),
    ].join('');
  }

  function starIcons(rating) {
    const r = Math.max(1, Math.min(5, Math.round(Number(rating) || 5)));
    let stars = '';
    for (let i = 1; i <= 5; i++) {
      stars += '<span class="material-symbols-outlined" style="font-size: 16px; color: ' + (i <= r ? '#f59e0b' : '#4b5563') + ';">star</span>';
    }
    return stars;
  }

  function renderReviews(carId) {
    const list = $('cd-reviews-list');
    if (!list) return;

    window.KabuyoApi.cars.reviews(carId)
      .then((data) => {
        const items = (data && data.items) || [];
        if (!items.length) {
          list.innerHTML =
            '<div style="grid-column: 1 / -1; padding: 36px 24px; background: #111317; border-radius: 12px; border: 1px solid rgba(255,255,255,0.06); text-align: center;">' +
            '<span class="material-symbols-outlined" style="font-size: 32px; color: #6b7280; margin-bottom: 8px;">rate_review</span>' +
            '<div style="font-weight: 600; color: #fff; font-size: 14px; margin-bottom: 4px;">No community reviews yet</div>' +
            '<div style="font-size: 12px; color: #9ca3af; max-width: 400px; margin: 0 auto 16px;">Have you test driven or inspected this vehicle? Share your thoughts to help other buyers.</div>' +
            '</div>';
          return;
        }

        list.innerHTML = items.map((rev) => {
          const dateStr = rev.createdAt ? new Date(rev.createdAt).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' }) : '';
          return (
            '<div class="detail-review-card">' +
            '<div class="detail-review-header">' +
            '<div>' +
            '<div class="detail-review-author">' + esc(rev.authorName || 'Verified Buyer') + '</div>' +
            '<div class="detail-review-date">' + esc(dateStr) + '</div>' +
            '</div>' +
            '<div class="detail-review-stars">' +
            starIcons(rev.rating) +
            '</div>' +
            '</div>' +
            '<div class="detail-review-badge">' +
            '<span class="material-symbols-outlined" style="font-size: 12px;">verified</span>' +
            'Verified Inspector / Buyer' +
            '</div>' +
            '<p class="detail-review-body">' + esc(rev.body || 'Rated this vehicle without additional comments.') + '</p>' +
            '</div>'
          );
        }).join('');
      })
      .catch(() => {
        list.innerHTML = '<div style="grid-column: 1 / -1; color: #9ca3af; font-size: 12px; padding: 20px;">Could not load reviews at this time.</div>';
      });
  }

  function initReviewModal(carId) {
    const modal = $('review-modal-backdrop');
    const openBtn = $('btn-open-review-modal');
    const closeBtn = $('btn-close-review-modal');
    const cancelBtn = $('btn-cancel-review');
    const form = $('car-review-form');
    const feedback = $('review-feedback');
    const ratingInput = $('review-rating-val');
    const authorInput = $('review-author');
    const stars = document.querySelectorAll('.review-star');

    if (!modal || !form) return;

    function openModal() {
      modal.style.display = 'flex';
      if (feedback) feedback.style.display = 'none';
      window.KabuyoApi.auth.me().then((res) => {
        if (res && res.user && res.user.fullName && authorInput && !authorInput.value) {
          authorInput.value = res.user.fullName;
        }
      }).catch(() => {});
    }

    function closeModal() {
      modal.style.display = 'none';
    }

    if (openBtn) openBtn.addEventListener('click', openModal);
    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    if (cancelBtn) cancelBtn.addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });

    stars.forEach((star) => {
      star.addEventListener('click', () => {
        const val = Number(star.getAttribute('data-val')) || 5;
        if (ratingInput) ratingInput.value = val;
        stars.forEach((s) => {
          const sVal = Number(s.getAttribute('data-val')) || 0;
          s.style.color = sVal <= val ? '#f59e0b' : '#4b5563';
        });
      });
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!feedback) return;
      feedback.style.display = 'none';
      const rating = Number(ratingInput ? ratingInput.value : 5) || 5;
      const authorName = authorInput ? authorInput.value.trim() : '';
      const body = ($('review-body') ? $('review-body').value : '').trim();

      if (!authorName) {
        feedback.textContent = 'Please enter your name.';
        feedback.style.background = 'rgba(239, 68, 68, 0.2)';
        feedback.style.color = '#fca5a5';
        feedback.style.display = 'block';
        return;
      }

      const submitBtn = $('btn-submit-review');
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Submitting...';
      }

      try {
        await window.KabuyoApi.request('/reviews', {
          method: 'POST',
          body: { carId: carId, rating: rating, authorName: authorName, body: body }
        });
        feedback.textContent = 'Thank you! Your review has been submitted and queued for moderation.';
        feedback.style.background = 'rgba(16, 185, 129, 0.2)';
        feedback.style.color = '#6ee7b7';
        feedback.style.display = 'block';
        form.reset();
        setTimeout(closeModal, 2200);
      } catch (err) {
        feedback.textContent = (err && err.message) || 'Could not submit review. Please try again.';
        feedback.style.background = 'rgba(239, 68, 68, 0.2)';
        feedback.style.color = '#fca5a5';
        feedback.style.display = 'block';
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Submit Review';
        }
      }
    });
  }

  function renderSimilar(currentId) {
    const grid = $('cd-similar');
    if (!grid) return;

    window.KabuyoApi.cars.list({ limit: 4, sort: 'newest' })
      .then((data) => {
        const others = ((data && data.items) || []).filter((car) => car.id !== currentId).slice(0, 3);
        if (!others.length) {
          grid.innerHTML = '';
          return;
        }
        grid.innerHTML = others.map((car) =>
          '<a class="detail-similar-card" href="car-details.html?carId=' + encodeURIComponent(car.id) + '"' +
          ' style="text-decoration: none; display: block;">' +
          '<div style="position: relative; height: 160px; border-radius: 12px; overflow: hidden; margin-bottom: 14px;">' +
          '<img src="' + esc(car.primaryImage || 'assets/cars/car-innova.png') + '" alt="' + esc(car.title) + '"' +
          ' style="width: 100%; height: 100%; object-fit: cover;">' +
          '<span style="position: absolute; bottom: 8px; right: 8px; background: rgba(0,0,0,0.6);' +
          ' padding: 2px 6px; border-radius: 4px; font-size: 9px; color: #fff;">' + esc(car.mileageLabel) + '</span>' +
          '</div>' +
          '<div style="font-family: var(--font-heading); font-size: 16px; font-weight: 600; color: #fff;' +
          ' margin-bottom: 4px;">' + esc(car.title) + '</div>' +
          '<div style="font-size: 11px; color: #6b7280; margin-bottom: 12px;">' +
          esc([car.variant, car.transmissionLabel, car.fuelLabel, car.bodyLabel].filter(Boolean).join(' · ')) + '</div>' +
          '<div style="font-family: var(--font-heading); font-size: 18px; font-weight: 600; color: #fff;">' +
          esc(car.priceLabel) + '</div></a>').join('');
      })
      .catch(() => { grid.innerHTML = ''; });
  }

  function render(car) {
    document.title = car.title + ' | KaBuyo';

    if ($('cd-title')) $('cd-title').textContent = car.title;
    if ($('cd-subtitle')) {
      $('cd-subtitle').textContent = [car.variant, car.transmissionLabel, car.fuelLabel, car.bodyLabel]
        .filter(Boolean).join(' · ');
    }
    if ($('cd-price')) $('cd-price').textContent = car.priceLabel;
    if ($('cd-allin')) $('cd-allin').textContent = car.priceLabel;
    if ($('cd-note')) {
      $('cd-note').textContent = [
        car.monthlyEstimate ? 'Est. ' + car.monthlyEstimate + '/mo' : null,
        car.assuranceLabel,
        car.cityHub,
      ].filter(Boolean).join(' · ');
    }

    images = ((car.images || []).map((image) => image.url).filter(Boolean));
    if (!images.length && car.primaryImage) images = [car.primaryImage];
    active = 0;
    paint();
    renderSpecs(car);
    renderOverview(car);
    renderFacts(car);
    renderCalculator(car);
    renderSimilar(car.id);
    renderReviews(car.id);
    initReviewModal(car.id);

    // Every reserve link carries the car it belongs to.
    document.querySelectorAll('a[href^="reserve.html"]').forEach((link) => {
      link.href = 'reserve.html?carId=' + encodeURIComponent(car.id);
    });
  }

  function fail(message) {
    const title = $('cd-title');
    if (title) title.textContent = message;
  }

  window.KabuyoApi.cars.list({ limit: 1, sort: 'newest' })
    .then((data) => {
      const fallback = data && data.items && data.items[0];
      const id = requested || (fallback && fallback.id);
      if (!id) { fail('No cars are listed right now.'); return null; }
      return window.KabuyoApi.cars.get(id).then(render);
    })
    .catch((error) => fail(error && error.status === 404 ? 'That car is no longer listed.' : 'Could not load this car.'));

  document.addEventListener('click', (event) => {
    const shot = event.target.closest('[data-shot]');
    if (shot) {
      active = Number(shot.getAttribute('data-shot')) || 0;
      paint();
    }

    const angleBtn = event.target.closest('.angle-selector-chip');
    if (angleBtn) {
      const angle = Number(angleBtn.getAttribute('data-angle')) || 0;
      if (images.length) {
        active = angle % images.length;
        paint();
      }
    }
  });

  const prev = document.querySelector('.detail-arrow--prev');
  const next = document.querySelector('.detail-arrow--next');
  if (prev) prev.addEventListener('click', () => { active = (active - 1 + images.length) % images.length; paint(); });
  if (next) next.addEventListener('click', () => { active = (active + 1) % images.length; paint(); });
})();
