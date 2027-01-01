export interface OAuthTokenResponse {
  readonly access_token: string;
  readonly expires_in?: number;
}

interface JwtClaims {
  readonly exp: number;
}

const FALLBACK_LIFETIME_SECONDS = 3000;

export function tokenExpiry(token: string, expiresInSeconds?: number): Date {
  if (expiresInSeconds !== undefined && Number.isFinite(expiresInSeconds) && expiresInSeconds > 0) {
    return new Date(Date.now() + expiresInSeconds * 1000);
  }
  const payload = token.split(".")[1];
  if (payload) {
    try {
      const claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as Partial<JwtClaims>;
      if (typeof claims.exp === "number" && Number.isFinite(claims.exp)) {
        return new Date(claims.exp * 1000);
      }
    } catch {
      return new Date(Date.now() + FALLBACK_LIFETIME_SECONDS * 1000);
    }
  }
  return new Date(Date.now() + FALLBACK_LIFETIME_SECONDS * 1000);
}
