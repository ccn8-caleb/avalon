// Grammar: the pattern catalog, grouped and filterable, each with an example that opens
// in Breakdown. The page is shared with Reibun (c8/breakdown/grammar-page.js).

import '../engine/c8.js';
import { initPage } from '../core/hub.js';
import { mountGrammar } from '../c8/breakdown/grammar-page.js';
import { analyze, onTokenizerState } from '../engine/tokenizer.js';

await initPage('grammar');
mountGrammar({ analyze, onTokenizerState });
