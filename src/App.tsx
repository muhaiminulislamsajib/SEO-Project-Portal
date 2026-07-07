import { useState, useEffect } from "react";
import { Project, Task, TimeEntry, Comment, ProjectFile, ActivityLog, WeeklyReport, MonthlyReport, Category, UserSession, Deliverable } from "./types";
import { dataService } from "./dataService";
import AuthPage from "./components/AuthPage";
import PublicPortal from "./components/PublicPortal";
import Dashboard from "./components/Dashboard";
import TaskManager from "./components/TaskManager";
import TimeTracker from "./components/TimeTracker";
import ReportsManager from "./components/ReportsManager";
import FileManager from "./components/FileManager";
import DeliverablesManager from "./components/DeliverablesManager";

import { 
  Briefcase, CheckSquare, Clock, FileText, FolderOpen, Award, 
  ExternalLink, LogOut, Menu, X, Sparkles, Globe, Layers, ShieldCheck, Database, Plus
} from "lucide-react";

export default function App() {
  // Navigation & Sessions
  const [session, setSession] = useState<UserSession | null>(null);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'tasks' | 'time' | 'reports' | 'deliverables' | 'files'>('dashboard');
  const [isPublicView, setIsPublicView] = useState(false);
  const [publicProjectSlug, setPublicProjectSlug] = useState("wendylynne");

  // Database State Collections
  const [allProjects, setAllProjects] = useState<Project[]>([]);
  const [activeProject, setActiveProject] = useState<Project | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [timeEntries, setTimeEntries] = useState<TimeEntry[]>([]);
  const [deliverables, setDeliverables] = useState<Deliverable[]>([]);
  const [files, setFiles] = useState<ProjectFile[]>([]);
  const [comments, setComments] = useState<Comment[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [weeklyReports, setWeeklyReports] = useState<WeeklyReport[]>([]);
  const [monthlyReports, setMonthlyReports] = useState<MonthlyReport[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

  // UI state
  const [isLoading, setIsLoading] = useState(true);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isDbFirestore, setIsDbFirestore] = useState(true);
  const [copyFeedback, setCopyFeedback] = useState("");

  // Check URL paths on load to support public shareable link
  useEffect(() => {
    const handleRouteDetection = () => {
      const path = window.location.pathname;
      const hash = window.location.hash;
      const searchParams = new URLSearchParams(window.location.search);

      // Check query parameter (e.g. ?share=wendylynne)
      const shareParam = searchParams.get("share") || searchParams.get("project");
      if (shareParam) {
        setPublicProjectSlug(shareParam);
        setIsPublicView(true);
        return;
      }

      // Check hash router (e.g. #/share/wendylynne)
      if (hash.startsWith("#/share/") || hash.startsWith("#/project/")) {
        const parts = hash.split("/");
        const slug = parts[parts.length - 1];
        if (slug) {
          setPublicProjectSlug(slug);
          setIsPublicView(true);
          return;
        }
      }

      // Check standard path (e.g. /share/wendylynne)
      if (path.includes("/share/") || path.includes("/project/")) {
        const parts = path.split("/");
        const slug = parts[parts.length - 1];
        if (slug) {
          setPublicProjectSlug(slug);
          setIsPublicView(true);
          return;
        }
      }
    };

    handleRouteDetection();
    // Watch for hash changes in real-time
    window.addEventListener("hashchange", handleRouteDetection);
    return () => window.removeEventListener("hashchange", handleRouteDetection);
  }, []);

  // Filter visible projects based on session role & email
  const visibleProjects = allProjects.filter(p => {
    if (!session) return false;
    if (session.email === "admin@seoportal.com") return true;
    if (session.role === "Admin") {
      return p.createdBy === session.email;
    }
    if (session.role === "Client" || session.role === "Staff") {
      return p.id === session.projectId;
    }
    return false;
  });

  // Initialize and Seed Data
  useEffect(() => {
    async function initializePortal() {
      setIsLoading(true);
      try {
        // Try to seed Firestore if empty
        await dataService.seedFirestoreIfEmpty();
        
        // Load initial projects
        const projs = await dataService.getProjects();
        setAllProjects(projs);

        // Auto restore previous session if any
        const cachedSession = localStorage.getItem("seo_session");
        if (cachedSession) {
          const parsed = JSON.parse(cachedSession) as UserSession;
          setSession(parsed);
          
          // Filter visible projects for this restored session
          const userProjects = projs.filter(p => {
            if (parsed.email === "admin@seoportal.com") return true;
            if (parsed.role === "Admin") return p.createdBy === parsed.email;
            if (parsed.role === "Client" || parsed.role === "Staff") return p.id === parsed.projectId;
            return false;
          });
          const defaultProj = userProjects.find(p => p.id === parsed.projectId) || userProjects[0] || null;
          setActiveProject(defaultProj);
        } else {
          setActiveProject(null);
        }
        setIsDbFirestore(dataService.isFirestoreEnabled());
      } catch (err) {
        console.error("Initialization warning: falling back to local storage.", err);
        dataService.setFirestoreEnabled(false);
        setIsDbFirestore(false);
      } finally {
        setIsLoading(false);
      }
    }
    initializePortal();
  }, []);

  // Load project-specific sub-collections whenever activeProject or db sync changes
  useEffect(() => {
    if (!activeProject) return;

    async function loadProjectData() {
      try {
        const [t, te, d, f, c, act, wr, mr, cat] = await Promise.all([
          dataService.getTasks(activeProject.id),
          dataService.getTimeEntries(activeProject.id),
          dataService.getDeliverables(activeProject.id),
          dataService.getFiles(activeProject.id),
          dataService.getComments(activeProject.id),
          dataService.getActivityLogs(activeProject.id),
          dataService.getWeeklyReports(activeProject.id),
          dataService.getMonthlyReports(activeProject.id),
          dataService.getCategories(activeProject.id)
        ]);

        setTasks(t);
        setTimeEntries(te);
        setDeliverables(d);
        setFiles(f);
        setComments(c);
        setActivityLogs(act);
        setWeeklyReports(wr);
        setMonthlyReports(mr);
        setCategories(cat);
      } catch (e) {
        console.error("Failed loading data collections for current project", e);
      }
    }
    loadProjectData();
  }, [activeProject, isDbFirestore]);

  // Refresh active workspace handler
  const handleRefreshWorkspace = async () => {
    setIsLoading(true);
    try {
      const projs = await dataService.getProjects();
      setAllProjects(projs);
      
      const currentSession = session || JSON.parse(localStorage.getItem("seo_session") || "null");
      if (currentSession) {
        // Filter projects based on session
        const userProjects = projs.filter(p => {
          if (currentSession.email === "admin@seoportal.com") return true;
          if (currentSession.role === "Admin") return p.createdBy === currentSession.email;
          if (currentSession.role === "Client" || currentSession.role === "Staff") return p.id === currentSession.projectId;
          return false;
        });

        const targetProj = activeProject ? projs.find(p => p.id === activeProject.id) : null;
        if (targetProj && userProjects.some(p => p.id === targetProj.id)) {
          setActiveProject(targetProj);
        } else {
          setActiveProject(userProjects[0] || null);
        }
      } else {
        setActiveProject(null);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  // Auth logins
  const handleLogin = (newSession: UserSession) => {
    setSession(newSession);
    localStorage.setItem("seo_session", JSON.stringify(newSession));
    
    // Pick associated project from the user's visible projects
    const userProjects = allProjects.filter(p => {
      if (newSession.email === "admin@seoportal.com") return true;
      if (newSession.role === "Admin") return p.createdBy === newSession.email;
      if (newSession.role === "Client" || newSession.role === "Staff") return p.id === newSession.projectId;
      return false;
    });

    const defaultProj = userProjects.find(p => p.id === newSession.projectId) || userProjects[0] || null;
    setActiveProject(defaultProj);
    setActiveTab("dashboard");
  };

  const handleLogout = () => {
    setSession(null);
    localStorage.removeItem("seo_session");
    setActiveProject(null);
    setActiveTab("dashboard");
  };

  // Create project handler (Admin)
  const handleAddProject = async (name: string, slug: string) => {
    const newProj: Project = {
      id: "proj_" + Date.now(),
      name,
      slug,
      shareToken: Math.random().toString(36).substring(2, 10),
      currentPhase: "Setup & Consultation Audits",
      status: "Planned",
      createdAt: new Date().toISOString(),
      lastUpdated: new Date().toISOString(),
      createdBy: session?.email,
      adminSettings: {
        visibleHours: true,
        visibleNotes: true,
        visibleFiles: true,
        visibleComments: true,
        visibleDeliverables: true,
        visibleReports: true,
        visibleCategories: true,
        visibleActivity: true
      }
    };

    await dataService.saveProject(newProj);
    const updatedProjs = await dataService.getProjects();
    setAllProjects(updatedProjs);
    setActiveProject(newProj);
    
    // Seed default categories for this project
    const defaults = [
      "SEO Strategy", "Technical SEO", "On-Page SEO", "Keyword Research", "Content Strategy", "AEO", "Meeting", "Reporting"
    ];
    for (const d of defaults) {
      await dataService.saveCategory({
        id: "cat_" + Math.random().toString(36).substring(2, 9),
        projectId: newProj.id,
        name: d,
        isDefault: true
      });
    }

    await dataService.addActivityLog(newProj.id, `Project workspace "${name}" successfully launched`, "project");
    handleRefreshWorkspace();
  };

  // Update project metadata/settings
  const handleUpdateProject = async (updatedProject: Project) => {
    await dataService.saveProject(updatedProject);
    setActiveProject(updatedProject);
    const projs = await dataService.getProjects();
    setAllProjects(projs);
  };

  // Delete project workspace
  const handleDeleteProject = async (id: string) => {
    await dataService.deleteProject(id);
    const updated = await dataService.getProjects();
    setAllProjects(updated);
    
    // Pick the next visible project for the current session
    const currentSession = session || JSON.parse(localStorage.getItem("seo_session") || "null");
    if (currentSession) {
      const remainingVisible = updated.filter(p => {
        if (currentSession.email === "admin@seoportal.com") return true;
        if (currentSession.role === "Admin") return p.createdBy === currentSession.email;
        if (currentSession.role === "Client" || currentSession.role === "Staff") return p.id === currentSession.projectId;
        return false;
      });
      if (remainingVisible.length > 0) {
        setActiveProject(remainingVisible[0]);
      } else {
        setActiveProject(null);
      }
    } else {
      setActiveProject(null);
    }
  };

  // Toggle database sync modes (Firestore / Offline Local Cache)
  const handleToggleDbMode = () => {
    const nextMode = !isDbFirestore;
    dataService.setFirestoreEnabled(nextMode);
    setIsDbFirestore(nextMode);
  };

  // Copy shareable link helper
  const handleCopyShareLink = () => {
    if (!activeProject) return;
    const shareUrl = `${window.location.origin}${window.location.pathname}?share=${activeProject.slug}`;
    navigator.clipboard.writeText(shareUrl);
    setCopyFeedback("Public link copied!");
    setTimeout(() => setCopyFeedback(""), 2500);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-slate-100">
        <div className="h-10 w-10 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin mb-4" />
        <p className="text-sm font-medium text-slate-400">Loading consulting portal data...</p>
      </div>
    );
  }

  // If public route slug is detected in url, render the public progress dashboard
  if (isPublicView) {
    return (
      <PublicPortal 
        projectSlug={publicProjectSlug} 
        onBackToLogin={() => {
          setIsPublicView(false);
          // clear hash or query to avoid loop
          window.location.hash = "";
        }} 
      />
    );
  }

  // If no user is logged in, show beautiful auth page
  if (!session) {
    return (
      <AuthPage 
        onLogin={handleLogin} 
        onViewPublic={() => {
          setPublicProjectSlug(allProjects[0]?.slug || "wendylynne");
          setIsPublicView(true);
        }} 
        allProjects={allProjects}
      />
    );
  }

  // Render Logged-in Platform View
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex relative overflow-hidden font-sans">
      
      {/* GLOW DECORATIONS */}
      <div className="absolute top-[-10%] left-[-10%] w-[35%] h-[35%] rounded-full bg-emerald-900/5 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[35%] h-[35%] rounded-full bg-blue-900/5 blur-[120px] pointer-events-none" />

      {/* MOBILE HEADER BAR */}
      <div className="md:hidden w-full h-14 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between px-4 sticky top-0 z-50 backdrop-blur no-print">
        <div className="flex items-center gap-2">
          <div className="h-7 w-7 rounded-lg bg-gradient-to-tr from-emerald-500 to-blue-600 flex items-center justify-center">
            <Sparkles className="h-4 w-4 text-white" />
          </div>
          <span className="text-xs font-extrabold tracking-tight font-display text-white">SEO Project Portal</span>
        </div>
        <button
          onClick={() => setIsSidebarOpen(!isSidebarOpen)}
          className="p-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-300"
        >
          {isSidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* SIDEBAR NAVIGATION (Sticky left panel) */}
      <div className={`w-64 border-r border-slate-900 bg-slate-950/95 backdrop-blur-md flex flex-col justify-between p-5 shrink-0 h-screen sticky top-0 z-40 transition-transform duration-300 md:translate-x-0 no-print ${
        isSidebarOpen ? 'translate-x-0' : '-translate-x-full md:flex'
      } fixed md:relative`}>
        
        <div className="space-y-6">
          {/* Brand Identity */}
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-emerald-500 to-blue-600 flex items-center justify-center shadow-lg shadow-emerald-500/10">
              <Sparkles className="h-4.5 w-4.5 text-white" />
            </div>
            <div>
              <h2 className="text-sm font-black tracking-tight font-display text-white">SEO Project Portal</h2>
              <span className="text-[9px] text-slate-500 uppercase tracking-widest font-bold">Workspace Platform</span>
            </div>
          </div>

          {/* Active project mini info */}
          {activeProject && (
            <div className="p-3 bg-slate-900/40 border border-slate-900/80 rounded-xl space-y-1">
              <span className="text-[8px] font-bold text-slate-500 uppercase tracking-wider block">Active Workspace</span>
              <p className="text-xs font-bold text-slate-200 line-clamp-1">{activeProject.name}</p>
              <div className="flex items-center gap-1 text-[10px] text-slate-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span>{activeProject.status}</span>
              </div>
            </div>
          )}

          {/* Nav links */}
          <nav className="space-y-1">
            {[
              { id: 'dashboard', label: 'Overview Panel', icon: Layers },
              { id: 'tasks', label: 'SEO Tasks Catalog', icon: CheckSquare },
              { id: 'time', label: 'Consulting Hours', icon: Clock },
              { id: 'reports', label: 'Executive Summaries', icon: FileText },
              { id: 'deliverables', label: 'Project Deliverables', icon: Award },
              { id: 'files', label: 'Documents Vault', icon: FolderOpen },
            ].map((link) => {
              const Icon = link.icon;
              const isActive = activeTab === link.id;
              return (
                <button
                  key={link.id}
                  onClick={() => { setActiveTab(link.id as any); setIsSidebarOpen(false); }}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold tracking-wide transition-all cursor-pointer ${
                    isActive 
                      ? 'bg-gradient-to-r from-emerald-500/10 to-emerald-500/5 text-emerald-400 border-l-[3px] border-emerald-500 pl-2.5 shadow-sm shadow-emerald-500/5' 
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/30 border-l-[3px] border-transparent'
                  }`}
                >
                  <Icon className={`h-4.5 w-4.5 ${isActive ? 'text-emerald-400' : 'text-slate-500'}`} />
                  {link.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Database Toggle and active user session block */}
        <div className="space-y-4 pt-4 border-t border-slate-900">
          {/* Active User session details card */}
          <div className="flex items-center gap-3 bg-slate-900/40 p-3 border border-slate-900/60 rounded-xl">
            <div className="h-8 w-8 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center shrink-0">
              <span className="text-xs font-bold text-slate-300">{session.name[0]}</span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-slate-100 truncate">{session.name}</p>
              <span className="text-[9px] uppercase tracking-wider font-bold text-slate-500 block">{session.role}</span>
            </div>
          </div>

          {/* Database Toggle */}
          <button
            onClick={handleToggleDbMode}
            className="w-full flex items-center justify-between p-2.5 bg-slate-950 hover:bg-slate-900 border border-slate-900 hover:border-slate-800 rounded-xl text-[10px] font-semibold text-slate-400 transition-all cursor-pointer"
            title="Switch sync modes between Google Cloud Firestore or Offline Cache"
          >
            <span className="flex items-center gap-1.5">
              <Database className="h-3.5 w-3.5 text-emerald-500" />
              <span>Db Sync: {isDbFirestore ? 'Firestore' : 'Local Cache'}</span>
            </span>
            <span className={`h-1.5 w-1.5 rounded-full ${isDbFirestore ? 'bg-emerald-400 animate-pulse' : 'bg-yellow-400'}`} />
          </button>
        </div>

      </div>

      {/* MAIN VIEW CONTENT AREA (col-span 9) */}
      <div className="flex-1 min-w-0 overflow-y-auto px-4 sm:px-8 py-8 h-screen relative">
        
        {/* UPPER DASHBOARD BAR - Quick links (no-print) */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-900 pb-4 mb-8 no-print">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span>Project Portal: <strong className="text-white">{activeProject?.name}</strong></span>
          </div>

          {/* Quick share actions */}
          <div className="flex items-center gap-3">
            {activeProject && (
              <div className="flex items-center gap-1">
                <button
                  onClick={handleCopyShareLink}
                  className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-xl text-xs font-semibold text-slate-300 hover:text-white flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Globe className="h-3.5 w-3.5 text-emerald-500 animate-pulse" />
                  <span>Public Progress Link</span>
                </button>
                {copyFeedback && (
                  <span className="text-[10px] text-emerald-400 font-medium px-2 py-1 rounded bg-emerald-950/40 border border-emerald-900/20 font-mono">
                    {copyFeedback}
                  </span>
                )}
              </div>
            )}

            <button
              onClick={handleLogout}
              className="p-1.5 bg-slate-900 hover:bg-slate-800 rounded-xl border border-slate-800 text-slate-400 hover:text-red-400 transition-colors cursor-pointer"
              title="Sign Out of Portal"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Tab Routing Renders */}
        {activeProject ? (
          <div>
            {activeTab === 'dashboard' && (
              <Dashboard
                session={session}
                project={activeProject}
                allProjects={visibleProjects}
                tasks={tasks}
                timeEntries={timeEntries}
                activityLogs={activityLogs}
                onSelectProject={(pId) => {
                  const target = visibleProjects.find(p => p.id === pId);
                  if (target) setActiveProject(target);
                }}
                onRefreshData={handleRefreshWorkspace}
                onAddProject={handleAddProject}
                onUpdateProject={handleUpdateProject}
                onDeleteProject={handleDeleteProject}
              />
            )}

            {activeTab === 'tasks' && (
              <TaskManager
                session={session}
                project={activeProject}
                tasks={tasks}
                timeEntries={timeEntries}
                comments={comments}
                categories={categories}
                onRefreshData={handleRefreshWorkspace}
                onSaveTask={async (t) => {
                  await dataService.saveTask(t);
                  // refresh local tasks
                  setTasks(await dataService.getTasks(activeProject.id));
                  setActivityLogs(await dataService.getActivityLogs(activeProject.id));
                }}
                onDeleteTask={async (tId) => {
                  await dataService.deleteTask(tId, activeProject.id);
                  setTasks(await dataService.getTasks(activeProject.id));
                  setActivityLogs(await dataService.getActivityLogs(activeProject.id));
                }}
                onSaveComment={async (c) => {
                  await dataService.saveComment(c);
                  setComments(await dataService.getComments(activeProject.id));
                }}
                onSaveTimeEntry={async (te) => {
                  await dataService.saveTimeEntry(te);
                  setTimeEntries(await dataService.getTimeEntries(activeProject.id));
                  setTasks(await dataService.getTasks(activeProject.id));
                  setActivityLogs(await dataService.getActivityLogs(activeProject.id));
                }}
              />
            )}

            {activeTab === 'time' && (
              <TimeTracker
                session={session}
                project={activeProject}
                tasks={tasks}
                timeEntries={timeEntries}
                categories={categories}
                onSaveTimeEntry={async (entry) => {
                  await dataService.saveTimeEntry(entry);
                  setTimeEntries(await dataService.getTimeEntries(activeProject.id));
                  setTasks(await dataService.getTasks(activeProject.id));
                  setActivityLogs(await dataService.getActivityLogs(activeProject.id));
                }}
                onDeleteTimeEntry={async (id) => {
                  await dataService.deleteTimeEntry(id, activeProject.id);
                  setTimeEntries(await dataService.getTimeEntries(activeProject.id));
                  setTasks(await dataService.getTasks(activeProject.id));
                  setActivityLogs(await dataService.getActivityLogs(activeProject.id));
                }}
              />
            )}

            {activeTab === 'reports' && (
              <ReportsManager
                session={session}
                project={activeProject}
                tasks={tasks}
                timeEntries={timeEntries}
                weeklyReports={weeklyReports}
                monthlyReports={monthlyReports}
                categories={categories}
                onSaveWeeklyReport={async (rep) => {
                  await dataService.saveWeeklyReport(rep);
                  setWeeklyReports(await dataService.getWeeklyReports(activeProject.id));
                  setActivityLogs(await dataService.getActivityLogs(activeProject.id));
                }}
                onSaveMonthlyReport={async (rep) => {
                  await dataService.saveMonthlyReport(rep);
                  setMonthlyReports(await dataService.getMonthlyReports(activeProject.id));
                  setActivityLogs(await dataService.getActivityLogs(activeProject.id));
                }}
                onDeleteWeeklyReport={async (id) => {
                  await dataService.deleteWeeklyReport(id, activeProject.id);
                  setWeeklyReports(await dataService.getWeeklyReports(activeProject.id));
                }}
                onDeleteMonthlyReport={async (id) => {
                  await dataService.deleteMonthlyReport(id, activeProject.id);
                  setMonthlyReports(await dataService.getMonthlyReports(activeProject.id));
                }}
              />
            )}

            {activeTab === 'deliverables' && (
              <DeliverablesManager
                session={session}
                project={activeProject}
                deliverables={deliverables}
                onSaveDeliverable={async (d) => {
                  await dataService.saveDeliverable(d);
                  setDeliverables(await dataService.getDeliverables(activeProject.id));
                  setActivityLogs(await dataService.getActivityLogs(activeProject.id));
                }}
                onDeleteDeliverable={async (id) => {
                  await dataService.deleteDeliverable(id, activeProject.id);
                  setDeliverables(await dataService.getDeliverables(activeProject.id));
                  setActivityLogs(await dataService.getActivityLogs(activeProject.id));
                }}
              />
            )}

            {activeTab === 'files' && (
              <FileManager
                session={session}
                project={activeProject}
                files={files}
                onSaveFile={async (f) => {
                  await dataService.saveFile(f);
                  setFiles(await dataService.getFiles(activeProject.id));
                  setActivityLogs(await dataService.getActivityLogs(activeProject.id));
                }}
                onDeleteFile={async (id) => {
                  await dataService.deleteFile(id, activeProject.id);
                  setFiles(await dataService.getFiles(activeProject.id));
                  setActivityLogs(await dataService.getActivityLogs(activeProject.id));
                }}
              />
            )}
          </div>
        ) : (
          <div className="max-w-xl mx-auto bg-slate-900/60 border border-slate-800 rounded-2xl p-8 shadow-2xl relative mt-8">
            <div className="absolute top-0 right-0 p-4">
              <span className="h-2 w-2 rounded-full bg-yellow-500 block animate-pulse" />
            </div>
            <h3 className="text-lg font-bold text-white tracking-tight font-display mb-2 flex items-center gap-2">
              <Briefcase className="h-5 w-5 text-emerald-400" />
              Set up your project from scratch
            </h3>
            <p className="text-xs text-slate-400 mb-6">
              You do not have any active project workspaces yet. To get started, launch a new consulting workspace below.
            </p>
            {session.role === "Admin" ? (
              <form onSubmit={async (e) => {
                e.preventDefault();
                const form = e.currentTarget;
                const nameInput = form.elements.namedItem("projName") as HTMLInputElement;
                const slugInput = form.elements.namedItem("projSlug") as HTMLInputElement;
                if (nameInput.value && slugInput.value) {
                  await handleAddProject(nameInput.value, slugInput.value);
                }
              }} className="space-y-4">
                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Project Name</label>
                  <input
                    name="projName"
                    type="text"
                    required
                    placeholder="e.g. Acme Corporation SEO Consulting"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                    onChange={(e) => {
                      const form = e.target.form;
                      if (form) {
                        const slugInput = form.elements.namedItem("projSlug") as HTMLInputElement;
                        slugInput.value = e.target.value.toLowerCase().replace(/[^a-z0-9]/g, "-");
                      }
                    }}
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Public URL Slug</label>
                  <div className="flex items-center">
                    <span className="bg-slate-950 border-y border-l border-slate-800 text-slate-500 text-xs px-3 py-2.5 rounded-l-xl font-mono">
                      /share/
                    </span>
                    <input
                      name="projSlug"
                      type="text"
                      required
                      placeholder="acme-seo"
                      className="w-full bg-slate-950 border border-slate-800 rounded-r-xl px-3.5 py-2.5 text-xs text-slate-200 focus:ring-1 focus:ring-emerald-500 focus:outline-none font-mono"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 px-4 bg-gradient-to-r from-emerald-400 to-emerald-500 hover:from-emerald-300 hover:to-emerald-400 text-slate-950 font-bold rounded-xl text-xs cursor-pointer transition-all duration-150 transform active:scale-95 flex items-center justify-center gap-1"
                >
                  <Plus className="h-4 w-4" />
                  Launch Workspace & Start From Scratch
                </button>
              </form>
            ) : (
              <div className="text-center bg-slate-950/40 p-4 border border-slate-800/50 rounded-xl">
                <p className="text-xs text-slate-400">
                  Please contact your Portal SEO Admin to set up your client workspace and assign you access!
                </p>
              </div>
            )}
          </div>
        )}

        {/* Page Footer */}
        <div className="mt-16 text-center text-[10px] text-slate-600 border-t border-slate-900 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <span>
            SEO Project Portal © 2026. Built securely by Google AI Studio.
          </span>
          {activeProject && (
            <span className="font-mono">
              Last Updated: {activeProject.lastUpdated ? new Date(activeProject.lastUpdated).toLocaleString() : "Just now"}
            </span>
          )}
        </div>

      </div>
    </div>
  );
}
