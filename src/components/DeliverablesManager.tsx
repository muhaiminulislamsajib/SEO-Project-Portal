import React, { useState } from "react";
import { Project, Deliverable, UserSession } from "../types";
import { Plus, Trash2, Calendar, FileText, Upload, CheckCircle, Info, Paperclip, HelpCircle } from "lucide-react";

interface DeliverablesManagerProps {
  session: UserSession;
  project: Project;
  deliverables: Deliverable[];
  onSaveDeliverable: (d: Deliverable) => Promise<void>;
  onDeleteDeliverable: (id: string) => Promise<void>;
}

export default function DeliverablesManager({
  session,
  project,
  deliverables,
  onSaveDeliverable,
  onDeleteDeliverable,
}: DeliverablesManagerProps) {
  
  const [isAdding, setIsAdding] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<Deliverable['status']>("Pending");
  const [dueDate, setDueDate] = useState("");
  const [completionDate, setCompletionDate] = useState("");
  const [clientVisible, setClientVisible] = useState(true);
  const [fileName, setFileName] = useState("");
  const [error, setError] = useState("");

  const isAdmin = session.role === "Admin";
  const isStaff = session.role === "Staff";
  const isClient = session.role === "Client";

  const handleOpenAdd = () => {
    setTitle("");
    setDescription("");
    setStatus("Pending");
    setDueDate(new Date().toISOString().split('T')[0]);
    setCompletionDate("");
    setClientVisible(true);
    setFileName("");
    setIsAdding(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title) {
      setError("Please provide a title.");
      return;
    }
    setError("");

    const newDel: Deliverable = {
      id: "del_" + Date.now(),
      projectId: project.id,
      title,
      description,
      status,
      dueDate,
      completionDate: status === 'Approved' && !completionDate ? new Date().toISOString().split('T')[0] : completionDate,
      clientVisible,
      fileName
    };

    await onSaveDeliverable(newDel);
    setIsAdding(false);
  };

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to remove this deliverable marker?")) {
      await onDeleteDeliverable(id);
    }
  };

  const handleQuickStatusUpdate = async (del: Deliverable, newStatus: Deliverable['status']) => {
    if (isClient) return;
    const updated: Deliverable = {
      ...del,
      status: newStatus,
      completionDate: newStatus === 'Approved' ? new Date().toISOString().split('T')[0] : del.completionDate
    };
    await onSaveDeliverable(updated);
  };

  const visibleDeliverables = deliverables.filter(d => {
    if (isClient && !d.clientVisible) return false;
    return true;
  });

  return (
    <div className="space-y-8 font-sans">
      
      {/* Tab action header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-900 pb-4">
        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300">
            SEO Audits & Deliverables Checklist
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            Publish completed PDF audit documents, strategic briefs, and sheets directly to client portals.
          </p>
        </div>

        {!isClient && (
          <button
            onClick={handleOpenAdd}
            className="px-3.5 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs rounded-xl flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5 animate-pulse" /> Add Deliverable
          </button>
        )}
      </div>

      {/* CREATE DELIVERABLE OVERLAY FORM */}
      {isAdding && (
        <div className="bg-slate-900/50 border border-emerald-500/20 rounded-2xl p-6 space-y-4">
          <h3 className="text-sm font-bold uppercase tracking-wider text-emerald-400">
            Post New Deliverable Asset
          </h3>
          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            {error && <p className="text-xs text-red-400 bg-red-950/40 p-2 border border-red-900/30 rounded-lg">{error}</p>}
            
            <div className="space-y-1">
              <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Deliverable Title</label>
              <input
                type="text"
                required
                placeholder="e.g. FAQ Entity JSON-LD Structure Map"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs focus:ring-1 focus:ring-emerald-500"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Technical Summary / Description</label>
              <textarea
                placeholder="Core outline, target objectives, and instructions for review..."
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs focus:ring-1 focus:ring-emerald-500"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Status Badge</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as Deliverable['status'])}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs"
                >
                  <option value="Pending">Pending</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Submitted">Submitted (Awaiting Review)</option>
                  <option value="Approved">Approved & Completed</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Deliverable Due Date</label>
                <input
                  type="date"
                  required
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">Associated Document Name (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Schema_Guidelines_v1.0.xlsx"
                  value={fileName}
                  onChange={(e) => setFileName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono"
                />
              </div>

              <div className="flex items-center pt-5">
                <label className="inline-flex items-center gap-2 text-xs text-slate-300 font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={clientVisible}
                    onChange={(e) => setClientVisible(e.target.checked)}
                    className="rounded border-slate-800 text-emerald-500 bg-slate-950 h-4 w-4"
                  />
                  Client Visible (Publish directly to client)
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-950">
              <button
                type="button"
                onClick={() => setIsAdding(false)}
                className="px-3.5 py-1.5 bg-slate-950 border border-slate-800 text-slate-400 rounded-xl"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 bg-emerald-500 text-slate-950 font-bold rounded-xl"
              >
                Submit Asset
              </button>
            </div>
          </form>
        </div>
      )}

      {/* DELIVERABLES BENTO GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {visibleDeliverables.map(del => {
          const isFinished = del.status === 'Approved' || del.status === 'Submitted';
          return (
            <div key={del.id} className="bg-slate-900/40 border border-slate-900 hover:border-slate-800/80 rounded-2xl p-5 space-y-4 flex flex-col justify-between transition-all">
              
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold uppercase border ${
                    del.status === 'Approved' ? 'bg-emerald-950 text-emerald-400 border-emerald-900/40' :
                    del.status === 'Submitted' ? 'bg-blue-950 text-blue-400 border-blue-900/40' :
                    del.status === 'In Progress' ? 'bg-yellow-950 text-yellow-400 border-yellow-900/40' :
                    'bg-slate-950 text-slate-500 border-slate-800'
                  }`}>
                    {del.status}
                  </span>
                  
                  <span className="text-[10px] text-slate-500 font-mono">Due: {del.dueDate}</span>
                </div>

                <h4 className="text-sm font-bold text-white tracking-tight">{del.title}</h4>
                <p className="text-xs text-slate-400 leading-relaxed">{del.description}</p>
              </div>

              {/* Action buttons footer */}
              <div className="border-t border-slate-950 pt-3.5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 text-[10px]">
                
                {/* Status Toggles for Admin/Staff */}
                {!isClient ? (
                  <div className="flex items-center gap-1">
                    <span className="text-[9px] text-slate-500 font-bold uppercase mr-1">Status:</span>
                    {['In Progress', 'Submitted', 'Approved'].map(st => (
                      <button
                        key={st}
                        onClick={() => handleQuickStatusUpdate(del, st as Deliverable['status'])}
                        className={`px-1.5 py-0.5 rounded text-[9px] font-semibold transition-colors cursor-pointer ${
                          del.status === st 
                            ? 'bg-slate-800 text-white border border-slate-700' 
                            : 'bg-slate-950 text-slate-500 hover:text-slate-300'
                        }`}
                      >
                        {st.replace(' (Awaiting Review)', '')}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div>
                    {isFinished && del.completionDate && (
                      <span className="text-slate-500">
                        Completed on <span className="text-slate-300 font-mono">{del.completionDate}</span>
                      </span>
                    )}
                  </div>
                )}

                {/* File Attachment Links */}
                <div className="flex items-center justify-between sm:justify-end gap-2.5">
                  {del.fileName ? (
                    <div className="flex items-center gap-1.5 p-1 px-2 rounded-lg bg-slate-950 border border-slate-850 text-slate-400 max-w-[160px] truncate">
                      <Paperclip className="h-3 w-3 shrink-0 text-slate-500" />
                      <span className="font-mono text-[9px] truncate">{del.fileName}</span>
                    </div>
                  ) : (
                    <span className="text-[9px] text-slate-600 italic">No asset file attached</span>
                  )}

                  {isAdmin && (
                    <button
                      onClick={() => handleDelete(del.id)}
                      className="p-1 bg-red-950/40 border border-red-900/20 hover:bg-red-900/20 text-red-400 rounded cursor-pointer transition-colors"
                      title="Remove deliverable"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

            </div>
          );
        })}

        {visibleDeliverables.length === 0 && (
          <div className="col-span-2 text-center py-12 bg-slate-900/10 border border-dashed border-slate-900 rounded-2xl">
            <p className="text-xs text-slate-500 font-medium">No active deliverables have been posted yet.</p>
          </div>
        )}
      </div>

    </div>
  );
}
