(function () {
  'use strict';

  const CARS = [
    {
      id: 1, make: 'TOYOTA', title: 'Toyota Innova', variant: '(1st Gen, AN40)',
      price: 380000, year: 2014, mileage: 58000, trans: 'Manual', type: 'MPV',
      fuel: 'Diesel', seats: 7, drive: 'RWD', color: 'Silver',
      img: 'assets/car-innova.png', status: 'AVAILABLE',
      features: ['Air Conditioning', 'Power Steering', 'ABS', 'Dual Airbags'],
      description: 'A dependable family MPV with generous space and proven Toyota reliability. Well maintained and ready for daily driving.'
    },
    {
      id: 2, make: 'MITSUBISHI', title: '2015 Mitsubishi Adventure', variant: 'Super Sport',
      price: 520000, year: 2015, mileage: 64200, trans: 'Manual', type: 'SUV',
      fuel: 'Diesel', seats: 7, drive: 'RWD', color: 'White',
      img: 'assets/car-adventure.png', status: 'RESERVED',
      features: ['Air Conditioning', 'Power Windows', 'Roof Rails', 'Fog Lamps'],
      description: 'Rugged and practical SUV built for Philippine roads. Currently reserved by another buyer.'
    },
    {
      id: 3, make: 'ISUZU', title: '2016 Isuzu Crosswind', variant: 'XT 2.5L',
      price: 560000, year: 2016, mileage: 48500, trans: 'Manual', type: 'SUV',
      fuel: 'Diesel', seats: 7, drive: 'RWD', color: 'Gray',
      img: 'assets/car-crosswind.png', status: 'AVAILABLE',
      features: ['Air Conditioning', 'Power Steering', 'ABS', 'Immobilizer'],
      description: 'Legendary diesel durability with low mileage for its age. A smart, economical choice for families and businesses.'
    },
    {
      id: 4, make: 'ISUZU', title: '2021 Isuzu Sportivo', variant: 'X 2.5 Ddi',
      price: 520000, year: 2021, mileage: 42100, trans: 'Automatic', type: 'SUV',
      fuel: 'Diesel', seats: 7, drive: 'RWD', color: 'Black',
      img: 'assets/car-sportivo.png', status: 'AVAILABLE',
      features: ['Automatic Climate', 'Touchscreen', 'Reverse Camera', 'Cruise Control'],
      description: 'Modern diesel SUV with automatic transmission and a comfortable cabin. Ideal for long drives and daily commutes.'
    },
    {
      id: 5, make: 'TOYOTA', title: 'Toyota Vios', variant: '1.3 E MT',
      price: 420000, year: 2018, mileage: 35000, trans: 'Manual', type: 'Sedan',
      fuel: 'Gasoline', seats: 5, drive: 'FWD', color: 'White',
      img: 'assets/car-innova.png', status: 'AVAILABLE',
      features: ['Air Conditioning', 'Power Windows', 'ABS', 'Bluetooth'],
      description: 'The country\'s most trusted sedan. Fuel-efficient, easy to maintain, and parts are available everywhere.'
    },
    {
      id: 6, make: 'HONDA', title: 'Honda City', variant: '1.5 VX CVT',
      price: 680000, year: 2019, mileage: 29000, trans: 'Automatic', type: 'Sedan',
      fuel: 'Gasoline', seats: 5, drive: 'FWD', color: 'Blue',
      img: 'assets/car-adventure.png', status: 'AVAILABLE',
      features: ['CVT', 'Push Start', 'Touchscreen', 'Reverse Camera', 'Cruise Control'],
      description: 'Refined and spacious sedan with a smooth CVT. Low mileage and fully documented service history.'
    },
    {
      id: 7, make: 'NISSAN', title: 'Nissan Navara', variant: '4x4 VL AT',
      price: 950000, year: 2020, mileage: 22000, trans: 'Automatic', type: 'Pickup',
      fuel: 'Diesel', seats: 5, drive: '4WD', color: 'Gray',
      img: 'assets/car-crosswind.png', status: 'AVAILABLE',
      features: ['4x4', 'Bed Liner', 'Reverse Camera', 'Hill Start Assist', 'Cruise Control'],
      description: 'Capable 4x4 pickup with car-like comfort. Perfect for both work and weekend adventures.'
    },
    {
      id: 8, make: 'FORD', title: 'Ford Ranger', variant: 'Wildtrak 4x4',
      price: 1100000, year: 2021, mileage: 18000, trans: 'Automatic', type: 'Pickup',
      fuel: 'Diesel', seats: 5, drive: '4WD', color: 'Orange',
      img: 'assets/car-sportivo.png', status: 'AVAILABLE',
      features: ['4x4', 'Terrain Management', 'Touchscreen', 'Reverse Camera', 'Bed Liner'],
      description: 'A premium 4x4 pickup with aggressive styling and strong towing capability. Low mileage, one owner.'
    },
    {
      id: 9, make: 'SUZUKI', title: 'Suzuki Swift', variant: '1.2 GLX',
      price: 520000, year: 2017, mileage: 41000, trans: 'Manual', type: 'Hatchback',
      fuel: 'Gasoline', seats: 5, drive: 'FWD', color: 'Red',
      img: 'assets/car-innova.png', status: 'AVAILABLE',
      features: ['Air Conditioning', 'Power Windows', 'ABS', 'Touchscreen'],
      description: 'Light, nimble and efficient hatchback. Easy to park and inexpensive to run in the city.'
    },
    {
      id: 10, make: 'KIA', title: 'Kia Picanto', variant: '1.0 LX',
      price: 360000, year: 2016, mileage: 52000, trans: 'Manual', type: 'Hatchback',
      fuel: 'Gasoline', seats: 5, drive: 'FWD', color: 'White',
      img: 'assets/car-adventure.png', status: 'AVAILABLE',
      features: ['Air Conditioning', 'Power Steering', 'USB Port', 'Dual Airbags'],
      description: 'Compact city car with low running costs. A great first car or daily commuter.'
    },
    {
      id: 11, make: 'TOYOTA', title: 'Toyota Fortuner', variant: '2.4 G 4x2 AT',
      price: 1350000, year: 2022, mileage: 12000, trans: 'Automatic', type: 'SUV',
      fuel: 'Diesel', seats: 7, drive: 'RWD', color: 'Pearl White',
      img: 'assets/car-crosswind.png', status: 'AVAILABLE',
      features: ['Automatic Climate', 'Touchscreen', 'Reverse Camera', 'Cruise Control', 'LED Headlamps'],
      description: 'A commanding 7-seat SUV with strong diesel performance and a premium cabin. Nearly new condition.'
    },
    {
      id: 12, make: 'MITSUBISHI', title: 'Mitsubishi Montero Sport', variant: 'GT 4x4 AT',
      price: 1450000, year: 2022, mileage: 9000, trans: 'Automatic', type: 'SUV',
      fuel: 'Diesel', seats: 7, drive: '4WD', color: 'Black',
      img: 'assets/car-sportivo.png', status: 'AVAILABLE',
      features: ['4x4', 'Sunroof', 'Touchscreen', 'Reverse Camera', 'Power Tailgate'],
      description: 'Flagship 4x4 SUV with premium features and very low mileage. Showroom condition inside and out.'
    }
  ];

  const PER_PAGE = 8;
  const FAV_KEY = 'kabuyo-favorites';
  const MAX_BUDGET = 1500000;

  const state = {
    query: '',
    make: '',
    type: '',
    trans: '',
    minYear: '',
    budget: MAX_BUDGET,
    sort: 'newest',
    page: 1
  };

  const $ = (id) => document.getElementById(id);
  const grid = $('cars-grid');
  const emptyEl = $('browse-empty');
  const countEl = $('results-count');
  const hintEl = $('results-hint');
  const chipsEl = $('active-filters');
  const searchInput = $('search-input');
  const searchClear = $('search-clear');
  const filterMake = $('filter-make');
  const filterType = $('filter-type');
  const filterTrans = $('filter-trans');
  const filterYear = $('filter-year');
  const filterSort = $('filter-sort');
  const budgetRange = $('budget-range');
  const budgetValue = $('budget-value');
  const filterCount = $('filter-count');
  const filterPanel = $('filter-panel');
  const filterToggle = $('filter-toggle');
  const loadMoreBtn = $('btn-load-more');
  const modal = $('car-modal');
  const modalBody = $('car-modal-body');
  const toast = $('toast');

  let favorites = loadFavorites();

  /* ---------- helpers ---------- */
  function formatPrice(n) {
    return '₱' + n.toLocaleString('en-PH');
  }

  function loadFavorites() {
    try {
      return new Set(JSON.parse(localStorage.getItem(FAV_KEY) || '[]'));
    } catch (e) {
      return new Set();
    }
  }

  function saveFavorites() {
    try {
      localStorage.setItem(FAV_KEY, JSON.stringify([...favorites]));
    } catch (e) { /* storage may be unavailable */ }
  }

  let toastTimer;
  function showToast(message, icon) {
    toast.innerHTML = '<span class="material-symbols-outlined">' + (icon || 'check_circle') + '</span><span>' + message + '</span>';
    toast.classList.add('toast--show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('toast--show'), 2400);
  }

  /* ---------- populate selects ---------- */
  const makes = [...new Set(CARS.map(c => c.make))].sort();
  makes.forEach(m => {
    const opt = document.createElement('option');
    opt.value = m;
    opt.textContent = m.charAt(0) + m.slice(1).toLowerCase();
    filterMake.appendChild(opt);
  });

  const years = [...new Set(CARS.map(c => c.year))].sort((a, b) => b - a);
  years.forEach(y => {
    const opt = document.createElement('option');
    opt.value = String(y);
    opt.textContent = y + ' or newer';
    filterYear.appendChild(opt);
  });

  /* ---------- filtering ---------- */
  function getResults() {
    const q = state.query.trim().toLowerCase();
    let result = CARS.filter(c => {
      if (q) {
        const haystack = (c.title + ' ' + c.make + ' ' + c.variant + ' ' + c.type).toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      if (state.make && c.make !== state.make) return false;
      if (state.type && c.type !== state.type) return false;
      if (state.trans && c.trans !== state.trans) return false;
      if (state.minYear && c.year < Number(state.minYear)) return false;
      if (c.price > state.budget) return false;
      return true;
    });

    result.sort((a, b) => {
      switch (state.sort) {
        case 'price-asc': return a.price - b.price;
        case 'price-desc': return b.price - a.price;
        case 'mileage-asc': return a.mileage - b.mileage;
        case 'year-asc': return a.year - b.year;
        default: return b.year - a.year;
      }
    });
    return result;
  }

  /* ---------- rendering ---------- */
  function badgeMarkup(car) {
    if (car.status === 'RESERVED') {
      return '<span class="car-badge badge-reserved"><span class="material-symbols-outlined" style="font-size:14px;">lock_clock</span><span>RESERVED</span></span>';
    }
    return '<span class="car-badge"><span class="material-symbols-outlined" style="font-size:14px;">check_circle</span><span>AVAILABLE</span></span>';
  }

  function cardMarkup(car) {
    const isFav = favorites.has(car.id);
    return (
      '<article class="car-card" data-car-id="' + car.id + '">' +
        '<div class="car-image-container">' +
          '<img src="' + car.img + '" alt="' + car.title + '" loading="lazy">' +
          badgeMarkup(car) +
          '<button class="btn-favorite' + (isFav ? ' is-favorite' : '') + '" data-fav-id="' + car.id + '" aria-label="' + (isFav ? 'Remove from favorites' : 'Add to favorites') + '" aria-pressed="' + isFav + '">' +
            '<span class="material-symbols-outlined" style="font-size:16px;">favorite</span>' +
          '</button>' +
        '</div>' +
        '<span class="car-make">' + car.make + '</span>' +
        '<h3 class="car-title">' + car.title + '</h3>' +
        '<div class="car-variant">' + car.variant + ' · ' + car.type + '</div>' +
        '<div class="car-price">' + formatPrice(car.price) + '</div>' +
        '<div class="car-specs-grid">' +
          '<div class="spec-item"><span class="spec-label">Year</span><span class="spec-val">' + car.year + '</span></div>' +
          '<div class="spec-item"><span class="spec-label">Mileage</span><span class="spec-val">' + car.mileage.toLocaleString() + ' km</span></div>' +
          '<div class="spec-item"><span class="spec-label">Trans</span><span class="spec-val">' + car.trans + '</span></div>' +
        '</div>' +
        '<button class="btn-card-details" data-details-id="' + car.id + '">' +
          '<span class="material-symbols-outlined" style="font-size:16px;">visibility</span>' +
          '<span>View Details</span>' +
        '</button>' +
      '</article>'
    );
  }

  function render() {
    const results = getResults();
    state.page = Math.min(state.page, Math.max(1, Math.ceil(results.length / PER_PAGE)));
    const visible = results.slice(0, state.page * PER_PAGE);

    grid.innerHTML = visible.map(cardMarkup).join('');
    emptyEl.hidden = results.length !== 0;

    // Results meta
    if (results.length === 0) {
      countEl.textContent = '0 cars found';
      hintEl.textContent = '';
    } else {
      countEl.textContent = 'Showing ' + visible.length + ' of ' + results.length + ' car' + (results.length === 1 ? '' : 's');
      const cheapest = Math.min(...results.map(c => c.price));
      hintEl.textContent = 'From ' + formatPrice(cheapest);
    }

    loadMoreBtn.hidden = visible.length >= results.length;

    // Chips + filter count
    renderChips();
    renderFilterCount();

    // Stats (always reflect full inventory)
    $('stat-total').textContent = CARS.length;
    $('stat-available').textContent = CARS.filter(c => c.status === 'AVAILABLE').length;
    $('stat-brands').textContent = new Set(CARS.map(c => c.make)).size;
  }

  function renderChips() {
    const chips = [];
    if (state.query) chips.push({ key: 'query', label: 'Search: "' + state.query + '"' });
    if (state.make) chips.push({ key: 'make', label: state.make.charAt(0) + state.make.slice(1).toLowerCase() });
    if (state.type) chips.push({ key: 'type', label: state.type });
    if (state.trans) chips.push({ key: 'trans', label: state.trans });
    if (state.minYear) chips.push({ key: 'minYear', label: state.minYear + '+' });
    if (state.budget < MAX_BUDGET) chips.push({ key: 'budget', label: 'Under ' + formatPrice(state.budget) });

    chipsEl.innerHTML = chips.length
      ? chips.map(chip =>
          '<button class="filter-chip" data-chip="' + chip.key + '">' +
            '<span>' + chip.label + '</span>' +
            '<span class="material-symbols-outlined">close</span>' +
          '</button>'
        ).join('') +
        '<button class="filter-chip filter-chip--clear" data-chip="all">Clear all</button>'
      : '';
  }

  function activeFilterCount() {
    let n = 0;
    if (state.query) n++;
    if (state.make) n++;
    if (state.type) n++;
    if (state.trans) n++;
    if (state.minYear) n++;
    if (state.budget < MAX_BUDGET) n++;
    return n;
  }

  function renderFilterCount() {
    const n = activeFilterCount();
    filterCount.hidden = n === 0;
    filterCount.textContent = String(n);
    filterToggle.classList.toggle('is-active', n > 0);
  }

  /* ---------- sync state from controls ---------- */
  function syncFromControls() {
    state.query = searchInput.value;
    state.make = filterMake.value;
    state.type = filterType.value;
    state.trans = filterTrans.value;
    state.minYear = filterYear.value;
    state.budget = Number(budgetRange.value);
    state.sort = filterSort.value;
    state.page = 1;
  }

  function updateBudgetLabel() {
    budgetValue.textContent = state.budget >= MAX_BUDGET ? 'No limit' : formatPrice(state.budget);
    const min = Number(budgetRange.min);
    const max = Number(budgetRange.max);
    const pct = ((state.budget - min) / (max - min)) * 100;
    budgetRange.style.setProperty('--fill', pct + '%');
  }

  function applyAndRender() {
    syncFromControls();
    updateBudgetLabel();
    searchClear.hidden = !state.query;
    render();
  }

  function resetFilters() {
    searchInput.value = '';
    filterMake.value = '';
    filterType.value = '';
    filterTrans.value = '';
    filterYear.value = '';
    filterSort.value = 'newest';
    budgetRange.value = String(MAX_BUDGET);
    applyAndRender();
    showToast('Filters reset', 'restart_alt');
  }

  /* ---------- modal ---------- */
  function openDetails(carId) {
    const car = CARS.find(c => c.id === carId);
    if (!car) return;
    const isFav = favorites.has(car.id);
    const statusClass = car.status === 'RESERVED' ? 'badge-reserved' : '';

    modalBody.innerHTML =
      '<div class="car-modal-media">' +
        '<img src="' + car.img + '" alt="' + car.title + '">' +
        '<span class="car-badge ' + statusClass + '"><span class="material-symbols-outlined" style="font-size:14px;">' + (car.status === 'RESERVED' ? 'lock_clock' : 'check_circle') + '</span><span>' + car.status + '</span></span>' +
      '</div>' +
      '<div class="car-modal-content">' +
        '<span class="car-make">' + car.make + '</span>' +
        '<h2 id="modal-title" class="car-modal-title">' + car.title + '</h2>' +
        '<div class="car-variant">' + car.variant + ' · ' + car.type + '</div>' +
        '<div class="car-modal-price">' + formatPrice(car.price) + '</div>' +
        '<p class="car-modal-desc">' + car.description + '</p>' +
        '<div class="car-modal-specs">' +
          specRow('Year', car.year) +
          specRow('Mileage', car.mileage.toLocaleString() + ' km') +
          specRow('Transmission', car.trans) +
          specRow('Fuel', car.fuel) +
          specRow('Seats', car.seats + ' seats') +
          specRow('Drivetrain', car.drive) +
          specRow('Body Type', car.type) +
          specRow('Color', car.color) +
        '</div>' +
        '<div class="car-modal-features">' +
          '<h3>Features</h3>' +
          '<ul>' + car.features.map(f => '<li><span class="material-symbols-outlined">check</span>' + f + '</li>').join('') + '</ul>' +
        '</div>' +
        '<div class="car-modal-actions">' +
          '<button class="btn-modal-primary" data-reserve-id="' + car.id + '">' + (car.status === 'RESERVED' ? 'Join Waitlist' : 'Reserve This Car') + '</button>' +
          '<button class="btn-modal-secondary" data-inquire-id="' + car.id + '"><span class="material-symbols-outlined">chat</span>Inquire</button>' +
          '<button class="btn-modal-icon' + (isFav ? ' is-favorite' : '') + '" data-fav-id="' + car.id + '" aria-label="Favorite"><span class="material-symbols-outlined">favorite</span></button>' +
        '</div>' +
      '</div>';

    modal.hidden = false;
    document.body.classList.add('modal-open');
    requestAnimationFrame(() => modal.classList.add('car-modal--open'));
    try { history.replaceState(null, '', '?car=' + car.id); } catch (e) { /* ignore */ }
  }

  function specRow(label, value) {
    return '<div class="car-modal-spec"><span>' + label + '</span><strong>' + value + '</strong></div>';
  }

  function closeModal() {
    modal.classList.remove('car-modal--open');
    document.body.classList.remove('modal-open');
    setTimeout(() => { modal.hidden = true; modalBody.innerHTML = ''; }, 220);
    try { history.replaceState(null, '', window.location.pathname); } catch (e) { /* ignore */ }
  }

  /* ---------- event wiring ---------- */
  let searchTimer;
  searchInput.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(applyAndRender, 180);
  });

  searchClear.addEventListener('click', () => {
    searchInput.value = '';
    applyAndRender();
    searchInput.focus();
  });

  [filterMake, filterType, filterTrans, filterYear, filterSort].forEach(el => {
    el.addEventListener('change', applyAndRender);
  });

  budgetRange.addEventListener('input', applyAndRender);

  $('filter-reset').addEventListener('click', resetFilters);
  $('empty-reset').addEventListener('click', resetFilters);

  loadMoreBtn.addEventListener('click', () => {
    state.page += 1;
    render();
  });

  filterToggle.addEventListener('click', () => {
    const open = filterPanel.classList.toggle('is-collapsed');
    filterToggle.setAttribute('aria-expanded', String(!open));
  });

  chipsEl.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-chip]');
    if (!chip) return;
    const key = chip.dataset.chip;
    if (key === 'all') { resetFilters(); return; }
    if (key === 'query') { searchInput.value = ''; }
    if (key === 'make') { filterMake.value = ''; }
    if (key === 'type') { filterType.value = ''; }
    if (key === 'trans') { filterTrans.value = ''; }
    if (key === 'minYear') { filterYear.value = ''; }
    if (key === 'budget') { budgetRange.value = String(MAX_BUDGET); }
    applyAndRender();
  });

  // Grid + modal event delegation
  document.addEventListener('click', (e) => {
    const detailsBtn = e.target.closest('[data-details-id]');
    if (detailsBtn) {
      openDetails(Number(detailsBtn.dataset.detailsId));
      return;
    }

    const favBtn = e.target.closest('[data-fav-id]');
    if (favBtn) {
      const id = Number(favBtn.dataset.favId);
      if (favorites.has(id)) {
        favorites.delete(id);
        showToast('Removed from favorites', 'heart_broken');
      } else {
        favorites.add(id);
        showToast('Saved to favorites', 'favorite');
      }
      saveFavorites();
      // Update all matching favorite buttons (grid + modal)
      document.querySelectorAll('[data-fav-id="' + id + '"]').forEach(btn => {
        const active = favorites.has(id);
        btn.classList.toggle('is-favorite', active);
        btn.setAttribute('aria-pressed', String(active));
      });
      return;
    }

    const reserveBtn = e.target.closest('[data-reserve-id]');
    if (reserveBtn) {
      showToast('Reservation flow coming soon', 'lock_clock');
      return;
    }

    const inquireBtn = e.target.closest('[data-inquire-id]');
    if (inquireBtn) {
      showToast('Inquiry form coming soon', 'chat');
      return;
    }

    if (e.target.closest('[data-close-modal]') || e.target.closest('#modal-close')) {
      closeModal();
      return;
    }

    const signIn = e.target.closest('#btn-signin');
    if (signIn) { showToast('Sign in coming soon', 'login'); return; }

    const testDrive = e.target.closest('#btn-book-test-drive');
    if (testDrive) { showToast('Test drive booking coming soon', 'speed'); return; }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.hidden) closeModal();
  });

  /* ---------- init ---------- */
  updateBudgetLabel();
  render();

  // Deep-link support: browse.html?car=3 opens that car's details
  const carParam = Number(new URLSearchParams(window.location.search).get('car'));
  if (carParam) openDetails(carParam);
})();