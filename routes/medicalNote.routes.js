const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const {
  createMedicalNote,
  getMedicalNotes,
  getMedicalNote,
  updateMedicalNote,
  deleteMedicalNote
} = require('../controllers/medicalNote.controller');

router.route('/')
  .get(protect, getMedicalNotes)
  .post(protect, authorize('doctor'), createMedicalNote);

router.route('/:id')
  .get(protect, getMedicalNote)
  .put(protect, authorize('doctor'), updateMedicalNote)
  .delete(protect, authorize('doctor'), deleteMedicalNote);

module.exports = router;
