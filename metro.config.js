const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Add support for additional asset file extensions
config.resolver.assetExts.push(
  'db',
  'ttf',
  'otf',
  'woff',
  'woff2'
);

module.exports = config;