const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const {
  createPrescription,
  getPrescriptions,
  getPrescription,
  updatePrescription,
  deletePrescription
} = require('../controllers/prescription.controller');

router.route('/')
  .get(protect, getPrescriptions)
  .post(protect, authorize('doctor'), createPrescription);

router.route('/:id')
  .get(protect, getPrescription)
  .put(protect, authorize('doctor'), updatePrescription)
  .delete(protect, authorize('doctor'), deletePrescription);

module.exports = router;
