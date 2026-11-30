import 'dotenv/config';
// isolate tests in their own database
process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = process.env.MONGODB_URI!.replace(/mongodb\.net\/[^?]*/, 'mongodb.net/soul_outfits_test');
