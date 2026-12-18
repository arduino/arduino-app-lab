// Reading one agent's login output: each engine words its own, so the patterns live in its profile.

package agentauth

import (
	"regexp"
	"strings"

	"app-lab-desktop/internal/airuntime"
)

var (
	ansiEscapeRe = regexp.MustCompile(`\x1b\[[0-9;]*[a-zA-Z]`)
	urlRe        = regexp.MustCompile(`https?://[^\s'"]+`)
	// The CLI re-prompts after this, so nothing else signals the failure; a server-refused code exits instead.
	claudeInvalidCodeRe = regexp.MustCompile(`(?i)\binvalid code\b`)
	// Printed alone under "Enter this one-time code", e.g. PISR-IX2OL.
	codexDeviceCodeRe = regexp.MustCompile(`^\s*([A-Z0-9]{3,8}-[A-Z0-9]{3,8})\s*$`)

	// An engine's own sign-in to a provider (OpenCode's GitHub Copilot): "Go to: <url>", then "Enter code: <code>".
	deviceURLRe  = regexp.MustCompile(`(?i)go to:\s*(https?://\S+)`)
	deviceCodeRe = regexp.MustCompile(`(?i)enter code:\s*([A-Z0-9]{4}-[A-Z0-9]{4})`)
	cliProblemRe = regexp.MustCompile(`(?i)\b(fail|failed|error)\b`)
)

// CleanLoginLine drops the ANSI escapes and the prompt glyphs an interactive login prints around its text.
func CleanLoginLine(line string) string {
	return strings.TrimSpace(strings.TrimLeft(ansiEscapeRe.ReplaceAllString(line, ""), "│┌└◆◇●■▲◒◐◓◑ "))
}

// DeviceLoginURL is the page of a provider's device login, from a cleaned line.
func DeviceLoginURL(line string) string {
	if m := deviceURLRe.FindStringSubmatch(line); m != nil {
		return strings.TrimRight(m[1], ").,]}>")
	}
	return ""
}

// DeviceLoginCode is the code to type on that page, from a cleaned line.
func DeviceLoginCode(line string) string {
	if m := deviceCodeRe.FindStringSubmatch(line); m != nil {
		return strings.ToUpper(m[1])
	}
	return ""
}

// LoginProblem reports a cleaned line where the CLI says its login went wrong.
func LoginProblem(line string) bool { return cliProblemRe.MatchString(line) }

// ParseLoginLine returns the sign-in URL or the one-time code a line of login output carries.
func ParseLoginLine(agent airuntime.AgentID, line string) (url, code string) {
	sub := subscriptionOf(agent)
	if sub == nil {
		return "", ""
	}
	clean := ansiEscapeRe.ReplaceAllString(line, "")
	for _, u := range urlRe.FindAllString(clean, -1) {
		u = strings.TrimRight(u, ").,]}>")
		for _, hint := range sub.urlHints {
			if strings.Contains(u, hint) {
				return u, ""
			}
		}
	}
	if sub.codeRe != nil {
		if m := sub.codeRe.FindStringSubmatch(clean); m != nil {
			return "", m[1]
		}
	}
	return "", ""
}

// LoginCodeRejected reports a line where the CLI refused the code the user pasted.
func LoginCodeRejected(agent airuntime.AgentID, line string) bool {
	sub := subscriptionOf(agent)
	if sub == nil || sub.codeRejectedRe == nil {
		return false
	}
	return sub.codeRejectedRe.MatchString(ansiEscapeRe.ReplaceAllString(line, ""))
}

func subscriptionOf(agent airuntime.AgentID) *subscriptionLogin {
	p, err := profileFor(agent)
	if err != nil {
		return nil
	}
	return p.subscription
}
