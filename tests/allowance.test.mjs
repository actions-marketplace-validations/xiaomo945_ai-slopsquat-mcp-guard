import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const allowance = require('../src/allowance.js');

test('fixed terms and recurring quota are distinct', () => {
  assert.equal(allowance.formatAllowance('starter_pass', 1000), '1,000 calls / 30 days');
  assert.equal(allowance.formatAllowance('team_pass_90d', 15000), '15,000 calls / 90 days');
  assert.equal(allowance.formatAllowance('pro', 10000), '10,000 calls / month');
  assert.equal(allowance.formatAllowance('unknown', 0), 'see plan limits');
});

test('public copy agrees on the shared 2/day per IP allowance and excludes 5/day or $49/yr claims', () => {
  for (const f of ['README.md', 'package.json', 'src/extension.js', 'src/scanner.js', 'docs/index.html', 'action.yml']) {
    const text = fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
    assert.doesNotMatch(text, /5 free|5\/day|\/5 free|0\/5 live/i, `stale 5/day text in ${f}`);
    assert.doesNotMatch(text, /prod_4jslo9QjLAJehF1jED0zLv|annual pro|\$49\s*\/\s*(yr|year)/i, `stale $49/yr claim in ${f}`);
  }
  for (const f of ['README.md', 'package.json', 'src/extension.js']) {
    const text = fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
    assert.match(text, /2(?: free calls| live calls)?\/day per IP/, `missing 2/day per IP text in ${f}`);
  }
});
