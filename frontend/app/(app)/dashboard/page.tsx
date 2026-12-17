import { BookOpen, Layers, Trophy, Zap } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata = {
  title: "Dashboard — ICECREAM",
};

const stats = [
  {
    label: "Sources Uploaded",
    value: "0",
    icon: Layers,
    color: "text-arctic",
    bg: "bg-ice/60",
  },
  {
    label: "Quizzes Completed",
    value: "0",
    icon: BookOpen,
    color: "text-purple",
    bg: "bg-purple/10",
  },
  {
    label: "XP Earned",
    value: "0",
    icon: Zap,
    color: "text-orange",
    bg: "bg-orange/10",
  },
  {
    label: "Achievements",
    value: "0",
    icon: Trophy,
    color: "text-mint",
    bg: "bg-mint/10",
  },
];

export default function DashboardPage() {
  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Page header */}
      <div>
        <h1 className="font-heading font-bold text-3xl text-text-primary">
          Dashboard
        </h1>
        <p className="text-text-secondary mt-1">
          Welcome back! Here&apos;s where your onboarding journey stands.
        </p>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map(({ label, value, icon: Icon, color, bg }) => (
          <Card key={label} variant="flat">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-body text-text-secondary">{label}</p>
                  <p className="text-3xl font-heading font-bold text-text-primary mt-1">
                    {value}
                  </p>
                </div>
                <div className={`p-3 rounded-lg ${bg}`}>
                  <Icon className={`w-5 h-5 ${color}`} aria-hidden="true" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Quick actions */}
      <div>
        <h2 className="font-heading font-semibold text-xl text-text-primary mb-4">
          Get started
        </h2>
        <div className="grid md:grid-cols-3 gap-4">
          <Card variant="default">
            <CardHeader>
              <CardTitle className="text-lg">Upload a Document</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-text-secondary mb-4">
                Add PDFs, DOCX files, or Markdown to begin extracting knowledge.
              </p>
              <a
                href="/sources"
                className="btn-ice-pill text-sm px-4 py-2 inline-flex"
              >
                Add Source
              </a>
            </CardContent>
          </Card>

          <Card variant="default">
            <CardHeader>
              <CardTitle className="text-lg">Generate a Quiz</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-text-secondary mb-4">
                Turn your uploaded knowledge into interactive learning activities.
              </p>
              <a
                href="/learn"
                className="btn-ice-pill text-sm px-4 py-2 inline-flex"
              >
                Start Learning
              </a>
            </CardContent>
          </Card>

          <Card variant="default">
            <CardHeader>
              <CardTitle className="text-lg">Explore the Project</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-text-secondary mb-4">
                Discover your organization, team structure, and architecture.
              </p>
              <a
                href="/explore/organization"
                className="btn-ice-pill text-sm px-4 py-2 inline-flex"
              >
                Explore
              </a>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Recent activity — empty state */}
      <div>
        <h2 className="font-heading font-semibold text-xl text-text-primary mb-4">
          Recent activity
        </h2>
        <Card variant="flat">
          <CardContent className="py-16 text-center">
            <div className="text-5xl mb-4">⛄</div>
            <p className="font-heading font-semibold text-arctic text-lg">
              No activity yet
            </p>
            <p className="text-text-secondary text-sm mt-2">
              Upload your first document to get started.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
