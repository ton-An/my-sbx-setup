import json
import subprocess
import sys

CONTEXT_V1 = "com.docker.sandbox/agent-context@1"
CONTEXT_V2 = "com.docker.sandbox/agent-context@2"
PLATFORMS = {"amd64", "arm64"}


def load_descriptors(reference):
    result = subprocess.run(
        ["docker", "manifest", "inspect", "--verbose", reference],
        check=True,
        capture_output=True,
        text=True,
    )
    descriptors = {}
    for item in json.loads(result.stdout):
        platform = item.get("Descriptor", {}).get("platform", {})
        architecture = platform.get("architecture")
        if platform.get("os") != "linux" or architecture not in PLATFORMS:
            continue
        raw = item.get("OCIManifest", {}).get("annotations", {}).get(
            "vnd.docker.sandbox.kit.descriptor"
        )
        if raw:
            descriptors[architecture] = json.loads(raw)
    if set(descriptors) != PLATFORMS:
        raise SystemExit(f"expected kit descriptors for {sorted(PLATFORMS)}")
    return descriptors


def main():
    if len(sys.argv) != 2:
        raise SystemExit("usage: prepare.py MOBY_IMAGE_REFERENCE")
    descriptors = load_descriptors(sys.argv[1])
    normalized = []
    for architecture in sorted(descriptors):
        descriptor = descriptors[architecture]
        capabilities = descriptor.get("capabilities", [])
        retained = [
            capability
            for capability in capabilities
            if capability.get("type") != CONTEXT_V2
        ]
        if len(retained) == len(capabilities):
            raise SystemExit(f"{architecture}: no agent-context@2 entry found")
        if not any(
            capability.get("type") == CONTEXT_V1 for capability in retained
        ):
            raise SystemExit(f"{architecture}: no agent-context@1 entry remains")
        descriptor["capabilities"] = retained
        descriptor["dockerfile"] = "moby-vibe.dockerfile"
        normalized.append(descriptor)
    if normalized[0] != normalized[1]:
        raise SystemExit("platform descriptors differ after conversion")
    json.dump(normalized[0], sys.stdout, separators=(",", ":"))
    sys.stdout.write("\n")


if __name__ == "__main__":
    main()
