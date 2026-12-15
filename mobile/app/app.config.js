const { URL } = require('node:url');

function required(name) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is required for mobile builds`);
  return value;
}

function requireHttpsOrigin(name) {
  const value = required(name);
  let url;
  try { url = new URL(value); } catch { throw new Error(`${name} must be an absolute URL`); }
  if (url.protocol !== 'https:' || url.username || url.password
    || url.pathname !== '/' || url.search || url.hash) {
    throw new Error(`${name} must be a credential-free HTTPS origin`);
  }
}

module.exports = ({ config }) => {
  requireHttpsOrigin('EXPO_PUBLIC_API_URL');
  requireHttpsOrigin('EXPO_PUBLIC_SITE_URL');
  const variant = process.env.APP_VARIANT;
  if (variant && variant !== 'preview' && variant !== 'production') throw new Error('Invalid APP_VARIANT');
  if (process.env.EAS_BUILD_PROFILE === 'production' && variant !== 'production') {
    throw new Error('Production profile requires APP_VARIANT=production');
  }
  if (process.env.EAS_BUILD_PROFILE === 'preview' && variant === 'production') {
    throw new Error('Preview profile cannot use production app identity');
  }
  if (variant !== 'production') return config;

  const name = required('APP_DISPLAY_NAME');
  const androidPackage = required('APP_ANDROID_PACKAGE');
  const iosBundleId = required('APP_IOS_BUNDLE_ID');
  const scheme = required('APP_SCHEME');
  const version = required('APP_VERSION');
  const androidVersionCodeText = required('APP_ANDROID_VERSION_CODE');
  const androidVersionCode = Number(androidVersionCodeText);
  const iosBuildNumber = required('APP_IOS_BUILD_NUMBER');

  if (!/^[A-Za-z][A-Za-z0-9]*(?:\.[A-Za-z][A-Za-z0-9]*){2,}$/.test(androidPackage)
    || !/^[A-Za-z][A-Za-z0-9]*(?:\.[A-Za-z][A-Za-z0-9]*){2,}$/.test(iosBundleId)
    || androidPackage.endsWith('.preview') || iosBundleId.endsWith('.preview')) {
    throw new Error('Production package IDs must be permanent reverse-domain identifiers');
  }
  if (!/^[a-z][a-z0-9+.-]*$/.test(scheme) || scheme.includes('preview')
    || ['http', 'https', 'file', 'javascript', 'data', 'about'].includes(scheme)) {
    throw new Error('APP_SCHEME must be a permanent URL scheme');
  }
  if (!/^\d+\.\d+\.\d+$/.test(version) || !/^[1-9]\d*$/.test(androidVersionCodeText)
    || !Number.isSafeInteger(androidVersionCode) || androidVersionCode > 2100000000
    || !/^[1-9]\d*$/.test(iosBuildNumber)) {
    throw new Error('Production version values are invalid');
  }

  // Contact access and credit packages are digital entitlements. The current
  // native checkout opens Shopier/bank transfer, so a store build must stop
  // until verified StoreKit/Play Billing purchase flows replace that path.
  throw new Error('Store release blocked: implement and verify native in-app purchases for contact access and credit packages');

  return {
    ...config, name, slug: 'paketjet-mobile', version, scheme,
    ios: { ...config.ios, bundleIdentifier: iosBundleId, buildNumber: iosBuildNumber },
    android: { ...config.android, package: androidPackage, versionCode: androidVersionCode },
  };
};
