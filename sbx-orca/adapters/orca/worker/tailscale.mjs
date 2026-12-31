export async function mintEphemeralKey(cfg, tag = "tag:sandbox") {
  const basic = Buffer.from(`${cfg.tailscaleClientId}:${cfg.tailscaleClientSecret}`).toString("base64");
  const tokenResponse = await fetch("https://api.tailscale.com/api/v2/oauth/token", {
    method: "POST",
    headers: {
      authorization: `Basic ${basic}`,
      "content-type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  });
  if (!tokenResponse.ok) {
    throw new Error(`Tailscale OAuth token failed: HTTP ${tokenResponse.status}`);
  }
  const { access_token: token } = await tokenResponse.json();

  const response = await fetch(
    `https://api.tailscale.com/api/v2/tailnet/${encodeURIComponent(cfg.tailnet)}/keys`,
    {
      method: "POST",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        capabilities: {
          devices: {
            create: {
              reusable: false,
              ephemeral: true,
              preauthorized: true,
              tags: [tag],
            },
          },
        },
      }),
    },
  );
  if (!response.ok) {
    throw new Error(`Tailscale key mint failed: HTTP ${response.status} ${await response.text()}`);
  }
  return response.json();
}
