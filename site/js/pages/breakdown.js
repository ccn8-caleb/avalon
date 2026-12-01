// Breakdown: paste English, see it split into words and phrases with base forms,
// word classes, phrase roles, the sentence skeleton, structure and grammar patterns.
// Tapping anything opens the inspector (verb group, tense, dictionary links).
//
// Deep link: index.html?s=<text> analyses <text> on load.

import { initPage } from '../core/hub.js';
import { t, tr, onPrefsChange } from '../c8/web-core/prefs.js';
import { toast, isTyping, isCompact } from '../c8/web-core/ui.js';
import { icon, hydrateIcons } from '../c8/web-core/icons.js';
import { escapeHtml as esc, debounce } from '../c8/web-core/util.js';
import { joinTokens } from '../engine/tokens.js';
import { STORAGE_KEYS } from '../core/constants.js';
import { BUILD } from '../core/version.js';
import { analyze, onTokenizerState, preloadTokenizer, tokenizerState } from '../engine/tokenizer.js';
import { KINDS, POS_GROUPS, FORMS } from '../engine/tokens.js';
import { PHRASE_TYPES } from '../engine/phrases.js';
import { CONNECTORS } from '../engine/roles.js';
import { CLASSES, summarize, tenseName, principalParts } from '../engine/verbgroup.js';
import { SENTENCE_TYPES } from '../engine/analyze.js';
import { PATTERN_BY_ID, LOGIC_BY_ID } from '../engine/patterns.js';
import { paragraphChart } from '../c8/breakdown/discourse.js';
import { sentenceLineHtml, skeletonHtml, threadsHtml, drawThreads, focusThreads, logicChartHtml, patternChipsHtml, highlightTokens, wordHtml, posGroup, roleOf, levelBadge, logicBadge } from './render.js';

const { store } = await initPage('breakdown');

const $ = (id) => document.getElementById(id);
const input = $('bd-text');
const output = $('bd-output');
const inspector = $('inspector');
const statusEl = $('bd-status');

let results = []; // analysed sentences
let selection = null; // { s, kind: 'token', index } | { s, kind: 'pattern', id }
let samples = [];
let showAllExamples = false;
let runSeq = 0;

// ---------------------------------------------------------------------------
// Display toggles
// ---------------------------------------------------------------------------
const view = { base: true, pos: true, roles: true, chart: true, threads: true };
try {
  Object.assign(view, JSON.parse(localStorage.getItem(STORAGE_KEYS.VIEW) || '{}'));
} catch (_) {}

function applyView() {
  output.classList.toggle('hide-furigana', !view.base); // base forms use the furigana styles
  output.classList.toggle('show-pos', view.pos);
  output.classList.toggle('hide-roles', !view.roles);
  document.querySelectorAll('[data-view]').forEach((b) => {
    b.classList.toggle('active', view[b.dataset.view]);
    b.setAttribute('aria-pressed', String(view[b.dataset.view]));
  });
  $('bd-legend').hidden = !view.pos;
  renderChart();
}

document.querySelectorAll('[data-view]').forEach((b) =>
  b.addEventListener('click', () => {
    view[b.dataset.view] = !view[b.dataset.view];
    try {
      localStorage.setItem(STORAGE_KEYS.VIEW, JSON.stringify(view));
    } catch (_) {}
    applyView();
  })
);

function renderLegend() {
  $('bd-legend').innerHTML = POS_GROUPS.map(
    (g) => `<span class="legend-item" style="color: var(--pos-${g.id})"><span class="legend-swatch"></span><span style="color: var(--text-muted)">${esc(tr(g))}</span></span>`
  ).join('');
}

// ---------------------------------------------------------------------------
// Tokenizer status
// ---------------------------------------------------------------------------
onTokenizerState((state, detail) => {
  statusEl.dataset.state = state;
  if (state === 'loading') {
    statusEl.innerHTML = `${icon('loading')}${esc(t('言語モデルを読み込み中…（初回のみ約1MB）', 'Loading the language model… (about 1 MB, first time only)'))}`;
  } else if (state === 'error') {
    statusEl.innerHTML = `${icon('alert')}${esc(t('言語モデルを読み込めませんでした: ', 'Could not load the language model: ') + detail)}`;
  } else statusEl.textContent = '';
});

// ---------------------------------------------------------------------------
// Examples
// ---------------------------------------------------------------------------
async function loadSamples() {
  try {
    const res = await fetch(`data/samples.json?v=${BUILD}`);
    samples = res.ok ? await res.json() : [];
  } catch (_) {
    samples = [];
  }
  renderExamples();
}

function renderExamples() {
  const few = isCompact() ? 3 : 6;
  const list = showAllExamples ? samples : samples.slice(0, few);
  $('bd-examples').innerHTML =
    `<span class="section-title">${esc(t('例文', 'Examples'))}</span>` +
    list
      .map(
        (s) =>
          `<button type="button" class="chip" data-example="${esc(s.id)}" title="${esc(s.ja)}"><span class="level-badge" data-level="${s.level}">${s.level}</span><span class="chip-text" lang="en">${esc(s.en)}</span></button>`
      )
      .join('') +
    (samples.length > few
      ? `<button type="button" class="chip" id="bd-more-examples">${esc(showAllExamples ? t('閉じる', 'Fewer') : t(`ほか ${samples.length - few} 件`, `${samples.length - few} more`))}</button>`
      : '');
}

$('bd-examples').addEventListener('click', (e) => {
  if (e.target.closest('#bd-more-examples')) {
    showAllExamples = !showAllExamples;
    renderExamples();
    return;
  }
  const chip = e.target.closest('[data-example]');
  if (!chip) return;
  const s = samples.find((x) => x.id === chip.dataset.example);
  if (!s) return;
  input.value = s.en;
  run();
});

// A translation for a sentence: the starter sentences carry Japanese, saved ones whatever you typed.
const translationFor = (text) => samples.find((s) => s.en === text)?.ja || store.find(text)?.tr || '';

// ---------------------------------------------------------------------------
// Analysis
// ---------------------------------------------------------------------------
async function run() {
  const text = input.value.trim();
  const seq = ++runSeq;
  saveDraft(text);
  if (!text) {
    results = [];
    render();
    return;
  }
  if (tokenizerState() !== 'ready') {
    output.innerHTML = `<div class="card empty-state">${icon('loading', { cls: 'spin' })}${esc(t('言語モデルの準備ができ次第、分析します…', 'Analyzing as soon as the language model is ready…'))}</div>`;
  }
  try {
    const res = await analyze(text);
    if (seq !== runSeq) return; // a newer run superseded this one
    results = res;
    selection = null;
    render();
  } catch (err) {
    if (seq !== runSeq) return;
    output.innerHTML = `<div class="card empty-state">${icon('alert')}${esc(t('分析できませんでした: ', 'Could not analyze: ') + err.message)}
      <button type="button" class="tb-btn" id="bd-retry">${esc(t('再試行', 'Try again'))}</button></div>`;
    $('bd-retry').addEventListener('click', run);
  }
}

function saveDraft(text) {
  try {
    localStorage.setItem(STORAGE_KEYS.DRAFT, text);
  } catch (_) {}
  const url = new URL(location.href);
  if (text && text.length < 600) url.searchParams.set('s', text);
  else url.searchParams.delete('s');
  history.replaceState(null, '', url);
}

$('bd-run').addEventListener('click', run);
$('bd-clear').addEventListener('click', () => {
  input.value = '';
  run();
  input.focus();
});

// Typing: analyse after a pause, but never in the middle of IME composition.
let composing = false;
input.addEventListener('compositionstart', () => (composing = true));
input.addEventListener('compositionend', () => {
  composing = false;
  autoRun();
});
const autoRun = debounce(() => {
  if (!composing && tokenizerState() === 'ready') run();
}, 700);
input.addEventListener('input', () => !composing && autoRun());
input.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
    e.preventDefault();
    run();
  }
});
input.addEventListener('focus', preloadTokenizer, { once: true });

// ---------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------
function render() {
  $('bd-toolbar').hidden = !results.length;
  if (!results.length) {
    output.innerHTML = '';
    renderInspector();
    return;
  }
  output.innerHTML = results
    .map((s, k) => {
      const en = translationFor(s.text);
      const saved = Boolean(store.find(s.text));
      return `<article class="card sentence-card" data-s="${k}">
        <div class="sentence-head">
          <span class="politeness">${esc(tr(SENTENCE_TYPES[s.type]))}</span>
          ${en ? `<span class="panel-hint" lang="ja">${esc(en)}</span>` : ''}
          <span class="spacer"></span>
          <button type="button" class="icon-btn small" data-save="${k}" aria-pressed="${saved}"
            aria-label="${esc(saved ? t('例文帳から外す', 'Remove from library') : t('例文帳に保存', 'Save to library'))}"
            data-tip-ja="${saved ? '例文帳から外す' : '例文帳に保存'}" data-tip-en="${saved ? 'Remove from library' : 'Save to library'}">${icon(saved ? 'bookmarkCheck' : 'bookmark')}</button>
        </div>
        ${sentenceLineHtml(s)}
        <div class="insp-section">
          <div class="section-title">${esc(t('文の骨組み', 'Skeleton'))}</div>
          ${skeletonHtml(s)}
        </div>
        <div class="insp-section">
          <div class="section-title">${esc(t('文法パターン', 'Grammar patterns'))}</div>
          ${patternChipsHtml(s)}
        </div>
        <details class="structure"${view.threads ? ' open' : ''}>
          <summary class="section-title">${esc(t('つながり（どの語がどこにかかるか）', 'Connections (what attaches to what)'))}</summary>
          ${threadsHtml(s)}
        </details>
      </article>`;
    })
    .join('');
  drawThreads(output);
  renderChart();
  applySelection();
  renderInspector();
}

// ---------------------------------------------------------------------------
// Logic chart (two or more sentences) and connection threads
// ---------------------------------------------------------------------------
function renderChart() {
  const chart = $('bd-chart');
  const show = view.chart && results.length >= 2;
  chart.hidden = !show;
  if (!show) return;
  chart.innerHTML = `<div class="section-title">${esc(t('論理の流れ', 'Logic flow'))}</div>${logicChartHtml(paragraphChart(results, input.value.trim()))}`;
}
$('bd-chart').addEventListener('click', (e) => {
  const k = e.target.closest('[data-goto-s]')?.dataset.gotoS;
  const card = k != null && output.querySelector(`.sentence-card[data-s="${k}"]`);
  if (!card) return;
  card.scrollIntoView({ behavior: 'smooth', block: 'start' });
  card.classList.add('flash');
  setTimeout(() => card.classList.remove('flash'), 1200);
});

// Opening or closing a card's threads applies to every card and is remembered.
output.addEventListener(
  'toggle',
  (e) => {
    if (!e.target.matches?.('details.structure')) return;
    if (view.threads !== e.target.open) {
      view.threads = e.target.open;
      try {
        localStorage.setItem(STORAGE_KEYS.VIEW, JSON.stringify(view));
      } catch (_) {}
      output.querySelectorAll('details.structure').forEach((d) => (d.open = view.threads));
    }
    drawThreads(output);
    applySelection();
  },
  true
);
new ResizeObserver(() => drawThreads(output)).observe(output);

// ---------------------------------------------------------------------------
// Selection & inspector
// ---------------------------------------------------------------------------
function select(next) {
  selection = next;
  applySelection();
  renderInspector();
}

function applySelection() {
  output.querySelectorAll('.selected').forEach((el) => el.classList.remove('selected'));
  output.querySelectorAll('.tok.hl').forEach((el) => el.classList.remove('hl'));
  focusThreads(output, null);
  if (!selection) return;
  const card = output.querySelector(`[data-s="${selection.s}"]`);
  if (!card) return;
  const s = results[selection.s];
  if (selection.kind === 'token') {
    card.querySelector(`.tok[data-tok="${selection.index}"]`)?.classList.add('selected');
    const b = s.chunks.find((c) => c.tokens.some((x) => x.i === selection.index));
    if (b) card.querySelector(`.chunk[data-chunk="${b.id}"]`)?.classList.add('selected');
    if (b) focusThreads(card, b.id);
  } else {
    card.querySelector(`.pattern-chip[data-pattern="${selection.id}"]`)?.classList.add('selected');
    highlightTokens(card, s, selection.id);
  }
}

output.addEventListener('click', (e) => {
  const card = e.target.closest('[data-s]');
  if (!card) return;
  const k = Number(card.dataset.s);
  const s = results[k];
  const save = e.target.closest('[data-save]');
  if (save) return toggleSaved(s.text);
  const chip = e.target.closest('.pattern-chip');
  if (chip) return select({ s: k, kind: 'pattern', id: chip.dataset.pattern });
  const tok = e.target.closest('.tok');
  if (tok) return select({ s: k, kind: 'token', index: Number(tok.dataset.tok) });
  const chunkEl = e.target.closest('[data-chunk]');
  if (chunkEl) {
    const b = s.chunks[Number(chunkEl.dataset.chunk)];
    return select({ s: k, kind: 'token', index: b.tokens[b.head].i });
  }
});

// Hovering a pattern chip previews its span.
output.addEventListener('mouseover', (e) => {
  const chip = e.target.closest('.pattern-chip');
  if (!chip) return;
  const card = chip.closest('[data-s]');
  highlightTokens(card, results[Number(card.dataset.s)], chip.dataset.pattern);
});
output.addEventListener('mouseout', (e) => {
  if (e.target.closest('.pattern-chip')) applySelection();
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && selection && !isTyping()) select(null);
});

function toggleSaved(text) {
  const existing = store.find(text);
  if (existing) {
    const removed = store.remove(existing.id);
    toast(t('例文帳から外しました', 'Removed from library'), { action: { label: t('元に戻す', 'Undo'), run: () => store.restore(removed) } });
  } else {
    store.add({ text, tr: samples.find((s) => s.en === text)?.ja || '' });
    toast(t('例文帳に保存しました', 'Saved to library'));
  }
}
store.onChange(() => results.length && render());

const sectionHtml = (title, body) => `<div class="insp-section"><div class="section-title">${esc(title)}</div>${body}</div>`;

function renderInspector() {
  inspector.classList.toggle('idle', !selection);
  if (!selection) {
    inspector.innerHTML = `<div class="insp-empty">${
      results.length
        ? esc(t('語・文節・文法パターンをタップすると、ここに詳しい説明が出ます。', 'Tap a word, phrase or grammar pattern to see the details here.'))
        : esc(
            t(
              '英文を入力すると、語・句・役割・動詞の形・文法パターンに分解します。解析はすべてブラウザ内で動きます。',
              'Enter a sentence to break it into words, phrases, roles, verb forms and grammar patterns. The analysis runs entirely in your browser.'
            )
          )
    }</div>`;
    return;
  }
  const s = results[selection.s];
  if (selection.kind === 'pattern') renderPatternInspector(s, selection.id);
  else renderTokenInspector(s, s.tokens[selection.index]);
  inspector.querySelector('.inspector-close')?.addEventListener('click', () => select(null));
  hydrateIcons(inspector);
}

const closeBtn = () => `<button type="button" class="icon-btn small inspector-close" aria-label="${esc(t('閉じる', 'Close'))}">${icon('close')}</button>`;

function renderPatternInspector(s, id) {
  const p = PATTERN_BY_ID.get(id);
  const text = s.patterns
    .filter((m) => m.id === id)
    .map((m) => `“${joinTokens(s.tokens.slice(m.start, m.end))}”`)
    .join(' ');
  inspector.innerHTML = `
    <div class="inspector-head">
      <div>
        <div class="insp-word" lang="en">${esc(p.label)}</div>
        <div class="insp-sub">${levelBadge(p.level)}${logicBadge(p)}<span lang="en">${esc(text)}</span></div>
      </div>
      ${closeBtn()}
    </div>
    ${sectionHtml(t('意味', 'Meaning'), `<p>${esc(t(p.ja, p.en))}</p><p class="muted">${esc(t(p.en, p.ja))}</p>`)}
    ${p.logic ? sectionHtml(t('論理の働き', 'Role in an argument'), `<p>${logicBadge(p)} ${esc(tr(LOGIC_BY_ID.get(p.logic).hint))}</p>`) : ''}
    ${sectionHtml(t('例文', 'Example'), `<a class="gr-example" href="index.html?s=${encodeURIComponent(p.ex)}" lang="en"><span>${esc(p.ex)}</span>${icon('arrowRight')}</a>`)}
    <div class="insp-links"><a class="tb-btn" href="grammar.html#${esc(p.id)}">${icon('dictionary')}${esc(t('文法一覧で見る', 'Open in Grammar'))}</a></div>`;
}

function renderTokenInspector(s, tok) {
  const b = s.chunks.find((c) => c.tokens.includes(tok));
  const kind = KINDS[tok.kind] || KINDS.other;
  const role = roleOf(b);
  const conn = CONNECTORS[b.roleInfo.connector];
  const attachTo = b.dep >= 0 ? s.chunks[b.dep] : null;
  const form = FORMS[tok.form];
  const tag = [tok.pos, form ? tr(form) : ''].filter(Boolean).join(' · ');
  const patterns = [...new Set(s.patterns.filter((m) => tok.i >= m.start && tok.i < m.end).map((m) => m.id))];
  // A helper fronted in a question belongs to the verb group it was moved out of.
  const vgChunk = b.vg ? b : b.fronted ? s.chunks[b.dep] : null;
  const quote = (text) => `“${esc(text.replace(/[.,!?;:]$/, ''))}”`;

  const phrase = `
    <p><span class="pos-badge" style="--tone: var(--role-${role.tone})">${esc(tr(role))}</span>
      <span lang="en">${quote(b.text)}</span> <span class="muted">${esc(tr(PHRASE_TYPES[b.type] || PHRASE_TYPES.NP))}</span></p>
    <p>${esc(tr(role.hint))}</p>
    ${conn ? `<p><strong lang="en">${esc(b.roleInfo.connector)}</strong>: ${esc(tr(conn))}</p>` : ''}
    ${b.roleInfo.coord ? `<p class="muted">${esc(t('and / or で前の語句と並んでいます。', 'Joined to the phrase before it by and / or.'))}</p>` : ''}
    ${b.roleInfo.real ? `<p class="muted">${esc(t('There is / are の意味上の主語です。', 'The real subject of there is / there are.'))}</p>` : ''}
    ${attachTo ? `<p class="muted">${esc(t('かかり先', 'Attaches to'))}: <span lang="en">${quote(attachTo.text)}</span></p>` : ''}`;

  inspector.innerHTML = `
    <div class="inspector-head">
      <div>
        <div class="insp-word" lang="en">${esc(tok.surface)}</div>
        <div class="insp-sub">
          <span class="pos-badge pos-${posGroup(tok)}">${esc(tr(kind))}</span>
          ${tok.base && tok.base !== tok.lower ? `<span>${esc(t('原形', 'Base form'))}: <strong lang="en">${esc(tok.base)}</strong></span>` : ''}
          <span class="muted">${esc(tag)}</span>
        </div>
      </div>
      ${closeBtn()}
    </div>
    ${sectionHtml(t('句の役割', 'Role of the phrase'), phrase)}
    ${vgChunk?.vg ? sectionHtml(t('動詞の形', 'Verb group'), chainHtml(s, vgChunk)) : ''}
    ${patterns.length ? sectionHtml(t('この語を含む文法', 'Grammar involving this word'), `<div class="pattern-row">${patterns
      .map((id) => {
        const p = PATTERN_BY_ID.get(id);
        return `<button type="button" class="pattern-chip" data-insp-pattern="${id}">${levelBadge(p.level)}<span lang="en">${esc(p.label)}</span>${logicBadge(p)}</button>`;
      })
      .join('')}</div>`) : ''}
    ${dictionaryHtml(tok, vgChunk?.vg)}`;

  inspector.querySelectorAll('[data-insp-pattern]').forEach((el) =>
    el.addEventListener('click', () => select({ s: selection.s, kind: 'pattern', id: el.dataset.inspPattern }))
  );
}

// The verb group left to right: each helper with what it adds, then the main verb.
function chainHtml(s, b) {
  const c = b.vg;
  const byIndex = (i) => s.tokens[i];
  const head = byIndex(c.head);
  const cls = CLASSES[c.cls];
  const form = FORMS[head.form];
  const parts = ['irregular', 'regular'].includes(c.cls) ? principalParts(c.verb) : null;
  const steps = [
    ...(c.marker ? [`<div class="chain-step"><span class="chain-surface" lang="en">${esc(c.marker)}</span><span class="chain-label">${esc(t('前置詞・接続語', 'Linking word'))}</span></div>`] : []),
    ...c.steps
      .filter((st) => st.key !== 'adverb')
      .map((st) => `<div class="chain-step"><span class="chain-surface" lang="en">${esc(st.surface)}</span><span class="chain-label">${esc(tr(st))}</span></div>`),
    `<div class="chain-step head"><span class="chain-surface" lang="en">${esc(head.surface)}${c.phrasal ? ' ' + esc(c.base.split(' ').slice(1).join(' ')) : ''}</span><span class="chain-label"><span lang="en">${esc(c.base)}</span> · ${esc(tr(cls))}${
      form ? `<small>${esc(tr(form))}</small>` : ''
    }${parts ? `<small lang="en">${esc(parts.join(' – '))}</small>` : ''}</span></div>`,
  ];
  const name = tenseName(c, t);
  const summary = summarize(c, t);
  return `<div class="chain">${steps.join('')}</div><p><strong>${esc(name)}</strong></p>${summary !== name ? `<p class="muted">${esc(summary)}</p>` : ''}`;
}

// Dictionary links. Function words (articles, prepositions, auxiliaries…) are grammar,
// not vocabulary, so they get none.
function dictionaryHtml(tok, vg) {
  if (['symbol', 'determiner', 'preposition', 'particle', 'conjunction', 'subordinator', 'aux', 'modal', 'pronoun'].includes(tok.kind)) return '';
  const word = vg && vg.head === tok.i ? vg.base : tok.kind === 'proper' ? tok.surface : tok.base || tok.lower;
  const q = encodeURIComponent(word);
  const link = (href, label) => `<a class="tb-btn" href="${href}" target="_blank" rel="noopener noreferrer">${icon('external')}${esc(label)}</a>`;
  return sectionHtml(
    `${t('辞書', 'Dictionary')} · ${word}`,
    `<div class="insp-links">${link(`https://dictionary.cambridge.org/dictionary/english/${q.replace(/%20/g, '-')}`, 'Cambridge')}${link(`https://en.wiktionary.org/wiki/${q}`, 'Wiktionary')}${link(`https://ejje.weblio.jp/content/${q}`, t('Weblio 英和', 'Weblio (英和)'))}</div>`
  );
}

// ---------------------------------------------------------------------------
// Boot
// ---------------------------------------------------------------------------
onPrefsChange((what) => {
  if (what !== 'lang') return;
  renderLegend();
  renderExamples();
  render();
});

renderLegend();
applyView();
renderInspector();
loadSamples();

const initial = new URL(location.href).searchParams.get('s') ?? (() => {
  try {
    return localStorage.getItem(STORAGE_KEYS.DRAFT) || '';
  } catch (_) {
    return '';
  }
})();
input.value = initial;
if (initial.trim()) run();
else preloadTokenizer(); // warm up so the first analysis is instant
