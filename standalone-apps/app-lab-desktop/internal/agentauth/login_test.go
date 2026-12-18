package agentauth

import (
	"testing"

	"app-lab-desktop/internal/airuntime"
)

// The lines are what the CLIs actually print, so a reworded release fails here rather than in the UI.
func TestParseLoginLine(t *testing.T) {
	cases := []struct {
		name     string
		agent    airuntime.AgentID
		line     string
		wantURL  string
		wantCode string
	}{
		{"codex link", airuntime.AgentCodex, "   https://auth.openai.com/codex/device", "https://auth.openai.com/codex/device", ""},
		{"codex one-time code", airuntime.AgentCodex, "   PISR-IX2OL", "", "PISR-IX2OL"},
		{"codex prose is neither", airuntime.AgentCodex, "2. Enter this one-time code (expires in 15 minutes)", "", ""},
		{"codex ignores another host", airuntime.AgentCodex, "see https://platform.openai.com/api-keys", "", ""},
		{"claude link", airuntime.AgentClaude, "\x1b[1mhttps://claude.ai/oauth/authorize?code=true\x1b[0m", "https://claude.ai/oauth/authorize?code=true", ""},
		{"claude has no device code", airuntime.AgentClaude, "   PISR-IX2OL", "", ""},
		{"an agent without a sign-in answers neither", airuntime.AgentOpenCode, "https://auth.openai.com/codex/device", "", ""},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			url, code := ParseLoginLine(tc.agent, tc.line)
			if url != tc.wantURL || code != tc.wantCode {
				t.Errorf("ParseLoginLine(%s, %q) = (%q, %q), want (%q, %q)", tc.agent, tc.line, url, code, tc.wantURL, tc.wantCode)
			}
		})
	}
}

func TestLoginCodeRejected(t *testing.T) {
	if !LoginCodeRejected(airuntime.AgentClaude, "\x1b[31mInvalid code\x1b[0m. Please try again") {
		t.Error("Claude's refusal wording no longer matches")
	}
	// Nothing is pasted into a device-code login, so no line of its output may read as a refusal.
	if LoginCodeRejected(airuntime.AgentCodex, "Invalid code") {
		t.Error("codex reported a rejected paste it never asks for")
	}
}
