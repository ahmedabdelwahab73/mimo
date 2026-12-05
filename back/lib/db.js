const mongoose = require('mongoose');
const dns = require('dns');

const MONGODB_URI = process.env.MONGO_URI;

// Local dev only: some Windows setups expose a DNS server (e.g. 127.0.0.1) to Node
// that refuses SRV queries, breaking mongodb+srv:// with "querySrv ECONNREFUSED".
if (process.env.NODE_ENV !== 'production' && !process.env.VERCEL) {
	dns.setServers(['8.8.8.8', '1.1.1.1']);
}

// NOTE: Using the standard connection string (mongodb://) instead of +srv 
// to avoid DNS/SRV resolution issues common in some network environments.

if (!MONGODB_URI) {
	throw new Error('Please define the MONGO_URI environment variable');
}

/**
 * Global is used here to maintain a cached connection across hot reloads
 * in development and serverless invocations in production.
 */
let cached = global.mongoose;

if (!cached) {
	cached = global.mongoose = { conn: null, promise: null };
}

async function connectDB() {
	if (cached.conn) {
		return cached.conn;
	}

	if (!cached.promise) {
		const opts = {
			bufferCommands: false,
			maxPoolSize: 10, // Limit connections per serverless instance
			serverSelectionTimeoutMS: 5000,
		};

		cached.promise = mongoose.connect(MONGODB_URI, opts).then((mongoose) => {
			console.log('✅ Connected to MongoDB Backend');
			return mongoose;
		});
	}

	try {
		cached.conn = await cached.promise;
	} catch (e) {
		cached.promise = null;
		throw e;
	}

	return cached.conn;
}

module.exports = connectDB;
