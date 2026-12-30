const { getDefaultConfig } = require('expo/metro-config');

// Bridge env keys from .env / .env.local so Expo Web & Native inline them cleanly.
if (process.env.GOOGLE_BOOKS_API_KEY && !process.env.EXPO_PUBLIC_GOOGLE_BOOKS_API_KEY) {
  process.env.EXPO_PUBLIC_GOOGLE_BOOKS_API_KEY = process.env.GOOGLE_BOOKS_API_KEY;
}
if (process.env.GEMINI_API_KEY && !process.env.EXPO_PUBLIC_GEMINI_API_KEY) {
  process.env.EXPO_PUBLIC_GEMINI_API_KEY = process.env.GEMINI_API_KEY;
}

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

module.exports = config;
