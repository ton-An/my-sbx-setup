#!/usr/bin/python3
import argparse
import asyncio
import copy
import itertools
import json
import logging
import os
import shlex
import shutil
import sys
import tempfile
import uuid
from dataclasses import dataclass
from pathlib import Path
from typing import Any

BRIDGE_VERSION = "1.0.0"
MCP_VERSION = "2026-07-28"
PROTOCOL_VERSION_META = "io.modelcontextprotocol/protocolVersion"
CLIENT_CAPABILITIES_META = "io.modelcontextprotocol/clientCapabilities"
CLIENT_INFO_META = "io.modelcontextprotocol/clientInfo"
SERVER_INFO_META = "io.modelcontextprotocol/serverInfo"
SETUP_METHODS = frozenset(
    {"session/new", "session/load", "session/resume", "session/fork"}
)
LEGACY_CAPABILITY_KEYS = frozenset(
    {"experimental", "logging", "prompts", "resources", "tools", "completions", "tasks"}
)
MODERN_RESULT_KEYS = frozenset({"resultType", "ttlMs", "cacheScope"})
FORWARDED_NOTIFICATIONS = frozenset(
    {
        "notifications/progress",
        "notifications/message",
        "notifications/tools/list_changed",
        "notifications/resources/list_changed",
        "notifications/resources/updated",
        "notifications/prompts/list_changed",
    }
)
BRIDGE_ERROR_CODE = -33000
MAX_FRAME_BYTES = 16 * 1024 * 1024
LOG = logging.getLogger("vibe-acp-cloud")


class RemoteError(Exception):
    def __init__(self, code: int, message: str, data: Any = None) -> None:
        super().__init__(message)
        self.code = code
        self.message = message
        self.data = data


class InnerMcpError(Exception):
    def __init__(self, code: int, message: str, data: Any = None) -> None:
        super().__init__(message)
        self.code = code
        self.message = message
        self.data = data


def error_object(code: int, message: str, data: Any = None) -> dict[str, Any]:
    error: dict[str, Any] = {"code": code, "message": message}
    if data is not None:
        error["data"] = data
    return error


async def read_message(reader: asyncio.StreamReader) -> dict[str, Any] | None:
    while True:
        line = await reader.readline()
        if not line:
            return None
        if not line.strip():
            continue
        value = json.loads(line)
        if not isinstance(value, dict):
            raise TypeError("JSON-RPC frame is not an object")
        return value


class MessageWriter:
    def __init__(self, writer: asyncio.StreamWriter) -> None:
        self.writer = writer
        self.lock = asyncio.Lock()

    async def send(self, message: dict[str, Any]) -> None:
        payload = (
            json.dumps(message, ensure_ascii=False, separators=(",", ":")).encode()
            + b"\n"
        )
        async with self.lock:
            self.writer.write(payload)
            await self.writer.drain()

    async def close(self) -> None:
        self.writer.close()
        try:
            await self.writer.wait_closed()
        except (BrokenPipeError, ConnectionError):
            pass


class IdBridge:
    def __init__(self) -> None:
        self.by_original: dict[Any, Any] = {}
        self.by_translated: dict[Any, Any] = {}

    def add(self, original: Any, translated: Any) -> None:
        self.by_original[original] = translated
        self.by_translated[translated] = original

    def translated(self, original: Any) -> Any:
        return self.by_original.get(original)

    def pop_translated(self, translated: Any) -> Any:
        original = self.by_translated.pop(translated, None)
        if original is not None:
            self.by_original.pop(original, None)
        return original

    def pop_original(self, original: Any) -> Any:
        translated = self.by_original.pop(original, None)
        if translated is not None:
            self.by_translated.pop(translated, None)
        return translated


@dataclass
class Registration:
    id: str
    server_id: str
    name: str
    session_id: str | None = None


@dataclass
class Setup:
    method: str
    registration_ids: list[str]
    session_id: str | None = None


@dataclass(eq=False)
class LogicalRequest:
    peer: "IPCPeer"
    child_id: Any
    registration: Registration
    request_id: str
    method: str
    outer_id: Any = None


class IPCPeer:
    def __init__(
        self, proxy: "Proxy", reader: asyncio.StreamReader, writer: asyncio.StreamWriter
    ) -> None:
        self.proxy = proxy
        self.reader = reader
        self.writer = MessageWriter(writer)
        self.registration: Registration | None = None
        self.tasks: set[asyncio.Task[Any]] = set()
        self.logical: set[LogicalRequest] = set()
        self.closed = False

    async def run(self) -> None:
        try:
            while True:
                message = await read_message(self.reader)
                if message is None:
                    break
                method = message.get("method")
                if method == "hello" and "id" not in message:
                    params = message.get("params") or {}
                    registration_id = params.get("registrationId")
                    registration = self.proxy.registrations.get(registration_id)
                    if registration is None:
                        raise ValueError("IPC hello names an unknown registration")
                    self.registration = registration
                elif method == "mcp/message" and "id" in message:
                    task = asyncio.create_task(self.handle_request(message))
                    self.tasks.add(task)
                    task.add_done_callback(self.tasks.discard)
                elif method == "$/cancel_request" and "id" not in message:
                    await self.handle_cancellation(message.get("params") or {})
        except (asyncio.IncompleteReadError, ConnectionError, BrokenPipeError):
            pass
        except Exception:
            LOG.exception("IPC connection failed")
        finally:
            self.closed = True
            self.proxy.peers.discard(self)
            for logical in list(self.logical):
                await self.proxy.cancel_logical(logical)
            await self.writer.close()

    async def handle_cancellation(self, params: dict[str, Any]) -> None:
        child_id = params.get("requestId")
        for logical in list(self.logical):
            if logical.child_id == child_id:
                await self.proxy.cancel_logical(logical)

    async def handle_request(self, message: dict[str, Any]) -> None:
        child_id = message.get("id")
        if self.registration is None:
            await self.writer.send(
                {
                    "jsonrpc": "2.0",
                    "id": child_id,
                    "error": error_object(-32602, "IPC hello is required"),
                }
            )
            return
        params = message.get("params") or {}
        request_id = params.get("requestId")
        method = params.get("method")
        inner_params = params.get("params")
        if (
            not isinstance(request_id, str)
            or not request_id
            or not isinstance(method, str)
            or not method
        ):
            await self.writer.send(
                {
                    "jsonrpc": "2.0",
                    "id": child_id,
                    "error": error_object(-32602, "requestId and method are required"),
                }
            )
            return
        if inner_params is not None and not isinstance(inner_params, dict):
            await self.writer.send(
                {
                    "jsonrpc": "2.0",
                    "id": child_id,
                    "error": error_object(-32602, "MCP params must be an object"),
                }
            )
            return
        key = (self.registration.server_id, request_id)
        if key in self.proxy.logical_requests:
            await self.writer.send(
                {
                    "jsonrpc": "2.0",
                    "id": child_id,
                    "error": error_object(-32602, "Duplicate active MCP requestId"),
                }
            )
            return
        logical = LogicalRequest(self, child_id, self.registration, request_id, method)
        self.logical.add(logical)
        self.proxy.logical_requests[key] = logical
        acp_params: dict[str, Any] = {
            "serverId": self.registration.server_id,
            "requestId": request_id,
            "method": method,
        }
        if inner_params is not None:
            acp_params["params"] = inner_params
        if self.registration.session_id is not None:
            acp_params["sessionId"] = self.registration.session_id
        try:
            outer_id, future = await self.proxy.new_proxy_request(
                "mcp/message", acp_params
            )
            logical.outer_id = outer_id
            carrier = await future
            await self.writer.send(
                {"jsonrpc": "2.0", "id": child_id, "result": carrier}
            )
        except RemoteError as error:
            await self.writer.send(
                {
                    "jsonrpc": "2.0",
                    "id": child_id,
                    "error": error_object(
                        BRIDGE_ERROR_CODE,
                        error.message,
                        {"acpCode": error.code, "acpData": error.data},
                    ),
                }
            )
        except asyncio.CancelledError:
            await self.writer.send(
                {
                    "jsonrpc": "2.0",
                    "id": child_id,
                    "error": error_object(-32800, "MCP request cancelled"),
                }
            )
        except Exception as error:
            LOG.exception("MCP request failed")
            await self.writer.send(
                {
                    "jsonrpc": "2.0",
                    "id": child_id,
                    "error": error_object(BRIDGE_ERROR_CODE, str(error)),
                }
            )
        finally:
            self.logical.discard(logical)
            self.proxy.logical_requests.pop(key, None)

    async def send_provider_notification(self, params: dict[str, Any]) -> None:
        if self.closed:
            return
        await self.writer.send(
            {
                "jsonrpc": "2.0",
                "method": "mcp/message",
                "params": {
                    "requestId": params.get("requestId"),
                    "method": params.get("method"),
                    "params": params.get("params"),
                },
            }
        )


class Proxy:
    def __init__(self, agent_command: list[str], command_path: str) -> None:
        self.agent_command = agent_command
        self.command_path = command_path
        self.client_writer: MessageWriter | None = None
        self.agent_writer: MessageWriter | None = None
        self.client_requests = IdBridge()
        self.agent_requests = IdBridge()
        self.client_counter = itertools.count(1)
        self.agent_counter = itertools.count(1)
        self.proxy_counter = itertools.count(1)
        self.registration_counter = itertools.count(1)
        self.pending_setups: dict[Any, Setup] = {}
        self.pending_initialize: set[Any] = set()
        self.proxy_pending: dict[Any, asyncio.Future[Any]] = {}
        self.registrations: dict[str, Registration] = {}
        self.logical_requests: dict[tuple[str, str], LogicalRequest] = {}
        self.peers: set[IPCPeer] = set()
        self.tempdir = ""
        self.socket_path = ""
        self.unix_server: asyncio.AbstractServer | None = None

    async def start_ipc(self) -> None:
        self.tempdir = tempfile.mkdtemp(prefix="vac-", dir="/tmp")
        os.chmod(self.tempdir, 0o700)
        self.socket_path = os.path.join(self.tempdir, "s.sock")
        self.unix_server = await asyncio.start_unix_server(
            self.accept_peer, path=self.socket_path, limit=MAX_FRAME_BYTES
        )
        os.chmod(self.socket_path, 0o600)

    async def accept_peer(
        self, reader: asyncio.StreamReader, writer: asyncio.StreamWriter
    ) -> None:
        peer = IPCPeer(self, reader, writer)
        self.peers.add(peer)
        await peer.run()

    async def new_proxy_request(
        self, method: str, params: dict[str, Any]
    ) -> tuple[Any, asyncio.Future[Any]]:
        if self.client_writer is None:
            raise ConnectionError("ACP client is not connected")
        request_id = f"p{next(self.proxy_counter)}"
        future = asyncio.get_running_loop().create_future()
        self.proxy_pending[request_id] = future
        try:
            await self.client_writer.send(
                {"jsonrpc": "2.0", "id": request_id, "method": method, "params": params}
            )
        except Exception:
            self.proxy_pending.pop(request_id, None)
            raise
        return request_id, future

    async def cancel_logical(self, logical: LogicalRequest) -> None:
        if logical.outer_id is None or self.client_writer is None:
            return
        future = self.proxy_pending.get(logical.outer_id)
        if future is not None and not future.done():
            future.cancel()
            try:
                await self.client_writer.send(
                    {
                        "jsonrpc": "2.0",
                        "method": "$/cancel_request",
                        "params": {"requestId": logical.outer_id},
                    }
                )
            except (BrokenPipeError, ConnectionError):
                pass

    def rewrite_setup(self, message: dict[str, Any]) -> Setup | None:
        method = message.get("method")
        params = message.get("params") or {}
        servers = params.get("mcpServers")
        if method not in SETUP_METHODS or not isinstance(servers, list):
            return None
        registration_ids: list[str] = []
        for index, server in enumerate(servers):
            if not isinstance(server, dict) or server.get("type") != "acp":
                continue
            name = server.get("name")
            server_id = server.get("serverId")
            if (
                not isinstance(name, str)
                or not name
                or not isinstance(server_id, str)
                or not server_id
            ):
                raise ValueError("ACP MCP servers require non-empty name and serverId")
            registration_id = f"r{next(self.registration_counter)}-{uuid.uuid4().hex}"
            session_id = (
                params.get("sessionId")
                if method in {"session/load", "session/resume"}
                else None
            )
            registration = Registration(registration_id, server_id, name, session_id)
            self.registrations[registration_id] = registration
            registration_ids.append(registration_id)
            servers[index] = {
                "name": name,
                "command": self.command_path,
                "args": ["--mcp-stdio", self.socket_path, registration_id],
                "env": [],
            }
        if not registration_ids:
            return None
        return Setup(method, registration_ids, params.get("sessionId"))

    def complete_setup(self, agent_id: Any, message: dict[str, Any]) -> None:
        setup = self.pending_setups.pop(agent_id, None)
        if setup is None:
            return
        if "error" in message:
            for registration_id in setup.registration_ids:
                self.registrations.pop(registration_id, None)
            return
        result = message.get("result") or {}
        session_id = result.get("sessionId") or setup.session_id
        for registration_id in setup.registration_ids:
            registration = self.registrations.get(registration_id)
            if registration is not None and isinstance(session_id, str):
                registration.session_id = session_id

    async def handle_client_message(self, message: dict[str, Any]) -> None:
        method = message.get("method")
        if method is None and "id" in message:
            request_id = message["id"]
            future = self.proxy_pending.pop(request_id, None)
            if future is not None:
                if future.done():
                    return
                if "error" in message:
                    error = message["error"] or {}
                    future.set_exception(
                        RemoteError(
                            error.get("code", -32603),
                            error.get("message", "ACP request failed"),
                            error.get("data"),
                        )
                    )
                else:
                    future.set_result(message.get("result"))
                return
            original = self.agent_requests.pop_translated(request_id)
            if original is not None and self.agent_writer is not None:
                outgoing = copy.deepcopy(message)
                outgoing["id"] = original
                await self.agent_writer.send(outgoing)
            return
        if self.agent_writer is None:
            raise ConnectionError("Vibe ACP is not connected")
        if method is not None and "id" in message:
            original = message["id"]
            translated = f"c{next(self.client_counter)}"
            outgoing = copy.deepcopy(message)
            setup = self.rewrite_setup(outgoing)
            outgoing["id"] = translated
            self.client_requests.add(original, translated)
            if setup is not None:
                self.pending_setups[translated] = setup
            if method == "initialize":
                self.pending_initialize.add(translated)
            await self.agent_writer.send(outgoing)
            return
        if method == "$/cancel_request":
            params = message.get("params") or {}
            request_id = params.get("requestId")
            future = self.proxy_pending.get(request_id)
            if future is not None:
                if not future.done():
                    future.cancel()
                return
            translated = self.client_requests.translated(request_id)
            if translated is not None:
                outgoing = copy.deepcopy(message)
                outgoing["params"] = dict(params)
                outgoing["params"]["requestId"] = translated
                await self.agent_writer.send(outgoing)
            return
        await self.agent_writer.send(copy.deepcopy(message))

    async def handle_agent_message(self, message: dict[str, Any]) -> None:
        method = message.get("method")
        if method is None and "id" in message:
            translated = message["id"]
            original = self.client_requests.pop_translated(translated)
            if original is None or self.client_writer is None:
                return
            self.complete_setup(translated, message)
            outgoing = copy.deepcopy(message)
            if translated in self.pending_initialize:
                self.pending_initialize.discard(translated)
                result = outgoing.get("result")
                if isinstance(result, dict):
                    capabilities = result.setdefault(
                        "agentCapabilities", {}
                    ).setdefault("mcpCapabilities", {})
                    capabilities["acp"] = True
            outgoing["id"] = original
            await self.client_writer.send(outgoing)
            return
        if self.client_writer is None:
            raise ConnectionError("ACP client is not connected")
        if method is not None and "id" in message:
            original = message["id"]
            translated = f"a{next(self.agent_counter)}"
            outgoing = copy.deepcopy(message)
            outgoing["id"] = translated
            self.agent_requests.add(original, translated)
            await self.client_writer.send(outgoing)
            return
        if method == "mcp/message" and "id" not in message:
            params = message.get("params") or {}
            key = (params.get("serverId"), params.get("requestId"))
            logical = self.logical_requests.get(key)
            if logical is not None:
                await logical.peer.send_provider_notification(params)
            return
        if method == "$/cancel_request":
            params = message.get("params") or {}
            translated = self.agent_requests.translated(params.get("requestId"))
            if translated is not None:
                outgoing = copy.deepcopy(message)
                outgoing["params"] = dict(params)
                outgoing["params"]["requestId"] = translated
                await self.client_writer.send(outgoing)
            return
        await self.client_writer.send(copy.deepcopy(message))

    async def close(self) -> None:
        for future in self.proxy_pending.values():
            if not future.done():
                future.cancel()
        self.proxy_pending.clear()
        for peer in list(self.peers):
            await peer.writer.close()
        self.peers.clear()
        if self.unix_server is not None:
            self.unix_server.close()
            await self.unix_server.wait_closed()
        if self.tempdir:
            shutil.rmtree(self.tempdir, ignore_errors=True)


@dataclass
class ChildRequest:
    vibe_id: Any
    ipc_id: Any
    request_id: str
    method: str
    future: asyncio.Future[Any] | None = None


class StdioBridge:
    def __init__(self, socket_path: str, registration_id: str) -> None:
        self.socket_path = socket_path
        self.registration_id = registration_id
        self.vibe_writer: MessageWriter | None = None
        self.ipc_writer: MessageWriter | None = None
        self.ipc_reader: asyncio.StreamReader | None = None
        self.counter = itertools.count(1)
        self.pending: dict[Any, asyncio.Future[Any]] = {}
        self.by_vibe_id: dict[Any, ChildRequest] = {}
        self.by_request_id: dict[str, ChildRequest] = {}
        self.client_info: dict[str, Any] = {
            "name": "vibe-acp-cloud",
            "version": BRIDGE_VERSION,
        }
        self.tasks: set[asyncio.Task[Any]] = set()

    async def handle_ipc(self) -> None:
        assert self.ipc_reader is not None
        while True:
            message = await read_message(self.ipc_reader)
            if message is None:
                return
            method = message.get("method")
            if method is None and "id" in message:
                future = self.pending.pop(message["id"], None)
                if future is None or future.done():
                    continue
                if "error" in message:
                    error = message["error"] or {}
                    future.set_exception(
                        RemoteError(
                            error.get("code", BRIDGE_ERROR_CODE),
                            error.get("message", "Bridge request failed"),
                            error.get("data"),
                        )
                    )
                else:
                    future.set_result(message.get("result"))
            elif method == "mcp/message" and "id" not in message:
                params = message.get("params") or {}
                logical = self.by_request_id.get(params.get("requestId"))
                inner_method = params.get("method")
                if (
                    logical is not None
                    and inner_method in FORWARDED_NOTIFICATIONS
                    and self.vibe_writer is not None
                ):
                    await self.vibe_writer.send(
                        {
                            "jsonrpc": "2.0",
                            "method": inner_method,
                            "params": params.get("params") or {},
                        }
                    )

    def modern_params(self, params: dict[str, Any] | None) -> dict[str, Any]:
        source = copy.deepcopy(params) if isinstance(params, dict) else {}
        meta = source.get("_meta") if isinstance(source.get("_meta"), dict) else {}
        meta = dict(meta)
        for key in (PROTOCOL_VERSION_META, CLIENT_CAPABILITIES_META, CLIENT_INFO_META):
            meta.pop(key, None)
        meta.update(
            {
                PROTOCOL_VERSION_META: MCP_VERSION,
                CLIENT_CAPABILITIES_META: {},
                CLIENT_INFO_META: self.client_info,
            }
        )
        source["_meta"] = meta
        return source

    async def modern_request(
        self, logical: ChildRequest, method: str, params: dict[str, Any] | None
    ) -> Any:
        if self.ipc_writer is None:
            raise ConnectionError("IPC is not connected")
        future = asyncio.get_running_loop().create_future()
        logical.future = future
        self.pending[logical.ipc_id] = future
        try:
            await self.ipc_writer.send(
                {
                    "jsonrpc": "2.0",
                    "id": logical.ipc_id,
                    "method": "mcp/message",
                    "params": {
                        "requestId": logical.request_id,
                        "method": method,
                        "params": self.modern_params(params),
                    },
                }
            )
            return await future
        finally:
            self.pending.pop(logical.ipc_id, None)
            logical.future = None

    def unwrap(self, carrier: Any) -> Any:
        if not isinstance(carrier, dict):
            raise InnerMcpError(
                -32603, "MCP-over-ACP returned an invalid outcome carrier"
            )
        if "result" in carrier:
            result = carrier["result"]
            if (
                isinstance(result, dict)
                and result.get("resultType") == "input_required"
            ):
                raise InnerMcpError(
                    -32603,
                    "Interactive MCP input requests are not supported by this bridge",
                )
            return result
        if "error" in carrier:
            error = carrier["error"] or {}
            raise InnerMcpError(
                error.get("code", -32603),
                error.get("message", "MCP request failed"),
                error.get("data"),
            )
        raise InnerMcpError(-32603, "MCP-over-ACP outcome has neither result nor error")

    def legacy_result(self, result: Any) -> Any:
        if not isinstance(result, dict):
            return result
        return {
            key: value for key, value in result.items() if key not in MODERN_RESULT_KEYS
        }

    def initialize_result(
        self, requested: dict[str, Any], discovered: Any
    ) -> dict[str, Any]:
        if not isinstance(discovered, dict):
            raise InnerMcpError(-32603, "server/discover returned an invalid result")
        modern_capabilities = discovered.get("capabilities") or {}
        capabilities = {
            key: value
            for key, value in modern_capabilities.items()
            if key in LEGACY_CAPABILITY_KEYS
        }
        meta = discovered.get("_meta") or {}
        server_info = meta.get(SERVER_INFO_META) if isinstance(meta, dict) else None
        if not isinstance(server_info, dict):
            server_info = {"name": "vibe-acp-cloud", "version": BRIDGE_VERSION}
        result: dict[str, Any] = {
            "protocolVersion": requested.get("protocolVersion", "2025-11-25"),
            "capabilities": capabilities,
            "serverInfo": server_info,
        }
        if discovered.get("instructions") is not None:
            result["instructions"] = discovered["instructions"]
        return result

    async def handle_vibe_request(self, message: dict[str, Any]) -> None:
        vibe_id = message.get("id")
        method = message.get("method")
        params = message.get("params") or {}
        if method == "ping":
            await self.vibe_writer.send({"jsonrpc": "2.0", "id": vibe_id, "result": {}})
            return
        ipc_id = f"i{next(self.counter)}"
        request_id = uuid.uuid4().hex
        modern_method = "server/discover" if method == "initialize" else method
        logical = ChildRequest(vibe_id, ipc_id, request_id, modern_method)
        self.by_vibe_id[vibe_id] = logical
        self.by_request_id[request_id] = logical
        try:
            if method == "initialize":
                info = params.get("clientInfo")
                if isinstance(info, dict):
                    self.client_info = info
                carrier = await self.modern_request(logical, modern_method, None)
                discovered = self.unwrap(carrier)
                result = self.initialize_result(params, discovered)
            else:
                carrier = await self.modern_request(logical, modern_method, params)
                result = self.legacy_result(self.unwrap(carrier))
            await self.vibe_writer.send(
                {"jsonrpc": "2.0", "id": vibe_id, "result": result}
            )
        except InnerMcpError as error:
            await self.vibe_writer.send(
                {
                    "jsonrpc": "2.0",
                    "id": vibe_id,
                    "error": error_object(error.code, error.message, error.data),
                }
            )
        except RemoteError as error:
            code = -32800 if error.code == -32800 else BRIDGE_ERROR_CODE
            await self.vibe_writer.send(
                {
                    "jsonrpc": "2.0",
                    "id": vibe_id,
                    "error": error_object(code, error.message, error.data),
                }
            )
        except asyncio.CancelledError:
            if self.ipc_writer is not None:
                await self.ipc_writer.send(
                    {
                        "jsonrpc": "2.0",
                        "method": "$/cancel_request",
                        "params": {"requestId": ipc_id},
                    }
                )
            await self.vibe_writer.send(
                {
                    "jsonrpc": "2.0",
                    "id": vibe_id,
                    "error": error_object(-32800, "MCP request cancelled"),
                }
            )
        except Exception as error:
            LOG.exception("Stdio translation failed")
            await self.vibe_writer.send(
                {
                    "jsonrpc": "2.0",
                    "id": vibe_id,
                    "error": error_object(BRIDGE_ERROR_CODE, str(error)),
                }
            )
        finally:
            self.by_vibe_id.pop(vibe_id, None)
            self.by_request_id.pop(request_id, None)

    async def handle_vibe(self, reader: asyncio.StreamReader) -> None:
        while True:
            message = await read_message(reader)
            if message is None:
                return
            method = message.get("method")
            if method is not None and "id" in message:
                task = asyncio.create_task(self.handle_vibe_request(message))
                self.tasks.add(task)
                task.add_done_callback(self.tasks.discard)
            elif method == "notifications/cancelled":
                params = message.get("params") or {}
                logical = self.by_vibe_id.get(params.get("requestId"))
                if logical is not None and logical.future is not None:
                    logical.future.cancel()

    async def run(
        self, vibe_reader: asyncio.StreamReader, vibe_writer: asyncio.StreamWriter
    ) -> None:
        self.vibe_writer = MessageWriter(vibe_writer)
        self.ipc_reader, ipc_writer = await asyncio.open_unix_connection(
            self.socket_path, limit=MAX_FRAME_BYTES
        )
        self.ipc_writer = MessageWriter(ipc_writer)
        await self.ipc_writer.send(
            {
                "jsonrpc": "2.0",
                "method": "hello",
                "params": {"registrationId": self.registration_id},
            }
        )
        ipc_task = asyncio.create_task(self.handle_ipc())
        vibe_task = asyncio.create_task(self.handle_vibe(vibe_reader))
        done, pending = await asyncio.wait(
            {ipc_task, vibe_task}, return_when=asyncio.FIRST_COMPLETED
        )
        for task in pending:
            task.cancel()
        await asyncio.gather(*pending, return_exceptions=True)
        for task in self.tasks:
            task.cancel()
        await asyncio.gather(*self.tasks, return_exceptions=True)
        for future in self.pending.values():
            if not future.done():
                future.cancel()
        await self.ipc_writer.close()
        await self.vibe_writer.close()
        for task in done:
            exception = task.exception()
            if exception is not None:
                raise exception


async def stdio_streams() -> tuple[asyncio.StreamReader, asyncio.StreamWriter]:
    loop = asyncio.get_running_loop()
    reader = asyncio.StreamReader(limit=MAX_FRAME_BYTES)
    protocol = asyncio.StreamReaderProtocol(reader)
    await loop.connect_read_pipe(lambda: protocol, sys.stdin)
    writer_protocol = asyncio.StreamReaderProtocol(asyncio.StreamReader())
    transport, _ = await loop.connect_write_pipe(lambda: writer_protocol, sys.stdout)
    writer = asyncio.StreamWriter(transport, writer_protocol, None, loop)
    return reader, writer


async def run_proxy(agent_command: list[str], command_path: str) -> None:
    if not agent_command:
        raise ValueError("The Vibe ACP command is empty")
    proxy = Proxy(agent_command, command_path)
    await proxy.start_ipc()
    process = await asyncio.create_subprocess_exec(
        *agent_command,
        stdin=asyncio.subprocess.PIPE,
        stdout=asyncio.subprocess.PIPE,
        limit=MAX_FRAME_BYTES,
    )
    assert process.stdin is not None and process.stdout is not None
    client_reader, client_stream_writer = await stdio_streams()
    proxy.client_writer = MessageWriter(client_stream_writer)
    proxy.agent_writer = MessageWriter(process.stdin)

    async def pump(reader: asyncio.StreamReader, handler: Any) -> None:
        while True:
            message = await read_message(reader)
            if message is None:
                return
            await handler(message)

    tasks = [
        asyncio.create_task(pump(client_reader, proxy.handle_client_message)),
        asyncio.create_task(pump(process.stdout, proxy.handle_agent_message)),
    ]
    try:
        done, pending = await asyncio.wait(tasks, return_when=asyncio.FIRST_COMPLETED)
        for task in pending:
            task.cancel()
        await asyncio.gather(*pending, return_exceptions=True)
        for task in done:
            exception = task.exception()
            if exception is not None:
                raise exception
    finally:
        await proxy.agent_writer.close()
        try:
            await asyncio.wait_for(process.wait(), timeout=5)
        except TimeoutError:
            process.terminate()
            try:
                await asyncio.wait_for(process.wait(), timeout=2)
            except TimeoutError:
                process.kill()
                await process.wait()
        await proxy.close()
        await proxy.client_writer.close()


async def run_stdio(socket_path: str, registration_id: str) -> None:
    reader, writer = await stdio_streams()
    bridge = StdioBridge(socket_path, registration_id)
    await bridge.run(reader, writer)


def main() -> None:
    parser = argparse.ArgumentParser(prog="vibe-acp-cloud")
    parser.add_argument(
        "--version", action="version", version=f"vibe-acp-cloud {BRIDGE_VERSION}"
    )
    parser.add_argument(
        "--agent-command", default=os.environ.get("VIBE_ACP_COMMAND", "vibe-acp")
    )
    parser.add_argument("--mcp-stdio", nargs=2, metavar=("SOCKET", "REGISTRATION"))
    args = parser.parse_args()
    logging.basicConfig(
        level=os.environ.get("VIBE_ACP_CLOUD_LOG", "WARNING"),
        format="%(levelname)s:%(name)s:%(message)s",
    )
    if args.mcp_stdio:
        asyncio.run(run_stdio(args.mcp_stdio[0], args.mcp_stdio[1]))
        return
    command_path = str(Path(sys.argv[0]).resolve())
    asyncio.run(run_proxy(shlex.split(args.agent_command), command_path))


if __name__ == "__main__":
    main()
