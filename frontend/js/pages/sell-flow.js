/* ==========================================================================
   KaBuyo — Sell Your Car · progress rail
   ==========================================================================
   Mirrors the section you are currently reading into the sticky rail
   (Vehicle → Photos → Seller → Review). Presentation only: it reads scroll
   position and toggles `is-active` / `is-done` on links that already exist in
   the markup. Nothing here touches the form, validation or submission.
   ========================================================================== */

(function () {
  'use strict';

  var rail = document.querySelector('.sell-rail-steps');
  if (!rail) return;

  var ids = ['section-vehicle', 'section-photos', 'section-seller', 'section-review'];
  var sections = [];
  var links = {};

  ids.forEach(function (id) {
    var section = document.getElementById(id);
    if (section) sections.push(section);
  });

  if (!sections.length) return;

  rail.querySelectorAll('a[data-step]').forEach(function (link) {
    links[link.getAttribute('data-step')] = link;
  });

  var currentId = null;
  var ticking = false;

  function paint(activeId) {
    if (activeId === currentId) return;
    currentId = activeId;

    var activeIndex = -1;
    for (var i = 0; i < sections.length; i++) {
      if (sections[i].id === activeId) activeIndex = i;
    }

    sections.forEach(function (section, index) {
      var link = links[section.id];
      if (!link) return;

      link.classList.toggle('is-active', index === activeIndex);
      link.classList.toggle('is-done', index < activeIndex);

      if (index === activeIndex) {
        link.setAttribute('aria-current', 'step');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  }

  function update() {
    var y = window.scrollY || window.pageYOffset || 0;
    var activeId = sections[0].id;

    sections.forEach(function (section) {
      if (section.getBoundingClientRect().top + y - 200 <= y) {
        activeId = section.id;
      }
    });

    // Near the bottom the last card may be shorter than the viewport;
    // make sure the rail catches up with it.
    var doc = document.documentElement;
    if (y + window.innerHeight >= doc.scrollHeight - 48) {
      activeId = sections[sections.length - 1].id;
    }

    paint(activeId);
  }

  function requestUpdate() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () {
      update();
      ticking = false;
    });
  }

  window.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', requestUpdate);
  window.addEventListener('load', requestUpdate);

  update();
})();
