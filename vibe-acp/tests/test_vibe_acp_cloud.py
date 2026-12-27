import asyncio
import copy
import json
import os
import stat
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SCRIPT = ROOT / "vibe_acp_cloud.py"
FAKE_AGENT = ROOT / "tests" / "fake_agent.py"
PROTOCOL_VERSION_META = "io.modelcontextprotocol/protocolVersion"
CLIENT_CAPABILITIES_META = "io.modelcontextprotocol/clientCapabilities"
CLIENT_INFO_META = "io.modelcontextprotocol/clientInfo"
SERVER_INFO_META = "io.modelcontextprotocol/serverInfo"


async def child_send(process, message):
    process.stdin.write(json.dumps(message, separators=(",", ":")).encode() + b"\n")
    await process.stdin.drain()


async def child_response(process, request_id):
    while True:
        line = await asyncio.wait_for(process.stdout.readline(), timeout=10)
        if not line:
            raise AssertionError("MCP child closed stdout")
        response = json.loads(line)
        if response.get("id") == request_id and "method" not in response:
            return response


async def child_call(process, request_id, method, params=None):
    message = {"jsonrpc": "2.0", "id": request_id, "method": method}
    if params is not None:
        message["params"] = params
    await child_send(process, message)
    return await child_response(process, request_id)


class NarwhalStub:
    def __init__(
        self,
        tool_error=False,
        input_required=False,
        expected_client="fake-vibe-mcp",
        block_calls=False,
    ):
        self.tool_error = tool_error
        self.input_required = input_required
        self.expected_client = expected_client
        self.block_calls = block_calls
        self.call_started = asyncio.Event()
        self.cancelled = asyncio.Event()
        self.calls = []

    async def handle(self, params):
        self.calls.append(copy.deepcopy(params))
        assert params["serverId"] == "narwhal:test"
        assert isinstance(params["requestId"], str) and params["requestId"]
        method = params["method"]
        inner = params.get("params") or {}
        meta = inner.get("_meta") or {}
        assert meta[PROTOCOL_VERSION_META] == "2026-07-28"
        assert meta[CLIENT_CAPABILITIES_META] == {}
        if self.expected_client is not None:
            assert meta[CLIENT_INFO_META]["name"] == self.expected_client
        if method == "server/discover":
            return {
                "result": {
                    "supportedVersions": ["2026-07-28"],
                    "capabilities": {
                        "tools": {"listChanged": True},
                        "extensions": {"example/modern": {}},
                    },
                    "instructions": "Narwhal tools",
                    "resultType": "complete",
                    "cacheScope": "private",
                    "ttlMs": 0,
                    "_meta": {
                        SERVER_INFO_META: {"name": "narwhal", "version": "0.23.0"}
                    },
                }
            }
        if method == "tools/list":
            return {
                "result": {
                    "tools": [
                        {
                            "name": "narwhal_channel_post",
                            "description": "Post a Narwhal message",
                            "inputSchema": {
                                "type": "object",
                                "properties": {"text": {"type": "string"}},
                            },
                        }
                    ],
                    "resultType": "complete",
                    "cacheScope": "private",
                    "ttlMs": 0,
                }
            }
        if method == "tools/call":
            if self.block_calls:
                self.call_started.set()
                await self.cancelled.wait()
            if self.tool_error:
                return {
                    "error": {
                        "code": -32602,
                        "message": "Unknown tool",
                        "data": {"name": "bad"},
                    }
                }
            if self.input_required:
                return {
                    "result": {
                        "resultType": "input_required",
                        "inputRequests": [],
                        "requestState": {"opaque": True},
                    }
                }
            return {
                "result": {
                    "resultType": "complete",
                    "content": [{"type": "text", "text": "posted"}],
                    "isError": False,
                }
            }
        raise AssertionError(f"Unexpected MCP method {method}")

    def methods(self):
        return [call["method"] for call in self.calls]

    def named(self, method):
        return [call for call in self.calls if call["method"] == method]


class ACPClient:
    def __init__(self, stub, discover=True, agent_command=None):
        self.stub = stub
        self.discover = discover
        self.agent_command = agent_command
        self.process = None
        self.pending = {}
        self.counter = 0
        self.reader_task = None
        self.read_error = None
        self.stderr = ""
        self.request_tasks = set()
        self.notifications = []
        self.mcp_outer_ids = {}

    async def start(self):
        agent_command = self.agent_command or f"{sys.executable} {FAKE_AGENT}"
        if self.discover and self.agent_command is None:
            agent_command += " --discover"
        self.process = await asyncio.create_subprocess_exec(
            sys.executable,
            str(SCRIPT),
            "--agent-command",
            agent_command,
            stdin=asyncio.subprocess.PIPE,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.PIPE,
            limit=16 * 1024 * 1024,
        )
        self.reader_task = asyncio.create_task(self.read_loop())

    async def send(self, message):
        self.process.stdin.write(
            json.dumps(message, separators=(",", ":")).encode() + b"\n"
        )
        await self.process.stdin.drain()

    async def call(self, method, params):
        self.counter += 1
        request_id = self.counter
        future = asyncio.get_running_loop().create_future()
        self.pending[request_id] = future
        await self.send(
            {"jsonrpc": "2.0", "id": request_id, "method": method, "params": params}
        )
        return await asyncio.wait_for(future, timeout=30)

    async def handle_request(self, message):
        method = message["method"]
        if method == "mcp/message":
            try:
                carrier = await self.stub.handle(message.get("params") or {})
                await self.send(
                    {"jsonrpc": "2.0", "id": message["id"], "result": carrier}
                )
            except (
                AssertionError,
                KeyError,
                RuntimeError,
                TypeError,
                ValueError,
            ) as error:
                await self.send(
                    {
                        "jsonrpc": "2.0",
                        "id": message["id"],
                        "error": {"code": -32603, "message": str(error)},
                    }
                )
        elif method == "fs/read_text_file":
            await self.send(
                {"jsonrpc": "2.0", "id": message["id"], "result": {"content": "fs-ok"}}
            )
        else:
            await self.send(
                {
                    "jsonrpc": "2.0",
                    "id": message["id"],
                    "error": {"code": -32601, "message": "Method not found"},
                }
            )

    async def read_loop(self):
        try:
            while True:
                line = await self.process.stdout.readline()
                if not line:
                    return
                message = json.loads(line)
                method = message.get("method")
                if method is not None and "id" in message:
                    if method == "mcp/message":
                        params = message.get("params") or {}
                        self.mcp_outer_ids[
                            (params.get("serverId"), params.get("requestId"))
                        ] = message["id"]
                    task = asyncio.create_task(self.handle_request(message))
                    self.request_tasks.add(task)
                    task.add_done_callback(self.request_tasks.discard)
                elif method is not None:
                    self.notifications.append(message)
                    if method == "$/cancel_request":
                        self.stub.cancelled.set()
                elif "id" in message:
                    future = self.pending.pop(message["id"], None)
                    if future is not None and not future.done():
                        if "error" in message:
                            future.set_exception(AssertionError(message["error"]))
                        else:
                            future.set_result(message.get("result"))
        except (asyncio.LimitOverrunError, ConnectionError, ValueError) as error:
            self.read_error = error
            for future in self.pending.values():
                if not future.done():
                    future.set_exception(error)

    async def close(self):
        if self.process is None:
            return
        self.process.stdin.close()
        await asyncio.wait_for(self.process.wait(), timeout=10)
        if self.reader_task is not None:
            await asyncio.wait_for(self.reader_task, timeout=5)
        for task in self.request_tasks:
            task.cancel()
        await asyncio.gather(*self.request_tasks, return_exceptions=True)
        self.stderr = (await self.process.stderr.read()).decode()
        if os.environ.get("VIBE_ACP_CLOUD_TEST_LOG"):
            print(self.stderr, file=sys.stderr)


class BridgeTest(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.clients = []

    async def asyncTearDown(self):
        for client in self.clients:
            await client.close()
        for client in self.clients:
            self.assertIsNone(client.read_error)

    async def client(self, stub, discover=True):
        client = ACPClient(stub, discover)
        await client.start()
        self.clients.append(client)
        return client

    async def initialize(self, client):
        result = await client.call(
            "initialize",
            {
                "protocolVersion": 1,
                "clientCapabilities": {},
                "clientInfo": {"name": "narwhal-test", "version": "0.23.0"},
            },
        )
        capabilities = result["agentCapabilities"]["mcpCapabilities"]
        self.assertIs(capabilities["acp"], True)
        self.assertIs(capabilities["http"], True)
        self.assertIs(capabilities["sse"], False)
        await client.send(
            {"jsonrpc": "2.0", "method": "notifications/initialized", "params": {}}
        )

    async def test_discovers_and_calls_tool_with_session_attribution(self):
        stub = NarwhalStub()
        client = await self.client(stub)
        await self.initialize(client)
        http_server = {
            "type": "http",
            "name": "docs",
            "url": "https://example.test/mcp",
            "headers": [],
        }
        created = await client.call(
            "session/new",
            {
                "cwd": "/tmp",
                "mcpServers": [
                    {"type": "acp", "name": "narwhal", "serverId": "narwhal:test"},
                    http_server,
                ],
            },
        )
        servers = created["_meta"]["servers"]
        self.assertNotIn("type", servers[0])
        self.assertEqual(servers[0]["name"], "narwhal")
        self.assertTrue(servers[0]["command"].endswith("vibe_acp_cloud.py"))
        self.assertEqual(servers[0]["args"][0], "--mcp-stdio")
        self.assertEqual(servers[1], http_server)
        discovery = created["_meta"]["discovery"]
        self.assertNotIn("exception", discovery)
        self.assertEqual(
            discovery["initialize"]["result"]["serverInfo"],
            {"name": "narwhal", "version": "0.23.0"},
        )
        self.assertEqual(
            discovery["initialize"]["result"]["capabilities"],
            {"tools": {"listChanged": True}},
        )
        self.assertEqual(
            discovery["list"]["result"]["tools"][0]["name"], "narwhal_channel_post"
        )
        self.assertNotIn("resultType", discovery["list"]["result"])
        self.assertEqual(stub.methods(), ["server/discover", "tools/list"])
        self.assertTrue(all("sessionId" not in call for call in stub.calls))
        socket_path = Path(servers[0]["args"][1])
        self.assertEqual(stat.S_IMODE(socket_path.parent.stat().st_mode), 0o700)
        self.assertEqual(stat.S_IMODE(socket_path.stat().st_mode), 0o600)
        prompted = await client.call(
            "session/prompt",
            {
                "sessionId": "session-1",
                "prompt": [{"type": "text", "text": "post"}],
                "_meta": {"toolName": "narwhal_channel_post"},
            },
        )
        meta = prompted["_meta"]
        self.assertEqual(meta["fs"]["result"]["content"], "fs-ok")
        self.assertEqual(
            meta["mcp"]["call"]["result"]["content"],
            [{"type": "text", "text": "posted"}],
        )
        self.assertNotIn("resultType", meta["mcp"]["call"]["result"])
        call = stub.named("tools/call")[0]
        self.assertEqual(call["sessionId"], "session-1")
        self.assertEqual(call["params"]["name"], "narwhal_channel_post")
        self.assertEqual(call["params"]["arguments"], {"text": "hello"})
        await client.close()
        self.assertFalse(socket_path.exists())
        self.assertFalse(socket_path.parent.exists())

    async def test_load_uses_existing_session_id(self):
        stub = NarwhalStub()
        client = await self.client(stub)
        await self.initialize(client)
        loaded = await client.call(
            "session/load",
            {
                "sessionId": "existing-session",
                "cwd": "/tmp",
                "mcpServers": [
                    {"type": "acp", "name": "narwhal", "serverId": "narwhal:test"}
                ],
            },
        )
        self.assertNotIn("sessionId", loaded)
        await client.call(
            "session/prompt",
            {
                "sessionId": "existing-session",
                "prompt": [{"type": "text", "text": "post"}],
            },
        )
        self.assertEqual(stub.named("tools/call")[0]["sessionId"], "existing-session")

    async def test_inner_mcp_error_is_preserved(self):
        stub = NarwhalStub(tool_error=True)
        client = await self.client(stub)
        await self.initialize(client)
        await client.call(
            "session/new",
            {
                "cwd": "/tmp",
                "mcpServers": [
                    {"type": "acp", "name": "narwhal", "serverId": "narwhal:test"}
                ],
            },
        )
        prompted = await client.call(
            "session/prompt",
            {
                "sessionId": "session-1",
                "prompt": [{"type": "text", "text": "post"}],
            },
        )
        error = prompted["_meta"]["mcp"]["call"]["error"]
        self.assertEqual(error["code"], -32602)
        self.assertEqual(error["message"], "Unknown tool")
        self.assertEqual(error["data"], {"name": "bad"})

    async def test_input_required_fails_explicitly(self):
        stub = NarwhalStub(input_required=True)
        client = await self.client(stub)
        await self.initialize(client)
        await client.call(
            "session/new",
            {
                "cwd": "/tmp",
                "mcpServers": [
                    {"type": "acp", "name": "narwhal", "serverId": "narwhal:test"}
                ],
            },
        )
        prompted = await client.call(
            "session/prompt",
            {
                "sessionId": "session-1",
                "prompt": [{"type": "text", "text": "post"}],
            },
        )
        error = prompted["_meta"]["mcp"]["call"]["error"]
        self.assertEqual(error["code"], -32603)
        self.assertIn(
            "Interactive MCP input requests are not supported", error["message"]
        )

    async def test_cancellation_propagates_in_both_directions(self):
        stub = NarwhalStub(block_calls=True)
        client = await self.client(stub)
        await self.initialize(client)
        created = await client.call(
            "session/new",
            {
                "cwd": "/tmp",
                "mcpServers": [
                    {"type": "acp", "name": "narwhal", "serverId": "narwhal:test"}
                ],
            },
        )
        server = created["_meta"]["servers"][0]
        process = await asyncio.create_subprocess_exec(
            server["command"],
            *server["args"],
            stdin=asyncio.subprocess.PIPE,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.PIPE,
            limit=16 * 1024 * 1024,
        )
        try:
            await child_call(
                process,
                "initialize",
                "initialize",
                {
                    "protocolVersion": "2025-11-25",
                    "capabilities": {},
                    "clientInfo": {"name": "fake-vibe-mcp", "version": "3.2.9"},
                },
            )
            await child_send(
                process,
                {"jsonrpc": "2.0", "method": "notifications/initialized", "params": {}},
            )
            await child_send(
                process,
                {
                    "jsonrpc": "2.0",
                    "id": "call-1",
                    "method": "tools/call",
                    "params": {"name": "narwhal_channel_post", "arguments": {}},
                },
            )
            await asyncio.wait_for(stub.call_started.wait(), timeout=5)
            first = stub.named("tools/call")[0]
            first_outer = client.mcp_outer_ids[("narwhal:test", first["requestId"])]
            await child_send(
                process,
                {
                    "jsonrpc": "2.0",
                    "method": "notifications/cancelled",
                    "params": {"requestId": "call-1"},
                },
            )
            first_response = await child_response(process, "call-1")
            self.assertEqual(first_response["error"]["code"], -32800)
            await asyncio.wait_for(stub.cancelled.wait(), timeout=5)
            cancellations = [
                note
                for note in client.notifications
                if note.get("method") == "$/cancel_request"
            ]
            self.assertEqual(cancellations[-1]["params"]["requestId"], first_outer)
            stub.call_started.clear()
            stub.cancelled.clear()
            await child_send(
                process,
                {
                    "jsonrpc": "2.0",
                    "id": "call-2",
                    "method": "tools/call",
                    "params": {"name": "narwhal_channel_post", "arguments": {}},
                },
            )
            await asyncio.wait_for(stub.call_started.wait(), timeout=5)
            second = stub.named("tools/call")[1]
            second_outer = client.mcp_outer_ids[("narwhal:test", second["requestId"])]
            await client.send(
                {
                    "jsonrpc": "2.0",
                    "method": "$/cancel_request",
                    "params": {"requestId": second_outer},
                }
            )
            second_response = await child_response(process, "call-2")
            self.assertEqual(second_response["error"]["code"], -32800)
            stub.cancelled.set()
        finally:
            process.terminate()
            await process.wait()


if __name__ == "__main__":
    unittest.main()
