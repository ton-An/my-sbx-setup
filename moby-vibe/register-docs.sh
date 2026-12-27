#!/bin/sh
# Adds Docker's documentation search (MCP, no login) to Claude Code, Codex or
# Vibe, whichever this sandbox has. Runs at every start and changes nothing when
# the server is already there. Always exits 0: without it, the docker-docs skill
# reads docs.docker.com instead.
url=https://ai-backend-service.docker.com/mcp
HOME=${HOME:-/home/agent}
export HOME PATH="$HOME/.local/bin:/usr/local/bin:$PATH"

if command -v claude >/dev/null 2>&1; then
  if ! grep -q '"docker-docs"' "$HOME/.claude.json" 2>/dev/null; then
    timeout 60 claude mcp add --scope user --transport http docker-docs "$url" ||
      echo "moby: couldn't add docker-docs to Claude Code" >&2
  fi
fi

if command -v codex >/dev/null 2>&1; then
  cfg=$HOME/.codex/config.toml
  if ! grep -q '^\[mcp_servers\.docker-docs\]' "$cfg" 2>/dev/null; then
    mkdir -p "$HOME/.codex" &&
      printf '\n[mcp_servers.docker-docs]\nurl = "%s"\n' "$url" >> "$cfg" ||
      echo "moby: couldn't add docker-docs to Codex" >&2
  fi
fi

if command -v vibe >/dev/null 2>&1; then
  cfg=$HOME/.vibe/config.toml
  if ! grep -q '^name = "docker-docs"$' "$cfg" 2>/dev/null; then
    mkdir -p "$HOME/.vibe" &&
      printf '\n[[mcp_servers]]\nname = "docker-docs"\ntransport = "streamable-http"\nurl = "%s"\n' "$url" >> "$cfg" ||
      echo "moby: couldn't add docker-docs to Vibe" >&2
  fi
fi
exit 0
