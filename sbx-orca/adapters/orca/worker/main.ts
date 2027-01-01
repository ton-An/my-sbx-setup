import type { OrcaWorkerApi } from "orca/worker";
import { DockerPatTokenSource } from "../../../src/auth.js";
import { SbxClient } from "../../../src/client.js";
import { errorMessage, SandboxAuthError } from "../../../src/errors.js";
import { SandboxController } from "../../../src/sandboxes.js";
import { TailscaleApi } from "../../../src/tailscale-api.js";
import { TailscaleService } from "../../../src/tailscale.js";
import { OrcaAuthStore } from "./auth-store.js";

async function respond<T>(work: () => Promise<T>): Promise<T> {
  try {
    return await work();
  } catch (cause) {
    throw new Error(errorMessage(cause), { cause });
  }
}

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
            message: errorMessage(cause),
          });
        },
        onOperation: (event) => orca.panels.post("sbx.operation", event),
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

  orca.panels.handle("sbx.refresh", (_input, { signal }) => respond(async () => {
    await controller.refresh(signal);
    return { ok: true };
  }));

  orca.panels.handle("sbx.create", ({ name, kitRefs, ttlSeconds }, { signal }) => respond(async () => {
    await controller.create({
      name,
      kitRefs: kitRefs.map((ref) => ({ ref })),
      ttlSeconds,
    }, signal);
    return { ok: true };
  }));

  orca.panels.handle("sbx.start", ({ id }, { signal }) => respond(async () => {
    await controller.start(id, signal);
    return { ok: true };
  }));

  orca.panels.handle("sbx.stop", ({ id }, { signal }) => respond(async () => {
    await controller.stop(id, signal);
    return { ok: true };
  }));

  orca.panels.handle("sbx.remove", ({ id }, { signal }) => respond(async () => {
    await controller.remove(id, signal);
    return { ok: true };
  }));

  orca.panels.handle("sbx.pair", ({ id }, { signal }) => respond(async () => {
    const pairingUrl = await controller.pair(id, signal);
    return { pairingUrl };
  }));
}
