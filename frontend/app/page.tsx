import Link from "next/link";
import { Snowflake, BookOpen, Trophy, ArrowRight } from "lucide-react";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-winter-hero relative overflow-hidden">
      {/* Decorative snow particles (placeholder for now) */}
      <div className="absolute inset-0 pointer-events-none">
        {/* Add animated snow particles here in next iteration */}
      </div>

      {/* Top Navigation */}
      <nav className="relative z-10 flex items-center justify-between px-6 py-4 max-w-7xl mx-auto">
        <div className="flex items-center gap-2 text-arctic font-heading font-bold text-xl">
          <Snowflake className="w-6 h-6" />
          ICECREAM
        </div>
        <div className="flex items-center gap-6">
          <a
            href="/auth/login"
            className="text-arctic font-body font-medium hover:text-sky transition-colors"
          >
            Login
          </a>
          <a href="/auth/login?screen_hint=signup" className="btn-ice-pill">
            Get Started
          </a>
        </div>
      </nav>

      {/* Hero Section */}
      <main className="relative z-10 max-w-7xl mx-auto px-6 py-24">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          {/* Left: Content */}
          <div>
            <h1 className="font-heading font-bold text-5xl md:text-6xl text-text-primary mb-6 leading-tight">
              Get the scoop on your new project
            </h1>
            <p className="text-xl text-text-secondary mb-8 leading-relaxed">
              Transform documents, websites, and repositories into interactive
              learning experiences. Explore knowledge, complete quizzes, and
              onboard faster than ever.
            </p>
            <div className="flex flex-wrap gap-4">
              <a href="/auth/login?screen_hint=signup" className="btn-ice-pill text-lg px-8 py-3 inline-flex items-center gap-2">
                Start Learning <ArrowRight className="w-5 h-5" />
              </a>
              <a
                href="/auth/login"
                className="inline-flex items-center gap-2 px-8 py-3 rounded-full border-2 border-arctic text-arctic font-heading font-semibold hover:bg-arctic/5 transition-colors"
              >
                Sign In
              </a>
            </div>

            {/* Feature highlights */}
            <div className="mt-12 grid grid-cols-3 gap-6">
              <div className="flex flex-col items-center text-center">
                <div className="w-14 h-14 rounded-full bg-ice flex items-center justify-center mb-3 shadow-icy">
                  <BookOpen className="w-7 h-7 text-arctic" />
                </div>
                <div className="text-sm font-heading font-semibold text-arctic">
                  Explore Knowledge
                </div>
              </div>
              <div className="flex flex-col items-center text-center">
                <div className="w-14 h-14 rounded-full bg-purple/20 flex items-center justify-center mb-3 shadow-icy">
                  <Snowflake className="w-7 h-7 text-purple" />
                </div>
                <div className="text-sm font-heading font-semibold text-arctic">
                  8 Quiz Types
                </div>
              </div>
              <div className="flex flex-col items-center text-center">
                <div className="w-14 h-14 rounded-full bg-orange/20 flex items-center justify-center mb-3 shadow-icy">
                  <Trophy className="w-7 h-7 text-orange" />
                </div>
                <div className="text-sm font-heading font-semibold text-arctic">
                  Track Progress
                </div>
              </div>
            </div>
          </div>

          {/* Right: Illustration placeholder */}
          <div className="relative">
            <div className="card-snow p-12 text-center">
              <div className="text-6xl mb-4">⛄</div>
              <h3 className="font-heading font-bold text-2xl text-arctic mb-2">
                Welcome Winter!
              </h3>
              <p className="text-text-secondary">
                Your journey to understanding starts here.
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* Footer placeholder */}
      <footer className="relative z-10 mt-24 py-8 text-center text-text-secondary text-sm">
        <div className="max-w-7xl mx-auto px-6">
          Built for Winter Hacks 2026 · ICECREAM
        </div>
      </footer>
    </div>
  );
}
