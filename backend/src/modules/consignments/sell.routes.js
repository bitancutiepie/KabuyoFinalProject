/**
 * Consignment ("Sell Your Car") submissions.
 *
 * Multipart, and deliberately usable while signed out — a seller should not
 * have to create an account before telling us what they are selling. When a
 * session *is* present the submission is attached to it, which is what makes
 * `GET /me` work.
 */
const fs = require('fs');
const express = require('express');

const asyncHandler = require('../../shared/infrastructure/http/async-handler.js');
const { ok } = require('../../shared/infrastructure/http/respond.js');
const { AppError } = require('../../shared/infrastructure/http/errors.js');
const { requireAuth } = require('../../shared/infrastructure/auth/session.js');
const { sellUpload, handleUpload } = require('../../shared/infrastructure/http/upload.js');
const sales = require('./consignment-repository.js');
const audit = require('../../shared/infrastructure/audit/audit-log.js');
const { emitAdminUpdate } = require('../../shared/infrastructure/realtime/admin-events.js');

const router = express.Router();

const OTHER = '__other';

/** Multer leaves files on disk even when the request is rejected; clean up. */
function discardUploads(req) {
  const groups = req.files || {};
  Object.values(groups)
    .flat()
    .forEach((file) => {
      fs.unlink(file.path, () => {});
    });
}

const digits = (value) =>
  String(value === null || value === undefined ? '' : value).replace(/[^\d]/g, '');

/**
 * Validate the multipart body by hand.
 *
 * express-validator is a better fit for JSON, but here the body only exists
 * after multer has parsed it, and a rejected request must also delete the
 * photos it already wrote. One pass, one place to clean up.
 */
function readSubmission(body) {
  const fields = {};
  const pick = (name) =>
    String(body[name] === null || body[name] === undefined ? '' : body[name]).trim();

  const brandRaw = pick('brand');
  const modelRaw = pick('model');
  const brandOther = pick('brandOther');
  const modelOther = pick('modelOther');

  const brand = brandRaw === OTHER ? brandOther : brandRaw;
  const model = modelRaw === OTHER ? modelOther : modelRaw;

  if (!brand) fields.brand = 'Choose the make, or name it under Other.';
  if (!model) fields.model = 'Choose the model, or name it under Other.';
  if (brand.length > 60) fields.brand = 'That make name is too long.';
  if (model.length > 80) fields.model = 'That model name is too long.';

  const currentYear = new Date().getFullYear();
  const year = Number(pick('year'));
  if (!Number.isInteger(year) || year < 1950 || year > currentYear + 1) {
    fields.year = `Enter a model year between 1950 and ${currentYear + 1}.`;
  }

  const price = Number(digits(pick('price')));
  if (!price || price < 10000) {
    fields.price = 'Enter an asking price of at least ₱10,000.';
  } else if (price > 100000000) {
    fields.price =
      'That asking price looks wrong. Contact us directly for a vehicle this valuable.';
  }

  const mileage = Number(digits(pick('mileage'))) || null;
  if (mileage !== null && mileage !== undefined && mileage > 2000000) {
    fields.mileage = 'That mileage looks wrong.';
  }

  const sellerName = pick('sellerName');
  if (sellerName.length < 2 || sellerName.length > 120) {
    fields.sellerName = 'Enter your full name.';
  }

  const sellerContact = pick('sellerContact');
  if (sellerContact.length < 7 || sellerContact.length > 32) {
    fields.sellerContact = 'Enter a number we can reach you on.';
  }

  const sellerEmail = pick('sellerEmail').toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(sellerEmail) || sellerEmail.length > 190) {
    fields.sellerEmail = 'Enter a valid email address.';
  }

  if (
    String(body.consent) !== 'true' &&
    String(body.consent) !== 'on' &&
    String(body.consent) !== '1'
  ) {
    fields.consent = 'Please confirm the listing terms.';
  }

  const transmissionRaw = pick('transmission');
  const fuelRaw = pick('fuel');
  const transmissionVal = (transmissionRaw === OTHER ? pick('transmissionOther') : transmissionRaw).slice(0, 40);
  const fuelVal = (fuelRaw === OTHER ? pick('fuelOther') : fuelRaw).slice(0, 40);
  const bodyType = pick('bodyType').slice(0, 40);
  const seatingCapacity = pick('seatingCapacity').slice(0, 16);

  const values = {
    brand,
    brandOther: brandRaw === OTHER ? brandOther : null,
    model,
    modelOther: modelRaw === OTHER ? modelOther : null,
    year,
    price,
    mileage,
    transmission: transmissionVal,
    transmissionOther: transmissionRaw === OTHER ? transmissionVal : null,
    fuel: fuelVal,
    fuelOther: fuelRaw === OTHER ? fuelVal : null,
    bodyType: bodyType || null,
    seatingCapacity: seatingCapacity || null,
    condition: pick('condition').slice(0, 60),
    accident: pick('accident').slice(0, 120),
    owners: pick('owners').slice(0, 40),
    records: pick('records').slice(0, 120),
    issues: pick('issues').slice(0, 2000),
    sellerName,
    sellerContact,
    sellerEmail,
    consent: true,
  };

  return { values, fields };
}

// ── POST /api/sell-submissions ───────────────────────────────────────────
router.post(
  '/',
  handleUpload(sellUpload),
  asyncHandler(async (req, res) => {
    const photos = (req.files && req.files.photos) || [];
    const documents = (req.files && req.files.documents) || [];

    const { values, fields } = readSubmission(req.body || {});

    if (photos.length === 0) {
      fields.photos = 'Add at least one photo of the car.';
    }

    if (Object.keys(fields).length) {
      discardUploads(req);
      throw AppError.badRequest('Please correct the highlighted fields.', fields);
    }

    // shotTypes arrives as a repeated field, aligned with the photo order.
    const shotTypes = [].concat(req.body.shotTypes || []);
    const files = [
      ...photos.map((file, index) => ({
        ...file,
        shotType: shotTypes[index] || null,
      })),
      ...documents.map((file) => ({
        ...file,
        shotType: 'document',
      })),
    ];

    let submission;
    try {
      const id = await sales.create({ values, files, userId: req.user ? req.user.id : null });
      submission = await sales.byId(id);
    } catch (err) {
      discardUploads(req);
      throw err;
    }

    // The seller may attach an OR/CR scan. It is stored on the same record for
    // the inspection team; the public DTO never exposes the file list.
    if (documents.length) {
      console.log(
        `[sell] ${submission.ref}: ${documents.length} document(s) attached by the seller`
      );
    }

    if (req.user) {
      await audit.log(
        req.user.id,
        'sell.create',
        'sell_submissions',
        submission.id,
        submission.ref
      );
    }

    emitAdminUpdate('sellers');
    return ok(res, { submission }, 201);
  })
);

// ── GET /api/sell-submissions/me ─────────────────────────────────────────
router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const items = await sales.listForUser(req.user.id);
    return ok(res, { items });
  })
);

// ── GET /api/sell-submissions/:ref ───────────────────────────────────────
router.get(
  '/:ref',
  requireAuth,
  asyncHandler(async (req, res) => {
    const submission = await sales.byRef(req.params.ref);

    if (!submission) {
      throw AppError.notFound('No submission matches that reference.');
    }

    // A reference is not permission. The seller sees their own submission; an
    // admin sees everything; everybody else is told it does not exist, so a
    // reference cannot be used to read another seller's contact details.
    const owner = await sales.ownerOf(submission.id);
    const isOwner = owner && req.user.id === owner.userId;

    if (req.user.role !== 'admin' && !isOwner) {
      throw AppError.notFound('No submission matches that reference.');
    }

    const photos = await sales.photosFor(submission.id);
    return ok(res, { submission: { ...submission, photos } });
  })
);

module.exports = router;
