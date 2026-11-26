const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const carsGlassCss = fs.readFileSync(
  path.join(__dirname, '../../frontend/css/pages/cars-glass.css'),
  'utf8'
);

test('spec-pill-option styles both radio and checkbox inputs cleanly without native overlap', () => {
  assert.match(
    carsGlassCss,
    /\.spec-pill-option\s+input\[type='radio'\],\s*\.spec-pill-option\s+input\[type='checkbox'\]/,
    'cars-glass.css must hide both radio and checkbox inputs inside .spec-pill-option'
  );
  assert.match(
    carsGlassCss,
    /\.spec-pill-option:has\(input:checked\)/,
    'cars-glass.css must style checked state for both radio and checkbox'
  );
  assert.match(
    carsGlassCss,
    /\.spec-pill-option:has\(input:focus-visible\)/,
    'cars-glass.css must style focus-visible state for both radio and checkbox'
  );
});

test('showroom stage elements and controls are present in cars.html and cars.js', () => {
  const carsHtml = fs.readFileSync(
    path.join(__dirname, '../../frontend/cars.html'),
    'utf8'
  );
  const carsJs = fs.readFileSync(
    path.join(__dirname, '../../frontend/js/pages/cars.js'),
    'utf8'
  );
  assert.match(carsHtml, /id="showroom-stage"/, 'cars.html must include #showroom-stage');
  assert.match(carsHtml, /id="stage-watermark"/, 'cars.html must include #stage-watermark');
  assert.match(carsHtml, /id="stage-filters-toggle"/, 'cars.html must include #stage-filters-toggle');
  assert.match(carsHtml, /id="vault-cabinet"/, 'cars.html must include #vault-cabinet');
  assert.match(carsHtml, /id="vault-cabinet-scroll"[^>]*data-lenis-prevent/, 'vault-cabinet-scroll must prevent Lenis from hijacking scroll');
  assert.match(carsJs, /function renderShowroomStage/, 'cars.js must define renderShowroomStage');
  assert.match(carsJs, /function renderVaultCabinet/, 'cars.js must define renderVaultCabinet');
  assert.match(carsJs, /assets\/cars\/cutouts\//, 'cars.js must resolve transparent cutout PNGs');
  assert.match(carsJs, /ArrowLeft.*ArrowRight/s, 'cars.js must support keyboard arrow navigation');
  assert.match(carsJs, /function initStageParallax/, 'cars.js must define initStageParallax');
  assert.match(carsGlassCss, /--spot-x/, 'cars-glass.css must define spotlight tracking CSS variables');
  assert.match(carsGlassCss, /prefers-reduced-motion:\s*reduce/, 'cars-glass.css must respect prefers-reduced-motion');
});

test('all seeded car images have auto-cropped transparent cutouts in assets/cars/cutouts', () => {
  const cutoutsDir = path.join(__dirname, '../../frontend/assets/cars/cutouts');
  const expectedCutouts = [
    'car-innova.png',
    'car_2014_Toyota_Innova_2_5_D_4D_E_.png',
    'car_2015_Mitsubishi_Adventure_Supe.png',
    'car_2019_Ford_Everest_2_0_Bi_Turbo.png',
    'car_2020_Mitsubishi_Montero_Sport_.png',
    'car_2020_Toyota_Hilux_2_8_Conquest.png',
    'car_2021_Honda_Civic_1_5_RS_Turbo.png',
    'car_2021_Isuzu_Sportivo_X_2_5_Ddi_.png',
    'car_2022_Toyota_Vios_1_5_G_Philipp.png',
    'car_2023_Toyota_Fortuner_2_8_GR_S_.png',
  ];
  for (const file of expectedCutouts) {
    assert.ok(
      fs.existsSync(path.join(cutoutsDir, file)),
      `Missing transparent cutout PNG: ${file}`
    );
  }
});

test('cars-glass.css defines mobile/tablet responsive breakpoints, drawer z-index, and scrollable vault cabinet rules', () => {
  assert.match(
    carsGlassCss,
    /\.main-content-layout\.page-wrapper\s*\{[^}]*z-index:\s*auto/s,
    '.main-content-layout.page-wrapper must release stacking context so fixed drawers sit above .site-header'
  );
  assert.match(
    carsGlassCss,
    /\.showroom-layout\s+\.filters-sidebar\s*\{[^}]*z-index:\s*11[0-9]{2}/s,
    'filters-sidebar drawer must sit above .site-header'
  );
  assert.match(
    carsGlassCss,
    /\.showroom-layout\s+\.filters-sidebar\s+\.filters-collapsible-body\s*\{[^}]*display:\s*block/s,
    'filters-collapsible-body must remain visible inside the slide-over drawer on tablet/mobile'
  );
  assert.match(
    carsGlassCss,
    /\.vault-cabinet\s*\{[^}]*z-index:\s*11[0-9]{2}/s,
    'vault-cabinet drawer must sit above .site-header'
  );
  assert.match(
    carsGlassCss,
    /\.vault-cabinet-scroll\s*\{[^}]*min-height:\s*0;[^}]*overflow-y:\s*auto;[^}]*overscroll-behavior:\s*contain/s,
    '.vault-cabinet-scroll must allow independent vertical scrolling inside flex drawer'
  );
  assert.match(
    carsGlassCss,
    /@media\s*\(max-width:\s*900px\)\s*\{[\s\S]*\.showroom-topbar/,
    'cars-glass.css must handle <= 900px showroom topbar stacking'
  );
  assert.match(
    carsGlassCss,
    /@media\s*\(max-width:\s*640px\)\s*\{[\s\S]*\.stage-filters-btn[\s\S]*\.vault-cabinet/,
    'cars-glass.css must handle <= 640px mobile controls and vault cabinet sizing'
  );
});

test('renderPagination binds click handlers to the rendered button[data-page] elements', () => {
  const carsJs = fs.readFileSync(
    path.join(__dirname, '../../frontend/js/pages/cars.js'),
    'utf8'
  );
  assert.match(
    carsJs,
    /host\.querySelectorAll\(['"]button\[data-page\]['"]\)/,
    'renderPagination must bind click listeners to button[data-page] (matching .page-arrow and .page-num)'
  );
});

test('comparison across cars.html, cars.js, compare.html, and compare.js is capped at 2 slots', () => {
  const carsHtml = fs.readFileSync(path.join(__dirname, '../../frontend/cars.html'), 'utf8');
  const carsJs = fs.readFileSync(path.join(__dirname, '../../frontend/js/pages/cars.js'), 'utf8');
  const compareHtml = fs.readFileSync(path.join(__dirname, '../../frontend/compare.html'), 'utf8');
  const compareJs = fs.readFileSync(path.join(__dirname, '../../frontend/js/pages/compare.js'), 'utf8');

  assert.match(carsHtml, /0 \/ 2 Slots/);
  assert.match(carsJs, /checkedBoxes\.length > 2/);
  assert.doesNotMatch(compareHtml, /compare-vehicle-col-3/);
  assert.doesNotMatch(compareHtml, /val-cash-3/);
  assert.match(compareJs, /let currentSlots = \[null, null\]/);
});

test('cars showroom includes animated horse+tool loader and preloads cutout assets', () => {
  const carsHtml = fs.readFileSync(path.join(__dirname, '../../frontend/cars.html'), 'utf8');
  const carsJs = fs.readFileSync(path.join(__dirname, '../../frontend/js/pages/cars.js'), 'utf8');
  assert.match(carsHtml, /id="kb-loader"/);
  assert.match(carsHtml, /ph-wrench/);
  assert.match(carsHtml, /assets\/ui\/logo\.png/);
  assert.match(carsGlassCss, /@keyframes kbWrenchTune/);
  assert.match(carsJs, /function preloadStageAssets/);
  assert.match(carsJs, /function finishLoader/);
});

test('car-details removes unused view buttons, uses studio cutouts, and includes horse+tool loader', () => {
  const detailsHtml = fs.readFileSync(path.join(__dirname, '../../frontend/car-details.html'), 'utf8');
  const detailsJs = fs.readFileSync(path.join(__dirname, '../../frontend/js/pages/car-details.js'), 'utf8');
  const detailsCss = fs.readFileSync(path.join(__dirname, '../../frontend/css/pages/car-details-glass.css'), 'utf8');

  assert.doesNotMatch(detailsHtml, /editorial-angle-bar/);
  assert.doesNotMatch(detailsHtml, /detail-arrow--prev/);
  assert.doesNotMatch(detailsHtml, /id="cd-thumbs"/);
  assert.match(detailsHtml, /id="kb-loader"/);
  assert.match(detailsHtml, /id="cd-stage-watermark"/);
  assert.match(detailsJs, /assets\/cars\/cutouts\//);
  assert.match(detailsJs, /function finishLoader/);
  assert.match(detailsCss, /@keyframes kbWrenchTune/);
});

test('landing featured spotlight box uses studio cutouts, watermark, and tire contact shadow', () => {
  const featuredJs = fs.readFileSync(path.join(__dirname, '../../frontend/js/pages/featured.js'), 'utf8');
  const landingCss = fs.readFileSync(path.join(__dirname, '../../frontend/css/pages/landing-glass.css'), 'utf8');
  assert.match(featuredJs, /function toCutoutUrl/);
  assert.match(featuredJs, /spotlight-watermark/);
  assert.match(featuredJs, /thumb-watermark/);
  assert.match(landingCss, /\.spotlight-figure::after/);
  assert.match(landingCss, /object-fit:\s*contain\s*!important/);
});

test('testimonials section uses 3D cylinder carousel with drag and hover pause', () => {
  const indexHtml = fs.readFileSync(path.join(__dirname, '../../frontend/index.html'), 'utf8');
  const landingCss = fs.readFileSync(path.join(__dirname, '../../frontend/css/pages/landing-glass.css'), 'utf8');
  const motionJs = fs.readFileSync(path.join(__dirname, '../../frontend/js/components/motion.js'), 'utf8');

  assert.match(indexHtml, /id="testimonials-cylinder-stage"/);
  assert.match(indexHtml, /id="testimonials-cylinder-ring"/);
  assert.match(landingCss, /perspective:\s*1400px/);
  assert.match(landingCss, /transform-style:\s*preserve-3d/);
  assert.match(landingCss, /mask-image:\s*linear-gradient\(to right/);
  assert.match(motionJs, /function initTestimonialsCylinder/);
});
