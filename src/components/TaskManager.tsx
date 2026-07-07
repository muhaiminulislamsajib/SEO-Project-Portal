import React, { useState, useEffect } from "react";
import { Project, Task, TimeEntry, UserSession, Comment, Category } from "../types";
import { dataService } from "../dataService";
import { 
  Plus, Search, Edit2, Trash2, Calendar, Clock, MessageSquare, 
  ChevronRight, Tag, Info, CheckCircle2, User, HelpCircle, CornerDownRight, Paperclip
} from "lucide-react";

interface TaskManagerProps {
  session: UserSession;
  project: Project;
  tasks: Task[];
  timeEntries: TimeEntry[];
  comments: Comment[];
  categories: Category[];
  onRefreshData: () => void;
  onSaveTask: (t: Task) => Promise<void>;
  onDeleteTask: (tId: string) => Promise<void>;
  onSaveComment: (c: Comment) => Promise<void>;
  onSaveTimeEntry: (te: TimeEntry) => Promise<void>;
}

export default function TaskManager({
  session,
  project,
  tasks,
  timeEntries,
  comments,
  categories,
  onRefreshData,
  onSaveTask,
  onDeleteTask,
  onSaveComment,
  onSaveTimeEntry,
}: TaskManagerProps) {
  
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [isAddingTask, setIsAddingTask] = useState(false);
  const [isEditingTask, setIsEditingTask] = useState(false);

  // Search, Filter, Sort State
  const [search, setSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterPriority, setFilterPriority] = useState("all");
  const [sortBy, setSortBy] = useState<"newest" | "oldest" | "hours" | "progress" | "dueDate" | "priority">("newest");

  // Form State for Task Create/Edit
  const [formName, setFormName] = useState("");
  const [formDesc, setFormDesc] = useState("");
  const [formCategory, setFormCategory] = useState("");
  const [formStatus, setFormStatus] = useState<Task['status']>("Pending");
  const [formPriority, setFormPriority] = useState<Task['priority']>("Medium");
  const [formEstHours, setFormEstHours] = useState(0);
  const [formStartDate, setFormStartDate] = useState("");
  const [formDueDate, setFormDueDate] = useState("");
  const [formTags, setFormTags] = useState("");
  const [formClientVisible, setFormClientVisible] = useState(true);
  const [formNotes, setFormNotes] = useState("");
  
  // Custom Status list (Customizable Statuses)
  const [customStatuses, setCustomStatuses] = useState<string[]>([
    "Pending", "Planned", "Researching", "In Progress", "Waiting on Client", "Review", "Completed", "Archived"
  ]);
  const [newStatusInput, setNewStatusInput] = useState("");

  // Custom Fields State
  const [customFields, setCustomFields] = useState<{name: string, value: string}[]>([]);
  const [newFieldName, setNewFieldName] = useState("");
  const [newFieldValue, setNewFieldValue] = useState("");

  // Comment Form State
  const [newCommentText, setNewCommentText] = useState("");
  const [replyTargetId, setReplyTargetId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");

  // Quick Time Entry log state from task detail
  const [logHours, setLogHours] = useState(1);
  const [logMinutes, setLogMinutes] = useState(0);
  const [logDesc, setLogDesc] = useState("");

  const isAdmin = session.role === "Admin";
  const isStaff = session.role === "Staff";
  const isClient = session.role === "Client";

  // When selectedTask is updated, make sure we keep it up-to-date with new task data from parent
  const activeTaskDetails = tasks.find(t => t.id === selectedTask?.id) || null;

  const handleOpenAdd = () => {
    setFormName("");
    setFormDesc("");
    setFormCategory(categories[0]?.name || "SEO Strategy");
    setFormStatus("Pending");
    setFormPriority("Medium");
    setFormEstHours(0);
    setFormStartDate(new Date().toISOString().split('T')[0]);
    setFormDueDate("");
    setFormTags("");
    setFormClientVisible(true);
    setFormNotes("");
    setCustomFields([]);
    setIsAddingTask(true);
    setIsEditingTask(false);
  };

  const handleOpenEdit = (t: Task) => {
    setFormName(t.name);
    setFormDesc(t.description);
    setFormCategory(t.category);
    setFormStatus(t.status);
    setFormPriority(t.priority);
    setFormEstHours(t.estimatedHours);
    setFormStartDate(t.startDate);
    setFormDueDate(t.dueDate);
    setFormTags(t.tags.join(", "));
    setFormClientVisible(t.clientVisible);
    setFormNotes(t.notes || "");
    setCustomFields(t.customFields || []);
    setIsEditingTask(true);
    setIsAddingTask(false);
  };

  const handleSaveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName) return;

    const tagsArr = formTags
      .split(",")
      .map(tag => tag.trim())
      .filter(tag => tag !== "");

    const taskObj: Task = {
      id: isEditingTask && selectedTask ? selectedTask.id : "task_" + Date.now(),
      projectId: project.id,
      name: formName,
      description: formDesc,
      category: formCategory,
      status: formStatus,
      priority: formPriority,
      estimatedHours: Number(formEstHours),
      hoursLogged: isEditingTask && selectedTask ? selectedTask.hoursLogged : 0,
      progress: formStatus === 'Completed' ? 100 : (isEditingTask && selectedTask ? selectedTask.progress : 0),
      startDate: formStartDate,
      dueDate: formDueDate,
      tags: tagsArr,
      clientVisible: formClientVisible,
      notes: formNotes,
      customFields: customFields
    };

    await onSaveTask(taskObj);
    setIsAddingTask(false);
    setIsEditingTask(false);
    setSelectedTask(taskObj);
  };

  const handleDelete = async (tId: string) => {
    if (confirm("Are you sure you want to delete this task?")) {
      await onDeleteTask(tId);
      setSelectedTask(null);
    }
  };

  // Custom Field Adder
  const handleAddCustomField = () => {
    if (!newFieldName || !newFieldValue) return;
    setCustomFields([...customFields, { name: newFieldName, value: newFieldValue }]);
    setNewFieldName("");
    setNewFieldValue("");
  };

  const handleRemoveCustomField = (index: number) => {
    setCustomFields(customFields.filter((_, i) => i !== index));
  };

  // Customizable Task Status
  const handleAddCustomStatus = () => {
    if (!newStatusInput || customStatuses.includes(newStatusInput)) return;
    setCustomStatuses([...customStatuses, newStatusInput]);
    setNewStatusInput("");
  };

  // Add Comment
  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCommentText || !activeTaskDetails) return;

    const newComment: Comment = {
      id: "comm_" + Date.now(),
      projectId: project.id,
      taskId: activeTaskDetails.id,
      text: newCommentText,
      userName: session.name,
      userRole: session.role,
      createdAt: new Date().toISOString(),
      replies: []
    };

    await onSaveComment(newComment);
    setNewCommentText("");
  };

  // Add Comment Reply (Threaded discussions)
  const handleAddReply = async (commentId: string) => {
    if (!replyText || !activeTaskDetails) return;
    const parentComment = comments.find(c => c.id === commentId);
    if (!parentComment) return;

    const updatedReplies = parentComment.replies ? [...parentComment.replies] : [];
    updatedReplies.push({
      id: "reply_" + Date.now(),
      text: replyText,
      userName: session.name,
      userRole: session.role,
      createdAt: new Date().toISOString()
    });

    const updatedComment: Comment = {
      ...parentComment,
      replies: updatedReplies
    };

    await onSaveComment(updatedComment);
    setReplyText("");
    setReplyTargetId(null);
  };

  // Task Details direct hours logger
  const handleLogHoursSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTaskDetails) return;

    const entry: TimeEntry = {
      id: "time_" + Date.now(),
      projectId: project.id,
      taskId: activeTaskDetails.id,
      taskName: activeTaskDetails.name,
      hours: Number(logHours),
      minutes: Number(logMinutes),
      description: logDesc || `Worked on ${activeTaskDetails.name}`,
      date: new Date().toISOString().split('T')[0],
      loggedBy: session.name,
      createdAt: new Date().toISOString()
    };

    await onSaveTimeEntry(entry);
    
    // update task local progress slider state based on completion
    const updatedTask: Task = {
      ...activeTaskDetails,
      hoursLogged: activeTaskDetails.hoursLogged + logHours + (logMinutes / 60),
    };
    await onSaveTask(updatedTask);

    setLogHours(1);
    setLogMinutes(0);
    setLogDesc("");
  };

  const handleUpdateProgressSlider = async (progressVal: number) => {
    if (!activeTaskDetails) return;
    const updated: Task = {
      ...activeTaskDetails,
      progress: progressVal,
      status: progressVal === 100 ? 'Completed' : activeTaskDetails.status
    };
    await onSaveTask(updated);
  };

  // Filtering Logic
  const visibleTasks = tasks.filter(t => {
    if (isClient && !t.clientVisible) return false;
    return true;
  });

  const filteredTasks = visibleTasks.filter(t => {
    const matchesSearch = t.name.toLowerCase().includes(search.toLowerCase()) || 
                          t.description.toLowerCase().includes(search.toLowerCase()) ||
                          t.tags.some(tag => tag.toLowerCase().includes(search.toLowerCase()));
    const matchesCategory = filterCategory === "all" || t.category === filterCategory;
    const matchesStatus = filterStatus === "all" || t.status === filterStatus;
    const matchesPriority = filterPriority === "all" || t.priority === filterPriority;
    return matchesSearch && matchesCategory && matchesStatus && matchesPriority;
  });

  // Sorting Logic
  const sortedTasks = [...filteredTasks].sort((a, b) => {
    if (sortBy === "newest") return b.id.localeCompare(a.id);
    if (sortBy === "oldest") return a.id.localeCompare(b.id);
    if (sortBy === "hours") return b.hoursLogged - a.hoursLogged;
    if (sortBy === "progress") return b.progress - a.progress;
    if (sortBy === "dueDate") {
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return a.dueDate.localeCompare(b.dueDate);
    }
    if (sortBy === "priority") {
      const pWeights = { Critical: 4, High: 3, Medium: 2, Low: 1 };
      return (pWeights[b.priority] || 0) - (pWeights[a.priority] || 0);
    }
    return 0;
  });

  const activeTaskComments = comments.filter(c => c.taskId === activeTaskDetails?.id);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 font-sans">
      
      {/* LEFT COLUMN: List of Tasks with Filtering (col-span 5) */}
      <div className="lg:col-span-5 space-y-4">
        <div className="flex justify-between items-center">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300">
            Tasks ({sortedTasks.length})
          </h3>
          {(isAdmin || isStaff) && (
            <button
              onClick={handleOpenAdd}
              className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> Add Task
            </button>
          )}
        </div>

        {/* Filters Panel */}
        <div className="bg-slate-900/40 border border-slate-900 p-4 rounded-2xl space-y-3">
          <div className="relative">
            <Search className="absolute left-3 top-2 h-3.5 w-3.5 text-slate-500" />
            <input
              type="text"
              placeholder="Search tasks, descriptions, tags..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-2 text-[10px]">
            <div>
              <label className="text-slate-500 font-bold block mb-1">CATEGORY</label>
              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-1 text-[10px]"
              >
                <option value="all">All Categories</option>
                {Array.from(new Set(visibleTasks.map(t => t.category))).map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-slate-500 font-bold block mb-1">STATUS</label>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-1 text-[10px]"
              >
                <option value="all">All Statuses</option>
                {customStatuses.map(st => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-slate-500 font-bold block mb-1">PRIORITY</label>
              <select
                value={filterPriority}
                onChange={(e) => setFilterPriority(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-1 text-[10px]"
              >
                <option value="all">All Priorities</option>
                <option value="Critical">Critical</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>

            <div>
              <label className="text-slate-500 font-bold block mb-1">SORT BY</label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-1 text-[10px]"
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
                <option value="hours">Hours Logged</option>
                <option value="progress">Progress Ratio</option>
                <option value="dueDate">Due Date</option>
                <option value="priority">Priority Weight</option>
              </select>
            </div>
          </div>
        </div>

        {/* Tasks Scroller List */}
        <div className="space-y-2.5 max-h-[600px] overflow-y-auto pr-1">
          {sortedTasks.map(t => {
            const isSelected = selectedTask?.id === t.id;
            const isCompleted = t.status === "Completed";
            return (
              <div
                key={t.id}
                onClick={() => { setSelectedTask(t); setIsAddingTask(false); setIsEditingTask(false); }}
                className={`p-3.5 rounded-xl border text-left cursor-pointer transition-all ${
                  isSelected 
                    ? 'bg-slate-900 border-emerald-500/40 shadow-md shadow-emerald-500/5' 
                    : 'bg-slate-900/40 border-slate-900 hover:border-slate-800'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[9px] font-bold text-emerald-400 uppercase tracking-wider">{t.category}</span>
                  <span className={`text-[9px] font-semibold px-1.5 py-0.5 rounded font-mono ${
                    t.priority === 'Critical' ? 'bg-red-950 text-red-400' :
                    t.priority === 'High' ? 'bg-orange-950 text-orange-400' :
                    t.priority === 'Medium' ? 'bg-yellow-950 text-yellow-400' : 'bg-slate-950 text-slate-500'
                  }`}>
                    {t.priority}
                  </span>
                </div>

                <h4 className={`text-xs font-bold mt-1.5 tracking-tight ${isCompleted ? 'text-slate-500 line-through' : 'text-slate-200'}`}>
                  {t.name}
                </h4>
                <p className="text-[11px] text-slate-400 mt-1 line-clamp-1">{t.description}</p>

                <div className="flex items-center justify-between mt-3 text-[10px] text-slate-500 font-mono">
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3 w-3" /> {t.dueDate ? t.dueDate : "TBD"}
                  </span>
                  <div className="flex items-center gap-2">
                    <span>{t.progress}% progress</span>
                    {t.hoursLogged > 0 && <span className="text-emerald-400 font-semibold">{t.hoursLogged.toFixed(1)}h</span>}
                  </div>
                </div>
              </div>
            );
          })}

          {sortedTasks.length === 0 && (
            <div className="text-center py-12 bg-slate-900/10 border border-dashed border-slate-900 rounded-xl">
              <p className="text-xs text-slate-500 font-medium">No tasks found matching criteria.</p>
            </div>
          )}
        </div>
      </div>

      {/* RIGHT COLUMN: Task Creation Form, Editing Form, or Detail Page (col-span 7) */}
      <div className="lg:col-span-7">
        
        {/* ADD / EDIT FORM OVERLAY PANEL */}
        {(isAddingTask || isEditingTask) ? (
          <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-6 space-y-6">
            <h3 className="text-sm font-bold uppercase tracking-wider text-emerald-400">
              {isEditingTask ? "Modify Task Schema" : "Construct New Project Task"}
            </h3>

            <form onSubmit={handleSaveSubmit} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Task Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Audit XML Sitemap Index Integrity"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs focus:ring-1 focus:ring-emerald-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Technical Description</label>
                <textarea
                  placeholder="Summarize the core requirements, actions to take, and target outcome..."
                  value={formDesc}
                  rows={3}
                  onChange={(e) => setFormDesc(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs focus:ring-1 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block mb-1">Primary Category</label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs"
                  >
                    {categories.map(c => (
                      <option key={c.id} value={c.name}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block mb-1">Priority Weight</label>
                  <select
                    value={formPriority}
                    onChange={(e) => setFormPriority(e.target.value as Task['priority'])}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Critical">Critical</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block mb-1">Workflow Status</label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as Task['status'])}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs"
                  >
                    {customStatuses.map(st => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block mb-1">Estimated Effort (Hours)</label>
                  <input
                    type="number"
                    value={formEstHours}
                    onChange={(e) => setFormEstHours(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono"
                  />
                </div>

                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block mb-1">Start Date</label>
                  <input
                    type="date"
                    value={formStartDate}
                    onChange={(e) => setFormStartDate(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono"
                  />
                </div>

                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block mb-1">Due Date</label>
                  <input
                    type="date"
                    value={formDueDate}
                    onChange={(e) => setFormDueDate(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block mb-1">Tags (Comma Separated)</label>
                  <input
                    type="text"
                    placeholder="sitemap, crawldata, dev"
                    value={formTags}
                    onChange={(e) => setFormTags(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs"
                  />
                </div>

                <div className="flex items-center pt-5">
                  <label className="inline-flex items-center gap-2 text-xs text-slate-300 font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formClientVisible}
                      onChange={(e) => setFormClientVisible(e.target.checked)}
                      className="rounded border-slate-800 text-emerald-500 bg-slate-950 h-4 w-4"
                    />
                    Client Visible (Yes/No)
                  </label>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Client Delivery Notes / Deliverable Updates</label>
                <textarea
                  placeholder="Notes shown publicly on this task (if notes visibility is on)..."
                  value={formNotes}
                  rows={2}
                  onChange={(e) => setFormNotes(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs"
                />
              </div>

              {/* Custom Fields Management inside task form */}
              <div className="p-4 bg-slate-950/80 border border-slate-850 rounded-xl space-y-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Task Custom Meta Fields</span>
                
                {customFields.length > 0 && (
                  <div className="space-y-1.5">
                    {customFields.map((f, idx) => (
                      <div key={idx} className="flex justify-between items-center text-xs bg-slate-900 p-2 rounded-lg border border-slate-900">
                        <span className="font-semibold text-slate-300">{f.name}: <span className="font-normal text-slate-400">{f.value}</span></span>
                        <button 
                          type="button" 
                          onClick={() => handleRemoveCustomField(idx)} 
                          className="p-1 text-red-400 hover:text-red-300 hover:bg-slate-950 rounded"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex gap-2 text-xs">
                  <input
                    type="text"
                    placeholder="Field Name (e.g. Server Port)"
                    value={newFieldName}
                    onChange={(e) => setNewFieldName(e.target.value)}
                    className="flex-1 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1 text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Value (e.g. 443)"
                    value={newFieldValue}
                    onChange={(e) => setNewFieldValue(e.target.value)}
                    className="flex-1 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1 text-xs"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomField}
                    className="px-2.5 py-1 bg-slate-800 rounded-lg hover:bg-slate-700 font-semibold"
                  >
                    Add Field
                  </button>
                </div>
              </div>

              <div className="flex justify-end gap-2.5 border-t border-slate-900 pt-4">
                <button
                  type="button"
                  onClick={() => { setIsAddingTask(false); setIsEditingTask(false); }}
                  className="px-3.5 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-400"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-xs"
                >
                  Save Task
                </button>
              </div>
            </form>
          </div>
        ) : activeTaskDetails ? (
          
          /* DETAILED VIEW MODE */
          <div className="bg-slate-900/40 border border-slate-900 rounded-2xl p-6 space-y-6">
            
            {/* Detail Header Actions */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-900 pb-4">
              <div>
                <span className="text-[10px] uppercase tracking-wider font-bold text-emerald-500 bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-900/20">
                  {activeTaskDetails.category}
                </span>
                <h3 className="text-lg font-bold text-white tracking-tight font-display mt-2">{activeTaskDetails.name}</h3>
              </div>
              <div className="flex gap-2 self-end sm:self-auto">
                {(isAdmin || isStaff) && (
                  <>
                    <button
                      onClick={() => handleOpenEdit(activeTaskDetails)}
                      className="p-1.5 bg-slate-950 hover:bg-slate-900 rounded-lg border border-slate-800 text-slate-300"
                      title="Edit Task Schema"
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>
                    {isAdmin && (
                      <button
                        onClick={() => handleDelete(activeTaskDetails.id)}
                        className="p-1.5 bg-red-950/40 hover:bg-red-900/20 border border-red-900/30 rounded-lg text-red-400"
                        title="Delete Task"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* Description & Notes */}
            <div className="space-y-4">
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase">Core Description</span>
                <p className="text-xs text-slate-300 leading-relaxed mt-1">{activeTaskDetails.description}</p>
              </div>

              {activeTaskDetails.notes && (
                <div className="p-3.5 bg-slate-950/60 border border-slate-900 rounded-xl text-xs italic text-slate-400">
                  <span className="font-bold text-slate-500 not-italic block mb-1 text-[10px] uppercase">Client-Facing Notes / Updates:</span>
                  {activeTaskDetails.notes}
                </div>
              )}
            </div>

            {/* Custom Field List */}
            {activeTaskDetails.customFields && activeTaskDetails.customFields.length > 0 && (
              <div className="space-y-2">
                <span className="text-[10px] font-bold text-slate-500 uppercase block">Extra Project Specifications</span>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {activeTaskDetails.customFields.map((field, idx) => (
                    <div key={idx} className="bg-slate-950/60 p-2.5 rounded-lg border border-slate-900">
                      <span className="text-slate-500 font-semibold uppercase text-[9px] tracking-wide block">{field.name}</span>
                      <span className="text-slate-300 mt-1 block">{field.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Tags block */}
            {activeTaskDetails.tags && activeTaskDetails.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {activeTaskDetails.tags.map(tag => (
                  <span key={tag} className="text-[10px] bg-slate-950 border border-slate-850 text-slate-400 px-2 py-0.5 rounded">
                    #{tag}
                  </span>
                ))}
              </div>
            )}

            {/* Metadata Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-slate-950/60 border border-slate-900 rounded-xl text-xs text-slate-300 font-mono">
              <div>
                <span className="text-slate-500 block text-[9px] uppercase font-bold">Priority</span>
                <span className="font-semibold text-white">{activeTaskDetails.priority}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[9px] uppercase font-bold">Status</span>
                <span className="font-semibold text-white">{activeTaskDetails.status}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[9px] uppercase font-bold">Estimated effort</span>
                <span className="font-semibold text-white">{activeTaskDetails.estimatedHours} hrs</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[9px] uppercase font-bold">Hours Logged</span>
                <span className="font-semibold text-emerald-400">{activeTaskDetails.hoursLogged || 0} hrs</span>
              </div>
              <div className="col-span-2">
                <span className="text-slate-500 block text-[9px] uppercase font-bold">Task Schedule (Start - End)</span>
                <span className="text-slate-300 font-semibold">{activeTaskDetails.startDate || "N/A"} to {activeTaskDetails.dueDate || "TBD"}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[9px] uppercase font-bold">Client Visible</span>
                <span className="text-slate-300 font-semibold">{activeTaskDetails.clientVisible ? "Yes" : "No"}</span>
              </div>
            </div>

            {/* Task Progress Interactive Slider (For Admin and Staff) */}
            {(isAdmin || isStaff) && (
              <div className="p-4 bg-slate-950/40 border border-slate-900 rounded-xl space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-[10px] uppercase font-bold text-slate-500">Update Task Progress Slider</span>
                  <span className="font-mono text-emerald-400 font-bold text-sm">{activeTaskDetails.progress}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={activeTaskDetails.progress}
                  onChange={(e) => handleUpdateProgressSlider(Number(e.target.value))}
                  className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                />
              </div>
            )}

            {/* Quick Time Entry Form inside Selected Task details */}
            {(isAdmin || isStaff) && (
              <div className="p-4 bg-slate-950/80 border border-slate-900 rounded-xl space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-emerald-500" /> Log Work & Increment Hours
                </h4>
                <form onSubmit={handleLogHoursSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-3 text-xs">
                  <div className="md:col-span-3">
                    <label className="block text-[9px] uppercase text-slate-500 mb-0.5 font-bold">Hours</label>
                    <input
                      type="number"
                      required
                      min="0"
                      max="24"
                      value={logHours}
                      onChange={(e) => setLogHours(Number(e.target.value))}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg p-1.5"
                    />
                  </div>
                  <div className="md:col-span-3">
                    <label className="block text-[9px] uppercase text-slate-500 mb-0.5 font-bold">Minutes</label>
                    <select
                      value={logMinutes}
                      onChange={(e) => setLogMinutes(Number(e.target.value))}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg p-1.5"
                    >
                      <option value="0">00m</option>
                      <option value="15">15m</option>
                      <option value="30">30m</option>
                      <option value="45">45m</option>
                    </select>
                  </div>
                  <div className="md:col-span-6">
                    <label className="block text-[9px] uppercase text-slate-500 mb-0.5 font-bold">Work Completed Summary</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Audited indexing tags..."
                      value={logDesc}
                      onChange={(e) => setLogDesc(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg p-1.5 text-xs"
                    />
                  </div>
                  <div className="md:col-span-12 flex justify-end">
                    <button
                      type="submit"
                      className="px-3 py-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-lg text-xs cursor-pointer"
                    >
                      Log Time Entry
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Threaded Discussions / Task Comments Panel */}
            <div className="space-y-4 border-t border-slate-900 pt-6">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <MessageSquare className="h-4 w-4 text-emerald-500" />
                Comments Thread ({activeTaskComments.length})
              </h4>

              {/* Comments Scroller */}
              <div className="space-y-3.5 max-h-[300px] overflow-y-auto pr-1">
                {activeTaskComments.map(c => (
                  <div key={c.id} className="p-3 bg-slate-950/40 border border-slate-900 rounded-xl space-y-2">
                    <div className="flex justify-between items-center text-[10px]">
                      <span className="font-semibold text-slate-300 flex items-center gap-1">
                        <User className="h-3 w-3 text-slate-500" />
                        {c.userName} <span className="text-slate-500">({c.userRole})</span>
                      </span>
                      <span className="font-mono text-slate-600">{new Date(c.createdAt).toLocaleDateString()}</span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">{c.text}</p>

                    {/* Replies Render */}
                    {c.replies && c.replies.map(rep => (
                      <div key={rep.id} className="ml-4 pl-3 border-l border-slate-800 mt-2 space-y-1">
                        <div className="flex items-center justify-between text-[9px] text-slate-500">
                          <span className="font-semibold flex items-center gap-1">
                            <CornerDownRight className="h-2.5 w-2.5" />
                            {rep.userName} <span className="text-[8px]">({rep.userRole})</span>
                          </span>
                          <span className="font-mono">{new Date(rep.createdAt).toLocaleDateString()}</span>
                        </div>
                        <p className="text-xs text-slate-300">{rep.text}</p>
                      </div>
                    ))}

                    {/* Reply Adder Form Toggle */}
                    <div className="pt-2 text-[10px]">
                      {replyTargetId === c.id ? (
                        <div className="flex gap-2">
                          <input
                            type="text"
                            placeholder="Type reply..."
                            value={replyText}
                            onChange={(e) => setReplyText(e.target.value)}
                            className="flex-1 bg-slate-900 border border-slate-800 rounded-lg px-2 py-1 text-xs"
                          />
                          <button
                            onClick={() => handleAddReply(c.id)}
                            className="px-2 py-1 bg-emerald-500 text-slate-950 font-bold rounded-lg"
                          >
                            Reply
                          </button>
                          <button
                            onClick={() => setReplyTargetId(null)}
                            className="px-2 py-1 bg-slate-800 rounded-lg text-slate-400"
                          >
                            ✕
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => { setReplyTargetId(c.id); setReplyText(""); }}
                          className="text-emerald-400 hover:underline"
                        >
                          Reply to thread
                        </button>
                      )}
                    </div>
                  </div>
                ))}

                {activeTaskComments.length === 0 && (
                  <p className="text-xs text-slate-600 italic">No comments on this task yet. Leave a note below!</p>
                )}
              </div>

              {/* Add Comment Input */}
              <form onSubmit={handleAddComment} className="flex gap-2">
                <input
                  type="text"
                  required
                  placeholder="Leave a client comment or request..."
                  value={newCommentText}
                  onChange={(e) => setNewCommentText(e.target.value)}
                  className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
                <button
                  type="submit"
                  className="px-3 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-xs cursor-pointer"
                >
                  Post
                </button>
              </form>
            </div>
          </div>
        ) : (
          <div className="h-[400px] bg-slate-900/10 border border-dashed border-slate-900 rounded-2xl flex flex-col items-center justify-center text-center p-6">
            <Info className="h-8 w-8 text-slate-600 mb-2" />
            <h4 className="text-sm font-bold text-slate-400">No Task Selected</h4>
            <p className="text-xs text-slate-500 max-w-sm mt-1">
              Select any task from the catalog list to log time entries, read notes, and engage in threaded discussions.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
