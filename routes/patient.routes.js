const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const {
  getPatients,
  getPatient,
  updatePatient,
  addMedicalHistory,
  getConnectedDoctors
} = require('../controllers/patient.controller');

router.get('/', protect, authorize('doctor'), getPatients);
router.get('/:id', protect, getPatient);
router.put('/:id', protect, authorize('patient'), updatePatient);
router.post('/:id/medical-history', protect, addMedicalHistory);
router.get('/:id/connected-doctors', protect, authorize('patient'), getConnectedDoctors);

module.exports = router;
