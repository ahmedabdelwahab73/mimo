const express = require('express');
const router = express.Router();
const Package = require('../../models/Package');
const { normalizeRegion } = require('../../lib/regions');
const { optimizeImage, optimizeImages } = require('../../lib/imageUrl');

// Visitors never see expenses on their own: the fee of the visitor's governorate is folded into
// the price (offer stays a discount on top). Unknown governorate → no fee.
function toPublic(pkg, regionCode) {
	const fee = regionCode && pkg.regionExpenses ? Number(pkg.regionExpenses.get(regionCode)) || 0 : 0;
	const obj = pkg.toObject();
	obj.price = (Number(obj.price) || 0) + fee;
	delete obj.regionExpenses;
	delete obj.expenses; // legacy single-value field
	obj.default_image = optimizeImage(obj.default_image);
	obj.images = optimizeImages(obj.images);
	return obj;
}

// @route   GET /api/home/packages
// @desc    Get active packages for home page
// Query: ?region=<code>  → nationwide packages + packages of that governorate
//        ?region=none    → nationwide packages only (visitor's governorate unknown)
//        (no region)     → every active package (dashboard previews, sitemap)
//        ?priceRegion=<code> → no filtering, only prices include that governorate's expenses (booking form)
router.get('/', async (req, res) => {
	try {
		const query = { active: 1 };
		const { region, priceRegion } = req.query;
		const feeRegion = normalizeRegion(String(region || priceRegion || ''));
		if (region !== undefined && region !== '') {
			const code = normalizeRegion(String(region));
			// "regions.0 does not exist" matches both an empty array and a missing field (old documents)
			const nationwide = { 'regions.0': { $exists: false } };
			query.$or = code ? [nationwide, { regions: code }] : [nationwide];
		}
		const packages = await Package.find(query).sort({ sort: 1, createdAt: -1 });
		res.json(packages.map((p) => toPublic(p, feeRegion)));
	} catch (err) {
		res.status(500).json({ message: err.message });
	}
});

// @route   POST /api/home/packages/details
// @desc    Get package details by ID in body
router.post('/details', async (req, res) => {
	try {
		const { packageId, region } = req.body;
		console.log('🔍 /api/home/packages/details - Received packageId:', packageId, 'Type:', typeof packageId);
		console.log('📦 Request Body:', JSON.stringify(req.body));

		if (!packageId || (typeof packageId === 'string' && packageId.trim() === '')) {
			console.log('⚠️  Validation Failed: packageId is missing or empty');
			return res.status(400).json({ message: 'packageId is required' });
		}

		let pkg;

		// Attempt to find by MongoDB ID first
		if (packageId.match(/^[0-9a-fA-F]{24}$/)) {
			pkg = await Package.findById(packageId);
		}

		// If not found or not a valid MongoDB ID, attempt to find by the numeric 'number' field
		if (!pkg) {
			pkg = await Package.findOne({ number: packageId });
		}

		if (!pkg) {
			console.log('❌ Package not found for identifier:', packageId);
			return res.status(404).json({ message: 'Package not found' });
		}

		console.log('✅ Found package:', pkg.name || pkg['name-ar']);
		res.json(toPublic(pkg, normalizeRegion(String(region || ''))));
	} catch (err) {
		res.status(500).json({ message: err.message });
	}
});

module.exports = router;
