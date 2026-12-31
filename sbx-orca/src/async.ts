export function timeoutSignal(
  signal: AbortSignal | undefined,
  timeoutMs = 30000,
): AbortSignal {
  const timeout = AbortSignal.timeout(timeoutMs);
  return signal ? AbortSignal.any([signal, timeout]) : timeout;
}
