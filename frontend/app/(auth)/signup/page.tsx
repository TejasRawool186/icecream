import { SignupForm } from "@/components/auth/SignupForm";
import { SnowflakeBg } from "@/components/winter/SnowflakeBg";

export const metadata = {
  title: "Sign Up — ICECREAM",
};

export default function SignupPage() {
  return (
    <div className="min-h-screen bg-winter-hero flex items-center justify-center px-4 relative">
      <SnowflakeBg />
      <div className="relative z-10 w-full max-w-md">
        <SignupForm />
      </div>
    </div>
  );
}
