import { SignIn } from "@clerk/nextjs";
import { Suspense } from "react";

export default function SignInPage() {
  return (
    <div className="min-h-screen bg-winter-hero flex items-center justify-center px-4">
      <Suspense>
        <SignIn />
      </Suspense>
    </div>
  );
}
