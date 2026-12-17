import { Auth0Client } from "@auth0/nextjs-auth0/server";
import { NextResponse } from "next/server";

export const auth0 = new Auth0Client({
  // Request a JWT access token by specifying the API audience.
  // Required for FastAPI to verify the token via JWKS.
  authorizationParameters: {
    audience: process.env.AUTH0_AUDIENCE,
    scope: "openid profile email",
  },

  // Redirect auth errors (e.g. access_denied for unverified email)
  // to our friendly error page instead of crashing with a 500.
  onCallback: async (error, ctx, _session) => {
    if (error) {
      const baseUrl = ctx.appBaseUrl ?? process.env.APP_BASE_URL ?? "http://localhost:3000";
      const params = new URLSearchParams({
        error: (error as { code?: string }).code ?? "unknown_error",
        error_description: error.message ?? "",
      });
      return NextResponse.redirect(
        new URL(`/auth-error?${params.toString()}`, baseUrl)
      );
    }
    // Returning undefined tells the SDK to proceed with its default behaviour.
    return NextResponse.redirect(
      new URL(ctx.returnTo ?? "/dashboard", ctx.appBaseUrl ?? process.env.APP_BASE_URL ?? "http://localhost:3000")
    );
  },
});
