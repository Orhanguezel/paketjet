const test = require('node:test');
const assert = require('node:assert/strict');
const config = require('../app.config.js');

test('production build requires permanent PaketJet identity', () => {
  const previous = { ...process.env };
  try {
    process.env.EXPO_PUBLIC_API_URL = 'https://paketjet.com';
    process.env.EXPO_PUBLIC_SITE_URL = 'https://paketjet.com';
    process.env.APP_VARIANT = 'production';
    assert.throws(() => config({ config: {} }), /APP_DISPLAY_NAME/);
  } finally { process.env = previous; }
});

test('store build is blocked while digital entitlements use external checkout', () => {
  const previous = { ...process.env };
  try {
    Object.assign(process.env, {
      EXPO_PUBLIC_API_URL: 'https://paketjet.com', EXPO_PUBLIC_SITE_URL: 'https://paketjet.com',
      APP_VARIANT: 'production', APP_DISPLAY_NAME: 'PaketJet',
      APP_ANDROID_PACKAGE: 'com.paketjet.app', APP_IOS_BUNDLE_ID: 'com.paketjet.app',
      APP_SCHEME: 'paketjet', APP_VERSION: '1.0.0',
      APP_ANDROID_VERSION_CODE: '1', APP_IOS_BUILD_NUMBER: '1',
    });
    assert.throws(() => config({ config: {} }), /Store release blocked/);
  } finally { process.env = previous; }
});
