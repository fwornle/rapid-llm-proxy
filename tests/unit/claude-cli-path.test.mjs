/**
 * Finding the `claude` CLI (proxy-bridge/claude-cli-path.cjs). A fixed Homebrew
 * default left claude-code unavailable on every Linux and WSL install.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { resolveClaudeCli } from '../../proxy-bridge/claude-cli-path.cjs';

const only = (...files) => (file) => files.includes(file);
const home = '/home/someone';
const local = '/home/someone/.local/bin/claude';

test('CLAUDE_CLI_PATH wins, even when the file is not there', () => {
  const env = { CLAUDE_CLI_PATH: '/custom/claude', PATH: '/usr/bin' };
  assert.equal(resolveClaudeCli({ env, home, isExecutable: only(local) }), '/custom/claude');
});

test('an existing Homebrew install is still the first choice', () => {
  const isExecutable = only('/opt/homebrew/bin/claude', local);
  assert.equal(resolveClaudeCli({ env: {}, home, isExecutable }), '/opt/homebrew/bin/claude');
});

test('~/.local/bin is found when a service PATH does not list it', () => {
  assert.equal(resolveClaudeCli({ env: { PATH: '/usr/bin:/bin' }, home, isExecutable: only(local) }), local);
});

test('on WSL the Linux install beats a Windows one on PATH', () => {
  const windows = '/mnt/c/Users/someone/AppData/Roaming/npm/claude';
  const env = { PATH: path.dirname(windows) };
  assert.equal(resolveClaudeCli({ env, home, isExecutable: only(windows, local) }), local);
});

test('any other location is found on PATH; relative entries are ignored', () => {
  const nvm = '/home/someone/.nvm/versions/node/v22.0.0/bin/claude';
  const env = { PATH: `:bin:/usr/bin:${path.dirname(nvm)}` };
  assert.equal(resolveClaudeCli({ env, home, isExecutable: only('bin/claude', 'claude', nvm) }), nvm);
});

test('nothing installed gives the bare name', () => {
  assert.equal(resolveClaudeCli({ env: {}, home, isExecutable: () => false }), 'claude');
});

test('a directory or a non-executable file named claude is skipped', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'claude-cli-path-'));
  try {
    const [dir, plain, good] = ['dir', 'plain', 'good'].map((d) => path.join(root, d));
    fs.mkdirSync(path.join(dir, 'claude'), { recursive: true });
    for (const d of [plain, good]) fs.mkdirSync(d);
    fs.writeFileSync(path.join(plain, 'claude'), '', { mode: 0o644 });
    fs.writeFileSync(path.join(good, 'claude'), '#!/bin/sh\n', { mode: 0o755 });
    const found = resolveClaudeCli({ env: { PATH: [dir, plain, good].join(path.delimiter) }, home: root });
    // A machine with claude in a system location finds that one first.
    if (!found.startsWith('/opt/homebrew/') && !found.startsWith('/usr/local/')) {
      assert.equal(found, path.join(good, 'claude'));
    }
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
