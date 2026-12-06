const cloudinary = require('cloudinary').v2;
const multer = require('multer');
const { Readable } = require('stream');
const sharp = require('sharp');

// Configure Cloudinary
cloudinary.config({
	cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
	api_key: process.env.CLOUDINARY_API_KEY,
	api_secret: process.env.CLOUDINARY_API_SECRET,
});

// Every uploaded image is stored at most MAX_IMAGE_BYTES (750 KB).
// Smaller files are kept as they are; bigger ones are resized (longest side ≤ 2000px)
// and re-encoded as WebP with lower quality, then smaller dimensions, until they fit.
const MAX_IMAGE_BYTES = 750 * 1024;
const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp'];
const SIZE_STEPS = [2000, 1600, 1280, 1024];
const QUALITY_STEPS = [85, 75, 65, 55, 45];

/** Returns a buffer of at most MAX_IMAGE_BYTES (or the smallest attempt). */
const compressImage = async (buffer) => {
	if (buffer.length <= MAX_IMAGE_BYTES) return buffer;
	let smallest = buffer;
	for (const size of SIZE_STEPS) {
		for (const quality of QUALITY_STEPS) {
			const out = await sharp(buffer)
				.rotate() // keep phone photos upright (EXIF orientation)
				.resize(size, size, { fit: 'inside', withoutEnlargement: true })
				.webp({ quality })
				.toBuffer();
			if (out.length < smallest.length) smallest = out;
			if (out.length <= MAX_IMAGE_BYTES) return out;
		}
	}
	return smallest;
};

const uploadRawToCloudinary = (buffer, folderName) => new Promise((resolve, reject) => {
	const uploadStream = cloudinary.uploader.upload_stream(
		{ folder: `mimo/${folderName}`, resource_type: 'image' },
		(error, result) => (error ? reject(error) : resolve(result))
	);
	Readable.from(buffer).pipe(uploadStream);
});

/** multer storage engine: read the file, compress it to ≤ 750 KB, upload it to Cloudinary. */
class CompressedCloudinaryStorage {
	constructor(folderName) {
		this.folderName = folderName;
	}

	_handleFile(req, file, cb) {
		const chunks = [];
		file.stream.on('data', (c) => chunks.push(c));
		file.stream.on('error', cb);
		file.stream.on('end', async () => {
			try {
				const compressed = await compressImage(Buffer.concat(chunks));
				const result = await uploadRawToCloudinary(compressed, this.folderName);
				cb(null, { path: result.secure_url, filename: result.public_id, size: result.bytes });
			} catch (err) {
				cb(err);
			}
		});
	}

	_removeFile(req, file, cb) {
		destroyCloudinaryImage(file.path).then(() => cb(null), cb);
	}
}

/**
 * Creates an upload middleware instance using Cloudinary
 * @param {string} folderName - The folder name in Cloudinary where images will be saved
 * @returns {multer.Instance} - The configured multer instance
 */
const createUploadMiddleware = (folderName) => {
	return multer({
		storage: new CompressedCloudinaryStorage(folderName), // saved under 'mimo/<folderName>'
		limits: { fileSize: 50 * 1024 * 1024 }, // 50MB limit (before compression)
		fileFilter: (req, file, cb) => {
			if (ALLOWED_MIME.includes(file.mimetype)) cb(null, true);
			else cb(new Error('صيغة الصورة غير مدعومة (JPG / PNG / WEBP فقط)'));
		},
	});
};

const multerMemoryUpload = multer({
	storage: multer.memoryStorage(),
	limits: { fileSize: 50 * 1024 * 1024 }
});

const uploadBufferToCloudinary = async (buffer, folderName) => {
	const result = await uploadRawToCloudinary(await compressImage(buffer), folderName);
	return result.secure_url;
};

/**
 * Extracts the public_id from a Cloudinary URL and deletes the image.
 * @param {string} imageUrl The full Cloudinary URL
 */
const destroyCloudinaryImage = async (imageUrl) => {
	try {
		if (!imageUrl || !imageUrl.includes('res.cloudinary.com')) return;

		const parts = imageUrl.split('/');
		const uploadIndex = parts.indexOf('upload');
		if (uploadIndex !== -1) {
			let publicIdWithExtension = parts.slice(uploadIndex + 1).join('/');
			if (/^v\d+$/.test(parts[uploadIndex + 1])) {
				publicIdWithExtension = parts.slice(uploadIndex + 2).join('/');
			}
			const publicId = publicIdWithExtension.replace(/\.[^/.]+$/, ""); // remove extension
			await cloudinary.uploader.destroy(publicId);
		}
	} catch (error) {
		console.error('Error destroying Cloudinary image:', error);
	}
};

module.exports = {
	cloudinary,
	compressImage,
	MAX_IMAGE_BYTES,
	createUploadMiddleware,
	destroyCloudinaryImage,
	multerMemoryUpload,
	uploadBufferToCloudinary
};
