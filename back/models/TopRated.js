const mongoose = require('mongoose');

// "الأعلى تقييمًا" — image-only section on the home page (above the testimonials)
const topRatedSchema = new mongoose.Schema({
	image: {
		type: String,
		required: true,
	},
	sort: {
		type: Number,
		default: 1,
	},
	active: {
		type: Number,
		default: 1, // 1 = shown on the site, 0 = hidden
	}
}, {
	timestamps: true,
	collection: 'top_rated'
});

module.exports = mongoose.model('TopRated', topRatedSchema);
