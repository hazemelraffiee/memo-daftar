// Expo inlines these values at bundle time.
export const previewFlags = {
  development: __DEV__,
  showDev: process.env.EXPO_PUBLIC_SHOW_DEV,
  synthetic: process.env.EXPO_PUBLIC_SYNTHETIC_DB,
};
