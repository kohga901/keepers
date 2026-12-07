const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
const appRoot = path.resolve(__dirname, '..');
config.watchFolders = [appRoot];
config.resolver.nodeModulesPaths = [path.join(appRoot, 'node_modules')];

// These adapters exist only in the static site's bundle. Production screens
// render unchanged while their account and network boundaries use sample data.
const previewRuntime = path.join(__dirname, 'preview-runtime.ts');
const previewData = path.join(__dirname, 'preview-data.ts');
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === 'expo-router' || moduleName === 'expo-router/react-navigation' ||
      /(?:^|\/)contexts\/(?:TutorialContext|PriceAlertsContext|StackHeaderHeightContext|PriceDisplayContext|ThemePreferenceContext)$/.test(moduleName)) {
    return { type: 'sourceFile', filePath: previewRuntime };
  }
  if (/(?:^|\/)(?:utils\/supabase|services\/(?:dataServices|serverApi|genderPreference|pricePreference|tagPreference|priceAlertsService|styleWrapService|ai))$/.test(moduleName)) {
    return { type: 'sourceFile', filePath: previewData };
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
