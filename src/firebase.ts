import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore, collection, doc, setDoc, getDocs, onSnapshot, updateDoc, deleteDoc } from "firebase/firestore";
import firebaseConfig from "../firebase-applet-config.json";

// Initialize Firebase
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

export { app, db };

// Default initial data for seeding
export const DEFAULT_PROJECTS = [
  {
    id: "proj_wendylynne",
    name: "Wendy Lynne SEO & Consulting",
    slug: "wendylynne",
    shareToken: "8ds72jf8s",
    currentPhase: "Keyword Research & Content Strategy",
    status: "In Progress" as const,
    createdAt: "2026-06-01T08:00:00Z",
    lastUpdated: "2026-07-07T11:30:00Z",
    adminSettings: {
      visibleHours: true,
      visibleNotes: true,
      visibleFiles: true,
      visibleComments: true,
      visibleDeliverables: true,
      visibleReports: true,
      visibleCategories: true,
      visibleActivity: true,
    }
  },
  {
    id: "proj_zenith",
    name: "Zenith Biotech AEO & Nationwide SEO",
    slug: "zenith",
    shareToken: "9as32jd8a",
    currentPhase: "Technical Setup & Schema Design",
    status: "Planned" as const,
    createdAt: "2026-06-15T09:00:00Z",
    lastUpdated: "2026-07-05T14:20:00Z",
    adminSettings: {
      visibleHours: false, // Hidden for client/public to showcase Admin toggles!
      visibleNotes: true,
      visibleFiles: true,
      visibleComments: true,
      visibleDeliverables: true,
      visibleReports: false,
      visibleCategories: true,
      visibleActivity: true,
    }
  }
];

export const DEFAULT_TASKS = [
  {
    id: "task_1",
    projectId: "proj_wendylynne",
    name: "Comprehensive Website Audit",
    description: "Detailed crawl analysis looking for indexing issues, crawl budget optimization, broken links, and site architecture enhancements.",
    category: "Technical SEO",
    status: "Completed" as const,
    priority: "High" as const,
    estimatedHours: 8,
    hoursLogged: 9.5,
    progress: 100,
    startDate: "2026-06-02",
    dueDate: "2026-06-10",
    tags: ["Technical", "Crawl", "Sitemap"],
    clientVisible: true,
    notes: "Identified and resolved 43 broken redirects. Reconfigured robots.txt and submitted an optimized XML sitemap containing prioritized SEO URLs.",
  },
  {
    id: "task_2",
    projectId: "proj_wendylynne",
    name: "Competitor Analysis & Keyword Gap",
    description: "Research top 5 industry competitors to identify content gaps, backlink profiles, and keywords where they rank high but Wendy Lynne is missing.",
    category: "Keyword Research",
    status: "Completed" as const,
    priority: "Medium" as const,
    estimatedHours: 6,
    hoursLogged: 5.25,
    progress: 100,
    startDate: "2026-06-12",
    dueDate: "2026-06-18",
    tags: ["Competitors", "Gap Analysis"],
    clientVisible: true,
    notes: "Competitors are heavily outranking on search terms related to 'SEO audit consultancy' and 'affordable conversion rate optimization'. Added these to target list.",
  },
  {
    id: "task_3",
    projectId: "proj_wendylynne",
    name: "Semantic Keyword Mapping & Intent Grouping",
    description: "Map primary, secondary, and long-tail keywords to target URLs. Cluster keywords by search intent (informational, commercial, navigational).",
    category: "Keyword Research",
    status: "In Progress" as const,
    priority: "High" as const,
    estimatedHours: 10,
    hoursLogged: 6.5,
    progress: 65,
    startDate: "2026-06-25",
    dueDate: "2026-07-10",
    tags: ["Keywords", "Intent Mapping"],
    clientVisible: true,
    notes: "Grouping keywords by search intent and removing duplicate phrases. Client is waiting for final review.",
  },
  {
    id: "task_4",
    projectId: "proj_wendylynne",
    name: "AEO Optimization & Schema Markup",
    description: "Create structured entity relationships and JSON-LD schema (FAQ, Organization, Article, LocalBusiness) to target Google Featured Snippets and Answer Engines (ChatGPT, Gemini).",
    category: "AEO",
    status: "Planned" as const,
    priority: "Critical" as const,
    estimatedHours: 12,
    hoursLogged: 0,
    progress: 0,
    startDate: "2026-07-12",
    dueDate: "2026-07-25",
    tags: ["AEO", "JSON-LD", "AI-Search"],
    clientVisible: true,
    notes: "Planning to construct structured FAQ schemas based on questions extracted from People Also Ask boxes.",
  },
  {
    id: "task_5",
    projectId: "proj_wendylynne",
    name: "Internal Linking Restructuring",
    description: "Audit current internal linking matrix and update anchor text signals to funnel link equity to high-value commercial landing pages.",
    category: "Internal Linking",
    status: "Planned" as const,
    priority: "Medium" as const,
    estimatedHours: 8,
    hoursLogged: 0,
    progress: 0,
    startDate: "2026-07-28",
    dueDate: "2026-08-05",
    tags: ["Link Equity", "On-Page"],
    clientVisible: true,
    notes: "Will use a hub-and-spoke content cluster link design.",
  },
  {
    id: "task_6",
    projectId: "proj_zenith",
    name: "Technical Site Audit & Core Web Vitals",
    description: "Evaluate LCP, FID, CLS scores and analyze sever-response delays, heavy JS script blocking, and image compression metrics.",
    category: "Technical SEO",
    status: "In Progress" as const,
    priority: "High" as const,
    estimatedHours: 15,
    hoursLogged: 4,
    progress: 30,
    startDate: "2026-06-20",
    dueDate: "2026-07-15",
    tags: ["Speed", "Core Web Vitals"],
    clientVisible: true,
    notes: "Heavy CSS and dynamic scripts are blocking initial page paint. Compressing hero images and deferring non-critical scripts next week.",
  }
];

export const DEFAULT_TIME_ENTRIES = [
  {
    id: "time_1",
    projectId: "proj_wendylynne",
    taskId: "task_1",
    taskName: "Comprehensive Website Audit",
    hours: 5,
    minutes: 30,
    description: "Completed initial Screaming Frog crawl and isolated 404/500 errors. Analyzed canonical redirect chains.",
    date: "2026-06-03",
    loggedBy: "Admin",
    createdAt: "2026-06-03T17:30:00Z"
  },
  {
    id: "time_2",
    projectId: "proj_wendylynne",
    taskId: "task_1",
    taskName: "Comprehensive Website Audit",
    hours: 4,
    minutes: 0,
    description: "Configured robots.txt, updated sitemap index, and created bulk redirect redirects map in .htaccess.",
    date: "2026-06-08",
    loggedBy: "Admin",
    createdAt: "2026-06-08T16:00:00Z"
  },
  {
    id: "time_3",
    projectId: "proj_wendylynne",
    taskId: "task_2",
    taskName: "Competitor Analysis & Keyword Gap",
    hours: 5,
    minutes: 15,
    description: "Extracted keywords of top 5 ranking domains and compared ranking overlap. Built keyword spreadsheet.",
    date: "2026-06-15",
    loggedBy: "Admin",
    createdAt: "2026-06-15T18:15:00Z"
  },
  {
    id: "time_4",
    projectId: "proj_wendylynne",
    taskId: "task_3",
    taskName: "Semantic Keyword Mapping & Intent Grouping",
    hours: 2,
    minutes: 15,
    description: "Grouped keywords by search intent (informational and commercial clusters) and removed duplicates.",
    date: "2026-07-06",
    loggedBy: "Wendy (Contributor)",
    createdAt: "2026-07-06T15:30:00Z"
  },
  {
    id: "time_5",
    projectId: "proj_wendylynne",
    taskId: "task_3",
    taskName: "Semantic Keyword Mapping & Intent Grouping",
    hours: 4,
    minutes: 15,
    description: "Mapped 150 primary high-intent terms to target consultation pages.",
    date: "2026-07-07",
    loggedBy: "Admin",
    createdAt: "2026-07-07T11:30:00Z"
  }
];

export const DEFAULT_DELIVERABLES = [
  {
    id: "del_1",
    projectId: "proj_wendylynne",
    title: "Technical Audit PDF Report & Action Plan",
    description: "Comprehensive 45-page PDF diagnosing speed, crawl issues, mobile compatibility, and sitemap hierarchy with step-by-step developer remediation steps.",
    status: "Approved" as const,
    dueDate: "2026-06-15",
    completionDate: "2026-06-10",
    clientVisible: true,
    fileName: "Technical_SEO_Audit_WendyLynne_v1.1.pdf"
  },
  {
    id: "del_2",
    projectId: "proj_wendylynne",
    title: "Keyword Research & Target Mapping Sheet",
    description: "Exhaustive CSV spreadsheet mapping 500+ keywords, search volumes, difficulty, intent categories, and current rankings.",
    status: "Submitted" as const,
    dueDate: "2026-07-10",
    clientVisible: true,
    fileName: "Keyword_Map_WendyLynne_July_2026.xlsx"
  }
];

export const DEFAULT_FILES = [
  {
    id: "file_1",
    projectId: "proj_wendylynne",
    name: "Technical_SEO_Audit_WendyLynne_v1.1.pdf",
    folder: "Reports" as const,
    size: "3.4 MB",
    uploadedBy: "Admin",
    uploadedAt: "2026-06-10T14:30:00Z",
    url: "#"
  },
  {
    id: "file_2",
    projectId: "proj_wendylynne",
    name: "Keyword_Map_WendyLynne_July_2026.xlsx",
    folder: "Keyword Research" as const,
    size: "1.2 MB",
    uploadedBy: "Wendy (Contributor)",
    uploadedAt: "2026-07-06T15:35:00Z",
    url: "#"
  },
  {
    id: "file_3",
    projectId: "proj_wendylynne",
    name: "Brand_Asset_Guide.png",
    folder: "Images" as const,
    size: "820 KB",
    uploadedBy: "Client (Wendy)",
    uploadedAt: "2026-06-05T10:15:00Z",
    url: "#"
  }
];

export const DEFAULT_COMMENTS = [
  {
    id: "comm_1",
    projectId: "proj_wendylynne",
    taskId: "task_3",
    text: "I reviewed the preliminary intent clusters. Can we prioritize 'AEO optimization services' keywords? We are seeing major inbound interest there.",
    userName: "Wendy Lynne",
    userRole: "Client" as const,
    createdAt: "2026-07-06T16:00:00Z",
    replies: [
      {
        id: "rep_1",
        text: "Absolutely! I will map 'AEO Optimization' and 'Answers Engine Search Optimization' keywords directly to the new Consulting page in this mapping session.",
        userName: "Admin",
        userRole: "Admin" as const,
        createdAt: "2026-07-07T09:15:00Z"
      }
    ]
  },
  {
    id: "comm_2",
    projectId: "proj_wendylynne",
    taskId: "task_1",
    text: "The sitemap updates are already live, and indexing is looking much healthier this week!",
    userName: "Wendy Lynne",
    userRole: "Client" as const,
    createdAt: "2026-06-12T11:00:00Z"
  }
];

export const DEFAULT_REPORTS_WEEKLY = [
  {
    id: "rep_w1",
    projectId: "proj_wendylynne",
    weekNumber: "Week 26 (Jun 29 - Jul 5)",
    hoursWorked: 5.5,
    tasksCompleted: ["Website Audit & Robots.txt Fixing"],
    tasksInProgress: ["Competitor Gap Audit", "Keyword Strategy"],
    summary: "Concluded all server configuration redirects. Began analyzing search metrics for competitors to target underserved keywords.",
    currentFocus: "Competitor Research & On-page optimization planning",
    nextWeekPriorities: "Complete intent-based keyword mapping spreadsheet.",
    isPublished: true,
    createdAt: "2026-07-05T18:00:00Z"
  },
  {
    id: "rep_w2",
    projectId: "proj_wendylynne",
    weekNumber: "Week 27 (Jul 6 - Jul 12)",
    hoursWorked: 10.75,
    tasksCompleted: ["Competitor Analysis & Keyword Gap"],
    tasksInProgress: ["Semantic Keyword Mapping & Intent Grouping"],
    summary: "Finalized competitor audit gaps. Wendy worked on semantic intent classification clusters. Core link planning has begun.",
    currentFocus: "Clustering 500+ long-tail key phrases into topical hubs.",
    nextWeekPriorities: "Publish JSON-LD guidelines and begin Schema mapping.",
    isPublished: true,
    createdAt: "2026-07-07T12:00:00Z"
  }
];

export const DEFAULT_REPORTS_MONTHLY = [
  {
    id: "rep_m1",
    projectId: "proj_wendylynne",
    monthName: "June 2026 Summary",
    hoursWorked: 14.75,
    tasksCompleted: ["Comprehensive Website Audit", "Competitor Analysis & Keyword Gap"],
    deliverablesFinished: ["Technical Audit PDF Report & Action Plan"],
    summary: "A powerful month setting the technical foundations. Completed a thorough Screaming Frog crawl, resolved 43 redirect chains, structured our primary URL architecture, and identified vital competitor semantic gaps.",
    majorAccomplishments: "Crawl indexability score jumped from 76% to 98% in Search Console. Eradicated all crawl anomalies and severe redirection loop failures.",
    nextMonthGoals: "Deliver completed Intent-mapped Keyword Strategy document and draft the schema layout for AEO optimization.",
    isPublished: true,
    createdAt: "2026-07-01T10:00:00Z"
  }
];

export const DEFAULT_ACTIVITY_LOGS = [
  {
    id: "log_1",
    projectId: "proj_wendylynne",
    text: "Completed Comprehensive Website Audit",
    timestamp: "2026-06-10T14:25:00Z",
    type: "task" as const
  },
  {
    id: "log_2",
    projectId: "proj_wendylynne",
    text: "Uploaded Technical_SEO_Audit_WendyLynne_v1.1.pdf",
    timestamp: "2026-06-10T14:30:00Z",
    type: "file" as const
  },
  {
    id: "log_3",
    projectId: "proj_wendylynne",
    text: "Logged 5h 15m on Competitor Analysis & Keyword Gap",
    timestamp: "2026-06-15T18:15:00Z",
    type: "time" as const
  },
  {
    id: "log_4",
    projectId: "proj_wendylynne",
    text: "Admin replied to Wendy Lynne on Semantic Keyword Mapping",
    timestamp: "2026-07-07T09:15:00Z",
    type: "comment" as const
  },
  {
    id: "log_5",
    projectId: "proj_wendylynne",
    text: "Logged 4h 15m on Semantic Keyword Mapping & Intent Grouping",
    timestamp: "2026-07-07T11:30:00Z",
    type: "time" as const
  }
];

export const DEFAULT_CATEGORIES = [
  { id: "cat_1", projectId: "proj_wendylynne", name: "SEO Strategy", isDefault: true },
  { id: "cat_2", projectId: "proj_wendylynne", name: "Technical SEO", isDefault: true },
  { id: "cat_3", projectId: "proj_wendylynne", name: "On-Page SEO", isDefault: true },
  { id: "cat_4", projectId: "proj_wendylynne", name: "Keyword Research", isDefault: true },
  { id: "cat_5", projectId: "proj_wendylynne", name: "Content Strategy", isDefault: true },
  { id: "cat_6", projectId: "proj_wendylynne", name: "Blog Planning", isDefault: true },
  { id: "cat_7", projectId: "proj_wendylynne", name: "Internal Linking", isDefault: true },
  { id: "cat_8", projectId: "proj_wendylynne", name: "Local SEO", isDefault: true },
  { id: "cat_9", projectId: "proj_wendylynne", name: "Nationwide SEO", isDefault: true },
  { id: "cat_10", projectId: "proj_wendylynne", name: "AEO", isDefault: true },
  { id: "cat_11", projectId: "proj_wendylynne", name: "Schema", isDefault: true },
  { id: "cat_12", projectId: "proj_wendylynne", name: "Website Updates", isDefault: true },
  { id: "cat_13", projectId: "proj_wendylynne", name: "Google Business Profile", isDefault: true },
  { id: "cat_14", projectId: "proj_wendylynne", name: "Meeting", isDefault: true },
  { id: "cat_15", projectId: "proj_wendylynne", name: "Reporting", isDefault: true },
  { id: "cat_16", projectId: "proj_wendylynne", name: "Research", isDefault: true }
];
