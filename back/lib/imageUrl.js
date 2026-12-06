// Delivery-size Cloudinary URLs for the public site.
//
// Uploads are stored at full camera size (often 1–2 MB). The site never shows an image
// wider than ~2000px, so public endpoints hand out a Cloudinary URL that is resized
// (never upscaled, longest side ≤ 2000px), auto-compressed and converted to WebP on Cloudinary's CDN. The stored original is untouched;
// the dashboard endpoints keep returning the original URL.
const TRANSFORM = 'c_limit,w_2000,h_2000,q_auto:eco,f_webp';
const UPLOAD_SEGMENT = /^(https?:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(.*)$/;

/** Returns the resized-delivery URL for a Cloudinary image; any other value is returned as is. */
function optimizeImage(url) {
	if (typeof url !== 'string') return url;
	const m = url.match(UPLOAD_SEGMENT);
	if (!m) return url;
	const rest = m[2];
	// Already transformed (first path segment is a transformation, e.g. "c_fill,w_300/…")
	if (/^[a-z]{1,3}_[^/]*\//.test(rest)) return url;
	return `${m[1]}${TRANSFORM}/${rest}`;
}

function optimizeImages(list) {
	return Array.isArray(list) ? list.map(optimizeImage) : list;
}

module.exports = { optimizeImage, optimizeImages };
