const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { uploadDocument } = require('../middleware/upload');
const {
  uploadMedicalRecord,
  getMedicalRecords,
  getMedicalRecord,
  deleteMedicalRecord
} = require('../controllers/medicalRecord.controller');

router.route('/')
  .get(protect, getMedicalRecords)
  .post(protect, uploadDocument, uploadMedicalRecord);

router.route('/:id')
  .get(protect, getMedicalRecord)
  .delete(protect, deleteMedicalRecord);

module.exports = router;
