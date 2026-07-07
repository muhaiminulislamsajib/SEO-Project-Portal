import { db, DEFAULT_PROJECTS, DEFAULT_TASKS, DEFAULT_TIME_ENTRIES, DEFAULT_DELIVERABLES, DEFAULT_FILES, DEFAULT_COMMENTS, DEFAULT_REPORTS_WEEKLY, DEFAULT_REPORTS_MONTHLY, DEFAULT_ACTIVITY_LOGS, DEFAULT_CATEGORIES } from "./firebase";
import { collection, doc, setDoc, getDocs, deleteDoc, updateDoc } from "firebase/firestore";
import { Project, Task, TimeEntry, Deliverable, ProjectFile, Comment, WeeklyReport, MonthlyReport, ActivityLog, Category, RegisteredUser } from "./types";

// Helper to determine if we should use Firestore
let useFirestore = true;

// Prevent Firestore calls from hanging indefinitely by enforcing a timeout
const withTimeout = <T>(promise: Promise<T>, timeoutMs: number = 3000): Promise<T> => {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => setTimeout(() => reject(new Error("Firestore operation timed out")), timeoutMs))
  ]);
};

// Check if localStorage has our collections, if not, seed localStorage first
const initLocalData = () => {
  if (!localStorage.getItem("seo_projects")) {
    localStorage.setItem("seo_projects", JSON.stringify(DEFAULT_PROJECTS));
    localStorage.setItem("seo_tasks", JSON.stringify(DEFAULT_TASKS));
    localStorage.setItem("seo_time_entries", JSON.stringify(DEFAULT_TIME_ENTRIES));
    localStorage.setItem("seo_deliverables", JSON.stringify(DEFAULT_DELIVERABLES));
    localStorage.setItem("seo_files", JSON.stringify(DEFAULT_FILES));
    localStorage.setItem("seo_comments", JSON.stringify(DEFAULT_COMMENTS));
    localStorage.setItem("seo_reports_weekly", JSON.stringify(DEFAULT_REPORTS_WEEKLY));
    localStorage.setItem("seo_reports_monthly", JSON.stringify(DEFAULT_REPORTS_MONTHLY));
    localStorage.setItem("seo_activity_logs", JSON.stringify(DEFAULT_ACTIVITY_LOGS));
    localStorage.setItem("seo_categories", JSON.stringify(DEFAULT_CATEGORIES));
  }
};

initLocalData();

export const dataService = {
  isFirestoreEnabled: () => useFirestore,
  setFirestoreEnabled: (enabled: boolean) => {
    useFirestore = enabled;
  },

  // Seed Firestore if it is empty
  seedFirestoreIfEmpty: async (): Promise<boolean> => {
    try {
      const projSnap = await withTimeout(getDocs(collection(db, "projects")), 3000);
      if (projSnap.empty) {
        console.log("Firestore empty. Seeding default data...");
        // Seed projects
        for (const p of DEFAULT_PROJECTS) {
          await withTimeout(setDoc(doc(db, "projects", p.id), p), 1000);
        }
        // Seed tasks
        for (const t of DEFAULT_TASKS) {
          await withTimeout(setDoc(doc(db, "tasks", t.id), t), 1000);
        }
        // Seed time entries
        for (const te of DEFAULT_TIME_ENTRIES) {
          await withTimeout(setDoc(doc(db, "time_entries", te.id), te), 1000);
        }
        // Seed deliverables
        for (const d of DEFAULT_DELIVERABLES) {
          await withTimeout(setDoc(doc(db, "deliverables", d.id), d), 1000);
        }
        // Seed files
        for (const f of DEFAULT_FILES) {
          await withTimeout(setDoc(doc(db, "files", f.id), f), 1000);
        }
        // Seed comments
        for (const c of DEFAULT_COMMENTS) {
          await withTimeout(setDoc(doc(db, "comments", c.id), c), 1000);
        }
        // Seed weekly
        for (const w of DEFAULT_REPORTS_WEEKLY) {
          await withTimeout(setDoc(doc(db, "reports_weekly", w.id), w), 1000);
        }
        // Seed monthly
        for (const m of DEFAULT_REPORTS_MONTHLY) {
          await withTimeout(setDoc(doc(db, "reports_monthly", m.id), m), 1000);
        }
        // Seed logs
        for (const l of DEFAULT_ACTIVITY_LOGS) {
          await withTimeout(setDoc(doc(db, "activity_logs", l.id), l), 1000);
        }
        // Seed categories
        for (const c of DEFAULT_CATEGORIES) {
          await withTimeout(setDoc(doc(db, "categories", c.id), c), 1000);
        }
        console.log("Firestore seeding completed successfully!");
        return true;
      }
      return false;
    } catch (e) {
      console.error("Firestore seeding failed, falling back to Local Storage:", e);
      useFirestore = false;
      return false;
    }
  },

  // Get Projects
  getProjects: async (): Promise<Project[]> => {
    if (useFirestore) {
      try {
        const snap = await withTimeout(getDocs(collection(db, "projects")), 3000);
        const projects: Project[] = [];
        snap.forEach((docSnap) => {
          projects.push(docSnap.data() as Project);
        });
        if (projects.length > 0) {
          localStorage.setItem("seo_projects", JSON.stringify(projects));
          return projects;
        }
      } catch (e) {
        console.warn("Firestore fetch failed, using local storage", e);
        useFirestore = false;
      }
    }
    return JSON.parse(localStorage.getItem("seo_projects") || "[]");
  },

  saveProject: async (project: Project): Promise<void> => {
    // Save locally
    const local = JSON.parse(localStorage.getItem("seo_projects") || "[]") as Project[];
    const index = local.findIndex((p) => p.id === project.id);
    if (index >= 0) {
      local[index] = project;
    } else {
      local.push(project);
    }
    localStorage.setItem("seo_projects", JSON.stringify(local));

    if (useFirestore) {
      try {
        await setDoc(doc(db, "projects", project.id), project);
      } catch (e) {
        console.error("Firestore write failed", e);
      }
    }
  },

  deleteProject: async (id: string): Promise<void> => {
    // Delete locally
    const local = JSON.parse(localStorage.getItem("seo_projects") || "[]") as Project[];
    localStorage.setItem("seo_projects", JSON.stringify(local.filter((p) => p.id !== id)));

    if (useFirestore) {
      try {
        await deleteDoc(doc(db, "projects", id));
      } catch (e) {
        console.error("Firestore delete failed", e);
      }
    }
  },

  // Get Tasks
  getTasks: async (projectId: string): Promise<Task[]> => {
    if (useFirestore) {
      try {
        const snap = await withTimeout(getDocs(collection(db, "tasks")), 3000);
        const tasks: Task[] = [];
        snap.forEach((docSnap) => {
          const t = docSnap.data() as Task;
          if (t.projectId === projectId) {
            tasks.push(t);
          }
        });
        // Sync cache
        const allLocal = JSON.parse(localStorage.getItem("seo_tasks") || "[]") as Task[];
        const filteredLocal = allLocal.filter((t) => t.projectId !== projectId);
        localStorage.setItem("seo_tasks", JSON.stringify([...filteredLocal, ...tasks]));
        return tasks;
      } catch (e) {
        console.warn("Firestore tasks fetch failed, using local", e);
        useFirestore = false;
      }
    }
    const all = JSON.parse(localStorage.getItem("seo_tasks") || "[]") as Task[];
    return all.filter((t) => t.projectId === projectId);
  },

  saveTask: async (task: Task): Promise<void> => {
    const all = JSON.parse(localStorage.getItem("seo_tasks") || "[]") as Task[];
    const idx = all.findIndex((t) => t.id === task.id);
    if (idx >= 0) {
      all[idx] = task;
    } else {
      all.push(task);
    }
    localStorage.setItem("seo_tasks", JSON.stringify(all));

    if (useFirestore) {
      try {
        await setDoc(doc(db, "tasks", task.id), task);
      } catch (e) {
        console.error("Firestore write failed", e);
      }
    }
    // Automatically log activity for task creation/modification
    await dataService.addActivityLog(task.projectId, `${idx >= 0 ? 'Updated' : 'Created'} task: "${task.name}"`, 'task');
  },

  deleteTask: async (id: string, projectId: string): Promise<void> => {
    const all = JSON.parse(localStorage.getItem("seo_tasks") || "[]") as Task[];
    const task = all.find((t) => t.id === id);
    localStorage.setItem("seo_tasks", JSON.stringify(all.filter((t) => t.id !== id)));

    if (useFirestore) {
      try {
        await deleteDoc(doc(db, "tasks", id));
      } catch (e) {
        console.error("Firestore delete failed", e);
      }
    }

    if (task) {
      await dataService.addActivityLog(projectId, `Deleted task: "${task.name}"`, 'task');
    }
  },

  // Get Time Entries
  getTimeEntries: async (projectId: string): Promise<TimeEntry[]> => {
    if (useFirestore) {
      try {
        const snap = await withTimeout(getDocs(collection(db, "time_entries")), 3000);
        const entries: TimeEntry[] = [];
        snap.forEach((docSnap) => {
          const te = docSnap.data() as TimeEntry;
          if (te.projectId === projectId) {
            entries.push(te);
          }
        });
        const allLocal = JSON.parse(localStorage.getItem("seo_time_entries") || "[]") as TimeEntry[];
        const filteredLocal = allLocal.filter((te) => te.projectId !== projectId);
        localStorage.setItem("seo_time_entries", JSON.stringify([...filteredLocal, ...entries]));
        return entries;
      } catch (e) {
        console.warn("Firestore time entries fetch failed", e);
        useFirestore = false;
      }
    }
    const all = JSON.parse(localStorage.getItem("seo_time_entries") || "[]") as TimeEntry[];
    return all.filter((te) => te.projectId === projectId);
  },

  saveTimeEntry: async (entry: TimeEntry): Promise<void> => {
    const all = JSON.parse(localStorage.getItem("seo_time_entries") || "[]") as TimeEntry[];
    const idx = all.findIndex((te) => te.id === entry.id);
    if (idx >= 0) {
      all[idx] = entry;
    } else {
      all.push(entry);
    }
    localStorage.setItem("seo_time_entries", JSON.stringify(all));

    // Update the task's logged hours automatically
    const tasks = JSON.parse(localStorage.getItem("seo_tasks") || "[]") as Task[];
    const taskIdx = tasks.findIndex((t) => t.id === entry.taskId);
    if (taskIdx >= 0) {
      const taskEntries = all.filter((te) => te.taskId === entry.taskId);
      const totalHours = taskEntries.reduce((acc, curr) => acc + curr.hours + (curr.minutes / 60), 0);
      tasks[taskIdx].hoursLogged = parseFloat(totalHours.toFixed(2));
      
      // Update progress if completed
      if (tasks[taskIdx].status === 'Completed') {
        tasks[taskIdx].progress = 100;
      }
      
      localStorage.setItem("seo_tasks", JSON.stringify(tasks));
      
      if (useFirestore) {
        try {
          await setDoc(doc(db, "tasks", tasks[taskIdx].id), tasks[taskIdx]);
        } catch (e) {
          console.error("Firestore update task hours failed", e);
        }
      }
    }

    if (useFirestore) {
      try {
        await setDoc(doc(db, "time_entries", entry.id), entry);
      } catch (e) {
        console.error("Firestore write failed", e);
      }
    }

    await dataService.addActivityLog(
      entry.projectId, 
      `${entry.loggedBy} logged ${entry.hours}h ${entry.minutes}m on "${entry.taskName}"`, 
      'time'
    );
  },

  deleteTimeEntry: async (id: string, projectId: string): Promise<void> => {
    const all = JSON.parse(localStorage.getItem("seo_time_entries") || "[]") as TimeEntry[];
    const entry = all.find((te) => te.id === id);
    const updated = all.filter((te) => te.id !== id);
    localStorage.setItem("seo_time_entries", JSON.stringify(updated));

    if (entry) {
      // Recalculate task hours
      const tasks = JSON.parse(localStorage.getItem("seo_tasks") || "[]") as Task[];
      const taskIdx = tasks.findIndex((t) => t.id === entry.taskId);
      if (taskIdx >= 0) {
        const taskEntries = updated.filter((te) => te.taskId === entry.taskId);
        const totalHours = taskEntries.reduce((acc, curr) => acc + curr.hours + (curr.minutes / 60), 0);
        tasks[taskIdx].hoursLogged = parseFloat(totalHours.toFixed(2));
        localStorage.setItem("seo_tasks", JSON.stringify(tasks));
        
        if (useFirestore) {
          try {
            await setDoc(doc(db, "tasks", tasks[taskIdx].id), tasks[taskIdx]);
          } catch (e) {
            console.error("Firestore update task hours failed", e);
          }
        }
      }
    }

    if (useFirestore) {
      try {
        await deleteDoc(doc(db, "time_entries", id));
      } catch (e) {
        console.error("Firestore delete failed", e);
      }
    }

    if (entry) {
      await dataService.addActivityLog(projectId, `Removed time entry of ${entry.hours}h ${entry.minutes}m from "${entry.taskName}"`, 'time');
    }
  },

  // Get Deliverables
  getDeliverables: async (projectId: string): Promise<Deliverable[]> => {
    if (useFirestore) {
      try {
        const snap = await withTimeout(getDocs(collection(db, "deliverables")), 3000);
        const deliverables: Deliverable[] = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data() as Deliverable;
          if (d.projectId === projectId) {
            deliverables.push(d);
          }
        });
        const allLocal = JSON.parse(localStorage.getItem("seo_deliverables") || "[]") as Deliverable[];
        const filteredLocal = allLocal.filter((d) => d.projectId !== projectId);
        localStorage.setItem("seo_deliverables", JSON.stringify([...filteredLocal, ...deliverables]));
        return deliverables;
      } catch (e) {
        console.warn("Firestore deliverables fetch failed", e);
        useFirestore = false;
      }
    }
    const all = JSON.parse(localStorage.getItem("seo_deliverables") || "[]") as Deliverable[];
    return all.filter((d) => d.projectId === projectId);
  },

  saveDeliverable: async (deliverable: Deliverable): Promise<void> => {
    const all = JSON.parse(localStorage.getItem("seo_deliverables") || "[]") as Deliverable[];
    const idx = all.findIndex((d) => d.id === deliverable.id);
    if (idx >= 0) {
      all[idx] = deliverable;
    } else {
      all.push(deliverable);
    }
    localStorage.setItem("seo_deliverables", JSON.stringify(all));

    if (useFirestore) {
      try {
        await setDoc(doc(db, "deliverables", deliverable.id), deliverable);
      } catch (e) {
        console.error("Firestore write failed", e);
      }
    }

    await dataService.addActivityLog(
      deliverable.projectId, 
      `${idx >= 0 ? 'Updated' : 'Added'} deliverable: "${deliverable.title}" (Status: ${deliverable.status})`, 
      'file'
    );
  },

  deleteDeliverable: async (id: string, projectId: string): Promise<void> => {
    const all = JSON.parse(localStorage.getItem("seo_deliverables") || "[]") as Deliverable[];
    const del = all.find((d) => d.id === id);
    localStorage.setItem("seo_deliverables", JSON.stringify(all.filter((d) => d.id !== id)));

    if (useFirestore) {
      try {
        await deleteDoc(doc(db, "deliverables", id));
      } catch (e) {
        console.error("Firestore delete failed", e);
      }
    }

    if (del) {
      await dataService.addActivityLog(projectId, `Removed deliverable: "${del.title}"`, 'file');
    }
  },

  // Get Files
  getFiles: async (projectId: string): Promise<ProjectFile[]> => {
    if (useFirestore) {
      try {
        const snap = await withTimeout(getDocs(collection(db, "files")), 3000);
        const files: ProjectFile[] = [];
        snap.forEach((docSnap) => {
          const f = docSnap.data() as ProjectFile;
          if (f.projectId === projectId) {
            files.push(f);
          }
        });
        const allLocal = JSON.parse(localStorage.getItem("seo_files") || "[]") as ProjectFile[];
        const filteredLocal = allLocal.filter((f) => f.projectId !== projectId);
        localStorage.setItem("seo_files", JSON.stringify([...filteredLocal, ...files]));
        return files;
      } catch (e) {
        console.warn("Firestore files fetch failed", e);
        useFirestore = false;
      }
    }
    const all = JSON.parse(localStorage.getItem("seo_files") || "[]") as ProjectFile[];
    return all.filter((f) => f.projectId === projectId);
  },

  saveFile: async (file: ProjectFile): Promise<void> => {
    const all = JSON.parse(localStorage.getItem("seo_files") || "[]") as ProjectFile[];
    all.push(file);
    localStorage.setItem("seo_files", JSON.stringify(all));

    if (useFirestore) {
      try {
        await setDoc(doc(db, "files", file.id), file);
      } catch (e) {
        console.error("Firestore file write failed", e);
      }
    }

    await dataService.addActivityLog(file.projectId, `Uploaded file: "${file.name}" to folder "${file.folder}"`, 'file');
  },

  deleteFile: async (id: string, projectId: string): Promise<void> => {
    const all = JSON.parse(localStorage.getItem("seo_files") || "[]") as ProjectFile[];
    const file = all.find((f) => f.id === id);
    localStorage.setItem("seo_files", JSON.stringify(all.filter((f) => f.id !== id)));

    if (useFirestore) {
      try {
        await deleteDoc(doc(db, "files", id));
      } catch (e) {
        console.error("Firestore file delete failed", e);
      }
    }

    if (file) {
      await dataService.addActivityLog(projectId, `Deleted file: "${file.name}"`, 'file');
    }
  },

  // Get Comments
  getComments: async (projectId: string): Promise<Comment[]> => {
    if (useFirestore) {
      try {
        const snap = await withTimeout(getDocs(collection(db, "comments")), 3000);
        const comments: Comment[] = [];
        snap.forEach((docSnap) => {
          const c = docSnap.data() as Comment;
          if (c.projectId === projectId) {
            comments.push(c);
          }
        });
        const allLocal = JSON.parse(localStorage.getItem("seo_comments") || "[]") as Comment[];
        const filteredLocal = allLocal.filter((c) => c.projectId !== projectId);
        localStorage.setItem("seo_comments", JSON.stringify([...filteredLocal, ...comments]));
        return comments;
      } catch (e) {
        console.warn("Firestore comments fetch failed", e);
        useFirestore = false;
      }
    }
    const all = JSON.parse(localStorage.getItem("seo_comments") || "[]") as Comment[];
    return all.filter((c) => c.projectId === projectId);
  },

  saveComment: async (comment: Comment): Promise<void> => {
    const all = JSON.parse(localStorage.getItem("seo_comments") || "[]") as Comment[];
    const idx = all.findIndex((c) => c.id === comment.id);
    if (idx >= 0) {
      all[idx] = comment;
    } else {
      all.push(comment);
    }
    localStorage.setItem("seo_comments", JSON.stringify(all));

    if (useFirestore) {
      try {
        await setDoc(doc(db, "comments", comment.id), comment);
      } catch (e) {
        console.error("Firestore comment write failed", e);
      }
    }

    await dataService.addActivityLog(comment.projectId, `${comment.userName} (${comment.userRole}) added a comment on a task`, 'comment');
  },

  deleteComment: async (id: string, projectId: string): Promise<void> => {
    const all = JSON.parse(localStorage.getItem("seo_comments") || "[]") as Comment[];
    localStorage.setItem("seo_comments", JSON.stringify(all.filter((c) => c.id !== id)));

    if (useFirestore) {
      try {
        await deleteDoc(doc(db, "comments", id));
      } catch (e) {
        console.error("Firestore comment delete failed", e);
      }
    }
  },

  // Reports
  getWeeklyReports: async (projectId: string): Promise<WeeklyReport[]> => {
    if (useFirestore) {
      try {
        const snap = await withTimeout(getDocs(collection(db, "reports_weekly")), 3000);
        const reports: WeeklyReport[] = [];
        snap.forEach((docSnap) => {
          const r = docSnap.data() as WeeklyReport;
          if (r.projectId === projectId) {
            reports.push(r);
          }
        });
        const allLocal = JSON.parse(localStorage.getItem("seo_reports_weekly") || "[]") as WeeklyReport[];
        const filteredLocal = allLocal.filter((r) => r.projectId !== projectId);
        localStorage.setItem("seo_reports_weekly", JSON.stringify([...filteredLocal, ...reports]));
        return reports;
      } catch (e) {
        console.warn("Firestore weekly reports fetch failed", e);
        useFirestore = false;
      }
    }
    const all = JSON.parse(localStorage.getItem("seo_reports_weekly") || "[]") as WeeklyReport[];
    return all.filter((r) => r.projectId === projectId);
  },

  saveWeeklyReport: async (report: WeeklyReport): Promise<void> => {
    const all = JSON.parse(localStorage.getItem("seo_reports_weekly") || "[]") as WeeklyReport[];
    const idx = all.findIndex((r) => r.id === report.id);
    if (idx >= 0) {
      all[idx] = report;
    } else {
      all.push(report);
    }
    localStorage.setItem("seo_reports_weekly", JSON.stringify(all));

    if (useFirestore) {
      try {
        await setDoc(doc(db, "reports_weekly", report.id), report);
      } catch (e) {
        console.error("Firestore weekly write failed", e);
      }
    }

    await dataService.addActivityLog(report.projectId, `Weekly report generated and ${report.isPublished ? 'Published' : 'Saved'} for ${report.weekNumber}`, 'report');
  },

  deleteWeeklyReport: async (id: string, projectId: string): Promise<void> => {
    const all = JSON.parse(localStorage.getItem("seo_reports_weekly") || "[]") as WeeklyReport[];
    localStorage.setItem("seo_reports_weekly", JSON.stringify(all.filter((r) => r.id !== id)));

    if (useFirestore) {
      try {
        await deleteDoc(doc(db, "reports_weekly", id));
      } catch (e) {
        console.error("Firestore weekly delete failed", e);
      }
    }
  },

  getMonthlyReports: async (projectId: string): Promise<MonthlyReport[]> => {
    if (useFirestore) {
      try {
        const snap = await withTimeout(getDocs(collection(db, "reports_monthly")), 3000);
        const reports: MonthlyReport[] = [];
        snap.forEach((docSnap) => {
          const r = docSnap.data() as MonthlyReport;
          if (r.projectId === projectId) {
            reports.push(r);
          }
        });
        const allLocal = JSON.parse(localStorage.getItem("seo_reports_monthly") || "[]") as MonthlyReport[];
        const filteredLocal = allLocal.filter((r) => r.projectId !== projectId);
        localStorage.setItem("seo_reports_monthly", JSON.stringify([...filteredLocal, ...reports]));
        return reports;
      } catch (e) {
        console.warn("Firestore monthly reports fetch failed", e);
        useFirestore = false;
      }
    }
    const all = JSON.parse(localStorage.getItem("seo_reports_monthly") || "[]") as MonthlyReport[];
    return all.filter((r) => r.projectId === projectId);
  },

  saveMonthlyReport: async (report: MonthlyReport): Promise<void> => {
    const all = JSON.parse(localStorage.getItem("seo_reports_monthly") || "[]") as MonthlyReport[];
    const idx = all.findIndex((r) => r.id === report.id);
    if (idx >= 0) {
      all[idx] = report;
    } else {
      all.push(report);
    }
    localStorage.setItem("seo_reports_monthly", JSON.stringify(all));

    if (useFirestore) {
      try {
        await setDoc(doc(db, "reports_monthly", report.id), report);
      } catch (e) {
        console.error("Firestore monthly write failed", e);
      }
    }

    await dataService.addActivityLog(report.projectId, `Monthly report generated and ${report.isPublished ? 'Published' : 'Saved'} for ${report.monthName}`, 'report');
  },

  deleteMonthlyReport: async (id: string, projectId: string): Promise<void> => {
    const all = JSON.parse(localStorage.getItem("seo_reports_monthly") || "[]") as MonthlyReport[];
    localStorage.setItem("seo_reports_monthly", JSON.stringify(all.filter((r) => r.id !== id)));

    if (useFirestore) {
      try {
        await deleteDoc(doc(db, "reports_monthly", id));
      } catch (e) {
        console.error("Firestore monthly delete failed", e);
      }
    }
  },

  // Categories
  getCategories: async (projectId: string): Promise<Category[]> => {
    if (useFirestore) {
      try {
        const snap = await withTimeout(getDocs(collection(db, "categories")), 3000);
        const categories: Category[] = [];
        snap.forEach((docSnap) => {
          const c = docSnap.data() as Category;
          if (c.projectId === projectId) {
            categories.push(c);
          }
        });
        const allLocal = JSON.parse(localStorage.getItem("seo_categories") || "[]") as Category[];
        const filteredLocal = allLocal.filter((c) => c.projectId !== projectId);
        localStorage.setItem("seo_categories", JSON.stringify([...filteredLocal, ...categories]));
        return categories;
      } catch (e) {
        console.warn("Firestore categories fetch failed", e);
        useFirestore = false;
      }
    }
    const all = JSON.parse(localStorage.getItem("seo_categories") || "[]") as Category[];
    return all.filter((c) => c.projectId === projectId);
  },

  saveCategory: async (category: Category): Promise<void> => {
    const all = JSON.parse(localStorage.getItem("seo_categories") || "[]") as Category[];
    const idx = all.findIndex((c) => c.id === category.id);
    if (idx >= 0) {
      all[idx] = category;
    } else {
      all.push(category);
    }
    localStorage.setItem("seo_categories", JSON.stringify(all));

    if (useFirestore) {
      try {
        await setDoc(doc(db, "categories", category.id), category);
      } catch (e) {
        console.error("Firestore category write failed", e);
      }
    }
  },

  deleteCategory: async (id: string, projectId: string): Promise<void> => {
    const all = JSON.parse(localStorage.getItem("seo_categories") || "[]") as Category[];
    localStorage.setItem("seo_categories", JSON.stringify(all.filter((c) => c.id !== id)));

    if (useFirestore) {
      try {
        await deleteDoc(doc(db, "categories", id));
      } catch (e) {
        console.error("Firestore category delete failed", e);
      }
    }
  },

  // Activity logs
  getActivityLogs: async (projectId: string): Promise<ActivityLog[]> => {
    if (useFirestore) {
      try {
        const snap = await withTimeout(getDocs(collection(db, "activity_logs")), 3000);
        const logs: ActivityLog[] = [];
        snap.forEach((docSnap) => {
          const l = docSnap.data() as ActivityLog;
          if (l.projectId === projectId) {
            logs.push(l);
          }
        });
        const allLocal = JSON.parse(localStorage.getItem("seo_activity_logs") || "[]") as ActivityLog[];
        const filteredLocal = allLocal.filter((l) => l.projectId !== projectId);
        // Sort newest first
        logs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
        localStorage.setItem("seo_activity_logs", JSON.stringify([...filteredLocal, ...logs]));
        return logs;
      } catch (e) {
        console.warn("Firestore logs fetch failed", e);
        useFirestore = false;
      }
    }
    const all = JSON.parse(localStorage.getItem("seo_activity_logs") || "[]") as ActivityLog[];
    const filtered = all.filter((l) => l.projectId === projectId);
    return filtered.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  },

  addActivityLog: async (projectId: string, text: string, type: ActivityLog['type']): Promise<void> => {
    const newLog: ActivityLog = {
      id: "log_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
      projectId,
      text,
      timestamp: new Date().toISOString(),
      type
    };

    const all = JSON.parse(localStorage.getItem("seo_activity_logs") || "[]") as ActivityLog[];
    all.push(newLog);
    localStorage.setItem("seo_activity_logs", JSON.stringify(all));

    if (useFirestore) {
      try {
        await setDoc(doc(db, "activity_logs", newLog.id), newLog);
      } catch (e) {
        console.error("Firestore log write failed", e);
      }
    }
  },

  // Registered Users management for sign in / sign up
  getRegisteredUsers: async (): Promise<RegisteredUser[]> => {
    if (useFirestore) {
      try {
        const snap = await withTimeout(getDocs(collection(db, "registered_users")), 3000);
        const users: RegisteredUser[] = [];
        snap.forEach((docSnap) => {
          users.push(docSnap.data() as RegisteredUser);
        });
        if (users.length > 0) {
          localStorage.setItem("seo_registered_users", JSON.stringify(users));
          return users;
        }
      } catch (e) {
        console.warn("Firestore fetch users failed", e);
      }
    }
    return JSON.parse(localStorage.getItem("seo_registered_users") || "[]");
  },

  saveRegisteredUser: async (user: RegisteredUser): Promise<void> => {
    const local = JSON.parse(localStorage.getItem("seo_registered_users") || "[]") as RegisteredUser[];
    const index = local.findIndex((u) => u.email === user.email);
    if (index >= 0) {
      local[index] = user;
    } else {
      local.push(user);
    }
    localStorage.setItem("seo_registered_users", JSON.stringify(local));

    if (useFirestore) {
      try {
        await setDoc(doc(db, "registered_users", user.id), user);
      } catch (e) {
        console.error("Firestore user write failed", e);
      }
    }
  }
};
