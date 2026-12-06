const mongoose = require('mongoose');

const OptionSchema = new mongoose.Schema({
	pointAr: { type: String, required: true },
	pointEn: { type: String, required: true },
	price: { type: Number, required: true },
	// Optional photos of the option (Cloudinary URLs), shown above the price on the visitor page
	images: { type: [String], default: [] },
});

const CustomPackageSchema = new mongoose.Schema({
	sectionNameAr: { type: String, required: true },
	sectionNameEn: { type: String, required: true },
	options: [OptionSchema],
	// Transport per governorate (ISO code → EGP). Not shown as a list to visitors: the visitor picks
	// a governorate and the highest value among the sections they chose from is added as "transport".
	regionExpenses: { type: Map, of: { type: Number, min: 0 }, default: {} },
	active: { type: Boolean, default: true },
	sort: { type: Number, default: 0 }
}, {
	timestamps: true
});

module.exports = mongoose.model('CustomPackage', CustomPackageSchema);
