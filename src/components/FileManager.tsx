import React, { useState } from "react";
import { Project, ProjectFile, UserSession } from "../types";
import { Folder, FileText, Upload, Trash2, Download, Search, Info, HardDrive } from "lucide-react";

interface FileManagerProps {
  session: UserSession;
  project: Project;
  files: ProjectFile[];
  onSaveFile: (f: ProjectFile) => Promise<void>;
  onDeleteFile: (id: string) => Promise<void>;
}

export default function FileManager({
  session,
  project,
  files,
  onSaveFile,
  onDeleteFile,
}: FileManagerProps) {
  
  const [selectedFolder, setSelectedFolder] = useState<ProjectFile['folder'] | 'All'>('All');
  const [search, setSearch] = useState("");
  const [dragActive, setDragActive] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const isAdmin = session.role === "Admin";
  const isStaff = session.role === "Staff";
  const isClient = session.role === "Client";

  const foldersList: ProjectFile['folder'][] = [
    'Reports', 'Keyword Research', 'Strategy', 'Content', 'Images', 'Client Files'
  ];

  // Drag and drop event handlers
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      await handleUploadFileProcess(file);
    }
  };

  const handleManualFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      await handleUploadFileProcess(file);
    }
  };

  const handleUploadFileProcess = async (file: File) => {
    setIsUploading(true);
    // Simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 1000));

    const fileSizeFormatted = file.size > 1024 * 1024 
      ? (file.size / (1024 * 1024)).toFixed(1) + " MB" 
      : (file.size / 1024).toFixed(1) + " KB";

    const newProjFile: ProjectFile = {
      id: "file_" + Date.now(),
      projectId: project.id,
      name: file.name,
      folder: selectedFolder === 'All' ? 'Client Files' : selectedFolder,
      size: fileSizeFormatted,
      uploadedBy: session.name,
      uploadedAt: new Date().toISOString(),
      url: "#"
    };

    await onSaveFile(newProjFile);
    setIsUploading(false);
  };

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to delete this document from client library?")) {
      await onDeleteFile(id);
    }
  };

  // Filter logic
  const filteredFiles = files.filter(f => {
    const matchesFolder = selectedFolder === 'All' || f.folder === selectedFolder;
    const matchesSearch = f.name.toLowerCase().includes(search.toLowerCase()) || f.uploadedBy.toLowerCase().includes(search.toLowerCase());
    return matchesFolder && matchesSearch;
  });

  return (
    <div className="space-y-8 font-sans">
      
      {/* Search & Statistics Banner */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-900/20 border border-slate-900 p-4 rounded-2xl">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
          <input
            type="text"
            placeholder="Search document names, spreadsheets, authors..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-100 focus:outline-none focus:ring-1 focus:ring-emerald-500"
          />
        </div>

        <div className="flex items-center gap-4 text-xs shrink-0 text-slate-400">
          <div className="flex items-center gap-1.5">
            <HardDrive className="h-4 w-4 text-emerald-500" />
            <span>Files Count: <strong>{files.length} documents</strong></span>
          </div>
          <div>
            <span>Active Folder: <strong className="text-emerald-400">{selectedFolder}</strong></span>
          </div>
        </div>
      </div>

      {/* Primary Layout Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Side: Folder Directories (col-span 3) */}
        <div className="lg:col-span-3 space-y-3">
          <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Document Folders</span>
          <div className="space-y-1 bg-slate-900/30 border border-slate-900 p-2 rounded-2xl">
            <button
              onClick={() => setSelectedFolder('All')}
              className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between transition-all cursor-pointer ${
                selectedFolder === 'All' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <span className="flex items-center gap-2">
                <Folder className="h-4 w-4 text-emerald-500 fill-emerald-950" />
                All Shared Files
              </span>
              <span className="font-mono text-[10px] bg-slate-950 px-1.5 py-0.5 rounded text-slate-500">{files.length}</span>
            </button>

            {foldersList.map(folder => {
              const count = files.filter(f => f.folder === folder).length;
              return (
                <button
                  key={folder}
                  onClick={() => setSelectedFolder(folder)}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between transition-all cursor-pointer ${
                    selectedFolder === folder ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Folder className="h-4 w-4 text-blue-500 fill-blue-950" />
                    {folder}
                  </span>
                  <span className="font-mono text-[10px] bg-slate-950 px-1.5 py-0.5 rounded text-slate-500">{count}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Side: Upload Zone & Document Index Table (col-span 9) */}
        <div className="lg:col-span-9 space-y-6">
          
          {/* DRAG AND DROP ZONE */}
          {!isClient && (
            <div
              onDragEnter={handleDrag}
              onDragOver={handleDrag}
              onDragLeave={handleDrag}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-2xl p-6 text-center transition-all relative ${
                dragActive 
                  ? 'border-emerald-400 bg-emerald-950/20' 
                  : 'border-slate-800 bg-slate-900/10 hover:bg-slate-900/20'
              }`}
            >
              {isUploading ? (
                <div className="py-2 space-y-2 flex flex-col items-center justify-center">
                  <div className="h-6 w-6 border-2 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin" />
                  <span className="text-xs font-bold text-slate-400">Uploading to project server...</span>
                </div>
              ) : (
                <label className="cursor-pointer py-4 flex flex-col items-center justify-center gap-2">
                  <div className="h-10 w-10 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-center text-slate-400">
                    <Upload className="h-5 w-5" />
                  </div>
                  <div className="text-xs">
                    <span className="font-bold text-slate-300">Drag files here</span> or <span className="text-emerald-400 hover:underline">browse files</span>
                  </div>
                  <p className="text-[10px] text-slate-500 mt-1">
                    Upload spreadsheets, keyword matrices, reports, or assets directly into the <strong className="text-slate-400">{selectedFolder === 'All' ? 'Client Files' : selectedFolder}</strong> folder.
                  </p>
                  <input
                    type="file"
                    className="hidden"
                    onChange={handleManualFileSelect}
                  />
                </label>
              )}
            </div>
          )}

          {/* DOCUMENTS INDEX LIST */}
          <div className="bg-slate-900/40 border border-slate-900 rounded-2xl overflow-hidden">
            <div className="p-4 border-b border-slate-900 bg-slate-900/20 flex justify-between items-center text-xs">
              <span className="font-bold text-slate-300 uppercase tracking-wider text-[10px]">Folder File Index</span>
              <span className="text-slate-500 font-mono">Displaying {filteredFiles.length} item(s)</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-900/60 text-slate-500 font-bold uppercase tracking-wider text-[9px]">
                  <tr>
                    <th className="p-4">Document Name</th>
                    <th className="p-4">Folder Directory</th>
                    <th className="p-4">Size</th>
                    <th className="p-4">Uploaded By</th>
                    <th className="p-4">Uploaded At</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-900">
                  {filteredFiles.map(f => (
                    <tr key={f.id} className="hover:bg-slate-900/40 transition-colors">
                      <td className="p-4 font-semibold text-slate-200 flex items-center gap-2">
                        <FileText className="h-4 w-4 text-slate-500 shrink-0" />
                        <span className="truncate max-w-[180px] sm:max-w-xs">{f.name}</span>
                      </td>
                      <td className="p-4">
                        <span className="px-2 py-0.5 rounded bg-slate-950 border border-slate-900 text-[10px] text-slate-400 font-medium">
                          {f.folder}
                        </span>
                      </td>
                      <td className="p-4 font-mono text-slate-400">{f.size}</td>
                      <td className="p-4 text-slate-300">{f.uploadedBy}</td>
                      <td className="p-4 font-mono text-slate-500">
                        {new Date(f.uploadedAt).toLocaleDateString()}
                      </td>
                      <td className="p-4 text-right whitespace-nowrap">
                        <div className="flex justify-end gap-1.5">
                          <button
                            onClick={() => alert(`Download simulated file: ${f.name}`)}
                            className="p-1.5 bg-slate-950 border border-slate-800 hover:bg-slate-900 rounded text-emerald-400 hover:text-emerald-300 transition-colors cursor-pointer"
                            title="Download document"
                          >
                            <Download className="h-3.5 w-3.5" />
                          </button>
                          {!isClient && (
                            <button
                              onClick={() => handleDelete(f.id)}
                              className="p-1.5 bg-red-950/40 border border-red-900/30 hover:bg-red-900/20 rounded text-red-400 transition-colors cursor-pointer"
                              title="Delete document"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}

                  {filteredFiles.length === 0 && (
                    <tr>
                      <td colSpan={6} className="text-center py-12 text-slate-500 text-xs">
                        This folder does not contain any uploaded shared files.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
