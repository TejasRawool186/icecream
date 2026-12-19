"use client";

/**
 * AppContext — holds the Clerk user, their org, and their project.
 *
 * Key design decisions:
 * - Load runs ONCE after Clerk is ready (isLoaded + isSignedIn stable).
 * - getToken is called inline — not in dependency array — to avoid re-runs
 *   every time Clerk rotates the token reference.
 * - setLoading(false) always runs in finally — no infinite skeleton.
 */

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { useAuth, useUser } from "@clerk/nextjs";
import {
  organizations,
  projects,
  Organization,
  Project,
  ApiError,
  setToken,
} from "@/lib/api";
import { registerGetToken } from "@/lib/clerk-token";

export interface AuthUser {
  id: string;
  clerkId: string;
  name: string;
  email: string;
  imageUrl?: string;
}

interface AppContextValue {
  user: AuthUser | null;
  org: Organization | null;
  project: Project | null;
  projectsList: Project[];
  projectId: string;
  setProjectId: (id: string) => void;
  loading: boolean;
  refresh: () => void;
}

const ACTIVE_PROJECT_KEY = "icecream_active_project_id";

const AppContext = createContext<AppContextValue>({
  user: null,
  org: null,
  project: null,
  projectsList: [],
  projectId: "",
  setProjectId: () => {},
  loading: true,
  refresh: () => {},
});

export function useApp() {
  return useContext(AppContext);
}

export function AppProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { isSignedIn, isLoaded, getToken } = useAuth();
  const { user: clerkUser } = useUser();

  // Register getToken globally so api.ts can get fresh tokens on every request
  useEffect(() => {
    if (isSignedIn && getToken) {
      registerGetToken(getToken);
    }
  }, [isSignedIn, getToken]);

  const [user, setUser] = useState<AuthUser | null>(null);
  const [org, setOrg] = useState<Organization | null>(null);
  const [project, setProject] = useState<Project | null>(null);
  const [projectsList, setProjectsList] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);

  // Prevent running load more than once per session
  const hasLoaded = useRef(false);
  // Allow manual refresh
  const [refreshCount, setRefreshCount] = useState(0);

  useEffect(() => {
    // Only run when Clerk is ready AND either:
    // - first load
    // - manual refresh triggered
    if (!isLoaded) return;

    // Don't re-run on token rotation — only on explicit refreshCount change
    if (hasLoaded.current && refreshCount === 0) return;

    if (!isSignedIn) {
      setLoading(false);
      hasLoaded.current = true;
      return;
    }

    let cancelled = false;

    async function run() {
      setLoading(true);

      // Get token inline — NOT in dependency array
      // This avoids re-running every time Clerk rotates the token
      let token: string | null = null;
      try {
        token = await getToken();
        if (token) {
          // Store for api.ts to pick up
          setToken(token);
          localStorage.setItem("icecream_token", token);
        }
      } catch (err) {
        console.error("[AppContext] getToken failed:", err);
        if (!cancelled) setLoading(false);
        hasLoaded.current = true;
        return;
      }

      if (!token) {
        console.error("[AppContext] No token returned from Clerk");
        if (!cancelled) setLoading(false);
        hasLoaded.current = true;
        return;
      }

      // Set user info
      if (clerkUser && !cancelled) {
        setUser({
          id: clerkUser.id,
          clerkId: clerkUser.id,
          name:
            clerkUser.fullName ??
            clerkUser.firstName ??
            clerkUser.emailAddresses[0]?.emailAddress ??
            "User",
          email: clerkUser.primaryEmailAddress?.emailAddress ?? "",
          imageUrl: clerkUser.imageUrl,
        });
      }

      try {
        // Auto-create org on first login
        let orgList = await organizations.list();
        if (cancelled) return;

        if (orgList.length === 0) {
          const name =
            clerkUser?.fullName ?? clerkUser?.firstName ?? "My";
          const newOrg = await organizations.create({
            name: `${name}'s Workspace`,
          });
          orgList = [newOrg];
        }
        if (!cancelled) setOrg(orgList[0]);

        // Auto-create project on first login
        let projectList = await projects.list();
        if (cancelled) return;

        if (projectList.length === 0) {
          const newProject = await projects.create({
            organization_id: orgList[0].id,
            name: "My First Project",
          });
          projectList = [newProject];
        }
        if (!cancelled) {
          setProjectsList(projectList);
          let savedId: string | null = null;
          try {
            savedId = localStorage.getItem(ACTIVE_PROJECT_KEY);
          } catch {
            savedId = null;
          }
          const matched = savedId
            ? projectList.find((p) => p.id === savedId)
            : undefined;
          const activeProj = matched ?? projectList[0];
          setProject(activeProj);
          try {
            localStorage.setItem(ACTIVE_PROJECT_KEY, activeProj.id);
          } catch {
            // ignore
          }
        }
      } catch (err) {
        console.error("[AppContext] load error:", err);
        if (err instanceof ApiError && err.status === 401) {
          // Token was rejected — clear it and redirect
          localStorage.removeItem("icecream_token");
          if (!cancelled) router.push("/sign-in");
        }
        // Other errors (network, 5xx) — render page with empty state
      } finally {
        if (!cancelled) {
          setLoading(false);
          hasLoaded.current = true;
        }
      }
    }

    run();

    return () => {
      cancelled = true;
    };

  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoaded, isSignedIn, refreshCount]);
  // NOTE: getToken and clerkUser intentionally NOT in deps —
  // adding them causes re-runs on every token rotation (the flashing bug).

  const handleSetProjectId = (id: string) => {
    const found = projectsList.find((p) => p.id === id);
    if (!found) return;
    setProject(found);
    try {
      localStorage.setItem(ACTIVE_PROJECT_KEY, found.id);
    } catch {
      // ignore
    }
  };

  return (
    <AppContext.Provider
      value={{
        user,
        org,
        project,
        projectsList,
        projectId: project?.id ?? "",
        setProjectId: handleSetProjectId,
        loading,
        refresh: () => {
          hasLoaded.current = false;
          setRefreshCount((n) => n + 1);
        },
      }}
    >
      {children}
    </AppContext.Provider>
  );
}
