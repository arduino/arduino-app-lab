# AI runtime version pinning & bump cadence

The `airuntime` package installs a **pinned** Node.js plus **pinned** agent npm
packages, so the runtime is reproducible and supply-chain-stable — nothing is
ever resolved as `@latest`.

## Integrity model

- **npm packages**: each agent's `runtime-deps/<agent>/package-lock.json` carries
  per-package SHA-512 integrity hashes; `npm ci` verifies every downloaded tarball
  against them.
- **Node binary**: not covered by the lockfile. The installer downloads Node's
  official `SHASUMS256.txt` and verifies the archive's SHA-256 against it before
  extracting.

## What is pinned, and where

| Thing | Pinned in | Current value |
|---|---|---|
| Node version | `defaultNodeVersion` in [`node.go`](node.go) | `v22.16.0` |
| Claude's npm packages | [`runtime-deps/claude/package.json`](runtime-deps/claude/package.json) | `@anthropic-ai/claude-code` `2.1.287`, `@agentclientprotocol/claude-agent-acp` `0.85.0` |
| OpenCode's npm package | [`runtime-deps/opencode/package.json`](runtime-deps/opencode/package.json) | `opencode-ai` `1.18.33` |
| Codex's npm packages | [`runtime-deps/codex/package.json`](runtime-deps/codex/package.json) | `@openai/codex` `0.154.0`, `@agentclientprotocol/codex-acp` `1.12.0` |
| Full transitive tree | `runtime-deps/<agent>/package-lock.json` | locked per agent, with integrity hashes |
| Manifest layout | `manifestSchema` in [`manifest.go`](manifest.go) | `2` |

## How to bump Node

1. Pick the new version (Active LTS line; minimum **v22** — both the ACP adapter
   and the Claude Code CLI declare `engines.node >= 22`).
2. Update `defaultNodeVersion` in `node.go`. The installer fetches the matching
   `SHASUMS256.txt` and verifies the download against it — no hashes to hardcode.
3. Recommended when bumping: GPG-verify the release out of band first.
   ```sh
   curl -fsSLO https://nodejs.org/dist/<ver>/SHASUMS256.txt
   curl -fsSLO https://nodejs.org/dist/<ver>/SHASUMS256.txt.sig
   gpg --verify SHASUMS256.txt.sig SHASUMS256.txt   # against the Node release keys
   ```

## How to bump the agent packages

One set per agent, under `runtime-deps/<agent>/`. Bump one without touching the others.

1. Edit the **exact** versions in `runtime-deps/<agent>/package.json` (never `^`/`~`/`latest`).
2. Regenerate that agent's lockfile:
   ```sh
   cd internal/airuntime/runtime-deps/<agent> && npm install --package-lock-only --no-audit --no-fund
   ```
3. Commit both files. The new lockfile sha changes `Manifest.LockfileSHA256`, so
   existing installs become detectable as stale (a future "update available" cue).
4. The ACP adapter is `@agentclientprotocol/claude-agent-acp` (formerly
   `@zed-industries/claude-agent-acp`); confirm version bumps with the agent owner.

### Claude specifics

- A bump does not reach an existing install: a Mac set up before it keeps the adapter it
  installed. Test mode changes on the old version and on the new one.
- A new chat starts in `auto` (`claudeDialect.StartMode` in `../agent/dialect.go`), so App Lab
  depends on what the adapter does with a mode the chat's model does not offer. 0.70.0 refuses
  `set_mode`, and the chat stays in Manual. 0.85.0 accepts it, runs `acceptEdits` instead
  (`AUTO_MODE_FALLBACK` in `src/session-mode.ts`), and sends `current_mode_update` before its
  reply. The manager keeps that reported mode over the one it asked for. After a bump read
  `session-mode.ts` again: the fallback, the mode ids, and whether the update still comes first.
- 0.85.0 also announces the fallback with an "Auto mode unavailable" notice. App Lab does not
  declare `session.notices`, so the notice arrives as reply text.
- The plan card drops every option whose kind ends in `_always` (`toolgrants.go`). What is left
  is "manually approve edits" and "keep planning". The frontend also hides the `exit-plan-*` ids
  (`permissionView.ts`). After a bump compare both with the adapter's ExitPlanMode options
  (`src/permissions/options/tools.ts` in 0.85.0).

### OpenCode specifics

- `opencode-ai` ships the engine as a **native per-platform binary**, declared as an
  optional dependency. `npm ci` downloads only the host's, and the lockfile pins all
  of them — check after a bump that `linux-arm64` is still among them, since that is
  the VentunoQ.
- Node is needed to **install**, not to run: the binary is self-contained. An OpenCode
  install therefore still costs one Node download (~178 MB), and Node is per agent, so
  a user with every agent installed has one copy each.
- The engine reads configuration, plugins and skills from several places outside our
  control. `openCodeProfile.containment` in
  [`../agentauth/profile.go`](../agentauth/profile.go) is what confines it, and every
  line there closes a specific one. **Re-check it at every bump**: a new scan path, or a
  renamed flag, reopens a hole silently — nothing errors when a variable stops being read.
- GitHub Copilot's sign-in drives OpenCode's own login: re-check at every bump the method label
  and the Enter that answers its first question (`openCodeOffered` in
  [`../agentauth/providers.go`](../agentauth/providers.go)), and the `Go to:` / `Enter code:`
  lines `deviceLoginURL` and `deviceLoginCode` read in `internal/app/agentapi.go`. A change
  shows no code, and the panel gives up after 45 seconds.
- Google Gemini's key is injected as `GOOGLE_GENERATIVE_AI_API_KEY` too, because OpenCode
  passes a key on only for a provider with one variable (`KeyEnvs` in `openCodeOffered`).

### Codex specifics

- Two packages, and `@openai/codex` is pinned by us on purpose: the adapter asks for it
  with a caret, so without our own pin a later install would resolve a different engine.
  Bump them together and check the adapter still asks for the version we pin.
- The engine is a **native per-platform binary**, an optional dependency of `@openai/codex`.
  Same check as OpenCode after a bump: `linux-arm64` must still be in the lockfile.
- `codexProfile.containment` confines it with `CODEX_HOME`, which moves the config, the
  credential and `AGENTS.md` at once. Re-check it at every bump, for the same reason.
- The adapter spawns `codex app-server`, which OpenAI marks experimental. A Codex release
  can break the adapter: the lockfile pins both, and a bump means testing a real turn.
- The sign-in is `codex login`, and `codex login --device-auth` on the board, and App Lab reads the
  link and the one-time code out of the lines the CLI prints (`agentauth.ParseLoginLine`). A release that rewords them
  breaks the sign-in screen with no error, so after a bump run that command against a scratch
  `CODEX_HOME` (it prints both without a credential) and check `login_test.go` still matches.
- After a bump, re-check the launch config against the engine instead of the docs. Write it as
  TOML into a scratch `CODEX_HOME/config.toml` and run `codex mcp get arduino-board`: a key it
  understood is echoed back, a misspelt one is **dropped in silence**, and a wrong value is
  refused with the variants it accepts. That is how `default_tools_approval_mode` and
  `tools.<tool>.approval_mode` were confirmed without a credential. A key in the wrong table is
  dropped the same way: Codex reads `web_search` only at the top level, never under `tools`.
- The launch config turns Codex's host features off by name (`codexFeaturesOff` in
  `../agent/dialect.go`). After a bump run `codex features list` against a scratch `CODEX_HOME`:
  a new feature that reaches the host must join the list, and a renamed one must follow it. The
  tools the model is offered show in the request `codex exec` sends to a local
  `model_providers` entry; that is how the shell's removal was checked.
- A deleted chat is archived by the adapter (`deleteSession` calls `threadArchive`) and then
  removed by `codex delete --force <id>`. After a bump check both in a scratch `CODEX_HOME`: the
  CLI must remove the rollout file and the `threads` row, and it still needs `--force` with no
  terminal attached.
- App Lab offers only the adapter's `read-only` mode and starts it with `INITIAL_AGENT_MODE`.
  After a bump check in the adapter's `dist/index.js` that both still exist, and that no new
  mode was added that App Lab should know about.
- The adapter sends Codex's warnings as reply text. On a failed turn the one about falling back
  from WebSockets to HTTPS already holds the turn's error, so App Lab leaves it out by its first
  words (`codexHTTPSFallback` in `../agent/dialect.go`). After a bump send a turn with an invalid
  key from a scratch `CODEX_HOME`: the chat must get the error once, not twice.

## Cadence

- Review on Node security advisories and at least quarterly; track the latest
  Active LTS patch.
- Bump the adapter in lockstep with the ACP integration it is validated against.

## Schema migrations

When `Manifest` fields change incompatibly, bump `manifestSchema` in
`manifest.go`; older manifests are then treated as "needs reinstall".
