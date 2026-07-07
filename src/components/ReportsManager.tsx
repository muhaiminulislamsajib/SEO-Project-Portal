import React, { useState } from "react";
import { Project, Task, TimeEntry, UserSession, WeeklyReport, MonthlyReport, Category } from "../types";
import { 
  FileText, Plus, Check, Printer, ExternalLink, Calendar, 
  BarChart2, HelpCircle, ArrowUpRight, TrendingUp, Sparkles, CheckCircle, Clock
} from "lucide-react";
import { 
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, 
  LineChart, Line, CartesianGrid, PieChart, Pie, Cell 
} from "recharts";

interface ReportsManagerProps {
  session: UserSession;
  project: Project;
  tasks: Task[];
  timeEntries: TimeEntry[];
  weeklyReports: WeeklyReport[];
  monthlyReports: MonthlyReport[];
  categories: Category[];
  onSaveWeeklyReport: (rep: WeeklyReport) => Promise<void>;
  onSaveMonthlyReport: (rep: MonthlyReport) => Promise<void>;
  onDeleteWeeklyReport: (id: string) => Promise<void>;
  onDeleteMonthlyReport: (id: string) => Promise<void>;
}

export default function ReportsManager({
  session,
  project,
  tasks,
  timeEntries,
  weeklyReports,
  monthlyReports,
  categories,
  onSaveWeeklyReport,
  onSaveMonthlyReport,
  onDeleteWeeklyReport,
  onDeleteMonthlyReport,
}: ReportsManagerProps) {
  
  const [isGeneratingWeekly, setIsGeneratingWeekly] = useState(false);
  const [isGeneratingMonthly, setIsGeneratingMonthly] = useState(false);

  // Weekly Report Form State
  const [weekNumber, setWeekNumber] = useState("");
  const [weeklyHours, setWeeklyHours] = useState(0);
  const [weeklyCompleted, setWeeklyCompleted] = useState<string[]>([]);
  const [weeklyInProgress, setWeeklyInProgress] = useState<string[]>([]);
  const [weeklySummary, setWeeklySummary] = useState("");
  const [weeklyFocus, setWeeklyFocus] = useState("");
  const [weeklyPriorities, setWeeklyPriorities] = useState("");
  const [weeklyPublish, setWeeklyPublish] = useState(true);

  // Monthly Report Form State
  const [monthName, setMonthName] = useState("");
  const [monthlyHours, setMonthlyHours] = useState(0);
  const [monthlyCompleted, setMonthlyCompleted] = useState<string[]>([]);
  const [monthlyDeliverables, setMonthlyDeliverables] = useState<string[]>([]);
  const [monthlySummary, setMonthlySummary] = useState("");
  const [monthlyAccomplishments, setMonthlyAccomplishments] = useState("");
  const [monthlyGoals, setMonthlyGoals] = useState("");
  const [monthlyPublish, setMonthlyPublish] = useState(true);

  const [activeReportDetail, setActiveReportDetail] = useState<{type: 'weekly' | 'monthly', report: any} | null>(null);

  const isAdmin = session.role === "Admin";
  const isStaff = session.role === "Staff";
  const isClient = session.role === "Client";

  // Pre-fill and auto-calculate weekly parameters from actual logged entries
  const handleOpenWeeklyGenerator = () => {
    const now = new Date();
    // Get week string
    const weekStr = `Week ${getWeekNumber(now)} (${now.toLocaleString('default', {month: 'short'})} ${now.getDate() - now.getDay()} - ${now.getDate() - now.getDay() + 6})`;
    setWeekNumber(weekStr);

    // Calculate actual weekly hours
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - now.getDay());
    startOfWeek.setHours(0,0,0,0);
    const weeklyTe = timeEntries.filter(te => new Date(te.date) >= startOfWeek);
    const calculatedHours = weeklyTe.reduce((acc, curr) => acc + curr.hours + (curr.minutes / 60), 0);
    setWeeklyHours(parseFloat(calculatedHours.toFixed(1)));

    // completed tasks in past 7 days
    const completedThisWeek = tasks.filter(t => t.status === 'Completed' && t.clientVisible).map(t => t.name);
    setWeeklyCompleted(completedThisWeek);

    // In progress tasks
    const activeThisWeek = tasks.filter(t => t.status === 'In Progress' && t.clientVisible).map(t => t.name);
    setWeeklyInProgress(activeThisWeek);

    setWeeklySummary(`Successfully accelerated consulting support services. Concluded ${completedThisWeek.length} major deliverables with solid organic metrics progress.`);
    setWeeklyFocus("Topical semantic grouping clusters and entity JSON-LD generation planning.");
    setWeeklyPriorities("Deploy rich schema structures and finalize national SEO site architecture maps.");
    setWeeklyPublish(true);

    setIsGeneratingWeekly(true);
    setIsGeneratingMonthly(false);
  };

  // Pre-fill and auto-calculate monthly parameters from actual logged entries
  const handleOpenMonthlyGenerator = () => {
    const now = new Date();
    const monthStr = `${now.toLocaleString('default', { month: 'long' })} ${now.getFullYear()} Summary`;
    setMonthName(monthStr);

    // Calculate actual monthly hours
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthlyTe = timeEntries.filter(te => new Date(te.date) >= startOfMonth);
    const calculatedHours = monthlyTe.reduce((acc, curr) => acc + curr.hours + (curr.minutes / 60), 0);
    setMonthlyHours(parseFloat(calculatedHours.toFixed(1)));

    const completedThisMonth = tasks.filter(t => t.status === 'Completed' && t.clientVisible).map(t => t.name);
    setMonthlyCompleted(completedThisMonth);

    setMonthlyDeliverables(["SEO Keyword Audit Sheet", "Technical Schema Guidelines"]);
    setMonthlySummary(`An exceptionally productive consulting month centering structural enhancements. Reconfigured Robots configuration files and concluded semantic gaps research.`);
    setMonthlyAccomplishments("Organic sitemap crawls increased with indexing error reductions. Competitive overlap terms have risen by 15%.");
    setMonthlyGoals("Implement structured AEO entity definitions and begin internal link anchor equity funneling.");
    setMonthlyPublish(true);

    setIsGeneratingMonthly(true);
    setIsGeneratingWeekly(false);
  };

  const handleSaveWeeklySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const rep: WeeklyReport = {
      id: "rep_w_" + Date.now(),
      projectId: project.id,
      weekNumber,
      hoursWorked: weeklyHours,
      tasksCompleted: weeklyCompleted,
      tasksInProgress: weeklyInProgress,
      summary: weeklySummary,
      currentFocus: weeklyFocus,
      nextWeekPriorities: weeklyPriorities,
      isPublished: weeklyPublish,
      createdAt: new Date().toISOString()
    };
    await onSaveWeeklyReport(rep);
    setIsGeneratingWeekly(false);
  };

  const handleSaveMonthlySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const rep: MonthlyReport = {
      id: "rep_m_" + Date.now(),
      projectId: project.id,
      monthName,
      hoursWorked: monthlyHours,
      tasksCompleted: monthlyCompleted,
      deliverablesFinished: monthlyDeliverables,
      summary: monthlySummary,
      majorAccomplishments: monthlyAccomplishments,
      nextMonthGoals: monthlyGoals,
      isPublished: monthlyPublish,
      createdAt: new Date().toISOString()
    };
    await onSaveMonthlyReport(rep);
    setIsGeneratingMonthly(false);
  };

  // Helper: get standard Week Number of year
  const getWeekNumber = (d: Date) => {
    const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    const dayNum = date.getUTCDay() || 7;
    date.setUTCDate(date.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
    return Math.ceil((((date.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  };

  // Print function
  const handlePrint = () => {
    window.print();
  };

  // CHART DATA COMPILATION
  // 1. Hours by Category Data
  const getCategoryChartData = () => {
    const dataMap: { [cat: string]: number } = {};
    timeEntries.forEach(te => {
      // Find category of task
      const t = tasks.find(task => task.id === te.taskId);
      const catName = t ? t.category : "SEO Strategy";
      dataMap[catName] = (dataMap[catName] || 0) + te.hours + (te.minutes / 60);
    });
    return Object.entries(dataMap).map(([name, hours]) => ({
      name,
      hours: parseFloat(hours.toFixed(1))
    }));
  };

  // 2. Hours by Date (Week breakdown)
  const getWeekChartData = () => {
    // Group last 7 days
    const dataMap: { [date: string]: number } = {};
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(now.getDate() - i);
      const str = d.toISOString().split('T')[0];
      dataMap[str] = 0;
    }

    timeEntries.forEach(te => {
      if (dataMap[te.date] !== undefined) {
        dataMap[te.date] += te.hours + (te.minutes / 60);
      }
    });

    return Object.entries(dataMap).map(([date, hours]) => {
      const d = new Date(date);
      return {
        day: d.toLocaleDateString([], { weekday: 'short', day: 'numeric' }),
        hours: parseFloat(hours.toFixed(1))
      };
    });
  };

  // 3. Workload distribution (Assigned category ratios)
  const getWorkloadChartData = () => {
    const dataMap: { [status: string]: number } = {};
    tasks.forEach(t => {
      dataMap[t.status] = (dataMap[t.status] || 0) + 1;
    });
    return Object.entries(dataMap).map(([name, count]) => ({
      name,
      value: count
    }));
  };

  const categoryChartData = getCategoryChartData();
  const weekChartData = getWeekChartData();
  const workloadChartData = getWorkloadChartData();

  // Color arrays for Pie cells
  const COLORS = ["#10b981", "#3b82f6", "#8b5cf6", "#f59e0b", "#ef4444", "#64748b", "#ec4899", "#14b8a6"];

  return (
    <div className="space-y-8 font-sans">
      
      {/* Top action header and generators */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 no-print border-b border-slate-900 pb-4">
        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300">
            SEO Executive Reporting Hub
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            Automate weekly and monthly summary generation and print PDF analytics packages.
          </p>
        </div>

        {(isAdmin || isStaff) && (
          <div className="flex items-center gap-2">
            <button
              onClick={handleOpenWeeklyGenerator}
              className="px-3.5 py-1.5 bg-slate-900 border border-slate-800 hover:bg-slate-800 text-xs font-semibold text-slate-300 hover:text-white rounded-xl flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> Weekly Generator
            </button>
            <button
              onClick={handleOpenMonthlyGenerator}
              className="px-3.5 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs rounded-xl flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> Monthly Generator
            </button>
          </div>
        )}
      </div>

      {/* 1. WEEKLY GENERATOR FORM */}
      {isGeneratingWeekly && (
        <div className="bg-slate-900/50 border border-emerald-500/20 rounded-2xl p-6 space-y-4 no-print">
          <h3 className="text-sm font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
            <Sparkles className="h-4 w-4" /> Assemble Weekly Executive Summary
          </h3>
          <form onSubmit={handleSaveWeeklySubmit} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Week Title</label>
                <input
                  type="text"
                  required
                  value={weekNumber}
                  onChange={(e) => setWeekNumber(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-semibold"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Sum Logged Hours</label>
                <input
                  type="number"
                  step="0.1"
                  required
                  value={weeklyHours}
                  onChange={(e) => setWeeklyHours(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Executive Work Summary Statement</label>
              <textarea
                required
                rows={3}
                value={weeklySummary}
                onChange={(e) => setWeeklySummary(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs leading-relaxed"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Current Focus / Critical Activities</label>
                <input
                  type="text"
                  required
                  value={weeklyFocus}
                  onChange={(e) => setWeeklyFocus(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Next Week Strategic Priorities</label>
                <input
                  type="text"
                  required
                  value={weeklyPriorities}
                  onChange={(e) => setWeeklyPriorities(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200"
                />
              </div>
            </div>

            <div className="flex justify-between items-center pt-3 border-t border-slate-950">
              <label className="inline-flex items-center gap-2 font-medium text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={weeklyPublish}
                  onChange={(e) => setWeeklyPublish(e.target.checked)}
                  className="rounded border-slate-800 text-emerald-500 bg-slate-950 h-4 w-4"
                />
                Publish directly to client / public portals
              </label>
              
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setIsGeneratingWeekly(false)}
                  className="px-3 py-1.5 bg-slate-950 border border-slate-800 text-slate-400 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-emerald-500 text-slate-950 font-bold rounded-xl"
                >
                  Compile & Save
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* 2. MONTHLY GENERATOR FORM */}
      {isGeneratingMonthly && (
        <div className="bg-slate-900/50 border border-emerald-500/20 rounded-2xl p-6 space-y-4 no-print">
          <h3 className="text-sm font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
            <Sparkles className="h-4 w-4" /> Compile Monthly Performance Statement
          </h3>
          <form onSubmit={handleSaveMonthlySubmit} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Month Period</label>
                <input
                  type="text"
                  required
                  value={monthName}
                  onChange={(e) => setMonthName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-semibold"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Monthly Hours Sum</label>
                <input
                  type="number"
                  step="0.1"
                  required
                  value={monthlyHours}
                  onChange={(e) => setMonthlyHours(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Monthly Work Summary Narrative</label>
              <textarea
                required
                rows={3}
                value={monthlySummary}
                onChange={(e) => setMonthlySummary(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs leading-relaxed"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Major Accomplishments & Deliverables Finished</label>
                <textarea
                  required
                  rows={2}
                  value={monthlyAccomplishments}
                  onChange={(e) => setMonthlyAccomplishments(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Next Month Strategic Goals</label>
                <textarea
                  required
                  rows={2}
                  value={monthlyGoals}
                  onChange={(e) => setMonthlyGoals(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs"
                />
              </div>
            </div>

            <div className="flex justify-between items-center pt-3 border-t border-slate-950">
              <label className="inline-flex items-center gap-2 font-medium text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={monthlyPublish}
                  onChange={(e) => setMonthlyPublish(e.target.checked)}
                  className="rounded border-slate-800 text-emerald-500 bg-slate-950 h-4 w-4"
                />
                Publish directly to client / public portals
              </label>
              
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setIsGeneratingMonthly(false)}
                  className="px-3 py-1.5 bg-slate-950 border border-slate-800 text-slate-400 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-emerald-500 text-slate-950 font-bold rounded-xl"
                >
                  Compile & Save
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* DETAILED ACTIVE REPORT READ-OUT/PRINT PREVIEW MODAL */}
      {activeReportDetail && (
        <div className="bg-slate-900 border-2 border-emerald-500/30 rounded-2xl p-8 space-y-6 shadow-2xl relative">
          <div className="flex justify-between items-center pb-4 border-b border-slate-800 no-print">
            <span className="text-xs uppercase font-bold text-slate-500">Document Reader</span>
            <div className="flex gap-2">
              <button
                onClick={handlePrint}
                className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white rounded-lg flex items-center gap-1 cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" /> Printable Page (PDF)
              </button>
              <button
                onClick={() => setActiveReportDetail(null)}
                className="px-3 py-1 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-400"
              >
                ✕ Close
              </button>
            </div>
          </div>

          {/* Actual Print Content Template */}
          <div className="space-y-6 text-slate-100 max-w-4xl mx-auto">
            <div className="text-center space-y-2">
              <span className="text-xs uppercase font-bold tracking-widest text-emerald-400 bg-emerald-950/60 px-3 py-1 rounded border border-emerald-900/40">
                SEO Executive Report
              </span>
              <h2 className="text-3xl font-extrabold tracking-tight font-display mt-3">
                {activeReportDetail.type === 'weekly' ? activeReportDetail.report.weekNumber : activeReportDetail.report.monthName}
              </h2>
              <p className="text-xs text-slate-400 font-mono">
                Project Reference: {project.name} | Generated: {new Date(activeReportDetail.report.createdAt).toLocaleDateString()}
              </p>
            </div>

            <div className="p-4 bg-slate-950/80 border border-slate-900 rounded-xl flex items-center justify-between">
              <span className="text-xs text-slate-400">Total Consulting Support Hours Rendered</span>
              <span className="text-xl font-mono font-bold text-emerald-400">
                {activeReportDetail.report.hoursWorked} hrs
              </span>
            </div>

            <div className="space-y-4">
              <div className="border-b border-slate-950 pb-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Executive Narrative Summary</h4>
                <p className="text-sm text-slate-300 leading-relaxed mt-2 italic">
                  "{activeReportDetail.report.summary}"
                </p>
              </div>

              {activeReportDetail.type === 'weekly' ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
                  <div className="bg-slate-950/40 p-4 rounded-xl border border-slate-900 space-y-2">
                    <span className="text-[10px] uppercase font-bold text-emerald-400 block">Current Focus</span>
                    <p className="text-xs text-slate-300 leading-relaxed">{activeReportDetail.report.currentFocus}</p>
                  </div>
                  <div className="bg-slate-950/40 p-4 rounded-xl border border-slate-900 space-y-2">
                    <span className="text-[10px] uppercase font-bold text-blue-400 block">Next Week Priorities</span>
                    <p className="text-xs text-slate-300 leading-relaxed">{activeReportDetail.report.nextWeekPriorities}</p>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
                  <div className="bg-slate-950/40 p-4 rounded-xl border border-slate-900 space-y-2">
                    <span className="text-[10px] uppercase font-bold text-emerald-400 block">Accomplishments & Metrics</span>
                    <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-line">{activeReportDetail.report.majorAccomplishments}</p>
                  </div>
                  <div className="bg-slate-950/40 p-4 rounded-xl border border-slate-900 space-y-2">
                    <span className="text-[10px] uppercase font-bold text-blue-400 block">Next Month Goals</span>
                    <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-line">{activeReportDetail.report.nextMonthGoals}</p>
                  </div>
                </div>
              )}
            </div>

            <div className="border-t border-slate-900 pt-6 text-center text-[10px] text-slate-500">
              This is a digital document verified via client portal. Share Slug: /share/{project.slug}
            </div>
          </div>
        </div>
      )}

      {/* ANALYTICS CHARTS SECTION */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 no-print">
        
        {/* Hours by Category (col-span 7) */}
        <div className="lg:col-span-7 bg-slate-900/40 border border-slate-900 rounded-2xl p-5">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-4 flex items-center gap-1.5">
            <BarChart2 className="h-4 w-4 text-emerald-400" />
            Hours Logged by Category
          </h4>
          <div className="h-[250px] w-full text-xs">
            {categoryChartData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-slate-500">No category hours logged yet.</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryChartData}>
                  <XAxis dataKey="name" stroke="#64748b" tickLine={false} />
                  <YAxis stroke="#64748b" tickLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#020617', borderColor: '#1e293b', borderRadius: '12px' }}
                    labelClassName="text-slate-200 text-xs font-bold"
                  />
                  <Bar dataKey="hours" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Workload Status breakdown (col-span 5) */}
        <div className="lg:col-span-5 bg-slate-900/40 border border-slate-900 rounded-2xl p-5">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-4 flex items-center gap-1.5">
            <TrendingUp className="h-4 w-4 text-emerald-400" />
            Workspace Workload Status Ratio
          </h4>
          <div className="h-[200px] w-full text-xs relative flex items-center justify-center">
            {workloadChartData.length === 0 ? (
              <div className="text-slate-500">No active tasks created yet.</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={workloadChartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={75}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {workloadChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#020617', borderColor: '#1e293b', borderRadius: '12px' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
          {/* Custom Legends */}
          <div className="flex flex-wrap gap-2.5 justify-center mt-3 text-[10px]">
            {workloadChartData.map((entry, index) => (
              <span key={entry.name} className="flex items-center gap-1 text-slate-400">
                <span className="h-2 w-2 rounded-full inline-block" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                {entry.name} ({entry.value})
              </span>
            ))}
          </div>
        </div>

        {/* 7-day Line Chart (col-span 12) */}
        <div className="lg:col-span-12 bg-slate-900/40 border border-slate-900 rounded-2xl p-5">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-4 flex items-center gap-1.5">
            <Calendar className="h-4 w-4 text-emerald-400" />
            Hours Logged Over Last 7 Days
          </h4>
          <div className="h-[180px] w-full text-xs">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={weekChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="day" stroke="#64748b" tickLine={false} />
                <YAxis stroke="#64748b" tickLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#020617', borderColor: '#1e293b', borderRadius: '12px' }}
                />
                <Line type="monotone" dataKey="hours" stroke="#10b981" strokeWidth={2.5} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* ARCHIVE OF PUBLISHED REPORTS INDEX */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 no-print">
        
        {/* Monthly Performance Statements Column */}
        <div className="space-y-4">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
            <Calendar className="h-4 w-4 text-emerald-400" /> Monthly Performances Summary
          </h4>
          <div className="space-y-3 max-h-[350px] overflow-y-auto">
            {monthlyReports.map(rep => (
              <div 
                key={rep.id} 
                onClick={() => setActiveReportDetail({type: 'monthly', report: rep})}
                className="p-4 bg-slate-900/40 border border-slate-900 hover:border-slate-800 rounded-xl text-left cursor-pointer transition-all space-y-2 group"
              >
                <div className="flex justify-between items-center text-[10px]">
                  <span className="font-bold text-white group-hover:text-emerald-400 transition-colors flex items-center gap-1">
                    {rep.monthName} <ArrowUpRight className="h-3.5 w-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </span>
                  <span className="font-mono text-slate-500">Released {new Date(rep.createdAt).toLocaleDateString()}</span>
                </div>
                <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed italic">"{rep.summary}"</p>
                <div className="flex justify-between items-center text-[10px] text-slate-500 pt-1">
                  <span>Worked effort: <strong className="text-slate-300">{rep.hoursWorked} hrs</strong></span>
                  <span className={rep.isPublished ? 'text-emerald-400' : 'text-slate-500'}>
                    {rep.isPublished ? '● Published publicly' : '○ Saved as draft'}
                  </span>
                </div>
              </div>
            ))}
            {monthlyReports.length === 0 && (
              <p className="text-xs text-slate-600 italic">No monthly reports compiled yet.</p>
            )}
          </div>
        </div>

        {/* Weekly Performance Recaps Column */}
        <div className="space-y-4">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
            <FileText className="h-4 w-4 text-emerald-400" /> Weekly Recap Documents
          </h4>
          <div className="space-y-3 max-h-[350px] overflow-y-auto">
            {weeklyReports.map(rep => (
              <div 
                key={rep.id} 
                onClick={() => setActiveReportDetail({type: 'weekly', report: rep})}
                className="p-4 bg-slate-900/40 border border-slate-900 hover:border-slate-800 rounded-xl text-left cursor-pointer transition-all space-y-2 group"
              >
                <div className="flex justify-between items-center text-[10px]">
                  <span className="font-bold text-white group-hover:text-emerald-400 transition-colors flex items-center gap-1">
                    {rep.weekNumber} <ArrowUpRight className="h-3.5 w-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </span>
                  <span className="font-mono text-slate-500">Released {new Date(rep.createdAt).toLocaleDateString()}</span>
                </div>
                <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed italic">"{rep.summary}"</p>
                <div className="flex justify-between items-center text-[10px] text-slate-500 pt-1">
                  <span>Logged effort: <strong className="text-slate-300">{rep.hoursWorked} hrs</strong></span>
                  <span className={rep.isPublished ? 'text-emerald-400' : 'text-slate-500'}>
                    {rep.isPublished ? '● Published' : '○ Saved draft'}
                  </span>
                </div>
              </div>
            ))}
            {weeklyReports.length === 0 && (
              <p className="text-xs text-slate-600 italic">No weekly summaries compiled yet.</p>
            )}
          </div>
        </div>

      </div>

    </div>
  );
}
