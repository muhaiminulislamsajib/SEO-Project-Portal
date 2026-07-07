import { useState, useEffect } from "react";
import { Project, Task, TimeEntry, Deliverable, ProjectFile, ActivityLog, WeeklyReport, MonthlyReport, Category } from "../types";
import { dataService } from "../dataService";
import { 
  Clock, CheckCircle2, Circle, Calendar, FileText, Folder, Activity, 
  Search, Shield, Check, Lock, ChevronRight, Download, Sparkles, ExternalLink, CalendarDays, BarChart2
} from "lucide-react";

interface PublicPortalProps {
  projectSlug: string;
  onBackToLogin: () => void;
}

export default function PublicPortal({ projectSlug, onBackToLogin }: PublicPortalProps) {
  const [project, setProject] = useState<Project | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [timeEntries, setTimeEntries] = useState<TimeEntry[]>([]);
  const [deliverables, setDeliverables] = useState<Deliverable[]>([]);
  const [files, setFiles] = useState<ProjectFile[]>([]);
  const [activity, setActivity] = useState<ActivityLog[]>([]);
  const [weeklyReports, setWeeklyReports] = useState<WeeklyReport[]>([]);
  const [monthlyReports, setMonthlyReports] = useState<MonthlyReport[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState<'overview' | 'tasks' | 'reports' | 'deliverables' | 'files' | 'activity'>('overview');
  
  // Filtering and Search for Tasks tab
  const [taskSearch, setTaskSearch] = useState("");
  const [taskCategory, setTaskCategory] = useState("all");
  const [taskStatus, setTaskStatus] = useState("all");
  const [taskPriority, setTaskPriority] = useState("all");

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const allProjs = await dataService.getProjects();
        // find project by slug or ID or fallback to the first one (e.g. wendylynne)
        let foundProj = allProjs.find(p => p.slug === projectSlug || p.id === projectSlug);
        
        if (!foundProj && projectSlug === "wendylynne") {
          foundProj = allProjs.find(p => p.slug === "wendylynne");
        }
        if (!foundProj && allProjs.length > 0) {
          foundProj = allProjs[0]; // fallback
        }

        if (foundProj) {
          setProject(foundProj);
          const [t, te, d, f, act, wr, mr, cat] = await Promise.all([
            dataService.getTasks(foundProj.id),
            dataService.getTimeEntries(foundProj.id),
            dataService.getDeliverables(foundProj.id),
            dataService.getFiles(foundProj.id),
            dataService.getActivityLogs(foundProj.id),
            dataService.getWeeklyReports(foundProj.id),
            dataService.getMonthlyReports(foundProj.id),
            dataService.getCategories(foundProj.id)
          ]);

          setTasks(t);
          setTimeEntries(te);
          setDeliverables(d);
          setFiles(f);
          setActivity(act);
          setWeeklyReports(wr.filter(r => r.isPublished));
          setMonthlyReports(mr.filter(r => r.isPublished));
          setCategories(cat);
        } else {
          setError("Requested SEO project portal slug could not be located.");
        }
      } catch (err) {
        console.error(err);
        setError("Error loading project public data.");
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [projectSlug]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-slate-100">
        <div className="h-10 w-10 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin mb-4" />
        <p className="text-sm font-medium text-slate-400">Loading secure project workspace...</p>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-slate-100 p-6 text-center">
        <div className="h-14 w-14 rounded-2xl bg-red-950/50 border border-red-900/40 flex items-center justify-center mb-4">
          <Lock className="h-6 w-6 text-red-400" />
        </div>
        <h3 className="text-xl font-bold font-display mb-2">Access Denied</h3>
        <p className="text-sm text-slate-400 max-w-md mb-6">{error || "Project link is inactive or restricted."}</p>
        <button 
          onClick={onBackToLogin}
          className="px-4 py-2 bg-slate-900 border border-slate-800 rounded-xl hover:bg-slate-800 text-xs font-semibold text-white transition-all cursor-pointer"
        >
          Return to Portal Login
        </button>
      </div>
    );
  }

  const settings = project.adminSettings;

  // Derived Statistics (respecting admin visibility rules)
  const visibleTasks = tasks.filter(t => t.clientVisible);
  const totalTasksCount = visibleTasks.length;
  const completedTasksCount = visibleTasks.filter(t => t.status === 'Completed').length;
  const inProgressTasksCount = visibleTasks.filter(t => t.status === 'In Progress').length;
  const pendingTasksCount = visibleTasks.filter(t => t.status === 'Pending' || t.status === 'Planned').length;
  
  // Calculate aggregate progress percentage of visible tasks
  const avgProgress = totalTasksCount > 0 
    ? Math.round(visibleTasks.reduce((acc, t) => acc + (t.progress || 0), 0) / totalTasksCount)
    : 0;

  // Logged Hours calculations (only computed if visibleHours is active)
  const totalHoursLogged = settings.visibleHours 
    ? timeEntries.reduce((acc, curr) => acc + curr.hours + (curr.minutes / 60), 0)
    : 0;

  const currentActiveTask = visibleTasks.find(t => t.status === 'In Progress') || visibleTasks.find(t => t.status === 'Researching');

  // Filter Tasks
  const filteredTasks = visibleTasks.filter(t => {
    const matchesSearch = t.name.toLowerCase().includes(taskSearch.toLowerCase()) || 
                          t.description.toLowerCase().includes(taskSearch.toLowerCase()) ||
                          t.tags.some(tag => tag.toLowerCase().includes(taskSearch.toLowerCase()));
    const matchesCategory = taskCategory === "all" || t.category === taskCategory;
    const matchesStatus = taskStatus === "all" || t.status === taskStatus;
    const matchesPriority = taskPriority === "all" || t.priority === taskPriority;
    return matchesSearch && matchesCategory && matchesStatus && matchesPriority;
  });

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans pb-16">
      {/* Decorative gradients */}
      <div className="absolute top-0 left-0 w-full h-[320px] bg-gradient-to-b from-emerald-950/20 to-transparent pointer-events-none" />
      
      {/* Top Banner & Header */}
      <div className="border-b border-slate-900 bg-slate-950/90 backdrop-blur sticky top-0 z-30 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-emerald-500 to-blue-600 flex items-center justify-center shadow-md">
              <Sparkles className="h-5 w-5 text-white animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] uppercase tracking-widest font-bold text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-900/50">
                  Public Share Link
                </span>
                <span className="text-[10px] text-slate-500 flex items-center gap-1">
                  <Shield className="h-3 w-3" /> Read Only
                </span>
              </div>
              <h1 className="text-xl font-bold text-white tracking-tight font-display">{project.name}</h1>
            </div>
          </div>
          
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <button 
              onClick={onBackToLogin}
              className="w-full sm:w-auto px-4 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-800 transition-all cursor-pointer"
            >
              Sign In to Management
            </button>
          </div>
        </div>
      </div>

      {/* Main Grid Wrapper */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        
        {/* Project Header Widget */}
        <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-6 mb-8 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 rounded-full blur-2xl pointer-events-none" />
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="md:col-span-2 space-y-2">
              <h3 className="text-slate-400 text-xs font-bold uppercase tracking-wider">Current Project Phase</h3>
              <p className="text-lg font-bold text-white font-display flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                {project.currentPhase}
              </p>
              <div className="pt-2">
                <div className="flex items-center justify-between text-xs mb-1 text-slate-400">
                  <span>Aggregate SEO Progress</span>
                  <span className="font-mono text-emerald-400 font-semibold">{avgProgress}%</span>
                </div>
                <div className="w-full h-2 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                  <div 
                    className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400 rounded-full transition-all duration-1000"
                    style={{ width: `${avgProgress}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 md:col-span-2 md:border-l md:border-slate-800/60 md:pl-6">
              <div className="space-y-1">
                <span className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">Project Status</span>
                <div>
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                    project.status === 'In Progress' ? 'bg-emerald-950 text-emerald-400 border border-emerald-900/40' :
                    project.status === 'Planned' ? 'bg-blue-950 text-blue-400 border border-blue-900/40' :
                    project.status === 'Completed' ? 'bg-indigo-950 text-indigo-400 border border-indigo-900/40' :
                    'bg-slate-900 text-slate-400 border border-slate-800'
                  }`}>
                    <span className={`h-1.5 w-1.5 rounded-full ${
                      project.status === 'In Progress' ? 'bg-emerald-400' :
                      project.status === 'Planned' ? 'bg-blue-400' :
                      project.status === 'Completed' ? 'bg-indigo-400' : 'bg-slate-400'
                    }`} />
                    {project.status}
                  </span>
                </div>
              </div>

              {settings.visibleHours && (
                <div className="space-y-1">
                  <span className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">Total Hours Logged</span>
                  <div className="flex items-baseline gap-1">
                    <span className="text-2xl font-extrabold text-white tracking-tight">{totalHoursLogged.toFixed(1)}</span>
                    <span className="text-xs text-slate-500 font-mono">hrs</span>
                  </div>
                </div>
              )}

              <div className="space-y-1 col-span-2">
                <span className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">Current Active Focus</span>
                <p className="text-xs font-medium text-slate-200 line-clamp-1">
                  {currentActiveTask ? currentActiveTask.name : "Reviewing finished milestones"}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1 bg-slate-900/40 border border-slate-900 p-1 rounded-xl mb-8 overflow-x-auto no-print">
          <button 
            onClick={() => setActiveTab('overview')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all shrink-0 cursor-pointer ${activeTab === 'overview' ? 'bg-slate-800 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'}`}
          >
            Project Overview
          </button>
          <button 
            onClick={() => setActiveTab('tasks')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all shrink-0 cursor-pointer ${activeTab === 'tasks' ? 'bg-slate-800 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'}`}
          >
            Tasks ({totalTasksCount})
          </button>
          {settings.visibleReports && (
            <button 
              onClick={() => setActiveTab('reports')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all shrink-0 cursor-pointer ${activeTab === 'reports' ? 'bg-slate-800 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'}`}
            >
              Reports ({weeklyReports.length + monthlyReports.length})
            </button>
          )}
          {settings.visibleDeliverables && (
            <button 
              onClick={() => setActiveTab('deliverables')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all shrink-0 cursor-pointer ${activeTab === 'deliverables' ? 'bg-slate-800 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'}`}
            >
              Deliverables ({deliverables.length})
            </button>
          )}
          {settings.visibleFiles && (
            <button 
              onClick={() => setActiveTab('files')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all shrink-0 cursor-pointer ${activeTab === 'files' ? 'bg-slate-800 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'}`}
            >
              Files ({files.length})
            </button>
          )}
          {settings.visibleActivity && (
            <button 
              onClick={() => setActiveTab('activity')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all shrink-0 cursor-pointer ${activeTab === 'activity' ? 'bg-slate-800 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'}`}
            >
              Recent Activity
            </button>
          )}
        </div>

        {/* Tab Contents */}
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left Content Area: Progress Timeline */}
            <div className="lg:col-span-2 space-y-8">
              <div className="bg-slate-900/40 border border-slate-900 rounded-2xl p-6">
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300 font-display mb-6 flex items-center gap-2">
                  <BarChart2 className="h-4 w-4 text-emerald-400" />
                  SEO Project Timeline & Milestones
                </h3>
                
                <div className="relative border-l border-slate-800/80 ml-3 pl-6 space-y-6">
                  {visibleTasks.map((t, i) => {
                    const isCompleted = t.status === "Completed";
                    const isInProgress = t.status === "In Progress" || t.status === "Researching";
                    return (
                      <div key={t.id} className="relative group">
                        {/* Dot */}
                        <span className={`absolute -left-[31px] top-1.5 flex h-4 w-4 items-center justify-center rounded-full border bg-slate-950 transition-colors ${
                          isCompleted ? "border-emerald-500 bg-emerald-950 text-emerald-400" :
                          isInProgress ? "border-yellow-500 bg-yellow-950 text-yellow-400" :
                          "border-slate-800 text-slate-600"
                        }`}>
                          {isCompleted ? (
                            <Check className="h-2.5 w-2.5 stroke-[3]" />
                          ) : isInProgress ? (
                            <span className="h-1.5 w-1.5 rounded-full bg-yellow-400 animate-pulse" />
                          ) : null}
                        </span>

                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                          <h4 className={`text-sm font-semibold transition-colors ${isCompleted ? 'text-slate-400 line-through' : 'text-slate-100'}`}>
                            {t.name}
                          </h4>
                          <span className={`text-[10px] px-2 py-0.5 rounded font-medium self-start sm:self-center ${
                            isCompleted ? 'bg-emerald-950/40 text-emerald-400 border border-emerald-900/20' :
                            isInProgress ? 'bg-yellow-950/40 text-yellow-400 border border-yellow-900/20 animate-pulse' :
                            'bg-slate-950 text-slate-500 border border-slate-900'
                          }`}>
                            {t.status}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-400 line-clamp-2">{t.description}</p>
                        {settings.visibleNotes && t.notes && (
                          <div className="mt-2 bg-slate-950/40 border border-slate-900 p-2.5 rounded-lg text-xs text-slate-400 italic">
                            {t.notes}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Weekly/Monthly summary snippet if reports are enabled */}
              {settings.visibleReports && (weeklyReports.length > 0 || monthlyReports.length > 0) && (
                <div className="bg-slate-900/40 border border-slate-900 rounded-2xl p-6">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300 font-display mb-4 flex items-center gap-2">
                    <FileText className="h-4 w-4 text-emerald-400" />
                    Latest Executive Report Published
                  </h3>
                  {monthlyReports.length > 0 ? (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between border-b border-slate-900 pb-2">
                        <span className="text-xs font-bold text-white">{monthlyReports[0].monthName} Report</span>
                        <span className="text-[10px] font-mono text-slate-500">Released {new Date(monthlyReports[0].createdAt).toLocaleDateString()}</span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed italic">"{monthlyReports[0].summary}"</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                        <div className="bg-slate-950/50 p-2.5 rounded-lg border border-slate-900">
                          <span className="text-[10px] text-slate-500 uppercase font-semibold">Major Achievements</span>
                          <p className="text-xs text-slate-300 mt-1 line-clamp-3">{monthlyReports[0].majorAccomplishments}</p>
                        </div>
                        <div className="bg-slate-950/50 p-2.5 rounded-lg border border-slate-900">
                          <span className="text-[10px] text-slate-500 uppercase font-semibold">Goals For Next Period</span>
                          <p className="text-xs text-slate-300 mt-1 line-clamp-3">{monthlyReports[0].nextMonthGoals}</p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between border-b border-slate-900 pb-2">
                        <span className="text-xs font-bold text-white">{weeklyReports[0].weekNumber} Report</span>
                        <span className="text-[10px] font-mono text-slate-500">Released {new Date(weeklyReports[0].createdAt).toLocaleDateString()}</span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed italic">"{weeklyReports[0].summary}"</p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Right Side Column: Stats Widget & Activity Panel */}
            <div className="space-y-8">
              {/* Task Breakdown Stats */}
              <div className="bg-slate-900/40 border border-slate-900 rounded-2xl p-6">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-4">Task Stat Breakdowns</h3>
                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-2">
                    <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-900 text-center">
                      <span className="text-lg font-bold text-emerald-400">{completedTasksCount}</span>
                      <p className="text-[9px] text-slate-500 font-semibold uppercase tracking-wider mt-1">Completed</p>
                    </div>
                    <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-900 text-center">
                      <span className="text-lg font-bold text-yellow-400">{inProgressTasksCount}</span>
                      <p className="text-[9px] text-slate-500 font-semibold uppercase tracking-wider mt-1">Active</p>
                    </div>
                    <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-900 text-center">
                      <span className="text-lg font-bold text-slate-400">{pendingTasksCount}</span>
                      <p className="text-[9px] text-slate-500 font-semibold uppercase tracking-wider mt-1">Pending</p>
                    </div>
                  </div>

                  <div className="border-t border-slate-900 pt-4 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Total Visible Task Elements</span>
                      <span className="font-mono text-slate-200">{totalTasksCount}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Project Completion Ratio</span>
                      <span className="font-mono text-slate-200">
                        {totalTasksCount > 0 ? Math.round((completedTasksCount / totalTasksCount) * 100) : 0}%
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Portal Version Status</span>
                      <span className="text-emerald-400 bg-emerald-950/40 px-1.5 py-0.5 rounded text-[10px] font-mono">Live</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Recent Activity Mini-List */}
              {settings.visibleActivity && activity.length > 0 && (
                <div className="bg-slate-900/40 border border-slate-900 rounded-2xl p-6">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300 font-display mb-4 flex items-center gap-2">
                    <Activity className="h-4 w-4 text-emerald-400" />
                    Recent Live Progress Logs
                  </h3>
                  <div className="space-y-4">
                    {activity.slice(0, 5).map((act) => (
                      <div key={act.id} className="flex gap-3 text-xs leading-relaxed">
                        <div className="mt-1 h-1.5 w-1.5 rounded-full bg-slate-700 shrink-0" />
                        <div>
                          <p className="text-slate-300">{act.text}</p>
                          <span className="text-[10px] text-slate-500 font-mono">
                            {new Date(act.timestamp).toLocaleDateString()} at {new Date(act.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'tasks' && (
          <div className="space-y-6">
            {/* Filter and Search Bar */}
            <div className="flex flex-col md:flex-row gap-4 bg-slate-900/30 border border-slate-900 p-4 rounded-2xl">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                <input 
                  type="text"
                  placeholder="Search public tasks by keyword or tag..."
                  value={taskSearch}
                  onChange={(e) => setTaskSearch(e.target.value)}
                  className="w-full bg-slate-950/80 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs focus:ring-1 focus:ring-emerald-500/30 focus:border-emerald-500 placeholder-slate-500"
                />
              </div>
              <div className="grid grid-cols-3 gap-2 shrink-0">
                <select
                  value={taskCategory}
                  onChange={(e) => setTaskCategory(e.target.value)}
                  className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-300"
                >
                  <option value="all">Categories (All)</option>
                  {Array.from(new Set(visibleTasks.map(t => t.category))).map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
                <select
                  value={taskStatus}
                  onChange={(e) => setTaskStatus(e.target.value)}
                  className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-300"
                >
                  <option value="all">Statuses (All)</option>
                  <option value="Completed">Completed</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Researching">Researching</option>
                  <option value="Pending">Pending</option>
                  <option value="Planned">Planned</option>
                </select>
                <select
                  value={taskPriority}
                  onChange={(e) => setTaskPriority(e.target.value)}
                  className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-300"
                >
                  <option value="all">Priorities (All)</option>
                  <option value="Critical">Critical</option>
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </div>
            </div>

            {/* Task Cards/List */}
            <div className="grid grid-cols-1 gap-4">
              {filteredTasks.length === 0 ? (
                <div className="text-center py-12 bg-slate-900/20 border border-dashed border-slate-800 rounded-2xl">
                  <p className="text-xs text-slate-500 font-medium">No visible tasks matched search criteria.</p>
                </div>
              ) : (
                filteredTasks.map(t => {
                  const isCompleted = t.status === "Completed";
                  return (
                    <div key={t.id} className="bg-slate-900/30 border border-slate-900 hover:border-slate-800/80 rounded-2xl p-5 transition-all">
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-3">
                        <div className="flex items-center gap-2.5">
                          {isCompleted ? (
                            <div className="h-5 w-5 rounded-full bg-emerald-950 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                              <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                            </div>
                          ) : (
                            <div className="h-5 w-5 rounded-full border border-slate-800 flex items-center justify-center" />
                          )}
                          <div>
                            <span className="text-[9px] uppercase tracking-wider text-emerald-500 font-semibold">{t.category}</span>
                            <h3 className={`text-sm font-semibold ${isCompleted ? 'text-slate-400 line-through' : 'text-slate-100'}`}>{t.name}</h3>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 self-end sm:self-auto">
                          <span className={`text-[10px] px-2 py-0.5 rounded font-mono ${
                            t.priority === 'Critical' ? 'bg-red-950/60 text-red-400 border border-red-900/30' :
                            t.priority === 'High' ? 'bg-orange-950/60 text-orange-400 border border-orange-900/30' :
                            t.priority === 'Medium' ? 'bg-yellow-950/60 text-yellow-400 border border-yellow-900/30' :
                            'bg-slate-900 text-slate-400'
                          }`}>
                            {t.priority}
                          </span>
                          <span className="text-[10px] px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-slate-400 font-mono">
                            {t.status}
                          </span>
                        </div>
                      </div>

                      <p className="text-xs text-slate-400 leading-relaxed max-w-4xl">{t.description}</p>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-4 pt-4 border-t border-slate-900 text-[11px]">
                        <div>
                          <span className="text-slate-500 block">Due Date</span>
                          <span className="text-slate-300 font-medium font-mono">{t.dueDate ? t.dueDate : "TBD"}</span>
                        </div>
                        <div>
                          <span className="text-slate-500 block">Estimated Time</span>
                          <span className="text-slate-300 font-medium font-mono">{t.estimatedHours} hrs</span>
                        </div>
                        {settings.visibleHours && (
                          <div>
                            <span className="text-slate-500 block">Logged Time</span>
                            <span className="text-slate-300 font-medium font-mono text-emerald-400">{t.hoursLogged || 0} hrs</span>
                          </div>
                        )}
                        <div>
                          <span className="text-slate-500 block">Task Progress</span>
                          <span className="text-slate-300 font-semibold font-mono">{t.progress || 0}%</span>
                        </div>
                      </div>

                      {settings.visibleNotes && t.notes && (
                        <div className="mt-4 p-3 bg-slate-950/60 border border-slate-900 rounded-xl text-xs text-slate-400 italic">
                          <span className="font-bold text-slate-500 not-italic block mb-1 text-[10px] uppercase">Task Delivery Notes:</span>
                          {t.notes}
                        </div>
                      )}

                      {/* Custom Tags */}
                      {t.tags && t.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mt-3.5">
                          {t.tags.map(tag => (
                            <span key={tag} className="text-[9px] px-1.5 py-0.5 rounded bg-slate-900 text-slate-500 hover:text-slate-300 border border-slate-800/40">
                              #{tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {activeTab === 'reports' && settings.visibleReports && (
          <div className="space-y-8">
            {/* Monthly Reports Section */}
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300 mb-4 flex items-center gap-1.5">
                <CalendarDays className="h-4 w-4 text-emerald-400" />
                Monthly Performance & Strategy Reviews
              </h3>

              {monthlyReports.length === 0 ? (
                <div className="text-center py-6 bg-slate-900/20 border border-dashed border-slate-800 rounded-xl mb-6">
                  <p className="text-xs text-slate-500 font-medium">No published monthly performance reports.</p>
                </div>
              ) : (
                <div className="space-y-6">
                  {monthlyReports.map(rep => (
                    <div key={rep.id} className="bg-slate-900/30 border border-slate-900 rounded-2xl p-6 space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-900 pb-3">
                        <div>
                          <h4 className="text-base font-bold text-white font-display">{rep.monthName}</h4>
                          <span className="text-[10px] text-slate-500">Published {new Date(rep.createdAt).toLocaleDateString()}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          {settings.visibleHours && (
                            <span className="text-xs font-mono text-emerald-400 bg-emerald-950/40 px-2.5 py-1 rounded-full border border-emerald-900/40 font-semibold">
                              {rep.hoursWorked} hrs Worked
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="space-y-3">
                        <div>
                          <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 block mb-1">Executive Work Summary</span>
                          <p className="text-xs text-slate-300 leading-relaxed">{rep.summary}</p>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                          <div className="bg-slate-950/50 p-4 rounded-xl border border-slate-900">
                            <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-400 block mb-1.5">Major Achievements</span>
                            <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-line">{rep.majorAccomplishments}</p>
                          </div>
                          <div className="bg-slate-950/50 p-4 rounded-xl border border-slate-900">
                            <span className="text-[10px] uppercase font-bold tracking-wider text-blue-400 block mb-1.5">Strategic Next-Month Goals</span>
                            <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-line">{rep.nextMonthGoals}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Weekly Reports Section */}
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300 mb-4 flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-emerald-400" />
                Weekly Work Breakdown Recaps
              </h3>

              {weeklyReports.length === 0 ? (
                <div className="text-center py-6 bg-slate-900/20 border border-dashed border-slate-800 rounded-xl">
                  <p className="text-xs text-slate-500 font-medium">No published weekly recaps available.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {weeklyReports.map(rep => (
                    <div key={rep.id} className="bg-slate-900/30 border border-slate-900 rounded-2xl p-5 space-y-4 flex flex-col justify-between">
                      <div className="space-y-3">
                        <div className="flex items-center justify-between border-b border-slate-900 pb-2">
                          <h4 className="text-xs font-bold text-white font-display">{rep.weekNumber}</h4>
                          {settings.visibleHours && (
                            <span className="text-[10px] text-emerald-400 font-mono font-bold bg-emerald-950/30 px-2 py-0.5 rounded">
                              {rep.hoursWorked} hrs
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-300 leading-relaxed">{rep.summary}</p>
                        
                        <div className="space-y-1 text-xs pt-1">
                          <span className="text-[10px] uppercase font-semibold text-slate-500">Current Focus</span>
                          <p className="text-slate-300">{rep.currentFocus}</p>
                        </div>
                        <div className="space-y-1 text-xs pt-1">
                          <span className="text-[10px] uppercase font-semibold text-slate-500">Next Priorities</span>
                          <p className="text-slate-300">{rep.nextWeekPriorities}</p>
                        </div>
                      </div>

                      <div className="text-[10px] font-mono text-slate-500 border-t border-slate-900 pt-2 text-right">
                        Ref: {new Date(rep.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'deliverables' && settings.visibleDeliverables && (
          <div className="space-y-6">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
              <Folder className="h-4 w-4 text-emerald-400" />
              Project Deliverables & Audits
            </h3>

            {deliverables.length === 0 ? (
              <div className="text-center py-12 bg-slate-900/20 border border-dashed border-slate-800 rounded-2xl">
                <p className="text-xs text-slate-500 font-medium">No deliverables have been posted yet.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {deliverables.map(del => {
                  const isFinished = del.status === 'Approved' || del.status === 'Submitted';
                  return (
                    <div key={del.id} className="bg-slate-900/30 border border-slate-900 hover:border-slate-800/80 rounded-2xl p-5 space-y-4 flex flex-col justify-between transition-all">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold uppercase ${
                            del.status === 'Approved' ? 'bg-emerald-950 text-emerald-400' :
                            del.status === 'Submitted' ? 'bg-blue-950 text-blue-400' :
                            del.status === 'In Progress' ? 'bg-yellow-950 text-yellow-400' :
                            'bg-slate-900 text-slate-400'
                          }`}>
                            {del.status}
                          </span>
                          <span className="text-[10px] text-slate-500 font-mono">Due: {del.dueDate}</span>
                        </div>

                        <h4 className="text-sm font-bold text-white tracking-tight">{del.title}</h4>
                        <p className="text-xs text-slate-400 leading-relaxed">{del.description}</p>
                      </div>

                      <div className="border-t border-slate-900 pt-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-[10px]">
                        <div>
                          {isFinished && del.completionDate && (
                            <span className="text-slate-500">
                              Finished on <span className="text-slate-300 font-mono">{del.completionDate}</span>
                            </span>
                          )}
                        </div>
                        
                        {del.fileName ? (
                          <div className="flex items-center gap-2 p-1.5 rounded-lg bg-slate-950/80 border border-slate-800 text-slate-300 max-w-full shrink-0">
                            <span className="font-mono text-[9px] truncate max-w-[150px]">{del.fileName}</span>
                            <a 
                              href="#"
                              onClick={(e) => { e.preventDefault(); alert(`Download simulation for: ${del.fileName}`); }}
                              className="p-1 rounded bg-slate-900 text-emerald-400 hover:text-emerald-300"
                            >
                              <Download className="h-3 w-3" />
                            </a>
                          </div>
                        ) : (
                          <span className="text-slate-600 italic">No associated file uploaded</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'files' && settings.visibleFiles && (
          <div className="space-y-6">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
              <Folder className="h-4 w-4 text-emerald-400" />
              Document Library & Spreadsheets
            </h3>

            {files.length === 0 ? (
              <div className="text-center py-12 bg-slate-900/20 border border-dashed border-slate-800 rounded-2xl">
                <p className="text-xs text-slate-500 font-medium">No documents shared with client portal yet.</p>
              </div>
            ) : (
              <div className="bg-slate-900/20 border border-slate-900 rounded-2xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-900 text-slate-400 uppercase tracking-wider text-[10px] font-bold">
                      <tr>
                        <th className="p-4">File Name</th>
                        <th className="p-4">Library Folder</th>
                        <th className="p-4">File Size</th>
                        <th className="p-4">Uploaded At</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-900">
                      {files.map(f => (
                        <tr key={f.id} className="hover:bg-slate-900/40 transition-colors">
                          <td className="p-4 font-semibold text-slate-200 flex items-center gap-2">
                            <FileText className="h-3.5 w-3.5 text-slate-500 shrink-0" />
                            <span className="truncate max-w-[200px] sm:max-w-xs">{f.name}</span>
                          </td>
                          <td className="p-4">
                            <span className="px-2 py-0.5 rounded bg-slate-950 border border-slate-900 text-slate-400 text-[10px]">
                              {f.folder}
                            </span>
                          </td>
                          <td className="p-4 font-mono text-slate-400">{f.size}</td>
                          <td className="p-4 font-mono text-slate-500">
                            {new Date(f.uploadedAt).toLocaleDateString()}
                          </td>
                          <td className="p-4 text-right">
                            <button 
                              onClick={() => alert(`Download simulated file: ${f.name}`)}
                              className="p-1 rounded bg-slate-900 hover:bg-slate-800 text-emerald-400 hover:text-emerald-300 transition-colors cursor-pointer"
                            >
                              <Download className="h-3 w-3" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'activity' && settings.visibleActivity && (
          <div className="space-y-6">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
              <Activity className="h-4 w-4 text-emerald-400" />
              Full Project Activity & Audit Logs
            </h3>

            {activity.length === 0 ? (
              <div className="text-center py-12 bg-slate-900/20 border border-dashed border-slate-800 rounded-2xl">
                <p className="text-xs text-slate-500 font-medium">No system activity has been recorded yet.</p>
              </div>
            ) : (
              <div className="bg-slate-900/30 border border-slate-900 rounded-2xl p-6">
                <div className="relative border-l border-slate-800 ml-4 pl-6 space-y-6">
                  {activity.map(act => (
                    <div key={act.id} className="relative">
                      <span className="absolute -left-[30px] top-1.5 h-3 w-3 rounded-full bg-slate-800 border-2 border-slate-950 flex items-center justify-center">
                        <span className="h-1 w-1 rounded-full bg-emerald-500" />
                      </span>
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                        <p className="text-xs text-slate-200">{act.text}</p>
                        <span className="text-[10px] text-slate-500 font-mono">
                          {new Date(act.timestamp).toLocaleDateString()} {new Date(act.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Footer */}
        <div className="mt-16 text-center text-[10px] text-slate-600 border-t border-slate-900 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <span>
            SEO Project Portal © 2026. Powered securely by Google AI Studio.
          </span>
          <span className="font-mono">
            Last Updated: {project.lastUpdated ? new Date(project.lastUpdated).toLocaleString() : "Just now"}
          </span>
        </div>
      </div>
    </div>
  );
}
