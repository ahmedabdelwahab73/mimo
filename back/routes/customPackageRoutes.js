const express = require('express');
const router = express.Router();
const customPackageController = require('../controllers/customPackageController');
const authMiddleware = require('../middleware/auth');
const { createUploadMiddleware } = require('../middleware/cloudinaryUpload');

// Option photos: compressed to ≤ 750 KB, stored under mimo/custom-package-options
const upload = createUploadMiddleware('custom-package-options');

// Public route to get custom packages (used by frontend client); ?region=<code> adds "transport"
router.get('/', customPackageController.getSections);

// Protected routes for dashboard
router.get('/admin', authMiddleware, customPackageController.getSectionsAdmin);
router.post('/images', authMiddleware, upload.single('image'), customPackageController.uploadOptionImage);
router.post('/', authMiddleware, customPackageController.createSection);
router.put('/:id', authMiddleware, customPackageController.updateSection);
router.delete('/:id', authMiddleware, customPackageController.deleteSection);

module.exports = router;
