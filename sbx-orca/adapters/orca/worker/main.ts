import type { OrcaWorkerApi } from "orca/worker";
import { DockerPatTokenSource } from "../../../src/auth.js";
import { SbxClient } from "../../../src/client.js";
import { SandboxAuthError } from "../../../src/errors.js";
import { SandboxController } from "../../../src/sandboxes.js";
import { TailscaleApi } from "../../../src/tailscale-api.js";
import { TailscaleService } from "../../../src/tailscale.js";
import { OrcaAuthStore } from "./auth-store.js";

export default async function activate(orca: OrcaWorkerApi): Promise<void> {
  const auth = new OrcaAuthStore(orca);

  function createController(): SandboxController {
    const docker = new SbxClient(new DockerPatTokenSource(
      () => auth.dockerCredentials(),
      (reason) => orca.panels.post("sbx.dockerLoginRequired", { reason }),
    ));
    const tailscale = new TailscaleService({
      api: new TailscaleApi(),
      credentials: () => auth.tailscaleCredentials(),
      events: {
        onLogin: (url, sandboxId) => orca.panels.post("sbx.tailscaleLogin", { url, sandboxId }),
        onConnected: (sandboxId) => orca.panels.post("sbx.tailscaleConnected", { sandboxId }),
      },
    });
    return new SandboxController({
      docker,
      tailscale,
      events: {
        onUpdated: async (sandboxes) => {
          await orca.storage.set("sandboxes", sandboxes);
          orca.panels.post("sbx.updated", { sandboxes });
        },
        onError: (sandboxId, cause) => {
          if (cause instanceof SandboxAuthError) {
            return;
          }
          orca.panels.post("sbx.operationError", {
            sandboxId,
            message: String(cause),
          });
        },
      },
    });
  }

  let controller = createController();

  orca.panels.handle("sbx.auth.status", () => auth.status());

  orca.panels.handle("sbx.auth.configure", async (input, { signal }) => {
    const status = await auth.save(input, signal);
    controller = createController();
    return status;
  });

  orca.panels.handle("sbx.auth.clear", async () => {
    const status = await auth.clear();
    controller = createController();
    return status;
  });

  orca.panels.handle("sbx.refresh", async (_input, { signal }) => {
    await controller.refresh(signal);
    return { ok: true };
  });

  orca.panels.handle("sbx.create", async ({ name, kitRefs, ttlSeconds }, { signal }) => {
    await controller.create({
      name,
      kitRefs: kitRefs.map((ref) => ({ ref })),
      ttlSeconds,
    }, signal);
    return { ok: true };
  });

  orca.panels.handle("sbx.start", async ({ id }, { signal }) => {
    await controller.start(id, signal);
    return { ok: true };
  });

  orca.panels.handle("sbx.stop", async ({ id }, { signal }) => {
    await controller.stop(id, signal);
    return { ok: true };
  });

  orca.panels.handle("sbx.remove", async ({ id }, { signal }) => {
    await controller.remove(id, signal);
    return { ok: true };
  });
}
