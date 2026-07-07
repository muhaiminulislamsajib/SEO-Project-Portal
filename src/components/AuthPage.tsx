import React, { useState } from "react";
import { UserSession, Project, RegisteredUser } from "../types";
import { dataService } from "../dataService";
import { KeyRound, ShieldAlert, Sparkles, User, Users, Globe, Lock, ShieldCheck, UserPlus, Check } from "lucide-react";

interface AuthPageProps {
  onLogin: (session: UserSession) => void;
  onViewPublic: () => void;
  allProjects: Project[];
}

export default function AuthPage({ onLogin, onViewPublic, allProjects }: AuthPageProps) {
  const [activeTab, setActiveTab] = useState<'signin' | 'signup'>('signin');
  
  // Sign In States
  const [signInEmail, setSignInEmail] = useState("");
  const [signInPassword, setSignInPassword] = useState("");
  
  // Sign Up States
  const [signUpName, setSignUpName] = useState("");
  const [signUpEmail, setSignUpEmail] = useState("");
  const [signUpPassword, setSignUpPassword] = useState("");
  const [signUpRole, setSignUpRole] = useState<'Admin' | 'Client' | 'Staff'>("Admin");
  const [signUpProjectId, setSignUpProjectId] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isDemoOpen, setIsDemoOpen] = useState(true);

  const handleSignInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    
    if (!signInEmail || !signInPassword) {
      setError("Please fill in all credentials.");
      return;
    }

    // 1. Check Default Demo Credentials
    if (signInEmail === "admin@seoportal.com" && signInPassword === "admin123") {
      onLogin({
        email: signInEmail,
        name: "Sajib (Admin)",
        role: "Admin",
      });
      return;
    } else if (signInEmail === "client@wendylynne.com" && signInPassword === "client123") {
      onLogin({
        email: signInEmail,
        name: "Wendy Lynne",
        role: "Client",
        projectId: "proj_wendylynne",
      });
      return;
    } else if (signInEmail === "staff@seoportal.com" && signInPassword === "staff123") {
      onLogin({
        email: signInEmail,
        name: "Wendy (Contributor)",
        role: "Staff",
        projectId: "proj_wendylynne",
      });
      return;
    }

    // 2. Check Custom Registered Users in DB/Local cache
    try {
      const registered = await dataService.getRegisteredUsers();
      const matched = registered.find(
        (u) => u.email.toLowerCase() === signInEmail.toLowerCase() && u.password === signInPassword
      );

      if (matched) {
        onLogin({
          email: matched.email,
          name: matched.name,
          role: matched.role,
          projectId: matched.projectId,
        });
      } else {
        setError("Invalid email or password. If you do not have an account yet, click 'Create Account' above to sign up!");
      }
    } catch (e) {
      console.error(e);
      setError("Authentication service encountered an error.");
    }
  };

  const handleSignUpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!signUpName || !signUpEmail || !signUpPassword) {
      setError("Please complete all registration fields.");
      return;
    }

    // Check if user already exists
    if (
      signUpEmail === "admin@seoportal.com" ||
      signUpEmail === "client@wendylynne.com" ||
      signUpEmail === "staff@seoportal.com"
    ) {
      setError("This email address is reserved for demo access.");
      return;
    }

    try {
      const registered = await dataService.getRegisteredUsers();
      const exists = registered.some((u) => u.email.toLowerCase() === signUpEmail.toLowerCase());
      if (exists) {
        setError("An account with this email address already exists.");
        return;
      }

      // Prepare user structure
      const newUser: RegisteredUser = {
        id: "user_" + Date.now(),
        name: signUpName,
        email: signUpEmail,
        password: signUpPassword,
        role: signUpRole,
        projectId: signUpRole !== "Admin" ? signUpProjectId : undefined,
      };

      await dataService.saveRegisteredUser(newUser);
      setSuccess("Account registered successfully! Logging you in...");
      
      // Auto-login after 1.5 seconds
      setTimeout(() => {
        onLogin({
          email: newUser.email,
          name: newUser.name,
          role: newUser.role,
          projectId: newUser.projectId,
        });
      }, 1500);

    } catch (e) {
      console.error(e);
      setError("Could not complete registration. Please try again.");
    }
  };

  const loginAs = (role: 'Admin' | 'Client' | 'Staff', name: string, email: string, projectId?: string) => {
    onLogin({
      email,
      name,
      role,
      projectId,
    });
  };

  return (
    <div className="min-h-screen flex flex-col justify-center bg-slate-950 text-slate-100 relative overflow-hidden font-sans">
      {/* Decorative gradient glowing spheres */}
      <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] rounded-full bg-blue-900/10 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] rounded-full bg-emerald-900/10 blur-[120px] pointer-events-none" />

      <div className="sm:mx-auto sm:w-full sm:max-w-md px-6 z-10">
        <div className="flex justify-center mb-4">
          <div className="h-12 w-12 rounded-xl bg-gradient-to-tr from-emerald-500 to-blue-600 flex items-center justify-center shadow-lg shadow-emerald-500/10 animate-pulse">
            <Sparkles className="h-6 w-6 text-white" />
          </div>
        </div>
        <h2 className="text-center text-3xl font-extrabold text-white tracking-tight font-display">
          SEO Project Portal
        </h2>
        <p className="mt-2 text-center text-sm text-slate-400">
          Transparent SEO, AEO & client website consulting management
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-6 z-10">
        <div className="bg-slate-900/80 border border-slate-800/80 backdrop-blur-md py-8 px-6 shadow-2xl rounded-2xl sm:px-10 space-y-6">
          
          {/* Tab Selector Buttons */}
          <div className="flex p-1 bg-slate-950 border border-slate-800 rounded-xl">
            <button
              onClick={() => { setActiveTab('signin'); setError(""); setSuccess(""); }}
              className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                activeTab === 'signin'
                  ? 'bg-slate-900 text-emerald-400 border border-slate-800 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Lock className="h-3.5 w-3.5" />
              Sign In
            </button>
            <button
              onClick={() => { setActiveTab('signup'); setError(""); setSuccess(""); }}
              className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                activeTab === 'signup'
                  ? 'bg-slate-900 text-emerald-400 border border-slate-800 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <UserPlus className="h-3.5 w-3.5" />
              Create Account
            </button>
          </div>

          {/* Feedback banners */}
          {error && (
            <div className="p-3 bg-red-950/40 border border-red-900/50 rounded-lg text-xs text-red-400 flex items-start gap-2">
              <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="p-3 bg-emerald-950/40 border border-emerald-900/50 rounded-lg text-xs text-emerald-400 flex items-start gap-2">
              <Check className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{success}</span>
            </div>
          )}

          {/* TAB 1: SIGN IN FORM */}
          {activeTab === 'signin' && (
            <form className="space-y-5" onSubmit={handleSignInSubmit}>
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={signInEmail}
                  onChange={(e) => setSignInEmail(e.target.value)}
                  placeholder="e.g. admin@seoportal.com"
                  className="appearance-none block w-full px-3.5 py-2.5 bg-slate-950/80 border border-slate-800 rounded-xl text-slate-100 placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-emerald-500 text-sm transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={signInPassword}
                  onChange={(e) => setSignInPassword(e.target.value)}
                  placeholder="••••••••"
                  className="appearance-none block w-full px-3.5 py-2.5 bg-slate-950/80 border border-slate-800 rounded-xl text-slate-100 placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-emerald-500 text-sm transition-all"
                />
              </div>

              <button
                type="submit"
                className="w-full flex justify-center py-2.5 px-4 border border-transparent rounded-xl shadow-sm text-sm font-semibold text-slate-950 bg-gradient-to-r from-emerald-400 to-emerald-500 hover:from-emerald-300 hover:to-emerald-400 cursor-pointer transition-all duration-150 transform active:scale-95"
              >
                Sign In to Workspace
              </button>
            </form>
          )}

          {/* TAB 2: SIGN UP FORM */}
          {activeTab === 'signup' && (
            <form className="space-y-4" onSubmit={handleSignUpSubmit}>
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={signUpName}
                  onChange={(e) => setSignUpName(e.target.value)}
                  placeholder="e.g. Sajib Chowdhury"
                  className="appearance-none block w-full px-3.5 py-2.5 bg-slate-950/80 border border-slate-800 rounded-xl text-slate-100 placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-emerald-500 text-sm transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={signUpEmail}
                  onChange={(e) => setSignUpEmail(e.target.value)}
                  placeholder="e.g. sajib@example.com"
                  className="appearance-none block w-full px-3.5 py-2.5 bg-slate-950/80 border border-slate-800 rounded-xl text-slate-100 placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-emerald-500 text-sm transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={signUpPassword}
                  onChange={(e) => setSignUpPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="appearance-none block w-full px-3.5 py-2.5 bg-slate-950/80 border border-slate-800 rounded-xl text-slate-100 placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-emerald-500 text-sm transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  Your Account Role
                </label>
                <select
                  value={signUpRole}
                  onChange={(e) => setSignUpRole(e.target.value as any)}
                  className="appearance-none block w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 focus:outline-none focus:ring-1 focus:ring-emerald-500 text-sm transition-all"
                >
                  <option value="Admin">Admin (Full workspace control & setup)</option>
                  <option value="Client">Client (Read-only project dashboard)</option>
                  <option value="Staff">Staff / Added Person (Input task hours)</option>
                </select>
              </div>

              {/* Show Project Association field ONLY if role is Client or Staff */}
              {signUpRole !== "Admin" && (
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                    Link to Client Workspace Project
                  </label>
                  <select
                    value={signUpProjectId}
                    onChange={(e) => setSignUpProjectId(e.target.value)}
                    required
                    className="appearance-none block w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 focus:outline-none focus:ring-1 focus:ring-emerald-500 text-sm transition-all font-mono text-xs"
                  >
                    <option value="">-- Choose project workspace --</option>
                    {allProjects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                    <option value="proj_wendylynne">Wendy Lynne SEO & Consulting (Demo)</option>
                  </select>
                </div>
              )}

              <button
                type="submit"
                className="w-full flex justify-center py-2.5 px-4 border border-transparent rounded-xl shadow-sm text-sm font-semibold text-slate-950 bg-gradient-to-r from-emerald-400 to-emerald-500 hover:from-emerald-300 hover:to-emerald-400 cursor-pointer transition-all duration-150 transform active:scale-95"
              >
                Register & Start Fresh
              </button>
            </form>
          )}

          {/* Public progress view access */}
          <div className="border-t border-slate-800 pt-5">
            <button
              onClick={onViewPublic}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 border border-slate-800 rounded-xl shadow-sm text-sm font-semibold text-slate-300 bg-slate-950/50 hover:bg-slate-950 hover:border-slate-700 focus:outline-none transition-all cursor-pointer"
            >
              <Globe className="h-4 w-4 text-emerald-500 animate-pulse" />
              View Public Progress Link (No Login)
            </button>
          </div>
        </div>

        {/* Quick Demo Buttons Panel */}
        {isDemoOpen && (
          <div className="mt-6 bg-slate-900/60 border border-slate-800/80 rounded-2xl p-5 z-10 relative">
            <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400 flex items-center gap-1.5 mb-3.5">
              <KeyRound className="h-3.5 w-3.5 text-emerald-400" />
              Developer & Client Demo Access
            </h3>
            <div className="grid grid-cols-1 gap-2.5 text-xs text-slate-300">
              <button
                onClick={() => loginAs("Admin", "Sajib (Admin)", "admin@seoportal.com")}
                className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950/80 border border-slate-800/50 hover:border-emerald-500/50 hover:bg-slate-950 text-left transition-all group cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <div className="p-1 rounded-md bg-emerald-950 text-emerald-400 group-hover:bg-emerald-900 transition-colors">
                    <ShieldCheck className="h-3.5 w-3.5" />
                  </div>
                  <div>
                    <p className="font-semibold text-white">Login as Admin</p>
                    <p className="text-[10px] text-slate-500">Full project control & visibility edits</p>
                  </div>
                </div>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 font-mono text-slate-400 group-hover:bg-emerald-500/10 group-hover:text-emerald-400 transition-colors">
                  admin@seoportal.com
                </span>
              </button>

              <button
                onClick={() => loginAs("Client", "Wendy Lynne", "client@wendylynne.com", "proj_wendylynne")}
                className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950/80 border border-slate-800/50 hover:border-blue-500/50 hover:bg-slate-950 text-left transition-all group cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <div className="p-1 rounded-md bg-blue-950 text-blue-400 group-hover:bg-blue-900 transition-colors">
                    <User className="h-3.5 w-3.5" />
                  </div>
                  <div>
                    <p className="font-semibold text-white">Login as Client (Wendy Lynne)</p>
                    <p className="text-[10px] text-slate-500">Read-only dashboard, leave task comments</p>
                  </div>
                </div>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 font-mono text-slate-400 group-hover:bg-blue-500/10 group-hover:text-blue-400 transition-colors">
                  client123
                </span>
              </button>

              <button
                onClick={() => loginAs("Staff", "Wendy (Contributor)", "staff@seoportal.com", "proj_wendylynne")}
                className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950/80 border border-slate-800/50 hover:border-purple-500/50 hover:bg-slate-950 text-left transition-all group cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <div className="p-1 rounded-md bg-purple-950 text-purple-400 group-hover:bg-purple-900 transition-colors">
                    <Users className="h-3.5 w-3.5" />
                  </div>
                  <div>
                    <p className="font-semibold text-white">Login as Contributor / Staff</p>
                    <p className="text-[10px] text-slate-500">Log task hours, view tasks & files</p>
                  </div>
                </div>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 font-mono text-slate-400 group-hover:bg-purple-500/10 group-hover:text-purple-400 transition-colors">
                  staff123
                </span>
              </button>
            </div>
            <div className="mt-3.5 bg-slate-950/40 p-2 rounded-xl text-[10px] text-slate-500 leading-relaxed text-center">
              * The app seeds with actual datasets for **Wendy Lynne SEO & Consulting** to provide a beautiful instant preview experience!
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
