#!/usr/bin/python3
import argparse
import json
import subprocess
import sys


def send(message):
    sys.stdout.write(json.dumps(message, separators=(",", ":")) + "\n")
    sys.stdout.flush()


def read():
    line = sys.stdin.readline()
    return json.loads(line) if line else None


def call(process, request_id, method, params=None):
    message = {"jsonrpc": "2.0", "id": request_id, "method": method}
    if params is not None:
        message["params"] = params
    process.stdin.write(json.dumps(message, separators=(",", ":")) + "\n")
    process.stdin.flush()
    while True:
        line = process.stdout.readline()
        if not line:
            raise RuntimeError("MCP child closed stdout")
        response = json.loads(line)
        if response.get("id") == request_id and "method" not in response:
            return response


def notify(process, method, params=None):
    message = {"jsonrpc": "2.0", "method": method}
    if params is not None:
        message["params"] = params
    process.stdin.write(json.dumps(message, separators=(",", ":")) + "\n")
    process.stdin.flush()


def mcp_session(server, tool_name=None):
    process = subprocess.Popen(
        [server["command"], *server.get("args", [])],
        stdin=subprocess.PIPE,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
        env={},
    )
    result = {}
    try:
        result["initialize"] = call(
            process,
            "initialize",
            "initialize",
            {
                "protocolVersion": "2025-11-25",
                "capabilities": {},
                "clientInfo": {"name": "fake-vibe-mcp", "version": "3.2.9"},
            },
        )
        notify(process, "notifications/initialized", {})
        result["list"] = call(process, "list", "tools/list", {})
        if tool_name is not None:
            result["call"] = call(
                process,
                "call",
                "tools/call",
                {"name": tool_name, "arguments": {"text": "hello"}},
            )
    except (OSError, RuntimeError, ValueError, subprocess.SubprocessError) as error:
        result["exception"] = str(error)
    finally:
        process.terminate()
        try:
            _, stderr = process.communicate(timeout=3)
        except subprocess.TimeoutExpired:
            process.kill()
            _, stderr = process.communicate()
        if stderr:
            result["stderr"] = stderr[-4000:]
    return result


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--discover", action="store_true")
    args = parser.parse_args()
    servers = []
    while True:
        message = read()
        if message is None:
            return
        method = message.get("method")
        if method is None or "id" not in message:
            continue
        request_id = message["id"]
        params = message.get("params") or {}
        if method == "initialize":
            send(
                {
                    "jsonrpc": "2.0",
                    "id": request_id,
                    "result": {
                        "protocolVersion": 1,
                        "agentCapabilities": {
                            "mcpCapabilities": {"http": True, "sse": False}
                        },
                        "agentInfo": {"name": "fake-vibe", "version": "3.2.9"},
                    },
                }
            )
        elif method in {
            "session/new",
            "session/load",
            "session/resume",
            "session/fork",
        }:
            servers = params.get("mcpServers") or []
            discovery = mcp_session(servers[0]) if args.discover and servers else None
            result = {"_meta": {"servers": servers, "discovery": discovery}}
            if method in {"session/new", "session/fork"}:
                result["sessionId"] = "session-1"
            send({"jsonrpc": "2.0", "id": request_id, "result": result})
        elif method == "session/prompt":
            outgoing = {
                "jsonrpc": "2.0",
                "id": request_id,
                "method": "fs/read_text_file",
                "params": {"sessionId": "session-1", "path": "/tmp/probe"},
            }
            send(outgoing)
            while True:
                response = read()
                if response is None:
                    raise RuntimeError("ACP client closed during fs request")
                if response.get("id") == request_id and "method" not in response:
                    fs_response = response
                    break
            tool_name = (params.get("_meta") or {}).get(
                "toolName", "narwhal_channel_post"
            )
            mcp = mcp_session(servers[0], tool_name) if servers else None
            send(
                {
                    "jsonrpc": "2.0",
                    "id": request_id,
                    "result": {
                        "stopReason": "end_turn",
                        "_meta": {"mcp": mcp, "fs": fs_response},
                    },
                }
            )
        else:
            send(
                {
                    "jsonrpc": "2.0",
                    "id": request_id,
                    "error": {"code": -32601, "message": "Method not found"},
                }
            )


if __name__ == "__main__":
    main()
