const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const {
  getDoctors,
  getDoctor,
  updateDoctor,
  updateAvailability,
  addReview,
  getDoctorPatients
} = require('../controllers/doctor.controller');

router.get('/', protect, getDoctors);
router.get('/:id', protect, getDoctor);
router.put('/:id', protect, authorize('doctor'), updateDoctor);
router.put('/:id/availability', protect, authorize('doctor'), updateAvailability);
router.post('/:id/review', protect, authorize('patient'), addReview);
router.get('/:id/patients', protect, authorize('doctor'), getDoctorPatients);

module.exports = router;
