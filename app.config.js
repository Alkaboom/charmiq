require('dotenv').config();

const appJson = require('./app.json');

module.exports = {
  expo: {
    ...appJson.expo,
    extra: {
      ...(appJson.expo.extra || {}),
      supabaseUrl:
        process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() ||
        String(appJson.expo.extra?.supabaseUrl ?? '').trim() ||
        '',
      supabaseAnonKey:
        process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
        String(appJson.expo.extra?.supabaseAnonKey ?? '').trim() ||
        '',
      standardApiUrl: process.env.STANDARD_API_URL ?? '',
      standardApiKey: process.env.STANDARD_API_KEY ?? '',
      standardApiModel: process.env.STANDARD_API_MODEL ?? '',
      adultApiUrl: process.env.ADULT_API_URL ?? '',
      adultApiKey: process.env.ADULT_API_KEY ?? '',
      adultApiModel: process.env.ADULT_API_MODEL ?? '',
    },
    plugins: [
      ...(appJson.expo.plugins || []),
      [
        'expo-image-picker',
        {
          photosPermission:
            'CharmIQ needs access to your photos to upload conversation screenshots.',
          cameraPermission:
            'CharmIQ needs access to your camera to capture conversation screenshots.',
        },
      ],
    ],
  },
};
