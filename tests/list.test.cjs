const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

function load() {
  const element = () => ({ addEventListener() {}, dataset: {}, value: '' });
  const context = {
    document: { getElementById: element, querySelectorAll: () => [], documentElement: { dataset: { edition: 'bad' } } },
    location: { search: '' }, URLSearchParams, fetch: () => new Promise(() => {}),
    localStorage: { getItem: () => 'not json', setItem() {} },
  };
  // Stop before the async loader so only the helpers are evaluated.
  const source = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8').split('(async()=>{')[0];
  vm.runInNewContext(`${source};globalThis.api={arrange,toCSV};`, context);
  return context.api;
}

const rows = [
  { security_id: 'b', company: 'Beta', ticker: '10', rank: 1, thesis: '=1+1' },
  { security_id: 'a', company: 'Alpha', ticker: '9', rank: 2, thesis: 'say "hi"' },
];
const ids = list => Array.from(list, e => e.security_id);

test('sorts by edition order, company and numeric ticker', () => {
  const { arrange } = load();
  assert.deepEqual(ids(arrange(rows, 'edition', false, new Set())), ['b', 'a']);
  assert.deepEqual(ids(arrange(rows, 'company', false, new Set())), ['a', 'b']);
  assert.deepEqual(ids(arrange(rows, 'ticker', false, new Set())), ['a', 'b']);
});

test('watchlist filter keeps only watched names', () => {
  assert.deepEqual(ids(load().arrange(rows, 'edition', true, new Set(['a']))), ['a']);
});

test('CSV export quotes cells and neutralizes formulas', () => {
  const csv = load().toCSV(rows);
  assert.match(csv, /"'=1\+1"/);
  assert.match(csv, /"say ""hi"""/);
});
