// Avalon's page shell. The header, tab bar, ⋯ sheet, Data panel frame and version
// footer are the shared concatn8 shell (c8/shell/hub.js; pages, version and credits in
// c8/config.js). This file adds Avalon's own Data panel blocks (backup, restore,
// erase) and loads the store.
//
// Every page's entry module starts with:
//   await initPage('breakdown');
//
// To add a tool, add it to shell.pages in c8/config.js and create <file> with the same
// header slots. Data actions (e.g. a future sync plugin) register with registerDataAction().

import { store } from '../c8/breakdown/library.js';
import { t } from '../c8/web-core/prefs.js';
import { toast, closeModal } from '../c8/web-core/ui.js';
import { icon } from '../c8/web-core/icons.js';
import { initShell } from '../c8/shell/hub.js';
import { mountSharedAppPicker } from './concatn8-apps.js';

export { PAGES as APPS, registerDataAction, setSyncStatus, refreshDataPanel, openDataPanel } from '../c8/shell/hub.js';

// Open a sentence in the Breakdown tool (index.html?s=<text>).
export const breakdownUrl = (text) => `index.html?s=${encodeURIComponent(text)}`;

// ---------------------------------------------------------------------------
// Data panel: Avalon's blocks around the shell's sections
// ---------------------------------------------------------------------------
function downloadBackup() {
  const blob = new Blob([store.exportText()], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `avalon_${new Date().toISOString().slice(0, 10).replace(/-/g, '')}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function importText(text, { confirmFirst = false } = {}) {
  try {
    const parsed = JSON.parse(text);
    if (confirmFirst && !confirm(t('現在のデータを置き換えますか？', 'Replace your current data?'))) return false;
    store.importData(parsed);
    toast(t('データを読み込みました', 'Data loaded'));
    return true;
  } catch (err) {
    alert(t('JSONの解析に失敗しました: ', 'Could not parse JSON: ') + err.message);
    return false;
  }
}

const dataPanel = {
  note: () =>
    t(
      `データはこのブラウザに保存されています（${store.summary().ja}）。他の端末へ移すにはバックアップファイルを使ってください。`,
      `Your data lives in this browser (${store.summary().en}). Use a backup file to move it to another device.`
    ),
  top: () => `
      <div class="field-group">
        <label class="field-label">${t('バックアップ', 'Backup')}</label>
        <div class="chip-row">
          <button type="button" class="tb-btn primary" id="hub-export">${icon('fileDown')}${t('ファイルに保存', 'Download .json')}</button>
          <label class="tb-btn">${icon('fileUp')}${t('ファイルから読込', 'Load .json')}<input type="file" id="hub-import-file" accept=".json,application/json" hidden></label>
        </div>
      </div>`,
  bottom: () => `
      <div class="field-group">
        <label class="field-label">${t('初期化', 'Reset')}</label>
        <div class="chip-row">
          <button type="button" class="tb-btn danger" id="hub-wipe">${icon('delete')}${t('保存した例文をすべて消去', 'Erase all saved sentences')}</button>
        </div>
      </div>

      <details class="field-group">
        <summary class="field-label">${t('生JSONを直接編集', 'Edit raw JSON')}</summary>
        <textarea id="hub-json-text" class="field-textarea mono" spellcheck="false"></textarea>
        <div class="modal-actions"><button type="button" class="tb-btn primary" id="hub-json-apply">${t('テキストから適用', 'Apply text')}</button></div>
      </details>`,
  bind(el) {
    const textArea = el.querySelector('#hub-json-text');
    el.querySelector('details').addEventListener('toggle', (e) => {
      if (e.target.open) textArea.value = store.exportText();
    });
    el.querySelector('#hub-json-apply').addEventListener('click', () => {
      if (importText(textArea.value)) closeModal('hub-data-panel');
    });
    el.querySelector('#hub-export').addEventListener('click', downloadBackup);
    el.querySelector('#hub-import-file').addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (file && importText(await file.text(), { confirmFirst: true })) closeModal('hub-data-panel');
    });
    el.querySelector('#hub-wipe').addEventListener('click', () => {
      if (!confirm(t('保存した例文をすべて消去しますか？', 'Erase all saved sentences?'))) return;
      store.wipe();
      closeModal('hub-data-panel');
      toast(t('データを消去しました', 'All data erased'));
    });
  },
};

// ---------------------------------------------------------------------------
// Page bootstrap
// ---------------------------------------------------------------------------
export async function initPage(appId) {
  initShell(appId, { mountPicker: mountSharedAppPicker, dataPanel, context: { store } });
  await store.load();
  return { store };
}
