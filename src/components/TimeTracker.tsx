import React, { useState, useEffect } from "react";
import { Project, Task, TimeEntry, UserSession, Category } from "../types";
import { Clock, Play, Square, Plus, Trash2, Calendar, Folder, BarChart } from "lucide-react";

interface TimeTrackerProps {
  session: UserSession;
  project: Project;
  tasks: Task[];
  timeEntries: TimeEntry[];
  categories: Category[];
  onSaveTimeEntry: (entry: TimeEntry) => Promise<void>;
  onDeleteTimeEntry: (id: string) => Promise<void>;
}

export default function TimeTracker({
  session,
  project,
  tasks,
  timeEntries,
  categories,
  onSaveTimeEntry,
  onDeleteTimeEntry,
}: TimeTrackerProps) {
  
  const [logTask, setLogTask] = useState("");
  const [logHours, setLogHours] = useState(1);
  const [logMinutes, setLogMinutes] = useState(0);
  const [logDate, setLogDate] = useState(new Date().toISOString().split('T')[0]);
  const [logDesc, setLogDesc] = useState("");
  const [error, setError] = useState("");

  // Stopwatch States
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [timerTaskId, setTimerTaskId] = useState("");

  const isAdmin = session.role === "Admin";
  const isStaff = session.role === "Staff";
  const isClient = session.role === "Client";

  // Pre-fill task dropdown on load
  useEffect(() => {
    if (tasks.length > 0) {
      setLogTask(tasks[0].id);
      setTimerTaskId(tasks[0].id);
    }
  }, [tasks]);

  // Stopwatch Interval Trigger
  useEffect(() => {
    let interval: any = null;
    if (isTimerRunning) {
      interval = setInterval(() => {
        setTimerSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [isTimerRunning]);

  const startStopwatch = () => {
    setIsTimerRunning(true);
    setTimerSeconds(0);
  };

  const stopStopwatchAndLog = () => {
    setIsTimerRunning(false);
    
    // Convert seconds to hours and minutes
    const hours = Math.floor(timerSeconds / 3600);
    const minutes = Math.floor((timerSeconds % 3600) / 60);

    setLogHours(hours || 0);
    // Round minutes to closest 15m step for SEO consulting guidelines
    const stepMinutes = minutes < 7 ? 0 : minutes < 22 ? 15 : minutes < 37 ? 30 : minutes < 52 ? 45 : 0;
    const finalHours = minutes >= 52 ? hours + 1 : hours;

    setLogHours(finalHours);
    setLogMinutes(stepMinutes);
    setLogDesc(`Stopwatch session on task`);
    if (timerTaskId) {
      setLogTask(timerTaskId);
    }
  };

  const handleManualLogSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!logTask) {
      setError("Please select a target task.");
      return;
    }
    setError("");

    const targetTask = tasks.find(t => t.id === logTask);
    if (!targetTask) return;

    const entryObj: TimeEntry = {
      id: "time_" + Date.now(),
      projectId: project.id,
      taskId: logTask,
      taskName: targetTask.name,
      hours: Number(logHours),
      minutes: Number(logMinutes),
      description: logDesc || "Consulting support mapping",
      date: logDate,
      loggedBy: session.name,
      createdAt: new Date().toISOString()
    };

    await onSaveTimeEntry(entryObj);
    
    // Reset forms
    setLogDesc("");
    setLogHours(1);
    setLogMinutes(0);
  };

  // Aggregated Statistics
  const totals = () => {
    const todayStr = new Date().toISOString().split('T')[0];
    
    const now = new Date();
    const currentDay = now.getDay();
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - currentDay);
    startOfWeek.setHours(0,0,0,0);
    
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    let today = 0;
    let week = 0;
    let month = 0;
    
    const perTask: { [name: string]: number } = {};
    const perCategory: { [name: string]: number } = {};

    timeEntries.forEach((te) => {
      const hoursVal = te.hours + (te.minutes / 60);
      
      if (te.date === todayStr) today += hoursVal;
      
      const entryDate = new Date(te.date);
      if (entryDate >= startOfWeek) week += hoursVal;
      if (entryDate >= startOfMonth) month += hoursVal;

      perTask[te.taskName] = (perTask[te.taskName] || 0) + hoursVal;
      
      // Look up category
      const associatedTask = tasks.find((t) => t.id === te.taskId);
      const cat = associatedTask ? associatedTask.category : "SEO Strategy";
      perCategory[cat] = (perCategory[cat] || 0) + hoursVal;
    });

    return {
      today: parseFloat(today.toFixed(2)),
      week: parseFloat(week.toFixed(2)),
      month: parseFloat(month.toFixed(2)),
      perTask,
      perCategory,
    };
  };

  const statTotals = totals();

  // Stopwatch helper text formatting
  const formatStopwatchTime = (secs: number) => {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    return [
      h.toString().padStart(2, '0'),
      m.toString().padStart(2, '0'),
      s.toString().padStart(2, '0')
    ].join(':');
  };

  return (
    <div className="space-y-8 font-sans">
      
      {/* Stopwatch & Manual Entry Dashboard Widgets */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
        
        {/* Stopwatch Real-time Track Card (col-span 5) */}
        {(isAdmin || isStaff) && (
          <div className="md:col-span-5 bg-gradient-to-tr from-slate-900 to-slate-950 border border-slate-800/80 rounded-2xl p-6 relative flex flex-col justify-between">
            <div>
              <span className="text-[10px] uppercase font-bold tracking-widest text-emerald-400">Timekeeping Assistant</span>
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-200 mt-0.5">Live Desktop Timer</h3>
              <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                Log consulting efforts in real-time. Hit stop to automatically fill out logged entries.
              </p>
              
              <div className="mt-6 flex flex-col items-center justify-center p-6 bg-slate-950/80 border border-slate-900 rounded-xl">
                <span className="text-3xl font-extrabold tracking-tight font-mono text-white select-none">
                  {formatStopwatchTime(timerSeconds)}
                </span>
                
                {isTimerRunning && (
                  <span className="text-[10px] text-emerald-400 font-medium mt-1 animate-pulse flex items-center gap-1">
                    ● Tracking Active Project Session
                  </span>
                )}
              </div>

              <div className="mt-4">
                <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase">Stopwatch Association Task</label>
                <select
                  value={timerTaskId}
                  onChange={(e) => setTimerTaskId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2 text-xs"
                >
                  {tasks.map(t => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-900 flex gap-2">
              {!isTimerRunning ? (
                <button
                  onClick={startStopwatch}
                  className="w-full py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Play className="h-4.5 w-4.5 fill-slate-950" /> Start Session
                </button>
              ) : (
                <button
                  onClick={stopStopwatchAndLog}
                  className="w-full py-2.5 bg-red-500 hover:bg-red-400 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Square className="h-4.5 w-4.5 fill-white" /> Stop & Add Entry
                </button>
              )}
            </div>
          </div>
        )}

        {/* Manual Time Logger Form (col-span 7) */}
        <div className={`${(isAdmin || isStaff) ? 'md:col-span-7' : 'md:col-span-12'} bg-slate-900/40 border border-slate-900 rounded-2xl p-6`}>
          <span className="text-[10px] uppercase font-bold tracking-widest text-slate-500">Record Logs</span>
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-200 mt-0.5">Manual Entry logger</h3>
          
          <form onSubmit={handleManualLogSubmit} className="mt-6 space-y-4">
            {error && <p className="text-xs text-red-400 bg-red-950/40 p-2.5 rounded-lg border border-red-900/40">{error}</p>}
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Select Project Task</label>
                <select
                  value={logTask}
                  onChange={(e) => setLogTask(e.target.value)}
                  disabled={tasks.length === 0}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200"
                >
                  {tasks.map(t => (
                    <option key={t.id} value={t.id}>{t.name} ({t.category})</option>
                  ))}
                  {tasks.length === 0 && <option value="">No active project tasks found</option>}
                </select>
              </div>

              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Date Completed</label>
                <input
                  type="date"
                  required
                  value={logDate}
                  onChange={(e) => setLogDate(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono text-slate-200"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Hours</label>
                  <input
                    type="number"
                    required
                    min="0"
                    max="24"
                    value={logHours}
                    onChange={(e) => setLogHours(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Minutes</label>
                  <select
                    value={logMinutes}
                    onChange={(e) => setLogMinutes(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200"
                  >
                    <option value="0">00m</option>
                    <option value="15">15m</option>
                    <option value="30">30m</option>
                    <option value="45">45m</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Author</label>
                <input
                  type="text"
                  disabled
                  value={session.name}
                  className="w-full bg-slate-950 border border-slate-850 rounded-xl px-3 py-2 text-xs text-slate-400"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-[10px] uppercase font-bold text-slate-500">Summary of Consulting Work Completed</label>
              <input
                type="text"
                required
                placeholder="e.g. Cleared 404 crawl loops, restructured internal site architecture links..."
                value={logDesc}
                onChange={(e) => setLogDesc(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-slate-200"
              />
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={isClient}
                className="px-4 py-2 bg-slate-200 hover:bg-white text-slate-950 font-bold rounded-xl text-xs disabled:opacity-50 cursor-pointer"
              >
                Publish Time Entry
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Aggregate hours running totals metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Cumulative Stat Totals Card */}
        <div className="bg-slate-900/30 border border-slate-900 rounded-2xl p-5 space-y-4">
          <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Hourly Running Totals</span>
          <div className="space-y-3">
            <div className="flex justify-between items-center text-xs py-1.5 border-b border-slate-950">
              <span className="text-slate-400">Total Worked Today</span>
              <span className="font-mono text-emerald-400 font-bold">{statTotals.today} hrs</span>
            </div>
            <div className="flex justify-between items-center text-xs py-1.5 border-b border-slate-950">
              <span className="text-slate-400">Total Worked This Week</span>
              <span className="font-mono text-emerald-400 font-bold">{statTotals.week} hrs</span>
            </div>
            <div className="flex justify-between items-center text-xs py-1.5 border-b border-slate-950">
              <span className="text-slate-400">Total Worked This Month</span>
              <span className="font-mono text-emerald-400 font-bold">{statTotals.month} hrs</span>
            </div>
          </div>
        </div>

        {/* Hours Logged Per Category Card */}
        <div className="bg-slate-900/30 border border-slate-900 rounded-2xl p-5 space-y-3 max-h-[220px] overflow-y-auto">
          <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Worked Per Category</span>
          <div className="space-y-2">
            {Object.entries(statTotals.perCategory).map(([cat, hours]) => (
              <div key={cat} className="flex justify-between items-center text-[11px] py-1 border-b border-slate-950">
                <span className="text-slate-300 truncate max-w-[150px]">{cat}</span>
                <span className="font-mono font-bold text-slate-200">{hours.toFixed(1)} hrs</span>
              </div>
            ))}
            {Object.keys(statTotals.perCategory).length === 0 && (
              <p className="text-xs text-slate-600 italic">No hours recorded under any categories.</p>
            )}
          </div>
        </div>

        {/* Hours Logged Per Task Card */}
        <div className="bg-slate-900/30 border border-slate-900 rounded-2xl p-5 space-y-3 max-h-[220px] overflow-y-auto">
          <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Worked Per Task</span>
          <div className="space-y-2">
            {Object.entries(statTotals.perTask).map(([taskName, hours]) => (
              <div key={taskName} className="flex justify-between items-center text-[11px] py-1 border-b border-slate-950">
                <span className="text-slate-300 truncate max-w-[160px]">{taskName}</span>
                <span className="font-mono font-bold text-slate-200">{hours.toFixed(1)} hrs</span>
              </div>
            ))}
            {Object.keys(statTotals.perTask).length === 0 && (
              <p className="text-xs text-slate-600 italic">No hours recorded under any tasks.</p>
            )}
          </div>
        </div>
      </div>

      {/* Full list of Time Entries Table */}
      <div className="bg-slate-900/40 border border-slate-900 rounded-2xl overflow-hidden">
        <div className="p-5 border-b border-slate-900">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">Detailed Time Entry Log Index</h4>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-900/60 text-slate-500 font-bold uppercase tracking-wider text-[9px]">
              <tr>
                <th className="p-4">Completed Date</th>
                <th className="p-4">Associated Task</th>
                <th className="p-4">Consulting Summary Description</th>
                <th className="p-4">Logged By</th>
                <th className="p-4 text-center">Duration</th>
                {isAdmin && <th className="p-4 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-900">
              {timeEntries.map((te) => (
                <tr key={te.id} className="hover:bg-slate-900/40 transition-colors">
                  <td className="p-4 font-mono whitespace-nowrap">{te.date}</td>
                  <td className="p-4 font-semibold text-slate-200 truncate max-w-[150px]">{te.taskName}</td>
                  <td className="p-4 leading-relaxed max-w-xs truncate">{te.description}</td>
                  <td className="p-4 whitespace-nowrap">{te.loggedBy}</td>
                  <td className="p-4 font-mono font-bold text-center text-emerald-400">
                    {te.hours}h {te.minutes > 0 ? `${te.minutes}m` : ""}
                  </td>
                  {isAdmin && (
                    <td className="p-4 text-right">
                      <button
                        onClick={() => onDeleteTimeEntry(te.id)}
                        className="p-1.5 bg-red-950/40 border border-red-900/30 hover:bg-red-900/30 rounded text-red-400 transition-colors cursor-pointer"
                        title="Delete entry"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
              {timeEntries.length === 0 && (
                <tr>
                  <td colSpan={6} className="text-center py-8 text-slate-500 text-xs font-medium">
                    No work has been logged in this project workspace yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
