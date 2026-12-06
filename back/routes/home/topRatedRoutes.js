const express = require('express');
const router = express.Router();
const TopRated = require('../../models/TopRated');
const { optimizeImage } = require('../../lib/imageUrl');

// @route   GET /api/home/top-rated
// @desc    Public, read-only: active "Top Rated" images in display order (compressed delivery URLs)
router.get('/', async (req, res) => {
	try {
		const items = await TopRated.find({ active: 1 }).sort({ sort: 1, createdAt: 1 });
		res.json(items.map((i) => ({ _id: i._id, image: optimizeImage(i.image), sort: i.sort })));
	} catch (err) {
		res.status(500).json({ message: err.message });
	}
});

module.exports = router;
