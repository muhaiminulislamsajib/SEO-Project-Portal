import React, { useState } from "react";
import { Project, Task, TimeEntry, UserSession, ActivityLog } from "../types";
import { dataService } from "../dataService";
import { 
  Briefcase, CheckCircle2, Circle, Clock, TrendingUp, Sparkles, Plus, 
  Settings, Eye, EyeOff, Check, Calendar, Activity, RefreshCw, Layers
} from "lucide-react";

interface DashboardProps {
  session: UserSession;
  project: Project;
  allProjects: Project[];
  tasks: Task[];
  timeEntries: TimeEntry[];
  activityLogs: ActivityLog[];
  onSelectProject: (pId: string) => void;
  onRefreshData: () => void;
  onAddProject: (name: string, slug: string) => Promise<void>;
  onUpdateProject: (p: Project) => Promise<void>;
  onDeleteProject: (pId: string) => Promise<void>;
}

export default function Dashboard({
  session,
  project,
  allProjects,
  tasks,
  timeEntries,
  activityLogs,
  onSelectProject,
  onRefreshData,
  onAddProject,
  onUpdateProject,
  onDeleteProject,
}: DashboardProps) {
  
  const [isAddingProject, setIsAddingProject] = useState(false);
  const [newProjName, setNewProjName] = useState("");
  const [newProjSlug, setNewProjSlug] = useState("");
  const [error, setError] = useState("");

  const [isEditingMetadata, setIsEditingMetadata] = useState(false);
  const [editName, setEditName] = useState(project.name);
  const [editPhase, setEditPhase] = useState(project.currentPhase);
  const [editStatus, setEditStatus] = useState(project.status);
  const [editSlug, setEditSlug] = useState(project.slug);

  const isAdmin = session.role === "Admin";
  const isStaff = session.role === "Staff";
  const isClient = session.role === "Client";

  // Calculations
  const completedTasks = tasks.filter(t => t.status === 'Completed').length;
  const inProgressTasks = tasks.filter(t => t.status === 'In Progress').length;
  const pendingTasks = tasks.filter(t => t.status === 'Pending' || t.status === 'Planned' || t.status === 'Researching').length;
  
  // Total logged hours (this month, this week, today, total)
  const calculateHours = () => {
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];
    
    // Simple start of week calc
    const currentDay = now.getDay();
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - currentDay);
    startOfWeek.setHours(0,0,0,0);
    
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    
    let total = 0;
    let today = 0;
    let week = 0;
    let month = 0;

    timeEntries.forEach(te => {
      const entryHours = te.hours + (te.minutes / 60);
      total += entryHours;

      if (te.date === todayStr) {
        today += entryHours;
      }

      const entryDate = new Date(te.date);
      if (entryDate >= startOfWeek) {
        week += entryHours;
      }

      if (entryDate >= startOfMonth) {
        month += entryHours;
      }
    });

    return {
      total: parseFloat(total.toFixed(2)),
      today: parseFloat(today.toFixed(2)),
      week: parseFloat(week.toFixed(2)),
      month: parseFloat(month.toFixed(2)),
    };
  };

  const hours = calculateHours();

  const handleCreateProjectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjName || !newProjSlug) {
      setError("Please fill in all fields.");
      return;
    }
    setError("");
    const formattedSlug = newProjSlug.toLowerCase().replace(/[^a-z0-9_-]/g, "");
    try {
      await onAddProject(newProjName, formattedSlug);
      setNewProjName("");
      setNewProjSlug("");
      setIsAddingProject(false);
    } catch (err: any) {
      setError(err.message || "Failed to create project");
    }
  };

  const handleUpdateSettingsToggle = async (key: keyof Project['adminSettings']) => {
    if (!isAdmin) return;
    const updatedProj = {
      ...project,
      lastUpdated: new Date().toISOString(),
      adminSettings: {
        ...project.adminSettings,
        [key]: !project.adminSettings[key]
      }
    };
    await onUpdateProject(updatedProj);
  };

  const handleUpdateProjectMetadata = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editName || !editSlug) return;
    const updatedProj = {
      ...project,
      name: editName,
      currentPhase: editPhase,
      status: editStatus,
      slug: editSlug.toLowerCase().replace(/[^a-z0-9_-]/g, ""),
      lastUpdated: new Date().toISOString(),
    };
    await onUpdateProject(updatedProj);
    setIsEditingMetadata(false);
  };

  const handleDeleteCurrentProject = async () => {
    if (!isAdmin) return;
    if (confirm(`Are you absolutely sure you want to delete "${project.name}"? This action is irreversible.`)) {
      await onDeleteProject(project.id);
    }
  };

  // Automatically sync edit states when current project changes
  const openMetadataEditor = () => {
    setEditName(project.name);
    setEditPhase(project.currentPhase);
    setEditStatus(project.status);
    setEditSlug(project.slug);
    setIsEditingMetadata(true);
  };

  return (
    <div className="space-y-8 font-sans">
      
      {/* Top Welcome Title & Project Switcher */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-900 pb-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">SEO Project Portal</span>
          <h2 className="text-2xl font-extrabold text-white tracking-tight font-display flex items-center gap-2">
            Welcome back, {session.name}!
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            You are viewing project workspace with <span className="font-semibold text-white">{session.role}</span> privileges.
          </p>
        </div>

        {/* Project Selector Switcher */}
        <div className="flex items-center gap-2 self-stretch md:self-auto">
          <div className="bg-slate-900/60 border border-slate-800 p-1.5 rounded-xl flex items-center gap-1.5 w-full md:w-auto">
            <span className="text-[10px] uppercase font-bold text-slate-500 pl-2">Project:</span>
            <select
              value={project.id}
              onChange={(e) => onSelectProject(e.target.value)}
              disabled={!isAdmin && allProjects.length <= 1}
              className="bg-slate-950 text-slate-200 text-xs border border-slate-800 rounded-lg px-2.5 py-1 focus:ring-1 focus:ring-emerald-500 focus:outline-none font-medium"
            >
              {allProjects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          {isAdmin && (
            <button
              onClick={() => setIsAddingProject(true)}
              className="p-2 bg-gradient-to-tr from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 rounded-xl text-slate-950 font-semibold cursor-pointer shrink-0 transition-colors"
              title="Add New Client Project"
            >
              <Plus className="h-4 w-4" />
            </button>
          )}

          <button
            onClick={onRefreshData}
            className="p-2 bg-slate-900 border border-slate-800 hover:bg-slate-800 rounded-xl text-slate-300 shrink-0 cursor-pointer"
            title="Refresh database"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Add New Project Modal */}
      {isAddingProject && (
        <div className="bg-slate-900/80 border border-emerald-500/20 rounded-2xl p-6 shadow-2xl relative">
          <h3 className="text-sm font-bold uppercase tracking-wider text-emerald-400 mb-4 flex items-center gap-2">
            <Briefcase className="h-4 w-4" />
            Launch New Project Workspace
          </h3>
          <form onSubmit={handleCreateProjectSubmit} className="space-y-4">
            {error && <p className="text-xs text-red-400 bg-red-950/40 p-2.5 rounded-lg border border-red-900/50">{error}</p>}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Project Brand Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Acme Tech Corp On-Page"
                  value={newProjName}
                  onChange={(e) => {
                    setNewProjName(e.target.value);
                    setNewProjSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]/g, "-"));
                  }}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs focus:ring-1 focus:ring-emerald-500"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Public Custom URL Slug</label>
                <div className="flex items-center">
                  <span className="bg-slate-950 border-y border-l border-slate-800 text-slate-500 text-xs px-2.5 py-2 rounded-l-xl font-mono">
                    /share/
                  </span>
                  <input
                    type="text"
                    required
                    placeholder="acmetech"
                    value={newProjSlug}
                    onChange={(e) => setNewProjSlug(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-r-xl px-3 py-2 text-xs focus:ring-1 focus:ring-emerald-500 font-mono"
                  />
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setIsAddingProject(false)}
                className="px-3.5 py-1.5 bg-slate-950 border border-slate-800 hover:bg-slate-900 rounded-xl text-xs text-slate-400 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 bg-emerald-500 hover:bg-emerald-400 rounded-xl text-xs font-bold text-slate-950 cursor-pointer"
              >
                Create Project
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Primary Project Statistics */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
        <div className="bg-slate-900/40 border border-slate-900 p-4 rounded-xl flex flex-col justify-between">
          <span className="text-slate-500 text-[10px] font-bold uppercase tracking-wider block">Hours Worked (Month)</span>
          <div className="flex items-baseline gap-1 mt-2">
            <span className="text-xl font-extrabold text-white">{hours.month}</span>
            <span className="text-[10px] text-slate-500 font-mono">hrs</span>
          </div>
        </div>
        <div className="bg-slate-900/40 border border-slate-900 p-4 rounded-xl flex flex-col justify-between">
          <span className="text-slate-500 text-[10px] font-bold uppercase tracking-wider block">Hours Worked (Week)</span>
          <div className="flex items-baseline gap-1 mt-2">
            <span className="text-xl font-extrabold text-white">{hours.week}</span>
            <span className="text-[10px] text-slate-500 font-mono">hrs</span>
          </div>
        </div>
        <div className="bg-slate-900/40 border border-slate-900 p-4 rounded-xl flex flex-col justify-between">
          <span className="text-slate-500 text-[10px] font-bold uppercase tracking-wider block">Hours Worked (Today)</span>
          <div className="flex items-baseline gap-1 mt-2">
            <span className="text-xl font-extrabold text-white">{hours.today}</span>
            <span className="text-[10px] text-slate-500 font-mono">hrs</span>
          </div>
        </div>
        <div className="bg-slate-900/40 border border-slate-900 p-4 rounded-xl flex flex-col justify-between">
          <span className="text-slate-500 text-[10px] font-bold uppercase tracking-wider block">Tasks Completed</span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-xl font-extrabold text-emerald-400">{completedTasks}</span>
            <span className="text-xs text-slate-500">done</span>
          </div>
        </div>
        <div className="bg-slate-900/40 border border-slate-900 p-4 rounded-xl flex flex-col justify-between">
          <span className="text-slate-500 text-[10px] font-bold uppercase tracking-wider block">Tasks In Progress</span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-xl font-extrabold text-yellow-400">{inProgressTasks}</span>
            <span className="text-xs text-slate-500">active</span>
          </div>
        </div>
        <div className="bg-slate-900/40 border border-slate-900 p-4 rounded-xl flex flex-col justify-between">
          <span className="text-slate-500 text-[10px] font-bold uppercase tracking-wider block">Tasks Pending</span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-xl font-extrabold text-slate-400">{pendingTasks}</span>
            <span className="text-xs text-slate-500">planned</span>
          </div>
        </div>
        <div className="bg-slate-900/40 border border-slate-900 p-4 rounded-xl flex flex-col justify-between col-span-2 md:col-span-1">
          <span className="text-slate-500 text-[10px] font-bold uppercase tracking-wider block">Lifetime Total Hours</span>
          <div className="flex items-baseline gap-1 mt-2">
            <span className="text-xl font-extrabold text-blue-400">{hours.total}</span>
            <span className="text-[10px] text-slate-500 font-mono">hrs</span>
          </div>
        </div>
      </div>

      {/* Main Content Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left pane: Project Management Timeline / Active Metadata */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-slate-900/40 border border-slate-900 rounded-2xl p-6 relative">
            <div className="flex justify-between items-start mb-6">
              <div>
                <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500">Project Meta Config</span>
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300 font-display mt-0.5">Project Setup & Overview</h3>
              </div>
              {isAdmin && !isEditingMetadata && (
                <button
                  onClick={openMetadataEditor}
                  className="px-2.5 py-1 text-[10px] font-bold bg-slate-950 hover:bg-slate-900 text-slate-300 border border-slate-800 rounded-lg cursor-pointer"
                >
                  Edit Project Details
                </button>
              )}
            </div>

            {isEditingMetadata ? (
              <form onSubmit={handleUpdateProjectMetadata} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Project Name</label>
                    <input
                      type="text"
                      value={editName}
                      required
                      onChange={(e) => setEditName(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Public URL Slug</label>
                    <input
                      type="text"
                      value={editSlug}
                      required
                      onChange={(e) => setEditSlug(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Current Consulting Phase</label>
                    <input
                      type="text"
                      value={editPhase}
                      onChange={(e) => setEditPhase(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Project State</label>
                    <select
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value as Project['status'])}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs"
                    >
                      <option value="Planned">Planned</option>
                      <option value="In Progress">In Progress</option>
                      <option value="On Hold">On Hold</option>
                      <option value="Completed">Completed</option>
                      <option value="Archived">Archived</option>
                    </select>
                  </div>
                </div>

                <div className="flex justify-between items-center pt-3 border-t border-slate-900">
                  <button
                    type="button"
                    onClick={handleDeleteCurrentProject}
                    className="px-3.5 py-1.5 bg-red-950/40 border border-red-900/30 hover:bg-red-900/20 text-xs text-red-400 font-semibold rounded-xl cursor-pointer"
                  >
                    Delete Workspace
                  </button>
                  <div className="flex gap-2.5">
                    <button
                      type="button"
                      onClick={() => setIsEditingMetadata(false)}
                      className="px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-400 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-xs cursor-pointer"
                    >
                      Save Configuration
                    </button>
                  </div>
                </div>
              </form>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                <div className="space-y-3">
                  <div>
                    <span className="text-slate-500 block text-[10px] uppercase">Client Portal Name</span>
                    <span className="text-slate-200 font-semibold">{project.name}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px] uppercase">Public URL Link</span>
                    <a 
                      href={`#/share/${project.slug}`}
                      target="_blank"
                      className="text-emerald-400 hover:underline font-mono inline-flex items-center gap-1"
                    >
                      /share/{project.slug}
                    </a>
                  </div>
                </div>

                <div className="space-y-3 md:border-l md:border-slate-900 md:pl-6">
                  <div>
                    <span className="text-slate-500 block text-[10px] uppercase">Active SEO Phase</span>
                    <span className="text-slate-200 font-semibold">{project.currentPhase}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px] uppercase">Workspace Status</span>
                    <span className={`inline-flex items-center gap-1.5 mt-1 px-2 py-0.5 rounded text-[10px] font-bold ${
                      project.status === 'In Progress' ? 'bg-emerald-950 text-emerald-400 border border-emerald-900/30' : 'bg-slate-950 border border-slate-900 text-slate-400'
                    }`}>
                      {project.status}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Project Progress Milestone Steps Checklist */}
          <div className="bg-slate-900/40 border border-slate-900 rounded-2xl p-6">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300 font-display mb-6 flex items-center gap-2">
              <Layers className="h-4 w-4 text-emerald-400" />
              Progress Milestone Tracker
            </h3>
            
            <div className="relative border-l border-slate-800 ml-3 pl-6 space-y-5">
              {tasks.filter(t => t.clientVisible).slice(0, 7).map((t) => {
                const isCompleted = t.status === "Completed";
                const isActive = t.status === "In Progress" || t.status === "Researching";
                return (
                  <div key={t.id} className="relative">
                    <span className={`absolute -left-[31px] top-1 flex h-4 w-4 items-center justify-center rounded-full border bg-slate-950 ${
                      isCompleted ? "border-emerald-500 bg-emerald-950 text-emerald-400" :
                      isActive ? "border-yellow-500 bg-yellow-950 text-yellow-400 animate-pulse" : "border-slate-800 text-slate-500"
                    }`}>
                      {isCompleted && <Check className="h-2.5 w-2.5 stroke-[2.5]" />}
                      {isActive && <span className="h-1.5 w-1.5 rounded-full bg-yellow-400 animate-pulse" />}
                    </span>
                    <div className="flex items-center justify-between">
                      <span className={`text-xs font-semibold ${isCompleted ? 'text-slate-500 line-through' : 'text-slate-200'}`}>
                        {t.name}
                      </span>
                      <span className="text-[10px] text-slate-500 font-mono">{t.category}</span>
                    </div>
                  </div>
                );
              })}
              {tasks.length === 0 && (
                <p className="text-xs text-slate-500">No tasks created in this workspace yet. Head to the Tasks tab!</p>
              )}
            </div>
          </div>
        </div>

        {/* Right pane: Admin Controls Visibility settings & Activity logs */}
        <div className="space-y-6">
          {/* Admin Toggle visibility config */}
          {isAdmin && (
            <div className="bg-slate-900/40 border border-slate-900 rounded-2xl p-6">
              <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500">Public Link Privacy</span>
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-200 mt-0.5 mb-4">Portal Visibility Settings</h3>
              
              <div className="space-y-2.5">
                {[
                  { key: "visibleHours", label: "Hours Worked" },
                  { key: "visibleNotes", label: "Task Delivery Notes" },
                  { key: "visibleFiles", label: "Document Downloads" },
                  { key: "visibleComments", label: "Client Comments" },
                  { key: "visibleDeliverables", label: "Deliverables Status" },
                  { key: "visibleReports", label: "Weekly & Monthly Reports" },
                  { key: "visibleCategories", label: "Task Categories" },
                  { key: "visibleActivity", label: "Live Activity Timeline" },
                ].map((item) => {
                  const isVisible = project.adminSettings[item.key as keyof Project['adminSettings']];
                  return (
                    <div key={item.key} className="flex items-center justify-between text-xs py-1 border-b border-slate-950">
                      <span className="text-slate-300 font-medium">{item.label}</span>
                      <button
                        onClick={() => handleUpdateSettingsToggle(item.key as keyof Project['adminSettings'])}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-semibold border transition-all cursor-pointer inline-flex items-center gap-1 ${
                          isVisible 
                            ? "bg-emerald-950/40 border-emerald-900/60 text-emerald-400" 
                            : "bg-slate-950 border-slate-900 text-slate-500"
                        }`}
                      >
                        {isVisible ? (
                          <>
                            <Eye className="h-3 w-3" /> Visible
                          </>
                        ) : (
                          <>
                            <EyeOff className="h-3 w-3" /> Hidden
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Activity Logs Panel */}
          {activityLogs.length > 0 && (
            <div className="bg-slate-900/40 border border-slate-900 rounded-2xl p-6">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-4 flex items-center gap-1.5">
                <Activity className="h-4 w-4 text-emerald-400" />
                Live Project Audit Logs
              </h3>
              <div className="space-y-4 max-h-[300px] overflow-y-auto pr-1">
                {activityLogs.slice(0, 8).map((log) => (
                  <div key={log.id} className="text-xs leading-relaxed border-b border-slate-950 pb-2">
                    <p className="text-slate-300 font-medium">{log.text}</p>
                    <span className="text-[9px] text-slate-500 font-mono">
                      {new Date(log.timestamp).toLocaleDateString()} at {new Date(log.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
