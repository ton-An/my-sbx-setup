export interface KitRef {
  ref: string;
  args: Record<string, string>;
}

const REF_PATTERN = /^(?:oci:\/\/)?[a-z0-9][a-z0-9._-]*(?::[0-9]+)?(?:\/[a-z0-9][a-z0-9._-]*)+(?::[A-Za-z0-9._-]+)?$/;

export function parseKitRef(input: string, args: Record<string, string> = {}): KitRef {
  const ref = input.trim();
  if (!REF_PATTERN.test(ref)) {
    throw new Error(`invalid kit reference: "${input}"`);
  }
  return { ref, args };
}

export function parseKitRefs(inputs: readonly string[]): KitRef[] {
  if (inputs.length === 0) {
    throw new Error("at least one kit reference is required (base workload first)");
  }
  return inputs.map((input) => parseKitRef(input));
}
