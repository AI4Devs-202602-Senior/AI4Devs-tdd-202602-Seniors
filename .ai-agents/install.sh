#!/usr/bin/env bash
# Re-create the per-IDE symlinks that point at the canonical agent spec.
# Safe to run multiple times.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

mkdir -p .claude/commands .claude/agents .github/prompts .cursor/commands

declare -a LINKS=(
  ".claude/commands/tdd_jest.md|../../.ai-agents/tdd_jest.md"
  ".claude/agents/tdd-jest.md|../../.ai-agents/tdd_jest.md"
  ".github/prompts/tdd_jest.prompt.md|../../.ai-agents/tdd_jest.md"
  ".cursor/commands/tdd_jest.md|../../.ai-agents/tdd_jest.md"
)

for entry in "${LINKS[@]}"; do
  link="${entry%%|*}"
  target="${entry##*|}"
  rm -f "$link"
  ln -s "$target" "$link"
  echo "linked: $link -> $target"
done

echo ""
echo "Done. Canonical agent spec: .ai-agents/tdd_jest.md"
echo "Edit that single file to update all IDE entry points."
