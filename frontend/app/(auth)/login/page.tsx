import { LoginForm } from "@/components/auth/LoginForm";
import { SnowflakeBg } from "@/components/winter/SnowflakeBg";

export const metadata = {
  title: "Sign In — ICECREAM",
};

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-winter-hero flex items-center justify-center px-4 relative">
      <SnowflakeBg />
      <div className="relative z-10 w-full max-w-md">
        <LoginForm />
      </div>
    </div>
  );
}
