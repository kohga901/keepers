const path = require('node:path');
const { createRequire } = require('node:module');
const appRoot = path.resolve(__dirname, '../../../Keepers');
const appRequire = createRequire(path.join(appRoot, 'package.json'));
const { getDefaultConfig } = appRequire('expo/metro-config');
const config = getDefaultConfig(__dirname);
config.watchFolders = [appRoot];
config.resolver.nodeModulesPaths = [path.join(appRoot, 'node_modules')];
config.resolver.resolveRequest = (context, name, platform) => {
  if (name === 'expo-router' || name === 'expo-router/react-navigation' ||
      /(?:^|\/)contexts\/(?:TutorialContext|PriceAlertsContext|StackHeaderHeightContext|PriceDisplayContext|ThemePreferenceContext)$/.test(name)) {
    return { type: 'sourceFile', filePath: path.join(__dirname, 'runtime.ts') };
  }
  if (/(?:^|\/)(?:utils\/supabase|services\/(?:dataServices|serverApi|genderPreference|pricePreference|tagPreference|priceAlertsService|emailNotificationsService|styleWrapService|ai))$/.test(name)) {
    return { type: 'sourceFile', filePath: path.join(__dirname, 'data.ts') };
  }
  return context.resolveRequest(context, name, platform);
};
module.exports = config;
