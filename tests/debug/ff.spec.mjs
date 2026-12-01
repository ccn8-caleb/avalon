// TEMPORARY: diagnose Breakdown offline in Firefox. Removed before merge.
import { test, expect } from '@playwright/test';

const log = (...a) => console.log(`[dbg ${test.info().project.name} ${test.info().title}]`, ...a);

async function cacheState(page) {
  return page.evaluate(async () => {
    const names = await caches.keys();
    const out = { names };
    for (const n of names) {
      const c = await caches.open(n);
      const keys = await c.keys();
      const wink = keys.filter((r) => r.url.includes('wink.js'));
      out[n] = { count: keys.length, wink: [] };
      for (const r of wink) {
        const res = await c.match(r);
        out[n].wink.push({ url: r.url, len: res ? (await res.arrayBuffer()).byteLength : null, vary: res?.headers.get('vary') });
      }
    }
    return out;
  });
}

function watch(page) {
  const msgs = [];
  page.on('console', (m) => msgs.push(`${m.type()}: ${m.text()}`));
  page.on('pageerror', (e) => msgs.push(`uncaught: ${e}`));
  page.on('worker', (w) => w.on('console', (m) => msgs.push(`worker ${m.type()}: ${m.text()}`)));
  return msgs;
}

async function setup(page, waitTokenizer) {
  await page.goto('index.html');
  await page.waitForSelector('#nexus-hub-controls button');
  await page.evaluate(async () => { await navigator.serviceWorker.ready; return 'ok'; });
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  page.on('console', (m) => m.text().startsWith('[sw-dbg]') && log('online', m.text()));
  await page.evaluate(() => navigator.serviceWorker.addEventListener('message', (e) => console.log('[sw-dbg]', JSON.stringify(e.data))));
  if (waitTokenizer) await page.waitForSelector('#bd-status[data-state="ready"]', { timeout: 60_000 });
}

async function offlineRun(page, context) {
  await context.setOffline(true);
  const msgs = watch(page);
  await page.goto('index.html');
  await page.evaluate(() => navigator.serviceWorker.addEventListener('message', (e) => console.log('[sw-dbg]', JSON.stringify(e.data))));
  await page.waitForSelector('#nexus-hub-controls button');
  const state = await page.waitForSelector('#bd-status[data-state="ready"], #bd-status[data-state="error"]', { timeout: 60_000 }).then((h) => h.getAttribute('data-state')).catch((e) => `timeout ${e}`);
  log('tokenizer state offline:', state);
  const direct = await page.evaluate(async () => {
    const u = [...document.querySelectorAll('script[src]')].map((s) => s.src)[0];
    const v = new URL(document.querySelector('script[type=module]')?.src || location.href).search;
    try {
      const r = await fetch(`js/vendor/wink.js${v}`);
      return `fetch ${r.status} ${(await r.arrayBuffer()).byteLength} (${v})`;
    } catch (e) {
      return `fetch threw ${e} (${v}) ${u}`;
    }
  });
  log('page fetch of wink.js offline:', direct);
  await page.waitForTimeout(1000);
  log('messages:', JSON.stringify(msgs, null, 1));
  log('cache after:', JSON.stringify(await cacheState(page)));
}

test('wait for tokenizer before offline', async ({ page, context }) => {
  await setup(page, true);
  log('cache before:', JSON.stringify(await cacheState(page)));
  await offlineRun(page, context);
});

test('go offline straight away', async ({ page, context }) => {
  await setup(page, false);
  log('cache before:', JSON.stringify(await cacheState(page)));
  await offlineRun(page, context);
});
