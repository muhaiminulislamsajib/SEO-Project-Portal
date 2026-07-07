export interface Project {
  id: string;
  name: string;
  slug: string;
  shareToken: string;
  currentPhase: string;
  status: 'Planned' | 'In Progress' | 'On Hold' | 'Completed' | 'Archived';
  createdAt: string;
  lastUpdated: string;
  createdBy?: string; // Tracks owner email of the project workspace
  adminSettings: {
    visibleHours: boolean;
    visibleNotes: boolean;
    visibleFiles: boolean;
    visibleComments: boolean;
    visibleDeliverables: boolean;
    visibleReports: boolean;
    visibleCategories: boolean;
    visibleActivity: boolean;
  };
}

export interface CustomField {
  name: string;
  value: string;
}

export interface Task {
  id: string;
  projectId: string;
  name: string;
  description: string;
  category: string;
  status: 'Pending' | 'Planned' | 'Researching' | 'In Progress' | 'Waiting on Client' | 'Review' | 'Completed' | 'Archived';
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  estimatedHours: number;
  hoursLogged: number;
  progress: number; // 0 to 100
  startDate: string;
  dueDate: string;
  tags: string[];
  clientVisible: boolean;
  notes: string;
  customFields?: CustomField[];
}

export interface Category {
  id: string;
  projectId: string;
  name: string;
  isDefault?: boolean;
}

export interface TimeEntry {
  id: string;
  projectId: string;
  taskId: string;
  taskName: string;
  hours: number;
  minutes: number;
  description: string;
  date: string; // YYYY-MM-DD
  loggedBy: string; // Name or Email of user
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  projectId: string;
  text: string;
  timestamp: string; // ISO string
  type: 'task' | 'time' | 'file' | 'comment' | 'report' | 'project';
}

export interface WeeklyReport {
  id: string;
  projectId: string;
  weekNumber: string; // e.g. "Week 27" or "July 1 - July 7"
  hoursWorked: number;
  tasksCompleted: string[];
  tasksInProgress: string[];
  summary: string;
  currentFocus: string;
  nextWeekPriorities: string;
  isPublished: boolean;
  createdAt: string;
}

export interface MonthlyReport {
  id: string;
  projectId: string;
  monthName: string; // e.g. "July 2026"
  hoursWorked: number;
  tasksCompleted: string[];
  deliverablesFinished: string[];
  summary: string;
  majorAccomplishments: string;
  nextMonthGoals: string;
  isPublished: boolean;
  createdAt: string;
}

export interface Deliverable {
  id: string;
  projectId: string;
  title: string;
  description: string;
  status: 'Pending' | 'In Progress' | 'Submitted' | 'Approved';
  dueDate: string;
  completionDate?: string;
  clientVisible: boolean;
  fileUrl?: string;
  fileName?: string;
}

export interface Comment {
  id: string;
  projectId: string;
  taskId: string;
  text: string;
  userName: string;
  userRole: 'Admin' | 'Client' | 'Staff';
  createdAt: string;
  replies?: {
    id: string;
    text: string;
    userName: string;
    userRole: 'Admin' | 'Client' | 'Staff';
    createdAt: string;
  }[];
}

export interface ProjectFile {
  id: string;
  projectId: string;
  name: string;
  folder: 'Reports' | 'Keyword Research' | 'Strategy' | 'Content' | 'Images' | 'Client Files';
  size: string;
  uploadedBy: string;
  uploadedAt: string;
  url: string; // can be base64 or a mock url
}

export interface UserSession {
  email: string;
  role: 'Admin' | 'Client' | 'Staff';
  name: string;
  projectId?: string; // If client or staff, can be linked to a specific project
}

export interface RegisteredUser {
  id: string;
  email: string;
  name: string;
  password?: string;
  role: 'Admin' | 'Client' | 'Staff';
  projectId?: string;
}
