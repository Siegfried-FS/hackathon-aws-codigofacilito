#!/usr/bin/env bash
# Kiro postToolUse hook: when the agent writes a game rule or a theme, run the tests right away.
# Input: the hook event as JSON on stdin. Exit 0 = fine; any other code shows stderr to the user as a warning.
set -u
event=$(cat)
paths=$(printf '%s' "$event" | node -e '
  let s = ""; process.stdin.on("data", (d) => (s += d)).on("end", () => {
    const i = (JSON.parse(s || "{}").tool_input) || {};
    const all = [i.path, i.file_path, ...(i.operations || []).map((o) => o.path)].filter(Boolean);
    console.log(all.join("\n"));
  });')
printf '%s\n' "$paths" | grep -qE '(^|/)(themes/|backend/src/engine/)' || exit 0
cd "$(git -C "$(dirname "$0")" rev-parse --show-toplevel)" || exit 0
if out=$(NO_COLOR=1 FORCE_COLOR=0 npx vitest run --reporter=dot 2>&1); then
  echo "npm test: $(printf '%s' "$out" | grep -oE 'Tests +[0-9]+ passed' | tr -s ' ')" ; exit 0
fi
printf '%s\n' "$out" | grep -E '×|FAIL|AssertionError|Error:' | head -15 >&2
echo "Las pruebas fallan después de este cambio en una regla o temática. Corrígelo antes de seguir." >&2
exit 1
