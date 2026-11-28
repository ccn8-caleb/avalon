// App-wide constants.

export const APP_NAME = { ja: 'アヴァロン', en: 'Avalon' };

export const STORAGE_KEYS = {
  LANG: 'avalon_lang',
  THEME: 'avalon_theme',
  LIBRARY: 'avalon_library',
  VIEW: 'avalon_view', // Breakdown display toggles
  DRAFT: 'avalon_draft', // last text in the Breakdown box
};

export const SCHEMA_VERSION = 1;

// Sister apps shown in the header's family links.
export const FAMILY = [
  { id: 'reibun', ja: '例文', en: 'Reibun', url: 'https://reibun.concatn8.com/' },
  { id: 'kanji-nexus', ja: '漢字ネクサス', en: 'Kanji Nexus', url: 'https://kanjinexus.concatn8.com/' },
];
