const { getDefaultConfig } = require('expo/metro-config');

declare const __dirname: string;

const config = getDefaultConfig(__dirname);

if (!config.resolver.assetExts.includes('wasm')) {
  config.resolver.assetExts.push('wasm');
}

module.exports = config;