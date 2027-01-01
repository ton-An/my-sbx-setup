export interface OAuthTokenResponse {
  readonly access_token: string;
}

interface JwtClaims {
  readonly exp: number;
}

export function tokenExpiry(token: string): Date {
  const payload = token.split(".")[1];
  if (!payload) {
    throw new Error("OAuth access token is not a JWT");
  }
  const claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as JwtClaims;
  return new Date(claims.exp * 1000);
}
