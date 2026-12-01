// Avalon's service worker: the shared concatn8 one (js/c8/sw/core.js), network-first
// with an offline cache.
//
// CI replaces VERSION and PRECACHE at deploy time (`bh static stamp`). Locally they stay
// as below and pages are cached as they are visited.
//
// The language model (js/vendor/wink.js, ~3.6 MB) is precached and refreshed with
// everything else; it only changes when tools/wink/bundle.sh is rerun.

const VERSION = 'dev';
const PRECACHE = [];
importScripts('js/c8/sw/core.js');
c8ServiceWorker({ name: 'avalon', version: VERSION, precache: PRECACHE });
