const express = require('express');
const router = express.Router();
const { REGIONS } = require('../lib/regions');

// @route   GET /api/regions
// @desc    Public, static list of Egyptian governorates (code + Arabic/English names)
router.get('/', (req, res) => {
	res.set('Cache-Control', 'public, max-age=86400');
	res.json(REGIONS);
});

module.exports = router;
