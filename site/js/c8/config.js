// Avalon's settings for the shared concatn8 modules (site/js/c8/, copied from
// ccn8-caleb/concatn8-modules). This file is Avalon's own: copying a new release of the
// modules never touches it. The fields a module reads are required.

import { APP_VERSION, BUILD, BUILD_DATE, CHANGELOG_URL } from '../core/version.js';

export default {
  // localStorage keys: avalon_lang, avalon_theme, avalon_seen_version (unchanged from
  // before the modules).
  storagePrefix: 'avalon',
  defaultLang: 'en',
  // <meta name="theme-color"> for each theme.
  themeColor: { light: '#ffffff', dark: '#0f172a' },
  serviceWorker: new URL('../../sw.js', import.meta.url),
  // breakdown/: sentences are English; saved sentences keep { text, tr } in the backup
  // ("app": "avalon") and in avalon_library.
  breakdown: { app: 'avalon', name: 'Avalon', lang: 'en', fields: { text: 'text', tr: 'tr' } },
  // shell/hub.js: the header, tab bar, Data panel frame and version footer.
  shell: {
    name: 'Avalon',
    pickerId: 'avalon',
    // The nav, in order. To add a tool, add it here and create <file> with the same header slots.
    pages: [
      { id: 'breakdown', ja: '文の分析', en: 'Breakdown', tipJa: '英文を語・句・役割・文法に分解', tipEn: 'Break a sentence into words, phrases, roles and grammar', file: 'index.html', icon: 'breakdown' },
      { id: 'grammar', ja: '文法', en: 'Grammar', tipJa: '英文法パターン一覧と例文（CEFR A1〜C2）', tipEn: 'Grammar patterns with examples (CEFR A1–C2)', file: 'grammar.html', icon: 'dictionary' },
      { id: 'library', ja: '例文帳', en: 'Library', tipJa: '保存した例文', tipEn: 'Your saved sentences', file: 'library.html', icon: 'library' },
    ],
    version: { app: APP_VERSION, build: BUILD, date: BUILD_DATE, changelog: CHANGELOG_URL },
    credits: [
      { ja: '言語解析', en: 'Language analysis', html: '<a href="https://winkjs.org/wink-nlp/" target="_blank" rel="noopener noreferrer">wink-nlp</a> (MIT)' },
      { ja: '派生元', en: 'Forked from', html: '<a href="https://reibun.concatn8.com/" target="_blank" rel="noopener noreferrer">例文 Reibun</a>' },
    ],
  },
};
