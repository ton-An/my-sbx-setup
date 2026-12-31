const API = "https://public-api.docker.com";

let cachedToken;

async function token(cfg) {
  if (cachedToken) {
    return cachedToken;
  }
  const response = await fetch("https://hub.docker.com/v2/users/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ username: cfg.dockerUsername, password: cfg.dockerPat }),
  });
  if (!response.ok) {
    throw new Error(`Docker Hub login failed: HTTP ${response.status}`);
  }
  const body = await response.json();
  cachedToken = body.token;
  return cachedToken;
}

async function api(cfg, method, path, body) {
  const response = await fetch(`${API}${path}`, {
    method,
    headers: {
      authorization: `Bearer ${await token(cfg)}`,
      "content-type": "application/json",
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) {
    throw new Error(`Docker API ${method} ${path} failed: HTTP ${response.status} ${await response.text()}`);
  }
  if (response.status === 204) {
    return null;
  }
  return response.json();
}

export async function listSandboxes(cfg) {
  const data = await api(cfg, "GET", "/v0/sandboxes");
  return data.sandboxes ?? data.items ?? data;
}

export async function createSandbox(cfg, { name, kitRefs, environment, timeoutSeconds }) {
  return api(cfg, "POST", "/v0/sandboxes", {
    displayName: name,
    kits: kitRefs,
    environment,
    timeoutSeconds,
    onTimeout: "stop",
  });
}

export async function startSandbox(cfg, id) {
  return api(cfg, "POST", `/v0/sandboxes/${encodeURIComponent(id)}/start`);
}

export async function stopSandbox(cfg, id) {
  return api(cfg, "POST", `/v0/sandboxes/${encodeURIComponent(id)}/stop`);
}

export async function deleteSandbox(cfg, id) {
  return api(cfg, "DELETE", `/v0/sandboxes/${encodeURIComponent(id)}`);
}
