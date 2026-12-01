// Library: saved sentences with an optional translation and note. The page is shared
// with Reibun (c8/breakdown/library-page.js).

import '../engine/c8.js';
import { initPage } from '../core/hub.js';
import { mountLibrary } from '../c8/breakdown/library-page.js';

const { store } = await initPage('library');
mountLibrary(store);
