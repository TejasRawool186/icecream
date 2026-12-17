"use client";

/**
 * AppContext — holds the Clerk user, their org, and their project.
 *
 * Clerk handles all auth (sign-in, sign-up, OTP, Google OAuth, session cookies).
 * We use the Clerk session token to call the FastAPI backend.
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
import { useRouter } from "next/navigation";
import { useAuth, useUser } from "@clerk/nextjs";
import {
  organizations,
  projects,
  Organization,
  Project,
  ApiError,
} from "@/lib/api";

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
  projectId: string;
  loading: boolean;
  refresh: () => Promise<void>;
}

const AppContext = createContext<AppContextValue>({
  user: null,
  org: null,
  project: null,
  projectId: "",
  loading: true,
  refresh: async () => {},
});

export function useApp() {
  return useContext(AppContext);
}

export function AppProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { isSignedIn, isLoaded, getToken } = useAuth();
  const { user: clerkUser } = useUser();

  const [user, setUser] = useState<AuthUser | null>(null);
  const [org, setOrg] = useState<Organization | null>(null);
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!isLoaded) return;

    if (!isSignedIn) {
      setLoading(false);
      return;
    }

    // Get Clerk session token and store it for the API client
    try {
      // getToken() without template returns the default session JWT
      // This is enough for backend JWKS verification
      const token = await getToken();
      if (token && typeof window !== "undefined") {
        localStorage.setItem("icecream_token", token);
      }
    } catch (err) {
      console.error("Failed to get Clerk token:", err);
      setLoading(false);
      return;
    }

    // Set user from Clerk
    if (clerkUser) {
      setUser({
        id: clerkUser.id,
        clerkId: clerkUser.id,
        name: clerkUser.fullName ?? clerkUser.firstName ?? clerkUser.emailAddresses[0]?.emailAddress ?? "User",
        email: clerkUser.primaryEmailAddress?.emailAddress ?? "",
        imageUrl: clerkUser.imageUrl,
      });
    }

    try {
      // Auto-create org+project on first login
      let orgList = await organizations.list();
      if (orgList.length === 0) {
        const name = clerkUser?.fullName ?? clerkUser?.firstName ?? "My";
        const newOrg = await organizations.create({
          name: `${name}'s Workspace`,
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
      console.error("AppContext load error:", err);
      // Don't redirect on backend errors — show page with empty state
      // Only redirect on auth failures
      if (err instanceof ApiError && err.status === 401) {
        router.push("/sign-in");
      }
    } finally {
      // Always clear loading — prevents infinite skeleton
      setLoading(false);
    }
  }, [isLoaded, isSignedIn, clerkUser, getToken, router]);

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
        refresh: load,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}
