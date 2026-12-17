"use client";

/**
 * AppContext — holds the authenticated user, their first org, and their first project.
 *
 * On first login with no org/project, it auto-creates defaults so the user
 * lands in a working state immediately.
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
  auth,
  organizations,
  projects,
  User,
  Organization,
  Project,
  ApiError,
  getToken,
} from "@/lib/api";

interface AppContextValue {
  user: User | null;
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

const PUBLIC_PATHS = ["/", "/login", "/signup"];

export function AppProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<User | null>(null);
  const [org, setOrg] = useState<Organization | null>(null);
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    // Don't run on public pages
    if (PUBLIC_PATHS.includes(pathname)) {
      setLoading(false);
      return;
    }

    const token = getToken();
    if (!token) {
      router.push("/login");
      setLoading(false);
      return;
    }

    try {
      // 1. Load current user
      const me = await auth.me();
      setUser(me);

      // 2. Load orgs
      let orgList = await organizations.list();

      // Auto-create org if none exist
      if (orgList.length === 0) {
        const newOrg = await organizations.create({
          name: `${me.name}'s Workspace`,
          description: "Auto-created workspace",
        });
        orgList = [newOrg];
      }
      const currentOrg = orgList[0];
      setOrg(currentOrg);

      // 3. Load projects
      let projectList = await projects.list();

      // Auto-create project if none exist
      if (projectList.length === 0) {
        const newProject = await projects.create({
          organization_id: currentOrg.id,
          name: "My First Project",
          description: "Auto-created project",
        });
        projectList = [newProject];
      }
      setProject(projectList[0]);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        router.push("/login");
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
        refresh: load,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}
