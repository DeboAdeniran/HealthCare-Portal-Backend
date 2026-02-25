const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const {
  createLifestylePlan,
  getLifestylePlans,
  getLifestylePlan,
  updateLifestylePlan,
  deleteLifestylePlan
} = require('../controllers/lifestylePlan.controller');

router.route('/')
  .get(protect, getLifestylePlans)
  .post(protect, authorize('doctor'), createLifestylePlan);

router.route('/:id')
  .get(protect, getLifestylePlan)
  .put(protect, authorize('doctor'), updateLifestylePlan)
  .delete(protect, authorize('doctor'), deleteLifestylePlan);

module.exports = router;
