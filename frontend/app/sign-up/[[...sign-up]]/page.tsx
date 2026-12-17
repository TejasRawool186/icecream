import { SignUp } from "@clerk/nextjs";
import { Suspense } from "react";

export default function SignUpPage() {
  return (
    <div className="min-h-screen bg-winter-hero flex items-center justify-center px-4">
      <Suspense>
        <SignUp />
      </Suspense>
    </div>
  );
}
