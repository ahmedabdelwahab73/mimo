const CustomPackage = require('../models/CustomPackage');
const { normalizeRegion, parseRegionExpenses } = require('../lib/regions');
const { optimizeImages } = require('../lib/imageUrl');
const { destroyCloudinaryImage } = require('../middleware/cloudinaryUpload');

const MAX_IMAGES_PER_OPTION = 20;

/** Public shape: no per-governorate list, only this visitor's transport for the section. */
const toPublic = (section, regionCode) => {
	const obj = section.toObject();
	const fee = regionCode && section.regionExpenses ? Number(section.regionExpenses.get(regionCode)) || 0 : 0;
	delete obj.regionExpenses;
	obj.transport = fee;
	obj.options = (obj.options || []).map((o) => ({ ...o, images: optimizeImages(o.images || []) }));
	return obj;
};

/** Validates options[].images: an array of URL strings (at most MAX_IMAGES_PER_OPTION). Throws on bad input. */
const cleanOptions = (options) => {
	if (options === undefined) return undefined;
	if (!Array.isArray(options)) throw new Error('الخيارات غير صحيحة');
	return options.map((o) => {
		const images = o.images === undefined ? [] : o.images;
		if (!Array.isArray(images) || images.length > MAX_IMAGES_PER_OPTION
			|| images.some((u) => typeof u !== 'string' || !/^(https:\/\/res\.cloudinary\.com\/|https?:\/\/localhost(:\d+)?\/|\/uploads\/)/.test(u))) {
			throw new Error('صور الخيارات غير صحيحة');
		}
		return { ...o, images };
	});
};

const allImages = (section) => (section?.options || []).flatMap((o) => o.images || []);

// Public: active and inactive sections (the page filters), with ?region= → "transport" per section
exports.getSections = async (req, res) => {
	try {
		const region = normalizeRegion(String(req.query.region || ''));
		const sections = await CustomPackage.find().sort({ sort: 1, createdAt: -1 });
		res.json(sections.map((s) => toPublic(s, region)));
	} catch (err) {
		res.status(500).json({ message: err.message });
	}
};

// Dashboard: everything, including the per-governorate expenses and original image URLs
exports.getSectionsAdmin = async (req, res) => {
	try {
		res.json(await CustomPackage.find().sort({ sort: 1, createdAt: -1 }));
	} catch (err) {
		res.status(500).json({ message: err.message });
	}
};

// Dashboard: upload one option image → { url } (the section is saved later with the URLs)
exports.uploadOptionImage = async (req, res) => {
	if (!req.file) return res.status(400).json({ message: 'يرجى اختيار صورة' });
	res.status(201).json({ url: req.file.path });
};

// Create a new section
exports.createSection = async (req, res) => {
	try {
		const { sectionNameAr, sectionNameEn, options, active, sort } = req.body;
		let regionExpenses, cleaned;
		try {
			regionExpenses = parseRegionExpenses(req.body.regionExpenses);
			cleaned = cleanOptions(options || []);
		} catch (e) {
			return res.status(400).json({ message: e.message.includes('صور') || e.message.includes('الخيارات') ? e.message : 'مصروفات المحافظات يجب أن تكون أرقامًا موجبة' });
		}
		const newSection = new CustomPackage({
			sectionNameAr,
			sectionNameEn,
			options: cleaned,
			regionExpenses,
			active: active !== undefined ? active : true,
			sort: sort || 0
		});

		const savedSection = await newSection.save();
		res.status(201).json(savedSection);
	} catch (err) {
		res.status(400).json({ message: err.message });
	}
};

// Update a section (full edit from the modal, or { active } from the status toggle)
exports.updateSection = async (req, res) => {
	try {
		const section = await CustomPackage.findById(req.params.id);
		if (!section) {
			return res.status(404).json({ message: 'Section not found' });
		}
		const { sectionNameAr, sectionNameEn, options, active, sort } = req.body;
		const before = allImages(section);
		try {
			if (req.body.regionExpenses !== undefined) section.regionExpenses = parseRegionExpenses(req.body.regionExpenses);
			if (options !== undefined) section.options = cleanOptions(options);
		} catch (e) {
			return res.status(400).json({ message: e.message.includes('صور') || e.message.includes('الخيارات') ? e.message : 'مصروفات المحافظات يجب أن تكون أرقامًا موجبة' });
		}
		if (sectionNameAr !== undefined) section.sectionNameAr = sectionNameAr;
		if (sectionNameEn !== undefined) section.sectionNameEn = sectionNameEn;
		if (active !== undefined) section.active = active;
		if (sort !== undefined) section.sort = sort;

		const updatedSection = await section.save();
		// Images removed in the modal are deleted from Cloudinary after a successful save
		const after = new Set(allImages(updatedSection));
		await Promise.all(before.filter((u) => !after.has(u)).map(destroyCloudinaryImage));
		res.json(updatedSection);
	} catch (err) {
		res.status(400).json({ message: err.message });
	}
};

// Delete a section (and its option images)
exports.deleteSection = async (req, res) => {
	try {
		const deletedSection = await CustomPackage.findByIdAndDelete(req.params.id);

		if (!deletedSection) {
			return res.status(404).json({ message: 'Section not found' });
		}
		await Promise.all(allImages(deletedSection).map(destroyCloudinaryImage));

		res.json({ message: 'Section deleted successfully' });
	} catch (err) {
		res.status(500).json({ message: err.message });
	}
};

