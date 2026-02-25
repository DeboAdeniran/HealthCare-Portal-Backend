const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { uploadProfileImage } = require('../middleware/upload');
const {
  getUsers,
  getUser,
  updateUser,
  deleteUser,
  uploadProfileImage: uploadImage
} = require('../controllers/user.controller');

router.get('/', protect, getUsers);
router.get('/:id', protect, getUser);
router.put('/:id', protect, updateUser);
router.delete('/:id', protect, deleteUser);
router.put('/:id/profile-image', protect, uploadProfileImage, uploadImage);

module.exports = router;
