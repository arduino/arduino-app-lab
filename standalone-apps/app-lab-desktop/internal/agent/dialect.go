package agent

import (
	"encoding/json"
	"fmt"
	"slices"
	"strings"

	"app-lab-desktop/internal/airuntime"
)

// What differs between engines once ACP is subtracted; a nil field means that channel is absent.
type Dialect struct {
	// Nil on an engine that ignores _meta: its policy travels in LaunchConfig instead.
	SessionMeta func(allowedTools []string, boardName string, ws SessionWorkspace) map[string]any
	// Auto-approval matches this string exactly, so another engine's naming approves nothing.
	QualifyTool func(server, tool string) string
	// The configuration the engine reads at startup, as the value of one environment variable.
	LaunchConfig    func(in LaunchInput) (string, error)
	LaunchConfigEnv string
	// The session's scope paragraph, in the FIRST prompt only: repeating it costs ~146 tokens every turn.
	PromptFocus func(ws SessionWorkspace) string
	// For an engine whose instructions setting takes a file path, not text; rel is under the config dir.
	LaunchInstructions func(in LaunchInput) (rel string, data []byte)
	// Its permission request for an MCP tool carries none of the call's arguments; the call's own update does.
	AsksWithoutArguments bool
	// It lists a session from session/new on, before the caller has the id back.
	ListsNewSessions bool
	// Its servers come from the launch config: one sent again in session/new or session/load replaces the client every session shares.
	MCPInLaunchConfig bool
	// Its cancel stops only a run already started: one that lands while the prompt is still being set up is dropped.
	DropsEarlyCancel bool
	// Variables the engine reads at launch besides its config: values the config may only name, and settings it reads from the environment.
	LaunchEnv func(in LaunchInput) map[string]string
	// The session modes App Lab offers, by id; nil offers every mode the engine advertises.
	Modes []string
	// The mode a new chat starts in, where its model offers it; empty keeps the engine's own. A load restores the chat's own pick.
	StartMode string
	// With its shell off it has no way to read a file, so the board server adds read-only tools over the checkouts.
	NoFileReader bool
	// Its session/delete only archives; the engine's CLI then deletes the archive (alone it fails on a session the engine holds).
	ArchivesOnDelete bool
	// Reply text that is the engine's notice about its own transport, never the model's; nil hands on every chunk.
	TransportNotice func(text string) bool
}

// offersMode reports whether App Lab lets a session run in this mode.
func (d Dialect) offersMode(id string) bool { return d.Modes == nil || slices.Contains(d.Modes, id) }

// fallbackMode is where a session goes when it runs in a mode App Lab does not offer.
func (d Dialect) fallbackMode(current string) (string, bool) {
	if current == "" || d.offersMode(current) || len(d.Modes) == 0 {
		return "", false
	}
	return d.Modes[0], true
}

// offeredModes keeps the engine's modes App Lab offers, in the engine's order.
func (d Dialect) offeredModes(modes []AgentMode) []AgentMode {
	if d.Modes == nil {
		return modes
	}
	out := make([]AgentMode, 0, len(modes))
	for _, m := range modes {
		if d.offersMode(m.ID) {
			out = append(out, m)
		}
	}
	return out
}

// The variable the board MCP bearer travels in, for an engine that will not take it inline.
const boardMCPTokenEnv = "ARDUINO_BOARD_MCP_TOKEN"

// Standalone: a dialect reaching its own QualifyTool field would be an initialisation cycle.
func claudeToolName(server, tool string) string   { return fmt.Sprintf("mcp__%s__%s", server, tool) }
func openCodeToolName(server, tool string) string { return server + "_" + tool }
func codexToolName(server, tool string) string    { return fmt.Sprintf("mcp.%s.%s", server, tool) }

// The adapter reads session options from _meta; the matching CLI flags are ignored.
var claudeDialect = Dialect{
	SessionMeta: claudeSessionMeta,
	QualifyTool: claudeToolName,
	// Product choice: a new chat starts in Auto, as in Claude Desktop.
	StartMode: "auto",
}

// OpenCode discards _meta without an error, so everything it would have carried moves to the config.
var openCodeDialect = Dialect{
	SessionMeta:          nil,
	QualifyTool:          openCodeToolName,
	LaunchConfig:         openCodeLaunchConfig,
	LaunchConfigEnv:      "OPENCODE_CONFIG_CONTENT",
	PromptFocus:          workspaceFocus,
	LaunchInstructions:   openCodeInstructions,
	AsksWithoutArguments: true,
	ListsNewSessions:     true,
	MCPInLaunchConfig:    true,
	DropsEarlyCancel:     true,
}

// AGENTS.md is the first file the engine reads, so writing it also shadows the user's ~/.claude/CLAUDE.md.
func openCodeInstructions(in LaunchInput) (string, []byte) {
	return "AGENTS.md", []byte(chatOutputStyle + "\n\n" + boardKnowledgeFor(in.BoardName) + "\n")
}

// The adapter reads a JSON object from CODEX_CONFIG and hands it to Codex over its own config file.
var codexDialect = Dialect{
	SessionMeta:        nil,
	QualifyTool:        codexToolName,
	LaunchConfig:       codexLaunchConfig,
	LaunchConfigEnv:    "CODEX_CONFIG",
	PromptFocus:        codexWorkspaceFocus,
	LaunchInstructions: codexInstructions,
	LaunchEnv:          codexEnv,
	// Measured on codex-acp 1.12.0: its MCP permission request has an empty title and no input, and a cancel sent right after the prompt is lost.
	AsksWithoutArguments: true,
	DropsEarlyCancel:     true,
	MCPInLaunchConfig:    true,
	// The adapter's other modes approve on the user's behalf ("agent") or never ask ("agent-full-access").
	Modes:        []string{codexAskMode},
	NoFileReader: true,
	// codex-acp 1.12.0 answers session/delete with thread/archive.
	ArchivesOnDelete: true,
	TransportNotice:  codexTransportNotice,
}

// The adapter's mode that asks the client before anything leaves the sandbox; it sends the mode's policy with every turn.
const codexAskMode = "read-only"

// codex-acp 1.12.0 sends this Codex warning as reply text, and on a failed turn it already holds the error the turn then reports.
const codexHTTPSFallback = "Warning: Falling back from WebSockets to HTTPS transport."

func codexTransportNotice(text string) bool {
	return strings.HasPrefix(strings.TrimSpace(text), codexHTTPSFallback)
}

// What Codex would otherwise run or reach on the host; App Lab owns board I/O, and files are read through the checkout tools.
var codexFeaturesOff = map[string]bool{
	"shell_tool": false, "unified_exec": false, "view_image": false,
	"computer_use": false, "browser_use": false, "browser_use_external": false, "browser_use_full_cdp_access": false,
	"in_app_browser": false, "in_app_local_automation": false,
	"plugins": false, "remote_plugin": false, "hooks": false, "apps": false, "skill_mcp_dependency_install": false,
	"image_generation": false, "multi_agent": false,
}

// Read from CODEX_HOME rather than the cwd: the mirror is agent-writable, so a file there is not ours.
func codexInstructions(in LaunchInput) (string, []byte) {
	return "AGENTS.md", []byte(chatOutputStyle + "\n\n" + boardKnowledgeFor(in.BoardName) + "\n")
}

func codexEnv(in LaunchInput) map[string]string {
	env := map[string]string{"INITIAL_AGENT_MODE": codexAskMode}
	for _, s := range in.MCPServers {
		env[boardMCPTokenEnv] = s.Token
	}
	return env
}

// Codex takes the bearer as the NAME of a variable: written inline it is refused at deserialization.
func codexLaunchConfig(in LaunchInput) (string, error) {
	cfg := map[string]any{
		// The policy of the one mode App Lab offers, for a turn the adapter sends without its own.
		"approval_policy": "on-request",
		"features":        codexFeaturesOff,
		// Its walk for project AGENTS.md reads the agent-writable mirror; CODEX_HOME's, which is ours, still loads.
		"project_doc_max_bytes": 0,
	}
	if mcp := codexMCP(in.MCPServers); len(mcp) > 0 {
		cfg["mcp_servers"] = mcp
	}
	out, err := json.Marshal(cfg)
	if err != nil {
		return "", fmt.Errorf("agent: build Codex launch config: %w", err)
	}
	return string(out), nil
}

func codexMCP(servers []MCPServer) map[string]any {
	out := make(map[string]any, len(servers))
	for _, s := range servers {
		tools := map[string]any{}
		for _, t := range s.ReadOnlyTools {
			if isNeverAutoApprovable(t) {
				continue // never silently approved, whatever the list says
			}
			// "auto" lets Codex judge by the tool's annotations; App Lab's list decides, as for the other agents.
			tools[t] = map[string]any{"approval_mode": "approve"}
		}
		server := map[string]any{
			"url":                         s.URL,
			"bearer_token_env_var":        boardMCPTokenEnv,
			"default_tools_approval_mode": "prompt",
			"tools":                       tools,
		}
		if s.CallTimeout > 0 {
			server["tool_timeout_sec"] = int(s.CallTimeout.Seconds())
		}
		out[boardMCPServerName] = server
	}
	return out
}

var dialects = map[airuntime.AgentID]Dialect{
	airuntime.AgentClaude:   claudeDialect,
	airuntime.AgentOpenCode: openCodeDialect,
	airuntime.AgentCodex:    codexDialect,
}

// An error, not a default: another engine's naming would disable auto-approval without saying so.
func DialectFor(id airuntime.AgentID) (Dialect, error) {
	d, ok := dialects[id]
	if !ok {
		return Dialect{}, fmt.Errorf("agent: no dialect for %q", id)
	}
	return d, nil
}

// Fixed for the life of the process, which is why the per-session focus is not here.
type LaunchInput struct {
	BoardName  string
	MCPServers []MCPServer
}

// Merged last, so it beats any file — except the listening address, global-scope only and pinned on argv.
func openCodeLaunchConfig(in LaunchInput) (string, error) {
	perm := map[string]any{
		// Denied, not prompted: App Lab owns board I/O. The HTTP API's shell routes need the credential.
		"bash":               "deny", // only a bare deny drops the tool: kept, a command its parser cannot read runs unchecked
		"task":               "deny",
		"webfetch":           "deny",
		"websearch":          "deny",
		"external_directory": map[string]any{"*": "deny"},
	}
	for _, s := range in.MCPServers {
		// Ask by default, then allow the read-only tools by name: the envelope's allowedTools, restated.
		perm[openCodeToolName(boardMCPServerName, "*")] = "ask"
		for _, t := range s.ReadOnlyTools {
			if isNeverAutoApprovable(t) {
				continue // never silently approved, whatever the list says
			}
			perm[openCodeToolName(boardMCPServerName, t)] = "allow"
		}
	}

	cfg := map[string]any{
		"permission": perm,
		// On build only: the global rules are merged after each agent's own, so a global edit rule would let plan mode edit.
		"agent": map[string]any{"build": map[string]any{"permission": map[string]any{"edit": "ask"}}},
		// Stops the user's own ~/.claude/CLAUDE.md being read when our AGENTS.md is absent.
		"disableClaudeCodePrompt": true,
		"server":                  map[string]any{"hostname": "127.0.0.1", "mdns": false},
		// Both start host processes no permission rule reaches; off by default, pinned against an update or a user config.
		"formatter": false,
		"lsp":       false,
	}
	if mcp := openCodeMCP(in.MCPServers); len(mcp) > 0 {
		cfg["mcp"] = mcp
	}
	out, err := json.Marshal(cfg)
	if err != nil {
		return "", fmt.Errorf("agent: build OpenCode launch config: %w", err)
	}
	return string(out), nil
}

func openCodeMCP(servers []MCPServer) map[string]any {
	out := make(map[string]any, len(servers))
	for _, s := range servers {
		server := map[string]any{
			"type":    "remote",
			"url":     s.URL,
			"enabled": true,
			"headers": map[string]string{"Authorization": "Bearer " + s.Token},
		}
		if s.CallTimeout > 0 {
			server["timeout"] = s.CallTimeout.Milliseconds()
		}
		out[boardMCPServerName] = server
	}
	return out
}
