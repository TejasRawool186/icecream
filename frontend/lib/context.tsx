"use client";

/**
 * AppContext — holds the Auth0 user, their org, and their project.
 *
 * Auth0 handles login/logout/session via cookies (server-side).
 * We use the Auth0 access token to call the FastAPI backend.
 *
 * OTP flow:
 *   - With Identifier First + OTP, Auth0 blocks the callback until OTP is complete.
 *   - email_verified will be true by the time the user reaches any app page.
 *   - As a safety net, if email_verified is false we redirect to /verify-email.
 */

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  ReactNode,
} from "react";
import { useRouter, usePathname } from "next/navigation";
import {
  organizations,
  projects,
  Organization,
  Project,
  ApiError,
} from "@/lib/api";

export interface AuthUser {
  sub: string;
  name: string;
  email: string;
  email_verified: boolean;
  picture?: string;
}

interface AppContextValue {
  user: AuthUser | null;
  org: Organization | null;
  project: Project | null;
  projectId: string;
  loading: boolean;
  accessToken: string;
  refresh: () => Promise<void>;
}

const AppContext = createContext<AppContextValue>({
  user: null,
  org: null,
  project: null,
  projectId: "",
  loading: true,
  accessToken: "",
  refresh: async () => {},
});

export function useApp() {
  return useContext(AppContext);
}

// Paths that do not require authentication
const PUBLIC_PATHS = [
  "/",
  "/login",
  "/signup",
  "/verify-email",
  "/auth-error",
];

async function fetchAuth0Session(): Promise<{
  user: AuthUser;
  accessToken: string;
} | null> {
  try {
    const [profileRes, tokenRes] = await Promise.all([
      fetch("/auth/profile"),
      fetch("/auth/access-token"),
    ]);

    if (!profileRes.ok) return null;

    const profile = await profileRes.json();

    // Access token may not be available if audience is misconfigured —
    // fall back to empty string rather than failing entirely.
    let accessToken = "";
    if (tokenRes.ok) {
      const tokenData = await tokenRes.json();
      accessToken = tokenData.token ?? tokenData.access_token ?? "";
    }

    return {
      user: {
        sub: profile.sub ?? "",
        name: profile.name ?? profile.nickname ?? profile.email ?? "User",
        email: profile.email ?? "",
        email_verified: profile.email_verified ?? false,
        picture: profile.picture,
      },
      accessToken,
    };
  } catch {
    return null;
  }
}

export function AppProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [org, setOrg] = useState<Organization | null>(null);
  const [project, setProject] = useState<Project | null>(null);
  const [accessToken, setAccessToken] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const isPublic =
      PUBLIC_PATHS.includes(pathname) || pathname.startsWith("/auth/");

    if (isPublic) {
      setLoading(false);
      return;
    }

    const session = await fetchAuth0Session();

    if (!session) {
      // No session — send to Auth0 login
      router.push("/auth/login");
      setLoading(false);
      return;
    }

    // Safety net: email/password users who somehow bypassed OTP
    // Google users always have email_verified = true
    if (!session.user.email_verified && !session.user.sub.startsWith("google-oauth2|")) {
      router.push("/verify-email");
      setLoading(false);
      return;
    }

    setUser(session.user);
    setAccessToken(session.accessToken);

    // Persist token for API client (lib/api.ts reads from localStorage)
    if (typeof window !== "undefined" && session.accessToken) {
      localStorage.setItem("icecream_token", session.accessToken);
    }

    try {
      // Auto-create org+project on first login
      let orgList = await organizations.list();
      if (orgList.length === 0) {
        const newOrg = await organizations.create({
          name: `${session.user.name}'s Workspace`,
        });
        orgList = [newOrg];
      }
      const currentOrg = orgList[0];
      setOrg(currentOrg);

      let projectList = await projects.list();
      if (projectList.length === 0) {
        const newProject = await projects.create({
          organization_id: currentOrg.id,
          name: "My First Project",
        });
        projectList = [newProject];
      }
      setProject(projectList[0]);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        router.push("/auth/login");
      }
      // Other errors (network, 5xx) — leave loading false, user sees the page
    } finally {
      setLoading(false);
    }
  }, [pathname, router]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <AppContext.Provider
      value={{
        user,
        org,
        project,
        projectId: project?.id ?? "",
        loading,
        accessToken,
        refresh: load,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}
