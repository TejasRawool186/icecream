/**
 * /verify-email — shown when a user logs in but email_verified is false.
 *
 * With Auth0 OTP flow (Identifier First profile):
 * - After signup, Auth0 sends an OTP to the user's email.
 * - Auth0 Universal Login handles OTP entry — it stays on the Auth0-hosted page.
 * - Only after successful OTP entry does Auth0 redirect to /auth/callback.
 * - If the user somehow lands here with email_verified=false, they need to
 *   re-initiate the login (which will trigger the OTP screen again).
 *
 * This page is a safety net — in normal OTP flow users never reach the app
 * unverified because Auth0 blocks the callback until OTP is complete.
 */

import Link from "next/link";
import { auth0 } from "@/lib/auth0";
import { Snowflake, Mail, RefreshCw } from "lucide-react";

export default async function VerifyEmailPage() {
  const session = await auth0.getSession();
  const email = session?.user?.email ?? "your email";
  const isGoogle =
    session?.user?.sub?.startsWith("google-oauth2|") ?? false;

  // Google users are always verified — redirect them home
  if (isGoogle || session?.user?.email_verified) {
    // Can't redirect from server component directly in this context;
    // the middleware handles redirects. Show a brief message.
    return (
      <div className="min-h-screen bg-winter-hero flex items-center justify-center px-4">
        <div className="text-center space-y-4">
          <div className="text-5xl">✅</div>
          <p className="font-heading font-bold text-arctic text-xl">
            Email already verified.
          </p>
          <Link href="/dashboard" className="btn-ice-pill inline-flex px-6 py-2 text-sm">
            Go to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-winter-hero flex items-center justify-center px-4">
      <div className="w-full max-w-md bg-surface-modal rounded-2xl shadow-modal border border-border-ice p-8 text-center space-y-6">
        {/* Logo */}
        <div className="flex items-center justify-center gap-2">
          <Snowflake className="w-6 h-6 text-arctic" aria-hidden="true" />
          <span className="font-heading font-bold text-xl text-arctic">ICECREAM</span>
        </div>

        {/* Icon */}
        <div className="w-16 h-16 rounded-full bg-sky/20 flex items-center justify-center mx-auto">
          <Mail className="w-8 h-8 text-arctic" aria-hidden="true" />
        </div>

        {/* Heading */}
        <div>
          <h1 className="font-heading font-bold text-2xl text-text-primary">
            Check your email
          </h1>
          <p className="text-text-secondary text-sm mt-2 leading-relaxed">
            We sent a one-time code to{" "}
            <span className="font-semibold text-arctic">{email}</span>.
            Enter it on the Auth0 screen to verify your account.
          </p>
        </div>

        {/* What to do */}
        <div className="bg-ice/40 rounded-xl p-4 text-left space-y-2">
          <p className="text-sm font-heading font-semibold text-arctic">
            What to do:
          </p>
          <ol className="text-sm text-text-secondary space-y-1 list-decimal list-inside">
            <li>Open your email inbox</li>
            <li>Find the email from Auth0 / ICECREAM</li>
            <li>Copy the 6-digit code</li>
            <li>Click &ldquo;Continue Sign In&rdquo; below and enter the code</li>
          </ol>
        </div>

        {/* Actions */}
        <div className="space-y-3">
          {/* Re-trigger the login — Auth0 will show the OTP input screen */}
          <a
            href="/auth/login"
            className="btn-ice-pill w-full flex items-center justify-center gap-2 py-3"
          >
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
            Continue Sign In
          </a>

          <p className="text-xs text-text-muted">
            Didn&apos;t receive it? Check your spam folder or{" "}
            <a
              href={`/auth/login?login_hint=${encodeURIComponent(email)}`}
              className="text-arctic underline-offset-2 hover:underline"
            >
              try again
            </a>
            .
          </p>
        </div>

        {/* Back to login */}
        <p className="text-sm text-text-secondary">
          Wrong account?{" "}
          <a href="/auth/logout" className="text-arctic font-medium hover:underline">
            Sign out
          </a>
        </p>
      </div>
    </div>
  );
}
