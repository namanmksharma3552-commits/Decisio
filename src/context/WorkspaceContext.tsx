import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useLocation } from 'react-router-dom';
import { decisionsApi, projectContextApi, projectsApi } from '../services/api';
import type { Project, ProjectContext, ProjectContextUpdate } from '../types';

const ACTIVE_PROJECT_KEY = 'decisio_active_project_id';

interface WorkspaceContextValue {
  projects: Project[];
  activeProject: Project | null;
  activeProjectId: string | null;
  projectContext: ProjectContext | null;
  contextVersion: number;
  loading: boolean;
  setActiveProjectId: (id: string) => void;
  createProject: (name: string) => Promise<Project>;
  updateProjectContext: (data: ProjectContextUpdate) => Promise<ProjectContext>;
  refreshProjectContext: () => Promise<void>;
  refreshProjects: () => Promise<void>;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const location = useLocation();
  const [projects, setProjects] = useState<Project[]>([]);
  const [activeProjectId, setActiveProjectIdState] = useState<string | null>(
    () => localStorage.getItem(ACTIVE_PROJECT_KEY)
  );
  const [projectContext, setProjectContext] = useState<ProjectContext | null>(null);
  const [contextVersion, setContextVersion] = useState(0);
  const [loading, setLoading] = useState(true);

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) ?? null,
    [projects, activeProjectId]
  );

  const loadProjectContext = useCallback(async (projectId: string) => {
    try {
      const data = await projectContextApi.get(projectId);
      setProjectContext(data);
    } catch (error: unknown) {
      const status = (error as { response?: { status?: number } })?.response?.status;
      if (status === 404) {
        setProjectContext(null);
      } else {
        console.error('Error loading project context:', error);
      }
    }
    setContextVersion((v) => v + 1);
  }, []);

  const refreshProjects = useCallback(async () => {
    const data = await projectsApi.getAll();
    setProjects(data);

    if (data.length === 0) {
      setActiveProjectIdState(null);
      localStorage.removeItem(ACTIVE_PROJECT_KEY);
      setProjectContext(null);
      return data;
    }

    const storedId = localStorage.getItem(ACTIVE_PROJECT_KEY);
    const validStored = storedId && data.some((p) => p.id === storedId);
    const nextId = validStored ? storedId! : data[0].id;

    if (nextId !== activeProjectId) {
      setActiveProjectIdState(nextId);
      localStorage.setItem(ACTIVE_PROJECT_KEY, nextId);
    }

    return data;
  }, [activeProjectId]);

  const setActiveProjectId = useCallback((id: string) => {
    setActiveProjectIdState(id);
    localStorage.setItem(ACTIVE_PROJECT_KEY, id);
  }, []);

  const refreshProjectContext = useCallback(async () => {
    if (!activeProjectId) {
      setProjectContext(null);
      return;
    }
    await loadProjectContext(activeProjectId);
  }, [activeProjectId, loadProjectContext]);

  const createProject = useCallback(
    async (name: string) => {
      const project = await projectsApi.create({ name });
      setProjects((prev) => [...prev, project]);
      setActiveProjectId(project.id);
      setProjectContext(null);
      setContextVersion((v) => v + 1);
      return project;
    },
    [setActiveProjectId]
  );

  const updateProjectContext = useCallback(
    async (data: ProjectContextUpdate) => {
      if (!activeProjectId) {
        throw new Error('No active project selected');
      }
      const updated = await projectContextApi.update(activeProjectId, data);
      setProjectContext(updated);
      setContextVersion((v) => v + 1);
      return updated;
    },
    [activeProjectId]
  );

  useEffect(() => {
    let cancelled = false;

    const init = async () => {
      setLoading(true);
      try {
        const data = await projectsApi.getAll();
        if (cancelled) return;

        setProjects(data);

        if (data.length === 0) {
          const defaultProject = await projectsApi.create({ name: 'Default Project' });
          if (cancelled) return;
          setProjects([defaultProject]);
          setActiveProjectIdState(defaultProject.id);
          localStorage.setItem(ACTIVE_PROJECT_KEY, defaultProject.id);
          setProjectContext(null);
        } else {
          const storedId = localStorage.getItem(ACTIVE_PROJECT_KEY);
          const validStored = storedId && data.some((p) => p.id === storedId);
          const nextId = validStored ? storedId! : data[0].id;
          setActiveProjectIdState(nextId);
          localStorage.setItem(ACTIVE_PROJECT_KEY, nextId);
        }
      } catch (error) {
        console.error('Error initializing workspace:', error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    init();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!activeProjectId) return;
    loadProjectContext(activeProjectId);
  }, [activeProjectId, loadProjectContext, location.pathname]);

  const value: WorkspaceContextValue = {
    projects,
    activeProject,
    activeProjectId,
    projectContext,
    contextVersion,
    loading,
    setActiveProjectId,
    createProject,
    updateProjectContext,
    refreshProjectContext,
    refreshProjects,
  };

  return (
    <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error('useWorkspace must be used within WorkspaceProvider');
  }
  return ctx;
}

/** Hook for pages that need decisions scoped to the active project. */
export function useProjectDecisions() {
  const { activeProjectId, contextVersion } = useWorkspace();
  const [decisions, setDecisions] = useState<Awaited<ReturnType<typeof decisionsApi.getAll>>>([]);
  const [loading, setLoading] = useState(true);

  const loadDecisions = useCallback(async () => {
    if (!activeProjectId) {
      setDecisions([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await decisionsApi.getAll(activeProjectId);
      setDecisions(data);
    } catch (error) {
      console.error('Error loading decisions:', error);
    } finally {
      setLoading(false);
    }
  }, [activeProjectId]);

  useEffect(() => {
    loadDecisions();
  }, [loadDecisions, contextVersion]);

  return { decisions, loading, reload: loadDecisions };
}
