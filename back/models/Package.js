const mongoose = require('mongoose');

const PackageSchema = new mongoose.Schema({
	'name-ar': { type: String, required: true },
	'name-en': { type: String, required: true },
	'subname-ar': { type: String },
	'subname-en': { type: String },
	number: { type: String },
	sort: { type: Number, default: 0 },
	price: { type: Number, required: true },
	offer: { type: Number, default: 0 },
	// Optional extra fees per governorate code ({ GH: 150, C: 200 }); missing/0 = no fees there.
	// Never shown on their own to visitors: the public API adds the visitor's governorate fee to `price`.
	regionExpenses: { type: Map, of: { type: Number, min: 0 }, default: {} },
	active: { type: Number, default: 1 },
	mostseller: { type: Number, default: 0 },
	rate: { type: Number, default: 0 },
	default_image: { type: String },
	images: [{ type: String }],
	'point-ar': [{ type: String }],
	'point-en': [{ type: String }],
	point: [{ type: String }],
	// Governorate codes (ISO 3166-2:EG, see lib/regions.js). Empty = available everywhere.
	regions: { type: [String], default: [], index: true },
}, {
	timestamps: true
});

module.exports = mongoose.model('Package', PackageSchema);
