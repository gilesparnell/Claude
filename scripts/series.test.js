'use strict';
// Checks the "Getting to Know Claude" series pages in docs/downloads:
// links resolve, the index lists every doc, and the breadcrumbs chain in order.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const DIR = path.join(__dirname, '..', 'docs', 'downloads');
const INDEX = 'getting-to-know-claude.html';
const SERIES = [
  'getting-started-with-claude.html',
  'claude-starter-kit.html',
  'moving-to-claude-code.html',
];
const read = (f) => fs.readFileSync(path.join(DIR, f), 'utf8');

function relativeLinks(html) {
  return [...html.matchAll(/href="([^"]+)"/g)]
    .map((m) => m[1].split('#')[0])
    .filter((h) => h && !/^(https?:|mailto:)/.test(h));
}

test('relativeLinks: keeps local links and drops external and anchor-only ones', () => {
  const html = '<a href="a.html">x</a><a href="https://x.com">y</a><a href="#top">z</a><a href="b.html#s">w</a>';
  assert.deepEqual(relativeLinks(html), ['a.html', 'b.html']);
});
test('relativeLinks: a page with no links gives an empty list', () => {
  assert.deepEqual(relativeLinks('<p>none</p>'), []);
});

test('every relative link in the series pages points at a file that exists', () => {
  for (const page of [INDEX, ...SERIES]) {
    for (const href of relativeLinks(read(page))) {
      assert.ok(fs.existsSync(path.join(DIR, href)), `${page} links to missing ${href}`);
    }
  }
});

test('the index has a row for every doc in the series', () => {
  const html = read(INDEX);
  for (const doc of SERIES) assert.match(html, new RegExp(`href="${doc}"`), `index is missing ${doc}`);
});

test('each doc says its position out of the series total', () => {
  SERIES.forEach((doc, i) => {
    assert.match(read(doc), new RegExp(`Doc 0${i + 1} of 0${SERIES.length}`), doc);
  });
});

test('each doc but the last has a "Next" link to the following doc', () => {
  SERIES.slice(0, -1).forEach((doc, i) => {
    assert.match(read(doc), new RegExp(`href="${SERIES[i + 1]}"[^>]*>Next:`), `${doc} should point to ${SERIES[i + 1]}`);
  });
});

test('doc 03 gives install steps for both Windows and Mac', () => {
  const html = read('moving-to-claude-code.html');
  assert.match(html, /irm https:\/\/claude\.ai\/install\.ps1 \| iex/);
  assert.match(html, /curl -fsSL https:\/\/claude\.ai\/install\.sh \| bash/);
  assert.match(html, /\/plugin marketplace add gilesparnell\/Claude/);
  assert.match(html, /starter-habits@parnell-systems/);
});

test('no series page sends readers to Settings → Connectors to fix the local Google connection', () => {
  for (const doc of SERIES) {
    assert.doesNotMatch(read(doc), /Reconnect it from Claude's Settings &rarr; Connectors/, doc);
  }
});

test('doc 03 says no GitHub account is needed and keeps work files out of personal repos', () => {
  const html = read('moving-to-claude-code.html');
  assert.match(html, /don't need a GitHub account/i);
  assert.match(html, /work files/i);
});

test('doc 03 explains how to bring existing Cowork instructions across', () => {
  const html = read('moving-to-claude-code.html');
  assert.match(html, /Already have instructions in Cowork\?/);
  assert.match(html, /Claude Code doesn't read/);
  assert.match(html, /what instructions can you see\?/i);
});

test('doc 03 ends with a step for starting a real project from a brief with ce-brainstorm', () => {
  const html = read('moving-to-claude-code.html');
  const step = html.indexOf('id="step-5"');
  assert.ok(step > html.indexOf('Going further: the compound engineering loop'), 'Step 5 comes after the compound engineering section');
  assert.ok(step < html.indexOf('When something breaks'), 'and before troubleshooting');
  assert.match(html, /brief\.md/);
  assert.match(html, /ce-brainstorm/);
});

test('doc 03 has step-by-step Git for Windows install, reachable from Step 4', () => {
  const html = read('moving-to-claude-code.html');
  assert.match(html, /id="install-git"/);
  assert.match(html, /href="#install-git"/);
  assert.match(html, /winget install --id Git\.Git -e --source winget/);
  assert.match(html, /git --version/);
  assert.match(html, /Company Portal|Software Center/);
});

test('doc 03 keeps project folders out of OneDrive and iCloud, and says where brief.md goes', () => {
  const html = read('moving-to-claude-code.html');
  assert.match(html, /OneDrive/);
  assert.match(html, /iCloud/);
  assert.doesNotMatch(html, /Documents\\Claude Projects/, 'Windows example folder should not sit under Documents');
  assert.match(html, /C:\\Users\\&lt;your name&gt;\\Claude Projects\\&lt;project-name&gt;\\brief\.md/);
});

function visibleWords(html) {
  const body = html.slice(html.indexOf('<body>'));
  return body.replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z#0-9]+;/gi, ' ').split(/\s+/).filter(Boolean).length;
}

test('visibleWords: counts text, not tags or styles', () => {
  assert.equal(visibleWords('<head></head><body><style>a{b:c}</style><p>one <b>two</b>&nbsp;three</p></body>'), 3);
});

test('doc 03 opens with a quick start that gets to a first brainstorm', () => {
  const html = read('moving-to-claude-code.html');
  const quick = html.indexOf('id="quick-start"');
  assert.ok(quick > 0 && quick < html.indexOf('What changes from Cowork'), 'quick start comes first');
  const section = html.slice(quick, html.indexOf('What changes from Cowork'));
  for (const must of [/Code<\/strong> tab/, /OneDrive/, /EveryInc\/compound-engineering-plugin/, /\/ce-/, /brief\.md/, /requirements\.md/]) {
    assert.match(section, must);
  }
});

test('doc 03 stays tight: under 2,600 visible words', () => {
  const n = visibleWords(read('moving-to-claude-code.html'));
  assert.ok(n < 2600, `doc 03 has ${n} words`);
});
