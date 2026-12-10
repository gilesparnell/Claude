'use strict';
// Checks the starter plugin and the marketplace that publishes it.
// A new Claude Code user installs these with:
//   /plugin marketplace add gilesparnell/Claude
//   /plugin install starter-habits@parnell-systems
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { parseFrontmatter } = require('./portal-lib');

const ROOT = path.join(__dirname, '..');
const MARKETPLACE = path.join(ROOT, '.claude-plugin', 'marketplace.json');
const PLUGIN_NAME = 'starter-habits';
const EXPECTED_SKILLS = [
  'verification-before-completion',
  'systematic-debugging',
  'grilling',
  'adoption-triage',
  'humanizer',
  'resume',
];
// Things that tie a skill to one person's setup. The plugin goes to other people.
// Private repo names and local home paths are already blocked repo-wide by
// scripts/scan-sensitive.sh (pre-commit and CI), so they are not repeated here.
const PERSONAL = /giles|parnell|codex-delegate|Runner: |routing rules/i;

function readJson(p) {
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}
function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]);
}
function pluginDir() {
  const entry = readJson(MARKETPLACE).plugins.find((p) => p.name === PLUGIN_NAME);
  return path.join(ROOT, entry.source);
}
function personalHits(text) {
  return text.split('\n').filter((line) => PERSONAL.test(line));
}

test('personalHits: flags a line naming a person or a routing tag', () => {
  assert.deepEqual(personalHits('ok\nask Giles first\nfine\ntagged codex-delegate'), ['ask Giles first', 'tagged codex-delegate']);
});
test('personalHits: leaves generic text alone, including a bare "Codex" in an example', () => {
  assert.deepEqual(personalHits('developers using Codex completed tasks faster'), []);
});
test('personalHits: empty text has no hits', () => {
  assert.deepEqual(personalHits(''), []);
});

test('marketplace.json parses and names an owner and at least one plugin', () => {
  const m = readJson(MARKETPLACE);
  assert.equal(m.name, 'parnell-systems');
  assert.ok(m.owner && m.owner.name, 'owner.name is required');
  assert.ok(Array.isArray(m.plugins) && m.plugins.length > 0);
});

test('every marketplace plugin source is a relative folder with its own plugin.json', () => {
  for (const p of readJson(MARKETPLACE).plugins) {
    assert.match(p.source, /^\.\//, `${p.name}: source must be a relative path`);
    assert.ok(p.description, `${p.name}: description is required`);
    const manifest = path.join(ROOT, p.source, '.claude-plugin', 'plugin.json');
    assert.ok(fs.existsSync(manifest), `${p.name}: missing ${manifest}`);
    assert.equal(readJson(manifest).name, p.name, 'plugin.json name must match the marketplace entry');
  }
});

test('plugin.json has a description and a semver version', () => {
  const pj = readJson(path.join(pluginDir(), '.claude-plugin', 'plugin.json'));
  assert.ok(pj.description);
  assert.match(pj.version, /^\d+\.\d+\.\d+$/);
});

test('each expected skill has a SKILL.md whose frontmatter name matches its folder', () => {
  for (const s of EXPECTED_SKILLS) {
    const file = path.join(pluginDir(), 'skills', s, 'SKILL.md');
    assert.ok(fs.existsSync(file), `missing ${s}/SKILL.md`);
    const data = parseFrontmatter(fs.readFileSync(file, 'utf8'));
    assert.equal(data.name, s);
    assert.ok(data.description && data.description.length > 20, `${s}: description too thin`);
  }
});

test('the plugin ships no skill outside the expected list', () => {
  const dirs = fs.readdirSync(path.join(pluginDir(), 'skills'));
  assert.deepEqual(dirs.sort(), [...EXPECTED_SKILLS].sort());
});

// Publisher name and repo URLs in the manifests and README are expected.
// The skills and the CLAUDE.md template are what run inside someone else's setup.
test('no skill or template refers to one person\'s setup', () => {
  const files = ['skills', 'templates'].flatMap((d) => walk(path.join(pluginDir(), d)));
  const hits = files.flatMap((f) =>
    personalHits(fs.readFileSync(f, 'utf8')).map((l) => `${path.relative(ROOT, f)}: ${l.trim()}`));
  assert.deepEqual(hits, []);
});

test('the starter CLAUDE.md carries the core ground rules', () => {
  const text = fs.readFileSync(path.join(pluginDir(), 'templates', 'CLAUDE.md'), 'utf8');
  for (const rule of [/draft/i, /evidence|prove/i, /secret/i, /push/i, /invent/i]) {
    assert.match(text, rule);
  }
});
