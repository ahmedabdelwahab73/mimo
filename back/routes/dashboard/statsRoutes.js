const express = require('express');
const router = express.Router();
const Package = require('../../models/Package');
const Slider = require('../../models/Slider');
const Comment = require('../../models/Comment');
const Partner = require('../../models/Partner');
const CustomPackage = require('../../models/CustomPackage');
const { REGIONS } = require('../../lib/regions');

const MONTHS = 6;

// @route   GET /api/dashboard/stats
// @desc    Everything the dashboard home needs, in one request (auth via /api/dashboard middleware)
router.get('/', async (req, res) => {
	try {
		const since = new Date();
		since.setDate(1);
		since.setHours(0, 0, 0, 0);
		since.setMonth(since.getMonth() - (MONTHS - 1));

		const [packages, sliderTotal, sliderActive, comments, partners, customSections, recentComments] = await Promise.all([
			Package.find({}, { price: 1, offer: 1, active: 1, mostseller: 1, regions: 1, regionExpenses: 1 }).lean(),
			Slider.countDocuments(),
			Slider.countDocuments({ active: 1 }),
			Comment.find({}, { rate: 1, publish: 1, createdAt: 1 }).lean(),
			Partner.countDocuments(),
			CustomPackage.countDocuments(),
			Comment.find({}, { name: 1, rate: 1, publish: 1, body: 1, createdAt: 1 }).sort({ createdAt: -1 }).limit(5).lean(),
		]);

		// Packages a visitor of each governorate can see (nationwide packages count everywhere)
		const activePkgs = packages.filter((p) => p.active === 1);
		const byRegion = REGIONS.map((r) => ({
			code: r.code,
			nameAr: r.nameAr,
			count: activePkgs.filter((p) => !p.regions || p.regions.length === 0 || p.regions.includes(r.code)).length,
		}));

		const prices = packages.map((p) => (Number(p.price) || 0) - (Number(p.offer) || 0)).filter((n) => n > 0);

		// Comments per month (oldest → newest)
		const monthly = [];
		for (let i = 0; i < MONTHS; i++) {
			const d = new Date(since);
			d.setMonth(since.getMonth() + i);
			monthly.push({ key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`, count: 0 });
		}
		const rates = [0, 0, 0, 0, 0];
		let rateSum = 0;
		let rated = 0;
		for (const c of comments) {
			const r = Math.round(Number(c.rate) || 0);
			if (r >= 1 && r <= 5) { rates[r - 1]++; rateSum += r; rated++; }
			if (c.createdAt && c.createdAt >= since) {
				const d = new Date(c.createdAt);
				const m = monthly.find((x) => x.key === `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
				if (m) m.count++;
			}
		}

		res.json({
			packages: {
				total: packages.length,
				active: activePkgs.length,
				mostseller: packages.filter((p) => p.mostseller === 1).length,
				withOffer: packages.filter((p) => (Number(p.offer) || 0) > 0).length,
				withExpenses: packages.filter((p) => p.regionExpenses && Object.keys(p.regionExpenses).length > 0).length,
				nationwide: packages.filter((p) => !p.regions || p.regions.length === 0 || p.regions.length >= REGIONS.length).length,
				minPrice: prices.length ? Math.min(...prices) : 0,
				maxPrice: prices.length ? Math.max(...prices) : 0,
				avgPrice: prices.length ? Math.round(prices.reduce((a, b) => a + b, 0) / prices.length) : 0,
				byRegion,
			},
			sliders: { total: sliderTotal, active: sliderActive },
			comments: {
				total: comments.length,
				published: comments.filter((c) => c.publish === 1).length,
				pending: comments.filter((c) => c.publish !== 1).length,
				avgRate: rated ? Math.round((rateSum / rated) * 10) / 10 : 0,
				rates, // index 0 = 1 star … index 4 = 5 stars
				monthly,
				recent: recentComments,
			},
			partners: partners,
			customSections,
		});
	} catch (err) {
		res.status(500).json({ message: err.message });
	}
});

module.exports = router;
