export interface ResolveClaudeCliOptions {
  env?: Record<string, string | undefined>;
  home?: string;
  isExecutable?: (file: string) => boolean;
}

/** Path of the `claude` CLI: CLAUDE_CLI_PATH, the usual locations, PATH, else `claude`. */
export function resolveClaudeCli(options?: ResolveClaudeCliOptions): string;
