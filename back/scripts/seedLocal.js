/**
 * Seeds a LOCAL MongoDB with demo data for development/testing.
 *
 *   npm run seed            (from /back, or from the project root)
 *
 * Safety: refuses to run unless MONGO_URI points at localhost / 127.0.0.1,
 * because it wipes the collections it fills.
 *
 * Images are generated with sharp into back/public/seed/ (git-ignored) and
 * served by Express at http://localhost:<PORT>/seed/...
 */
const path = require('path');
const fs = require('fs');
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const sharp = require('sharp');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const User = require('../models/User');
const Slider = require('../models/Slider');
const Package = require('../models/Package');
const Comment = require('../models/Comment');
const Partner = require('../models/Partner');
const Logo = require('../models/Logo');
const CustomPackage = require('../models/CustomPackage');
const CustomPackageImage = require('../models/CustomPackageImage');

const MONGO_URI = process.env.MONGO_URI || '';
const PORT = process.env.PORT || 5000;
const BASE = `http://localhost:${PORT}/seed`;
const SEED_DIR = path.join(__dirname, '..', 'public', 'seed');
const FRONT_PUBLIC = path.join(__dirname, '..', '..', 'front', 'public');

function assertLocal(uri) {
	const m = uri.match(/^mongodb:\/\/(?:[^@/]*@)?([^/:?,]+)/);
	const host = m && m[1];
	if (!host || !['localhost', '127.0.0.1', '::1'].includes(host)) {
		console.error('⛔ Refusing to seed: MONGO_URI is not a local database.');
		console.error('   Point MONGO_URI in back/.env to mongodb://127.0.0.1:27017/<db> first.');
		process.exit(1);
	}
}

const PALETTE = [
	['#1f2937', '#a16207'], ['#3f1d38', '#be185d'], ['#0f3d3e', '#14b8a6'],
	['#1e3a8a', '#60a5fa'], ['#3b2f2f', '#d6a77a'], ['#111827', '#9ca3af'],
	['#4c1d95', '#c084fc'], ['#14532d', '#86efac'],
];

async function makeImage(name, label, w, h, i) {
	const [a, b] = PALETTE[i % PALETTE.length];
	const fontSize = Math.round(Math.min(w, h) / 9);
	const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/>
  </linearGradient></defs>
  <rect width="100%" height="100%" fill="url(#g)"/>
  <circle cx="${w * 0.78}" cy="${h * 0.3}" r="${Math.min(w, h) * 0.18}" fill="#ffffff" fill-opacity="0.08"/>
  <text x="50%" y="52%" text-anchor="middle" dominant-baseline="middle"
        font-family="Arial, sans-serif" font-size="${fontSize}" font-weight="700"
        fill="#ffffff" fill-opacity="0.9">${label}</text>
</svg>`;
	const file = `${name}.jpg`;
	await sharp(Buffer.from(svg)).jpeg({ quality: 82 }).toFile(path.join(SEED_DIR, file));
	return `${BASE}/${file}`;
}

async function buildImages() {
	fs.mkdirSync(SEED_DIR, { recursive: true });
	let i = 0;
	const img = (name, label, w, h) => makeImage(name, label, w, h, i++);

	const sliders = [];
	for (let n = 1; n <= 3; n++) sliders.push(await img(`slider-${n}`, `Slide ${n}`, 1920, 1080));

	const packages = [];
	for (let n = 1; n <= 6; n++) {
		const gallery = [];
		for (let g = 1; g <= 3; g++) gallery.push(await img(`package-${n}-${g}`, `Package ${n} · ${g}`, 1200, 1500));
		packages.push(gallery);
	}

	const avatars = [];
	for (let n = 1; n <= 6; n++) avatars.push(await img(`avatar-${n}`, `C${n}`, 300, 300));

	const partners = [];
	for (let n = 1; n <= 5; n++) partners.push(await img(`partner-${n}`, `Partner ${n}`, 400, 200));

	const custom = [];
	for (let n = 1; n <= 4; n++) custom.push(await img(`custom-${n}`, `Custom ${n}`, 1200, 1500));

	// Logos: reuse the real logo files from the frontend if present.
	const logo = {};
	for (const [key, src] of [['light', 'logowhite.png'], ['dark', 'logoblack.png']]) {
		const from = path.join(FRONT_PUBLIC, src);
		if (fs.existsSync(from)) {
			fs.copyFileSync(from, path.join(SEED_DIR, src));
			logo[key] = `${BASE}/${src}`;
		} else {
			logo[key] = await img(`logo-${key}`, 'Mimo', 600, 200);
		}
	}

	return { sliders, packages, avatars, partners, custom, logo };
}

const PACKAGES = [
	{ ar: 'باقة البداية', en: 'Starter Session', subAr: 'جلسة تصوير سريعة', subEn: 'A quick photo session', price: 1500, offer: 0, most: 0 },
	{ ar: 'باقة العائلة', en: 'Family Package', subAr: 'لحظات عائلية مميزة', subEn: 'Special family moments', price: 2500, offer: 2200, most: 1 },
	{ ar: 'باقة الخطوبة', en: 'Engagement Package', subAr: 'يوم خطوبتك بأحلى صورة', subEn: 'Your engagement, beautifully captured', price: 4000, offer: 0, most: 0 },
	{ ar: 'باقة الزفاف', en: 'Wedding Package', subAr: 'تغطية كاملة ليوم الفرح', subEn: 'Full wedding-day coverage', price: 9000, offer: 8000, most: 1 },
	{ ar: 'باقة المواليد', en: 'Newborn Package', subAr: 'أول صور للمولود', subEn: "Baby's first photos", price: 2000, offer: 0, most: 0 },
	{ ar: 'باقة البريميوم', en: 'Premium Package', subAr: 'كل الخدمات في باقة واحدة', subEn: 'Every service in one package', price: 15000, offer: 13500, most: 0 },
];

// Governorates per package (same order as PACKAGES). Empty = nationwide.
const PACKAGE_REGIONS = [
	[],               // Starter     → everywhere
	[],               // Family      → everywhere
	['C', 'GZ'],      // Engagement  → Cairo + Giza
	['ALX'],          // Wedding     → Alexandria
	['DK', 'GH'],     // Newborn     → Dakahlia + Gharbia
	['C'],            // Premium     → Cairo
];

const POINTS_AR =['تصوير لمدة ساعتين', '50 صورة معدلة', 'ألبوم مطبوع', 'فيديو قصير', 'تسليم خلال أسبوع'];
const POINTS_EN = ['Two-hour shoot', '50 edited photos', 'Printed album', 'Short video', 'Delivery within a week'];

const COMMENTS = [
	{ name: 'Sara Ahmed', body: 'Amazing experience, the photos were beyond expectations!', rate: 5 },
	{ name: 'محمد علي', body: 'تعامل راقي جدا وصور تحفة، شكرا ليكم.', rate: 5 },
	{ name: 'Nour Hassan', body: 'Very professional team and fast delivery.', rate: 4 },
	{ name: 'منى خالد', body: 'جلسة المواليد كانت هادية ومريحة جدا.', rate: 5 },
	{ name: 'Omar Youssef', body: 'Great value for the price.', rate: 4 },
	{ name: 'ياسمين محمود', body: 'أحلى صور في فرحي، أنصح بيهم.', rate: 5 },
];

const CUSTOM_SECTIONS = [
	{
		ar: 'مدة التصوير', en: 'Session Length', options: [
			{ pointAr: 'ساعة واحدة', pointEn: 'One hour', price: 500 },
			{ pointAr: 'ساعتين', pointEn: 'Two hours', price: 900 },
			{ pointAr: 'يوم كامل', pointEn: 'Full day', price: 3000 },
		],
	},
	{
		ar: 'عدد الصور', en: 'Number of Photos', options: [
			{ pointAr: '30 صورة', pointEn: '30 photos', price: 400 },
			{ pointAr: '60 صورة', pointEn: '60 photos', price: 700 },
			{ pointAr: '100 صورة', pointEn: '100 photos', price: 1100 },
		],
	},
	{
		ar: 'إضافات', en: 'Extras', options: [
			{ pointAr: 'ألبوم مطبوع', pointEn: 'Printed album', price: 800 },
			{ pointAr: 'فيديو قصير', pointEn: 'Short video', price: 1200 },
			{ pointAr: 'تصوير درون', pointEn: 'Drone shots', price: 1500 },
		],
	},
];

async function seed() {
	assertLocal(MONGO_URI);

	console.log('⏳ Connecting to local MongoDB...');
	await mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS: 5000 });
	console.log(`✅ Connected to "${mongoose.connection.name}"`);

	console.log('🖼️  Generating images in back/public/seed ...');
	const img = await buildImages();

	console.log('🧹 Clearing collections...');
	await Promise.all([
		User.deleteMany({}), Slider.deleteMany({}), Package.deleteMany({}),
		Comment.deleteMany({}), Partner.deleteMany({}), Logo.deleteMany({}),
		CustomPackage.deleteMany({}), CustomPackageImage.deleteMany({}),
	]);

	// Admin (saved via the model so the password gets hashed)
	await new User({ username: 'admin', password: 'admin123', role: 'admin' }).save();

	await Slider.insertMany(img.sliders.map((image, i) => ({
		'title-ar': `صورة السلايدر ${i + 1}`,
		'title-en': `Slider image ${i + 1}`,
		image, link: '', sort: i + 1, active: 1,
	})));

	await Package.insertMany(PACKAGES.map((p, i) => ({
		'name-ar': p.ar, 'name-en': p.en,
		'subname-ar': p.subAr, 'subname-en': p.subEn,
		number: String(i + 1), sort: i + 1,
		price: p.price, offer: p.offer, active: 1, mostseller: p.most,
		rate: 4 + (i % 2),
		default_image: img.packages[i][0],
		images: img.packages[i],
		'point-ar': POINTS_AR.slice(0, 3 + (i % 3)),
		'point-en': POINTS_EN.slice(0, 3 + (i % 3)),
		regions: PACKAGE_REGIONS[i] || [],
	})));

	await Comment.insertMany([
		...COMMENTS.map((c, i) => ({ ...c, publish: 1, image: img.avatars[i] })),
		{ name: 'Pending Review', body: 'This comment is unpublished (for dashboard testing).', rate: 3, publish: 0, image: '' },
	]);

	await Partner.insertMany(img.partners.map((image, i) => ({ title: `Partner ${i + 1}`, image })));

	await Logo.create({ imageLight: img.logo.light, imageDark: img.logo.dark, active: 1 });

	await CustomPackage.insertMany(CUSTOM_SECTIONS.map((s, i) => ({
		sectionNameAr: s.ar, sectionNameEn: s.en, options: s.options, active: true, sort: i + 1,
	})));

	await CustomPackageImage.create({ images: img.custom, active: true });

	console.log('\n🎉 Local database seeded:');
	console.log('   3 sliders · 6 packages · 7 comments (6 published) · 5 partners');
	console.log('   1 logo · 3 custom-package sections · 1 custom image group');
	console.log('   Dashboard login → username: admin | password: admin123');
}

seed()
	.catch((err) => {
		console.error('❌ Seed failed:', err.message);
		process.exitCode = 1;
	})
	.finally(() => mongoose.disconnect());
