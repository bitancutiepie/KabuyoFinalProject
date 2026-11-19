const { AppError } = require('../../../../../../shared/infrastructure/http/errors.js');
const { depositFor } = require('../../../../../../shared/domain/money.js');
const { makeRef } = require('../../../../../../shared/infrastructure/ids/ref.js');
const L = require('../../../../../../shared/presentation/labels.js');

function createMysqlReservationRepository(model) {
  if (!model || typeof model.create !== 'function') {
    throw new Error('createMysqlReservationRepository requires a model with create/byId/listForUser');
  }

  async function placeHold({ carId, userId, buyer }) {
    let reservation;
    try {
      reservation = await model.create({
        carId,
        userId,
        buyerName: buyer.name,
        buyerEmail: buyer.email,
        buyerPhone: buyer.phone,
        contactMethod: buyer.contactMethod || 'phone',
        notes: buyer.notes || null,
      });
    } catch (err) {
      if (err.code === 'ER_DUP_ENTRY' && /uq_reservations_active_car/.test(err.message || '')) {
        return { ok: false, code: 'CAR_ALREADY_HELD' };
      }
      if (err instanceof AppError) {
        return { ok: false, code: err.code };
      }
      throw err;
    }
    if (!reservation) return { ok: false, code: 'CAR_NOT_FOUND' };
    return { ok: true, reservation };
  }

  async function findById(id) {
    return model.byId(id);
  }

  async function listForUser(userId) {
    return model.listForUser(userId);
  }

  return { placeHold, findById, listForUser };
}

module.exports = { createMysqlReservationRepository };
