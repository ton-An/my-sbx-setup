export interface OAuthTokenResponse {
  readonly access_token: string;
  readonly expires_in: number;
}

interface JwtClaims {
  readonly exp: number;
}

export function tokenExpiry(token: string, expiresIn: number): Date {
  const payload = token.split(".")[1];
  if (!payload) {
    return new Date(Date.now() + expiresIn * 1000);
  }
  const claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as JwtClaims;
  return new Date(claims.exp * 1000);
}
