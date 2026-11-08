/**
 * KaBuyo Automotive Marketplace
 * Client-Side JavaScript Scaffolding
 * 
 * Note for Developers:
 * Core design layouts and CSS tokens are established.
 * Implement state management, dynamic filtering, API calls, and authentication handlers here.
 */

document.addEventListener('DOMContentLoaded', () => {
  console.log('KaBuyo Client Interface initialized.');

  // Theme toggle helper (visual only)
  const themeToggles = document.querySelectorAll('.auth-theme-toggle');
  themeToggles.forEach(toggle => {
    toggle.addEventListener('click', () => {
      document.body.classList.toggle('light-theme');
    });
  });

  // Modal close handlers (visual only)
  const closeButtons = document.querySelectorAll('.card-close-btn, [data-close-modal]');
  closeButtons.forEach(btn => {
    btn.addEventListener('click', (e) => {
      const card = e.target.closest('.compare-vehicle-stage-card, .modal-gate-container');
      if (card) {
        card.style.opacity = '0.5';
      }
    });
  });

  // Account Dropdown Menu toggle (Figma Node 7925:64)
  const accountMenuTrigger = document.getElementById('account-menu-trigger');
  const accountDropdownMenu = document.getElementById('account-dropdown-menu');

  if (accountMenuTrigger && accountDropdownMenu) {
    accountMenuTrigger.addEventListener('click', (e) => {
      e.stopPropagation();
      accountDropdownMenu.classList.toggle('is-open');
    });

    document.addEventListener('click', (e) => {
      if (!accountDropdownMenu.contains(e.target) && !accountMenuTrigger.contains(e.target)) {
        accountDropdownMenu.classList.remove('is-open');
      }
    });
  }

  // Hero Section Interactive Filter Dropdowns (Figma Components 7864:37, 7864:78, 7864:115)
  const filterDropdowns = document.querySelectorAll('.custom-filter-dropdown');
  const selectedFilters = {
    budget: 'any',
    make: 'all',
    bodyType: 'all'
  };

  filterDropdowns.forEach(dropdown => {
    const trigger = dropdown.querySelector('.filter-dropdown-trigger');
    const valueDisplay = dropdown.querySelector('.filter-value');
    const items = dropdown.querySelectorAll('.filter-dropdown-item');

    if (trigger) {
      trigger.addEventListener('click', (e) => {
        e.stopPropagation();
        const isOpen = dropdown.classList.contains('is-open');
        // Close other dropdowns
        filterDropdowns.forEach(d => {
          if (d !== dropdown) {
            d.classList.remove('is-open');
            const otherBtn = d.querySelector('.filter-dropdown-trigger');
            if (otherBtn) otherBtn.setAttribute('aria-expanded', 'false');
          }
        });
        // Toggle current
        dropdown.classList.toggle('is-open', !isOpen);
        trigger.setAttribute('aria-expanded', String(!isOpen));
      });
    }

    items.forEach(item => {
      item.addEventListener('click', (e) => {
        e.stopPropagation();
        const filterKey = item.dataset.filter;
        const val = item.dataset.value;
        const labelText = item.querySelector('span:first-child')?.textContent || val;

        if (filterKey && val) {
          selectedFilters[filterKey] = val;
        }

        if (valueDisplay) {
          valueDisplay.textContent = labelText;
        }

        // Update active checkmarks
        items.forEach(i => i.classList.remove('active'));
        item.classList.add('active');

        // Close dropdown
        dropdown.classList.remove('is-open');
        if (trigger) trigger.setAttribute('aria-expanded', 'false');
      });
    });
  });

  // Global click outside to dismiss all filter dropdowns
  document.addEventListener('click', (e) => {
    filterDropdowns.forEach(dropdown => {
      if (!dropdown.contains(e.target)) {
        dropdown.classList.remove('is-open');
        const trigger = dropdown.querySelector('.filter-dropdown-trigger');
        if (trigger) trigger.setAttribute('aria-expanded', 'false');
      }
    });
  });

  // Search Inventory Action: forward selections to cars.html
  const searchInventoryBtn = document.getElementById('btn-search-inventory');
  if (searchInventoryBtn) {
    searchInventoryBtn.addEventListener('click', (e) => {
      e.preventDefault();
      const params = new URLSearchParams();
      if (selectedFilters.budget && selectedFilters.budget !== 'any') {
        params.set('budget', selectedFilters.budget);
      }
      if (selectedFilters.make && selectedFilters.make !== 'all') {
        params.set('make', selectedFilters.make);
      }
      if (selectedFilters.bodyType && selectedFilters.bodyType !== 'all') {
        params.set('bodyType', selectedFilters.bodyType);
      }
      const query = params.toString();
      window.location.href = query ? `cars.html?${query}` : 'cars.html';
    });
  }
});
