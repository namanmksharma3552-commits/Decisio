import { useState } from 'react';
import { Link } from 'react-router-dom';
import { DecisionType, ConfidenceLevel } from '../types';
import { Plus, FileText, Users, Target, Clock } from 'lucide-react';
import { format } from 'date-fns';
import CreateDecisionModal from '../components/CreateDecisionModal';
import { useProjectDecisions, useWorkspace } from '../context/WorkspaceContext';

export default function Decisions() {
  const { decisions, loading, reload } = useProjectDecisions();
  const { activeProject, projectContext } = useWorkspace();
  const [showCreateModal, setShowCreateModal] = useState(false);

  const getTypeColor = (type: DecisionType) => {
    switch (type) {
      case DecisionType.ARCHITECTURE:
        return 'bg-accent-500/15 text-accent-200 border border-accent-400/20';
      case DecisionType.TECHNOLOGY:
        return 'bg-primary-500/15 text-primary-200 border border-primary-400/20';
      case DecisionType.PROCESS:
        return 'bg-emerald-500/15 text-emerald-200 border border-emerald-400/20';
      default:
        return 'bg-white/5 text-slate-200 border border-white/10';
    }
  };

  const getConfidenceColor = (level: ConfidenceLevel) => {
    switch (level) {
      case ConfidenceLevel.HIGH:
        return 'bg-emerald-500/15 text-emerald-200 border border-emerald-400/20';
      case ConfidenceLevel.MEDIUM:
        return 'bg-yellow-500/15 text-yellow-200 border border-yellow-400/20';
      case ConfidenceLevel.LOW:
        return 'bg-red-500/15 text-red-200 border border-red-400/20';
      default:
        return 'bg-white/5 text-slate-200 border border-white/10';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-slate-400">Loading...</div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-50">Decisions</h1>
          {activeProject && (
            <p className="text-sm text-slate-400 mt-1">Project: {activeProject.name}</p>
          )}
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="btn btn-primary flex items-center"
        >
          <Plus className="mr-2 h-5 w-5" />
          Create Decision
        </button>
      </div>

      {/* Live project context for active project */}
      <div className="card mb-6">
        <h2 className="text-lg font-semibold text-slate-50 mb-4">Current Project Context</h2>
        {projectContext ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="flex items-center gap-3">
              <Users className="h-5 w-5 text-emerald-300" />
              <div>
                <p className="text-sm text-slate-400">Team Size</p>
                <p className="text-lg font-semibold text-slate-50">{projectContext.team_size}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Target className="h-5 w-5 text-primary-300" />
              <div>
                <p className="text-sm text-slate-400">Expected Users</p>
                <p className="text-lg font-semibold text-slate-50">
                  {projectContext.expected_users.toLocaleString()}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Clock className="h-5 w-5 text-sky-300" />
              <div>
                <p className="text-sm text-slate-400">Timeline</p>
                <p className="text-lg font-semibold text-slate-50">
                  {projectContext.timeline_months} months
                </p>
              </div>
            </div>
            <p className="text-xs text-slate-500 md:col-span-3">
              Updated {format(new Date(projectContext.updated_at), 'MMM d, yyyy HH:mm')}
            </p>
          </div>
        ) : (
          <p className="text-slate-400 text-sm">
            No context set for this project.{' '}
            <Link to="/project-context" className="text-primary-300 hover:text-primary-200 font-semibold">
              Set project context
            </Link>
          </p>
        )}
      </div>

      {decisions.length === 0 ? (
        <div className="card text-center py-12">
          <FileText className="mx-auto h-12 w-12 text-slate-500" />
          <h3 className="mt-2 text-sm font-semibold text-slate-50">No decisions</h3>
          <p className="mt-1 text-sm text-slate-400">Get started by creating a new decision.</p>
          <div className="mt-6">
            <button onClick={() => setShowCreateModal(true)} className="btn btn-primary">
              Create Decision
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6">
          {decisions.map((decision) => (
            <Link
              key={decision.id}
              to={`/decisions/${decision.id}`}
              className="card hover:border-primary-400/30 hover:bg-white/7 transition-all"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h3 className="text-xl font-semibold text-slate-50 mb-2">{decision.title}</h3>
                  <p className="text-slate-300 mb-4 line-clamp-3">{decision.description}</p>
                  <div className="flex items-center space-x-3 flex-wrap gap-2">
                    <span className={`px-2 py-1 rounded-lg text-xs font-semibold ${getTypeColor(decision.decision_type)}`}>
                      {decision.decision_type}
                    </span>
                    <span className={`px-2 py-1 rounded-lg text-xs font-semibold ${getConfidenceColor(decision.confidence_level)}`}>
                      {decision.confidence_level} confidence
                    </span>
                    <span className="text-sm text-slate-400">
                      {format(new Date(decision.created_at), 'MMM d, yyyy')}
                    </span>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {showCreateModal && (
        <CreateDecisionModal
          onClose={() => setShowCreateModal(false)}
          onSuccess={() => {
            setShowCreateModal(false);
            reload();
          }}
        />
      )}
    </div>
  );
}
