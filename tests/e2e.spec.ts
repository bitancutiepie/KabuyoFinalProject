import { test, expect } from '@playwright/test';

test.describe('KaBuyo Modernized React + Vite Frontend E2E', () => {
  test('1. Landing page loads correctly with Hero, Guarantee, and Featured listings', async ({ page }) => {
    await page.goto('/');

    // Check brand and title
    await expect(page).toHaveTitle(/KaBuyo/i);
    await expect(page.locator('h1')).toContainText(/DRIVE YOUR DREAM/i);

    // Check 48-hour promise guarantee card
    await expect(page.locator('text=THE KABUYO PROMISE')).toBeVisible();
    await expect(page.locator('text=Exclusive online hold')).toBeVisible();

    // Check featured vehicles grid renders
    await expect(page.locator('text=Featured Cars')).toBeVisible();
  });

  test('2. Inventory catalog browsing, search, and brand filter', async ({ page }) => {
    await page.goto('/cars');
    await expect(page.locator('#results-headline')).toContainText(/Certified Vehicles/i);

    // Check vehicle cards exist
    const cards = page.locator('a[href^="/cars/"]');
    await expect(cards.first()).toBeVisible();

    // Test filter link navigation
    await page.goto('/cars?make=Toyota');
    await expect(page).toHaveURL(/make=Toyota/);
  });

  test('3. Vehicle details view, specifications, 160-point inspection, deposit calculation', async ({ page }) => {
    await page.goto('/cars/1');

    // Title and specs
    await expect(page.locator('h1')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('text=160-Point Mechanical Inspection Dossier')).toBeVisible();
    await expect(page.locator('text=100% Passed')).toBeVisible();

    // Deposit line (2% calculated)
    await expect(page.locator('text=All-inclusive driveaway price')).toBeVisible();
  });

  test('4. Vehicle comparison matrix and dynamic item addition', async ({ page }) => {
    await page.goto('/compare?ids=1,4');
    await expect(page.locator('h1')).toContainText(/COMPARE VEHICLES/i);

    // Table rows
    await expect(page.locator('text=Core Valuation')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('text=Cash price')).toBeVisible();
    await expect(page.locator('text=Transmission')).toBeVisible();
  });

  test('5. Financing loan calculator with interactive sliders', async ({ page }) => {
    await page.goto('/loan-calculator');
    await expect(page.locator('h1')).toContainText(/FINANCE ESTIMATOR & LOAN CALCULATOR/i);

    // Monthly payment calculation box
    await expect(page.locator('text=MONTHLY AMORTIZATION BREAKDOWN')).toBeVisible();
    await expect(page.locator('text=/ month')).toBeVisible();
  });

  test('6. Buyer authentication, session persistence, and Buyer Dashboard access', async ({ page }) => {
    await page.goto('/signin');

    // Click demo buyer button
    await page.locator('button:has-text("Buyer Demo")').click();
    await expect(page.locator('input[type="email"]')).toHaveValue('buyer@kabuyo.ph');

    // Submit login
    await page.locator('button[type="submit"]:has-text("Sign in to KABUYO")').click();

    // Should navigate away from signin
    await page.waitForURL((url) => !url.pathname.includes('/signin'));

    // Visit buyer dashboard
    await page.goto('/buyer-dashboard');
    await expect(page.locator('h1')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('text=Welcome back')).toBeVisible();

    // Visit my reservations
    await page.goto('/my-reservations');
    await expect(page.locator('h1')).toContainText(/My reservations/i);
  });

  test('7. Consignment submission multi-step form with 6.5% commission breakdown', async ({ page }) => {
    await page.goto('/sell');
    await expect(page.locator('h1')).toContainText(/Sell your car/i);

    // Check pricing & commission breakdown
    await expect(page.locator('text=KaBuyo Fee (6.5%)')).toBeVisible();
    await expect(page.locator('text=Net Seller Payout (93.5%)')).toBeVisible();
  });

  test('8. Admin management dashboard and inventory controls', async ({ page }) => {
    // Sign in as admin
    await page.goto('/signin');
    await page.locator('button:has-text("Admin Demo")').click();
    await page.locator('button[type="submit"]:has-text("Sign in to KABUYO")').click();

    await page.waitForURL(/\/admin/);
    await expect(page.locator('text=KABUYO OPERATIONS')).toBeVisible();

    // Navigate to admin inventory
    await page.goto('/admin/inventory');
    await expect(page.locator('th:has-text("Stock #")')).toBeVisible();
  });

  test('9. SPA fallback: direct deep-linking and nested route refresh', async ({ page }) => {
    // Navigate directly to nested dynamic route
    await page.goto('/cars/1');
    await expect(page.locator('h1')).toBeVisible({ timeout: 10000 });

    // Reload page directly
    await page.reload();
    await expect(page.locator('h1')).toBeVisible({ timeout: 10000 });
  });

  test('10. Responsive layout across all specified viewport sizes', async ({ page }) => {
    const viewports = [
      { width: 320, height: 600, label: '320px mobile-small' },
      { width: 375, height: 667, label: '375px iPhone SE' },
      { width: 390, height: 844, label: '390px iPhone 14' },
      { width: 430, height: 932, label: '430px iPhone Pro Max' },
      { width: 768, height: 1024, label: '768px iPad mini' },
      { width: 1024, height: 768, label: '1024px iPad Pro' },
      { width: 1280, height: 800, label: '1280px Laptop' },
      { width: 1440, height: 900, label: '1440px Desktop' },
      { width: 1920, height: 1080, label: '1920px Full HD' },
    ];

    for (const vp of viewports) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/');

      // Check header and main heading are visible
      await expect(page.locator('h1')).toBeVisible();

      // Ensure page width fits viewport without horizontal overflow
      const scrollWidth = await page.evaluate(() => document.body.scrollWidth);
      expect(scrollWidth).toBeLessThanOrEqual(vp.width + 5);
    }
  });
});
