import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, FileText, Settings, FolderKanban, Plus } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const {
    projects,
    activeProject,
    activeProjectId,
    setActiveProjectId,
    createProject,
    loading,
  } = useWorkspace();
  const [showNewProject, setShowNewProject] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [creating, setCreating] = useState(false);

  const isActive = (path: string) => location.pathname === path;

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjectName.trim()) return;
    setCreating(true);
    try {
      await createProject(newProjectName.trim());
      setNewProjectName('');
      setShowNewProject(false);
    } catch (error) {
      console.error('Failed to create project:', error);
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="min-h-screen">
      <nav className="sticky top-0 z-40 border-b border-white/10 bg-slate-950/40 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center min-w-0 flex-1">
              <div className="flex-shrink-0 flex items-center">
                <Link to="/" className="text-xl sm:text-2xl font-display font-bold tracking-tight">
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-300 via-primary-400 to-accent-400">
                    Decisio
                  </span>
                </Link>
              </div>
              <div className="hidden sm:ml-6 sm:flex sm:space-x-8">
                <Link
                  to="/"
                  className={`inline-flex items-center px-1 pt-1 text-sm font-medium ${
                    isActive('/')
                      ? 'border-b-2 border-primary-400 text-slate-50'
                      : 'text-slate-300 hover:text-slate-50 hover:border-white/20'
                  }`}
                >
                  <LayoutDashboard className="mr-2 h-4 w-4" />
                  Dashboard
                </Link>
                <Link
                  to="/decisions"
                  className={`inline-flex items-center px-1 pt-1 text-sm font-medium ${
                    isActive('/decisions') || location.pathname.startsWith('/decisions/')
                      ? 'border-b-2 border-primary-400 text-slate-50'
                      : 'text-slate-300 hover:text-slate-50 hover:border-white/20'
                  }`}
                >
                  <FileText className="mr-2 h-4 w-4" />
                  Decisions
                </Link>
                <Link
                  to="/project-context"
                  className={`inline-flex items-center px-1 pt-1 text-sm font-medium ${
                    isActive('/project-context')
                      ? 'border-b-2 border-primary-400 text-slate-50'
                      : 'text-slate-300 hover:text-slate-50 hover:border-white/20'
                  }`}
                >
                  <Settings className="mr-2 h-4 w-4" />
                  Project Context
                </Link>
              </div>
            </div>

            <div className="flex items-center gap-2 ml-4">
              <FolderKanban className="h-4 w-4 text-slate-400 hidden sm:block" />
              <select
                className="input py-1.5 px-2 text-sm max-w-[180px] sm:max-w-[220px]"
                value={activeProjectId ?? ''}
                onChange={(e) => setActiveProjectId(e.target.value)}
                disabled={loading || projects.length === 0}
                aria-label="Active project"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setShowNewProject((v) => !v)}
                className="btn btn-secondary p-2"
                title="New project"
                aria-label="New project"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          {showNewProject && (
            <form
              onSubmit={handleCreateProject}
              className="pb-3 flex gap-2 items-center"
            >
              <input
                type="text"
                className="input flex-1 max-w-xs text-sm"
                placeholder="New project name"
                value={newProjectName}
                onChange={(e) => setNewProjectName(e.target.value)}
                required
              />
              <button type="submit" className="btn btn-primary text-sm" disabled={creating}>
                {creating ? 'Creating...' : 'Create'}
              </button>
            </form>
          )}

          {activeProject && (
            <p className="pb-2 text-xs text-slate-400 sm:hidden">
              Project: {activeProject.name}
            </p>
          )}
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>
    </div>
  );
}
