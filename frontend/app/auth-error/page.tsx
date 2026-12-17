"use client";

import { useSearchParams } from "next/navigation";
import { Snowflake, AlertCircle } from "lucide-react";
import { Suspense } from "react";

function AuthErrorContent() {
  const params = useSearchParams();
  const error = params.get("error") ?? "unknown_error";
  const description = params.get("error_description") ?? "An authentication error occurred.";

  const isUnverified =
    error === "access_denied" &&
    description.toLowerCase().includes("verif");

  return (
    <div className="min-h-screen bg-winter-hero flex items-center justify-center px-4">
      <div className="w-full max-w-md bg-surface-modal rounded-2xl shadow-modal border border-border-ice p-8 text-center space-y-6">
        <div className="flex items-center justify-center gap-2">
          <Snowflake className="w-6 h-6 text-arctic" aria-hidden="true" />
          <span className="font-heading font-bold text-xl text-arctic">ICECREAM</span>
        </div>

        <div className="w-14 h-14 rounded-full bg-berry/10 flex items-center justify-center mx-auto">
          <AlertCircle className="w-7 h-7 text-berry" aria-hidden="true" />
        </div>

        <div>
          <h1 className="font-heading font-bold text-2xl text-text-primary">
            {isUnverified ? "Email not verified" : "Sign in failed"}
          </h1>
          <p className="text-text-secondary text-sm mt-2 leading-relaxed">
            {isUnverified
              ? "Please verify your email address before signing in. Check your inbox for the verification code."
              : description}
          </p>
        </div>

        <div className="space-y-3">
          {isUnverified ? (
            <>
              <a
                href="/auth/login"
                className="btn-ice-pill w-full flex items-center justify-center py-3"
              >
                Sign In &amp; Enter Code
              </a>
              <p className="text-xs text-text-muted">
                Auth0 will prompt you to enter your verification code.
              </p>
            </>
          ) : (
            <a
              href="/auth/login"
              className="btn-ice-pill w-full flex items-center justify-center py-3"
            >
              Try Again
            </a>
          )}

          <a
            href="/"
            className="block text-sm text-text-secondary hover:text-arctic transition-colors"
          >
            Back to home
          </a>
        </div>

        {process.env.NODE_ENV === "development" && (
          <details className="text-left text-xs text-text-muted border border-border-ice rounded-lg p-3">
            <summary className="cursor-pointer font-mono">Debug info</summary>
            <p className="mt-2 font-mono break-all">error: {error}</p>
            <p className="mt-1 font-mono break-all">description: {description}</p>
          </details>
        )}
      </div>
    </div>
  );
}

export default function AuthErrorPage() {
  return (
    <Suspense>
      <AuthErrorContent />
    </Suspense>
  );
}
