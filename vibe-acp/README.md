# Vibe ACP cloud bridge

`vibe-acp-cloud.py` lets Narwhal cloud sessions use Vibe 3.2.9 without changing the Vibe installation.

Narwhal launches the proxy instead of `vibe-acp`. The proxy starts the unmodified `vibe-acp` and forwards ordinary ACP traffic in both directions. Its initialize response adds `mcpCapabilities.acp: true`.

When Narwhal declares an MCP server with `type: "acp"`, the proxy replaces only that declaration with a stdio MCP server running the same executable in child mode. The child translates Vibe's legacy stdio MCP into MCP 2026-07-28 requests over `mcp/message`. Other HTTP and stdio declarations pass through unchanged.

The proxy and child communicate through a Unix socket inside a random `0700` directory under `/tmp`. The socket is `0600`. No TCP listener, public endpoint, tunnel, or additional network permission is created. The directory is removed on shutdown.

Supported flows include session creation, load, resume and fork; MCP discovery; tool listing and calls; request ID remapping; session attribution; notifications; and cancellation in both directions. Interactive MCP `input_required` results are rejected explicitly rather than approximated.

## Test

```sh
/usr/bin/python3 -m unittest discover -s vibe-acp/tests -p 'test_*.py' -v
uvx ruff check vibe-acp
uvx ruff format --check vibe-acp
```

The tests run the real proxy and child processes against a simulated Narwhal ACP client. They cover discovery, calls, session attribution, passthrough declarations, error translation, socket permissions and cleanup, and bidirectional cancellation.

For protocol logging, set `VIBE_ACP_CLOUD_LOG=DEBUG`. `VIBE_ACP_COMMAND` or `--agent-command` overrides the default `vibe-acp` subprocess command.

A real Narwhal cloud session is still required after the kit is published. The local tests cannot verify Narwhal's private client implementation or Docker cloud provisioning.
