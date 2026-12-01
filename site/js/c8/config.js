// Avalon's settings for the shared concatn8 modules (site/js/c8/, copied from
// ccn8-caleb/concatn8-modules). This file is Avalon's own: copying a new release of the
// modules never touches it. Every field is required.

export default {
  // localStorage keys: avalon_lang, avalon_theme (unchanged from before the modules).
  storagePrefix: 'avalon',
  defaultLang: 'en',
  // <meta name="theme-color"> for each theme.
  themeColor: { light: '#ffffff', dark: '#0f172a' },
  serviceWorker: new URL('../../sw.js', import.meta.url),
};
