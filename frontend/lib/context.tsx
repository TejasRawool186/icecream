"use client";

/**
 * AppContext — holds the Auth0 user, their org, and their project.
 *
 * Auth0 handles login/logout/session via cookies (server-side).
 * We use the Auth0 access token to call the FastAPI backend.
 * On first login, the backend auto-provisions the user row.
 * If no org/project exists, we auto-create them here.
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

const PUBLIC_PATHS = ["/", "/login", "/signup", "/auth/login", "/auth/logout", "/auth/callback"];

async function fetchAuth0Profile(): Promise<{ user: AuthUser; accessToken: string } | null> {
  try {
    // Auth0 SDK exposes /auth/profile and /auth/access-token automatically
    const [profileRes, tokenRes] = await Promise.all([
      fetch("/auth/profile"),
      fetch("/auth/access-token"),
    ]);

    if (!profileRes.ok || !tokenRes.ok) return null;

    const profile = await profileRes.json();
    const tokenData = await tokenRes.json();

    return {
      user: {
        sub: profile.sub,
        name: profile.name ?? profile.email ?? "User",
        email: profile.email ?? "",
        picture: profile.picture,
      },
      accessToken: tokenData.token ?? tokenData.access_token ?? "",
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
    if (PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith("/auth/"))) {
      setLoading(false);
      return;
    }

    const auth = await fetchAuth0Profile();
    if (!auth) {
      // Not logged in — redirect to Auth0 login
      router.push("/auth/login");
      setLoading(false);
      return;
    }

    setUser(auth.user);
    setAccessToken(auth.accessToken);

    // Store token so the API client can use it
    if (typeof window !== "undefined" && auth.accessToken) {
      localStorage.setItem("icecream_token", auth.accessToken);
    }

    try {
      // Load or create org
      let orgList = await organizations.list();
      if (orgList.length === 0) {
        const newOrg = await organizations.create({
          name: `${auth.user.name}'s Workspace`,
        });
        orgList = [newOrg];
      }
      const currentOrg = orgList[0];
      setOrg(currentOrg);

      // Load or create project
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
