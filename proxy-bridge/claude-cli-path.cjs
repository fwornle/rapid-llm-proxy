// proxy-bridge/claude-cli-path.cjs
//
// Where the `claude` CLI is on this machine. One lookup for the three places that
// spawn it: server.mjs, worker-pool.mjs and src/providers/claude-code-provider.ts
// (CommonJS with a .d.cts, like db-open.cjs, so both the bridge and src/ can use it).
//
// Each used to default to /opt/homebrew/bin/claude. That exists only with Homebrew on
// Apple Silicon, so elsewhere claude-code was never available, and with no other
// provider configured every background call failed with PROVIDER_UNAVAILABLE.
'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

function isExecutableFile(file) {
  try {
    if (!fs.statSync(file).isFile()) return false;
    fs.accessSync(file, fs.constants.X_OK);
    return true;
  } catch {
    return false;
  }
}

/**
 * CLAUDE_CLI_PATH, else the first executable among the usual install locations, else
 * the first on PATH, else plain `claude` (the spawn then fails with ENOENT).
 *
 * The fixed locations come before PATH because a service's PATH rarely has
 * ~/.local/bin, and because on WSL PATH also lists Windows directories, where a
 * `claude` belongs to the Windows install and its separate login.
 */
function resolveClaudeCli({
  env = process.env,
  home = os.homedir(),
  isExecutable = isExecutableFile,
} = {}) {
  if (env.CLAUDE_CLI_PATH) return env.CLAUDE_CLI_PATH;
  const candidates = [
    '/opt/homebrew/bin/claude',
    path.join(home, '.local', 'bin', 'claude'),
    '/usr/local/bin/claude',
    ...String(env.PATH || '')
      .split(path.delimiter)
      .filter((dir) => path.isAbsolute(dir))
      .map((dir) => path.join(dir, 'claude')),
  ];
  return candidates.find((file) => isExecutable(file)) || 'claude';
}

module.exports = { resolveClaudeCli };
