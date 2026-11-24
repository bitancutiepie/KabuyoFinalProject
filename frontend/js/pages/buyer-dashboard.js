/**
 * KaBuyo — Buyer Client Dashboard
 * 1:1 Pixel Parity with Figma frame 7958:1428
 */
(function (global) {
  'use strict';

  document.addEventListener('DOMContentLoaded', initDashboard);

  async function initDashboard() {
    if (global.KabuyoApi && global.KabuyoApi.auth) {
      try {
        const authRes = await global.KabuyoApi.auth.me();
        if (authRes && authRes.user) {
          const user = authRes.user;
          const nameEl = document.getElementById('bd-user-name');
          if (nameEl) nameEl.textContent = user.name || user.email;
          const emailEl = document.getElementById('bd-user-email');
          if (emailEl) emailEl.textContent = user.email;
          const welcomeEl = document.getElementById('bd-welcome-name');
          if (welcomeEl) welcomeEl.textContent = (user.name || 'Client').split(' ')[0];
        } else {
          // Redirect to account required or sign in
          window.location.href = 'account-required.html';
          return;
        }
      } catch (err) {
        console.warn('Auth check error on dashboard:', err);
      }
    }

    // Load active reservations
    if (global.KabuyoApi && global.KabuyoApi.reservations && global.KabuyoApi.reservations.mine) {
      try {
        const reservations = await global.KabuyoApi.reservations.mine();
        if (Array.isArray(reservations) && reservations.length) {
          const active = reservations[0];
          setText('bd-metric-holds-val', String(reservations.length));
          if (active && active.car) {
            setText('bd-spotlight-title', active.car.title || 'Reserved Vehicle');
            setText(
              'bd-spotlight-specs',
              `Lot #${active.car.stockNo || '088'} • Ref #${active.ref}`
            );
            setText(
              'bd-spotlight-price',
              `₱${Number(active.car.price || 0).toLocaleString('en-PH')}`
            );
            const img = document.getElementById('bd-spotlight-img');
            const carImg = active.car.primaryImage || active.car.image;
            if (img && carImg) {
              img.src = carImg;
            }
            const receiptBtn = document.getElementById('bd-spotlight-receipt-btn');
            if (receiptBtn) {
              receiptBtn.href = `reservation-confirmation.html?ref=${encodeURIComponent(active.ref)}`;
            }
          }
        } else {
          setText('bd-metric-holds-val', '0');
        }
      } catch (err) {
        console.warn('Could not load user reservations:', err);
      }
    }

    // Sign out button
    const signoutBtn = document.getElementById('bd-signout-btn');
    if (signoutBtn) {
      signoutBtn.addEventListener('click', async (e) => {
        e.preventDefault();
        let ok = true;
        if (global.KabuyoModal && global.KabuyoModal.confirm) {
          ok = await global.KabuyoModal.confirm({
            title: 'Sign Out?',
            message: 'Are you sure you want to sign out of your account?',
            confirmText: 'Sign Out',
            cancelText: 'Stay Signed In',
            tone: 'neutral',
            icon: 'ph-sign-out',
            confirmIcon: 'ph-sign-out',
          });
        }
        if (!ok) return;

        try {
          if (global.KabuyoApi && global.KabuyoApi.auth && global.KabuyoApi.auth.logout) {
            await global.KabuyoApi.auth.logout();
          }
          window.location.href = 'index.html';
        } catch {
          window.location.href = 'index.html';
        }
      });
    }
  }

  function setText(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  }
})(window);
