const express = require('express');
const router = express.Router();
const TopRated = require('../../models/TopRated');
const { createUploadMiddleware, destroyCloudinaryImage } = require('../../middleware/cloudinaryUpload');

// Images are compressed to ≤ 750 KB and stored under mimo/top-rated on Cloudinary
const upload = createUploadMiddleware('top-rated');

// =============================================
// DASHBOARD "Top Rated" routes (auth + lang required)
// =============================================

// @route   GET /api/dashboard/top-rated
router.get('/', async (req, res) => {
	try {
		res.json(await TopRated.find().sort({ sort: 1, createdAt: 1 }));
	} catch (err) {
		res.status(500).json({ message: err.message });
	}
});

// @route   POST /api/dashboard/top-rated
// @desc    Add one image (the dashboard uploads several one after another); it goes to the end of the list
router.post('/', upload.single('image'), async (req, res) => {
	try {
		if (!req.file) return res.status(400).json({ message: 'يرجى اختيار صورة' });
		const last = await TopRated.findOne().sort({ sort: -1 });
		const item = await TopRated.create({
			image: req.file.path,
			sort: last ? last.sort + 1 : 1,
			active: req.body.active !== undefined && parseInt(req.body.active) === 0 ? 0 : 1,
		});
		res.status(201).json(item);
	} catch (err) {
		res.status(400).json({ message: err.message });
	}
});

// @route   PUT /api/dashboard/top-rated/reorder
// @desc    body { ids: [id, …] } in display order → sort 1…n (declared before "/:id")
router.put('/reorder', async (req, res) => {
	try {
		const { ids } = req.body || {};
		if (!Array.isArray(ids) || ids.length === 0 || ids.some((id) => typeof id !== 'string' || !/^[0-9a-fA-F]{24}$/.test(id))) {
			return res.status(400).json({ message: 'ترتيب غير صحيح' });
		}
		if (new Set(ids).size !== ids.length) return res.status(400).json({ message: 'ترتيب غير صحيح' });
		const total = await TopRated.countDocuments();
		const found = await TopRated.countDocuments({ _id: { $in: ids } });
		if (found !== ids.length || found !== total) {
			return res.status(400).json({ message: 'قائمة الصور تغيّرت، حدّث الصفحة وحاول مرة أخرى' });
		}
		await TopRated.bulkWrite(ids.map((id, i) => ({ updateOne: { filter: { _id: id }, update: { $set: { sort: i + 1 } } } })));
		res.json(await TopRated.find().sort({ sort: 1, createdAt: 1 }));
	} catch (err) {
		res.status(500).json({ message: err.message });
	}
});

// @route   PUT /api/dashboard/top-rated/:id
// @desc    Replace the image and/or change the status
router.put('/:id', upload.single('image'), async (req, res) => {
	try {
		const item = await TopRated.findById(req.params.id);
		if (!item) return res.status(404).json({ message: 'الصورة غير موجودة' });
		if (req.body.active !== undefined) item.active = parseInt(req.body.active) === 0 ? 0 : 1;
		if (req.file) {
			await destroyCloudinaryImage(item.image);
			item.image = req.file.path;
		}
		res.json(await item.save());
	} catch (err) {
		res.status(400).json({ message: err.message });
	}
});

// @route   PATCH /api/dashboard/top-rated/:id/active
// @desc    Toggle shown / hidden
router.patch('/:id/active', async (req, res) => {
	try {
		const item = await TopRated.findById(req.params.id);
		if (!item) return res.status(404).json({ message: 'الصورة غير موجودة' });
		item.active = item.active === 1 ? 0 : 1;
		res.json(await item.save());
	} catch (err) {
		res.status(400).json({ message: err.message });
	}
});

// @route   DELETE /api/dashboard/top-rated/:id
router.delete('/:id', async (req, res) => {
	try {
		const item = await TopRated.findById(req.params.id);
		if (!item) return res.status(404).json({ message: 'الصورة غير موجودة' });
		await destroyCloudinaryImage(item.image);
		await item.deleteOne();
		res.json({ message: 'تم حذف الصورة' });
	} catch (err) {
		res.status(500).json({ message: err.message });
	}
});

module.exports = router;
