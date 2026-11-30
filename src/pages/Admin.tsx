import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { motion } from "motion/react";
import {
  ShieldCheck,
  Lock,
  Eye,
  EyeOff,
  LogOut,
  RefreshCw,
  Settings,
  Plus,
  Search,
  Download,
  RotateCcw,
  LayoutGrid,
  Table2,
  BookOpen,
  FileText,
  Pencil,
  Trash2,
  AlertTriangle,
  ArrowRight,
  Home as HomeIcon,
  Loader2,
  ShieldAlert,
  ExternalLink,
  Filter,
  GraduationCap,
  Layers,
  ChevronDown,
  X,
  Code2,
  Cpu,
  Zap,
  Cog,
  Building2,
  BrainCircuit,
  Gauge,
  FlaskConical,
  Car,
  Dna,
  Sparkles,
  Globe,
  Database,
  WifiOff,
  Mail,
  Users as UsersIcon,
  UserCheck,
  CheckCircle2,
  Clock,
} from "lucide-react";
import SEOHead from "../components/SEOHead";
import { useAuth } from "../context/AuthContext";
import { User, UserRole } from "../types";
import {
  listUsers,
  syncPublicPYQCache,
  updateUserRole as apiUpdateUserRole,
} from "../lib/api";
import {
  ADMIN_BRANCH_FILTERS,
  AdminPaper,
  BRANCH_CURRICULUM,
  FIRST_YEAR_COMMON,
  MATRIX_YEARS,
  SECOND_YEAR_COMMON,
  adminApiRequest,
  cleanSubjectName,
  getAdminScriptUrl,
  matchesAdminBranchFilter,
  normalizeAdminBranch,
  normalizeVerifiedFlag,
  parseAdminBranches,
} from "../data/adminCurriculum";
import {
  ApiConfigModal,
  CreateModalInitialData,
  CreatePaperModal,
  DeletePaperModal,
  EditPaperModal,
  PreviewDialogModal,
  ReplacePdfModal,
} from "../components/admin/AdminModals";

const BRANCH_CHIP_STYLES: Record<
  string,
  { icon: React.ComponentType<{ className?: string }>; boxClass: string }
> = {
  "All Branches": {
    icon: Sparkles,
    boxClass: "bg-emerald-50 text-[#00B074] border-emerald-200/70",
  },
  "Common to All Branches": {
    icon: GraduationCap,
    boxClass: "bg-amber-50 text-amber-700 border-amber-200/70",
  },
  CSE: {
    icon: Code2,
    boxClass: "bg-blue-50 text-blue-600 border-blue-200/70",
  },
  "CSE (AI & ML)": {
    icon: BrainCircuit,
    boxClass: "bg-indigo-50 text-indigo-600 border-indigo-200/70",
  },
  "ECE / ETC": {
    icon: Cpu,
    boxClass: "bg-sky-50 text-sky-600 border-sky-200/70",
  },
  EE: {
    icon: Zap,
    boxClass: "bg-amber-50 text-amber-600 border-amber-200/70",
  },
  EEE: {
    icon: Gauge,
    boxClass: "bg-yellow-50 text-yellow-700 border-yellow-200/70",
  },
  ME: {
    icon: Cog,
    boxClass: "bg-purple-50 text-purple-600 border-purple-200/70",
  },
  Civil: {
    icon: Building2,
    boxClass: "bg-orange-50 text-orange-600 border-orange-200/70",
  },
  Chemical: {
    icon: FlaskConical,
    boxClass: "bg-teal-50 text-teal-600 border-teal-200/70",
  },
  Automobile: {
    icon: Car,
    boxClass: "bg-rose-50 text-rose-600 border-rose-200/70",
  },
  "Material & Metallurgy": {
    icon: Layers,
    boxClass: "bg-stone-100 text-stone-700 border-stone-200/80",
  },
  Biotech: {
    icon: Dna,
    boxClass: "bg-emerald-50 text-emerald-700 border-emerald-200/70",
  },
};

const ADMIN_REMEMBER_PREF_KEY = "getpyq_admin_remember_pref";
const ADMIN_REMEMBER_ID_KEY = "getpyq_admin_remembered_id";

export default function Admin() {
  const {
    user,
    isAuthenticated,
    isAdmin,
    isLoading: authLoading,
    login,
    logout,
    openAuthModal,
  } = useAuth();

  // Admin Login Gate Form State
  const [rememberMe, setRememberMe] = useState<boolean>(() => {
    try {
      return localStorage.getItem(ADMIN_REMEMBER_PREF_KEY) !== "false";
    } catch {
      return true;
    }
  });
  const [loginIdentifier, setLoginIdentifier] = useState<string>(() => {
    try {
      if (localStorage.getItem(ADMIN_REMEMBER_PREF_KEY) !== "false") {
        return localStorage.getItem(ADMIN_REMEMBER_ID_KEY) || "";
      }
      return "";
    } catch {
      return "";
    }
  });
  const [loginPassword, setLoginPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loginSubmitting, setLoginSubmitting] = useState(false);
  const [loginError, setLoginError] = useState("");

  // Core Admin Console State
  const [allPapers, setAllPapers] = useState<AdminPaper[]>([]);
  const [loadingPapers, setLoadingPapers] = useState(false);
  const [usersList, setUsersList] = useState<User[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [updatingRoleId, setUpdatingRoleId] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [connectionState, setConnectionState] = useState<{
    status: "checking" | "connected" | "error";
    message?: string;
  }>({ status: "checking" });

  // View & Filter State
  const [currentView, setCurrentView] = useState<"matrix" | "table" | "users">(
    "matrix"
  );
  const [selectedBranchTags, setSelectedBranchTags] = useState<string[]>([
    "All Branches",
  ]);
  const [searchQuery, setSearchQuery] = useState("");
  const [semesterFilter, setSemesterFilter] = useState("all");
  const [examTypeFilter, setExamTypeFilter] = useState("all");
  const [verificationFilter, setVerificationFilter] = useState<
    "all" | "unverified" | "verified"
  >("all");
  const [studentIdFilter, setStudentIdFilter] = useState("");
  const [verifyingId, setVerifyingId] = useState<string | null>(null);

  // Modal States
  const [previewPaper, setPreviewPaper] = useState<AdminPaper | null>(null);
  const [editPaper, setEditPaper] = useState<AdminPaper | null>(null);
  const [deletePaper, setDeletePaper] = useState<AdminPaper | null>(null);
  const [replacePaper, setReplacePaper] = useState<AdminPaper | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [createInitialData, setCreateInitialData] =
    useState<CreateModalInitialData | null>(null);
  const [configModalOpen, setConfigModalOpen] = useState(false);

  // Load papers from configured Google Apps Script endpoint & sync live with public frontend cache
  const loadPapers = useCallback(async (showFeedback = false) => {
    if (showFeedback) {
      setSyncing(true);
    } else {
      setLoadingPapers(true);
    }

    try {
      const scriptUrl = getAdminScriptUrl();
      const url = new URL(scriptUrl);
      url.searchParams.set("action", "getAll");
      url.searchParams.set("_t", String(Date.now()));

      const res = await fetch(url.toString(), {
        method: "GET",
        redirect: "follow",
        credentials: "omit",
        cache: "no-store",
      });
      if (!res.ok) throw new Error("HTTP error " + res.status);
      const data = await res.json();

      let papersList: AdminPaper[] = [];
      if (Array.isArray(data)) {
        papersList = data;
      } else if (data && Array.isArray(data.papers)) {
        papersList = data.papers;
      }

      setAllPapers(papersList);
      syncPublicPYQCache(papersList);
      setConnectionState({ status: "connected" });

      if (showFeedback) {
        toast.success(
          `Synced ${papersList.length} papers with Google Sheets & public library!`
        );
      }
    } catch (err: any) {
      console.error("Failed to load papers:", err);
      setConnectionState({
        status: "error",
        message: err?.message || "Connection error",
      });
      if (showFeedback) {
        toast.error("Sync failed: Check Apps Script endpoint");
      }
    } finally {
      setLoadingPapers(false);
      setSyncing(false);
    }
  }, []);

  const loadUsers = useCallback(async () => {
    setLoadingUsers(true);
    try {
      const list = await listUsers("admin");
      setUsersList(list);
    } catch (err) {
      console.warn("Could not load users directory:", err);
    } finally {
      setLoadingUsers(false);
    }
  }, []);

  // Only fetch admin database once administrator authentication is verified
  useEffect(() => {
    if (isAuthenticated && isAdmin) {
      loadPapers(false);
      loadUsers();
    } else {
      setAllPapers([]);
      setUsersList([]);
    }
  }, [isAuthenticated, isAdmin, loadPapers, loadUsers]);

  // Escape key closes active modal cleanly
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (configModalOpen) setConfigModalOpen(false);
      else if (replacePaper) setReplacePaper(null);
      else if (createModalOpen) setCreateModalOpen(false);
      else if (deletePaper) setDeletePaper(null);
      else if (editPaper) setEditPaper(null);
      else if (previewPaper) setPreviewPaper(null);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    configModalOpen,
    replacePaper,
    createModalOpen,
    deletePaper,
    editPaper,
    previewPaper,
  ]);

  // Admin Gate Login Submission
  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    setLoginSubmitting(true);
    const cleanId = loginIdentifier.trim();
    try {
      const signedInUser = await login(cleanId, loginPassword, rememberMe);
      try {
        localStorage.setItem(ADMIN_REMEMBER_PREF_KEY, rememberMe ? "true" : "false");
        if (rememberMe && signedInUser.role === "admin") {
          localStorage.setItem(ADMIN_REMEMBER_ID_KEY, cleanId);
        } else if (!rememberMe) {
          localStorage.removeItem(ADMIN_REMEMBER_ID_KEY);
        }
      } catch {}

      if (signedInUser.role !== "admin") {
        toast.error("Access restricted to Administrator accounts only.");
      } else {
        toast.success(`Welcome back, ${signedInUser.name}`);
        setLoginPassword("");
      }
    } catch (err: any) {
      setLoginError(
        err?.message || "Invalid administrator credentials. Please try again."
      );
    } finally {
      setLoginSubmitting(false);
    }
  };

  const handleToggleUserRole = async (targetUser: User, nextRole: UserRole) => {
    if (targetUser.role === nextRole) return;
    if (user?.serialId === targetUser.serialId && nextRole !== "admin") {
      toast.error("You cannot demote your own active Administrator session.");
      return;
    }

    setUpdatingRoleId(targetUser.serialId);
    try {
      const res = await apiUpdateUserRole(targetUser.serialId, nextRole);
      setUsersList((prev) =>
        prev.map((u) =>
          u.serialId === targetUser.serialId ? { ...u, role: nextRole } : u
        )
      );
      toast.success(
        res.message || `${targetUser.name} is now ${nextRole}.`
      );
    } catch (err: any) {
      toast.error(err?.message || "Failed to update user role.");
    } finally {
      setUpdatingRoleId(null);
    }
  };

  const handleToggleVerify = async (
    paper: AdminPaper,
    nextVerified?: boolean
  ) => {
    const targetVerified =
      nextVerified !== undefined
        ? nextVerified
        : !normalizeVerifiedFlag(paper.isVerified ?? paper.is_verified);

    setVerifyingId(paper.id);
    try {
      const res = await adminApiRequest("updatePYQ", {
        pyqId: paper.id,
        isVerified: targetVerified,
      });
      if (!res || res.error) {
        throw new Error(res?.message || "Failed to update verification status");
      }

      const patch = {
        isVerified: targetVerified,
        is_verified: targetVerified,
      };
      setAllPapers((prev) => {
        const next = prev.map((item) =>
          item.id === paper.id ? { ...item, ...patch } : item
        );
        syncPublicPYQCache(next);
        return next;
      });
      setPreviewPaper((prev) =>
        prev && prev.id === paper.id ? { ...prev, ...patch } : prev
      );
      toast.success(
        targetVerified
          ? `Paper #${paper.id} marked as Verified!`
          : `Paper #${paper.id} marked as Unverified.`
      );
    } catch (err: any) {
      toast.error(
        "Verification update failed: " + (err?.message || "Unknown error")
      );
    } finally {
      setVerifyingId(null);
    }
  };

  // KPIs
  const kpis = useMemo(() => {
    const total = allPapers.length;
    const verified = allPapers.filter((p) =>
      normalizeVerifiedFlag(p.isVerified ?? p.is_verified)
    ).length;
    const unverified = Math.max(0, total - verified);
    const branches = new Set(
      allPapers
        .flatMap((p) => parseAdminBranches(p.branch).map(normalizeAdminBranch))
        .filter(Boolean)
    );
    const driveFiles = allPapers.filter((p) => p.fileID || p.fileId).length;
    const engagement = allPapers.reduce(
      (sum, p) => sum + (Number(p.upvotes) || 0) + (Number(p.downloads) || 0),
      0
    );
    return {
      total,
      verified,
      unverified,
      uniqueBranches: branches.size,
      driveFiles,
      engagement,
    };
  }, [allPapers]);

  // Branch Tag & Dropdown Sync
  const selectBranchTag = (branch: string) => {
    setSelectedBranchTags((prev) => {
      if (branch === "All Branches") {
        return ["All Branches"];
      }
      if (branch === "Common to All Branches") {
        if (prev.includes("Common to All Branches") && prev.length === 1) {
          return ["All Branches"];
        }
        return ["Common to All Branches"];
      }
      let next = prev.filter(
        (b) => b !== "All Branches" && b !== "Common to All Branches"
      );
      if (next.includes(branch)) {
        next = next.filter((b) => b !== branch);
        if (next.length === 0) return ["All Branches"];
      } else {
        next.push(branch);
      }
      return next;
    });
  };

  const branchDropdownValue = useMemo(() => {
    if (
      selectedBranchTags.includes("All Branches") ||
      selectedBranchTags.length === 0
    ) {
      return "all";
    }
    if (selectedBranchTags.includes("Common to All Branches")) {
      return "Common to All Branches";
    }
    if (selectedBranchTags.length === 1) {
      return selectedBranchTags[0];
    }
    return "multi";
  }, [selectedBranchTags]);

  const handleBranchDropdownChange = (val: string) => {
    if (val === "all") {
      setSelectedBranchTags(["All Branches"]);
    } else if (val === "Common to All Branches") {
      setSelectedBranchTags(["Common to All Branches"]);
    } else if (val !== "multi") {
      setSelectedBranchTags([val]);
    }
  };

  // Filtered Papers
  const filteredPapers = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    const sidFilter = studentIdFilter.trim().toLowerCase();
    return allPapers.filter((p) => {
      if (!matchesAdminBranchFilter(p.branch, selectedBranchTags)) return false;
      if (
        semesterFilter !== "all" &&
        String(p.semester) !== String(semesterFilter)
      ) {
        return false;
      }
      if (
        examTypeFilter !== "all" &&
        (p.exam_type || p.paperType) !== examTypeFilter
      ) {
        return false;
      }
      const paperVerified = normalizeVerifiedFlag(
        p.isVerified ?? p.is_verified
      );
      if (verificationFilter === "verified" && !paperVerified) return false;
      if (verificationFilter === "unverified" && paperVerified) return false;

      if (sidFilter) {
        const rowSid = String(
          p.studentId || p.student_id || p.userId || p.user_id || ""
        ).toLowerCase();
        if (!rowSid.includes(sidFilter)) return false;
      }

      if (q) {
        const matchId = String(p.id || "").toLowerCase().includes(q);
        const matchPaper = String(p.paper || p.paperName || "")
          .toLowerCase()
          .includes(q);
        const matchFileId = String(p.fileID || p.fileId || "")
          .toLowerCase()
          .includes(q);
        const matchBranch = String(p.branch || "").toLowerCase().includes(q);
        const matchUploader = String(p.uploader_name || p.uploadedBy || "")
          .toLowerCase()
          .includes(q);
        const matchStudentId = String(
          p.studentId || p.student_id || p.userId || p.user_id || ""
        )
          .toLowerCase()
          .includes(q);
        const matchYear = String(p.year || p.academicYear || "")
          .toLowerCase()
          .includes(q);
        return (
          matchId ||
          matchPaper ||
          matchFileId ||
          matchBranch ||
          matchUploader ||
          matchStudentId ||
          matchYear
        );
      }
      return true;
    });
  }, [
    allPapers,
    selectedBranchTags,
    semesterFilter,
    examTypeFilter,
    verificationFilter,
    studentIdFilter,
    searchQuery,
  ]);

  const hasActiveFilters = Boolean(
    searchQuery.trim() !== "" ||
      studentIdFilter.trim() !== "" ||
      semesterFilter !== "all" ||
      examTypeFilter !== "all" ||
      verificationFilter !== "all" ||
      (!selectedBranchTags.includes("All Branches") &&
        selectedBranchTags.length > 0)
  );

  const resetFilters = () => {
    setSearchQuery("");
    setStudentIdFilter("");
    setSemesterFilter("all");
    setExamTypeFilter("all");
    setVerificationFilter("all");
    setSelectedBranchTags(["All Branches"]);
  };

  // Prefill Create Modal
  const openCreateModal = (initial?: CreateModalInitialData) => {
    setCreateInitialData(initial || null);
    setCreateModalOpen(true);
  };

  // Open Preview by ID
  const openPreviewById = (pyqId: string) => {
    const found = allPapers.find((p) => p.id === pyqId);
    if (!found) {
      toast.error("Paper record not found in database");
      return;
    }
    setPreviewPaper(found);
  };

  // Export JSON
  const exportToJSON = () => {
    const dataStr =
      "data:text/json;charset=utf-8," +
      encodeURIComponent(JSON.stringify(allPapers, null, 2));
    const a = document.createElement("a");
    a.setAttribute("href", dataStr);
    a.setAttribute(
      "download",
      `getpyq_papers_backup_${new Date().toISOString().slice(0, 10)}.json`
    );
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast.success("Exported JSON backup!");
  };

  // Export CSV
  const exportToCSV = () => {
    if (!allPapers.length) return;
    const headers = [
      "pyqId",
      "paperName",
      "branch",
      "semester",
      "academicYear",
      "paperType",
      "fileID",
      "upvotes",
      "downloads",
      "uploadedBy",
      "studentId",
      "isVerified",
    ];
    const rows = allPapers.map((p) => [
      p.id || "",
      `"${String(p.paper || p.paperName || "").replace(/"/g, '""')}"`,
      `"${String(p.branch || "").replace(/"/g, '""')}"`,
      p.semester || "",
      p.year || p.academicYear || "",
      p.exam_type || p.paperType || "",
      p.fileID || p.fileId || "",
      p.upvotes || 0,
      p.downloads || 0,
      `"${String(p.uploader_name || p.uploadedBy || "").replace(/"/g, '""')}"`,
      `"${String(p.studentId || p.student_id || p.userId || p.user_id || "").replace(/"/g, '""')}"`,
      normalizeVerifiedFlag(p.isVerified ?? p.is_verified) ? "true" : "false",
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const a = document.createElement("a");
    a.setAttribute("href", encodeURI(csvContent));
    a.setAttribute(
      "download",
      `getpyq_papers_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast.success("Exported CSV file!");
  };

  // Matrix Computation
  const matrixData = useMemo(() => {
    let activeBranch = "CSE";
    if (
      !selectedBranchTags.includes("All Branches") &&
      !selectedBranchTags.includes("Common to All Branches") &&
      selectedBranchTags.length > 0
    ) {
      activeBranch = selectedBranchTags[0];
    }
    const titleBranches = selectedBranchTags.includes("All Branches")
      ? "All Branches (CSE Base)"
      : selectedBranchTags.join(", ");

    const branchSyllabus =
      BRANCH_CURRICULUM[activeBranch] || BRANCH_CURRICULUM["CSE"];
    const semestersToShow =
      semesterFilter && semesterFilter !== "all"
        ? [semesterFilter]
        : ["1", "2", "3", "4", "5", "6", "7", "8"];

    const datasetYears = Array.from(
      new Set(
        allPapers.map((p) => p.year || p.academicYear).filter(Boolean) as string[]
      )
    );
    const activeYears = Array.from(
      new Set([...MATRIX_YEARS, ...datasetYears])
    ).slice(0, 6);

    const q = searchQuery.toLowerCase().trim();
    const sidFilter = studentIdFilter.trim().toLowerCase();

    const semesters = semestersToShow.map((sem) => {
      const rawSubjects =
        sem === "1"
          ? FIRST_YEAR_COMMON
          : sem === "2"
          ? SECOND_YEAR_COMMON
          : branchSyllabus?.[sem] || [];

      const definedSubjects = q
        ? rawSubjects.filter((s) => s.toLowerCase().includes(q))
        : rawSubjects;

      const semesterPapers = allPapers.filter((p) => {
        if (String(p.semester) !== String(sem)) return false;
        if (!matchesAdminBranchFilter(p.branch, selectedBranchTags)) return false;
        if (
          examTypeFilter &&
          examTypeFilter !== "all" &&
          (p.exam_type || p.paperType) !== examTypeFilter
        ) {
          return false;
        }
        const paperVerified = normalizeVerifiedFlag(
          p.isVerified ?? p.is_verified
        );
        if (verificationFilter === "verified" && !paperVerified) return false;
        if (verificationFilter === "unverified" && paperVerified) return false;
        if (sidFilter) {
          const rowSid = String(
            p.studentId || p.student_id || p.userId || p.user_id || ""
          ).toLowerCase();
          if (!rowSid.includes(sidFilter)) return false;
        }
        return true;
      });

      const definedCleanSet = new Set(rawSubjects.map(cleanSubjectName));
      const extraPapers = semesterPapers.filter((p) => {
        const pName = p.paper || p.paperName || "";
        const isExtra = !definedCleanSet.has(cleanSubjectName(pName));
        if (!isExtra) return false;
        if (!q) return true;
        return (
          pName.toLowerCase().includes(q) ||
          String(p.id || "").toLowerCase().includes(q) ||
          String(
            p.studentId || p.student_id || p.userId || p.user_id || ""
          )
            .toLowerCase()
            .includes(q)
        );
      });

      return {
        sem,
        definedSubjects,
        semesterPapers,
        extraPapers,
      };
    });

    return {
      activeBranch,
      titleBranches,
      activeYears,
      semesters,
    };
  }, [
    allPapers,
    selectedBranchTags,
    semesterFilter,
    examTypeFilter,
    verificationFilter,
    studentIdFilter,
    searchQuery,
  ]);

  // ==========================================================================
  // RENDER: SESSION RESTORING STATE
  // ==========================================================================
  if (authLoading) {
    return (
      <div className="bg-[#FAFAFA] min-h-[75vh] font-sans text-slate-900 antialiased flex-grow flex flex-col items-center justify-center gap-3 px-4">
        <SEOHead
          title="Admin Manager · GetPYQ"
          description="GetPYQ Admin Database & Syllabus Console"
          noIndex={true}
        />
        <Loader2 className="w-8 h-8 text-[#00B074] animate-spin" />
        <p className="text-sm font-medium text-slate-500">
          Verifying administrator session...
        </p>
      </div>
    );
  }

  // ==========================================================================
  // RENDER: UNAUTHENTICATED SECURITY GATE (Exact jugaadbro.app/login UI/UX)
  // ==========================================================================
  if (!isAuthenticated) {
    return (
      <div className="relative min-h-screen bg-[#F4F7F6] font-sans text-slate-900 antialiased selection:bg-emerald-100 selection:text-emerald-900 flex-grow flex flex-col items-center justify-center p-4 sm:p-6 lg:p-8 overflow-hidden">
        <SEOHead
          title="Admin Sign In · GetPYQ"
          description="Protected GetPYQ Administrator Console"
          noIndex={true}
        />

        <div className="absolute inset-0 z-0 pointer-events-none footer-bg-grid-light opacity-65" />
        <div className="absolute left-1/2 top-1/2 h-[65vh] w-[85vw] -translate-x-1/2 -translate-y-1/2 rounded-[50%] blur-[110px] pointer-events-none z-0 footer-aurora-light" />

        <div className="relative z-10 w-full max-w-[460px] space-y-6">
          {/* Brand Heading matching jugaadbro.app Hero */}
          <div className="text-center space-y-2">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EBF7F0] text-[#00B074] text-xs font-bold w-fit mx-auto">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Administrator Access</span>
            </span>
            <h1 className="font-cabinet text-4xl sm:text-5xl font-black text-slate-900 tracking-tight leading-[1.12]">
              GetPYQ{" "}
              <span className="font-gochi text-emerald-600 font-normal text-[1.12em] inline-block">
                Admin
              </span>{" "}
              Portal.
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 font-medium leading-relaxed">
              Sign in with your administrator credentials to manage Google Sheets &amp; Drive papers.
            </p>
          </div>

          {/* Exact jugaadbro.app/login White Card */}
          <div className="w-full bg-white rounded-3xl sm:rounded-[32px] shadow-[0_20px_60px_-15px_rgba(0,0,0,0.06)] border border-slate-100 overflow-hidden p-6 sm:p-8 space-y-5">
            {loginError && (
              <div
                role="alert"
                className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200/80 text-rose-800 text-xs font-semibold flex items-start gap-2.5"
              >
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{loginError}</span>
              </div>
            )}

            <form onSubmit={handleAdminLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1.5">
                  Administrator Email or ID
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    autoComplete="username"
                    placeholder="Enter admin email or ID"
                    value={loginIdentifier}
                    onChange={(e) => setLoginIdentifier(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 sm:py-3 rounded-2xl border border-slate-200 bg-white text-slate-900 text-sm font-medium placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#00B074]/30 focus:border-[#00B074] transition-all"
                  />
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold text-slate-800">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => openAuthModal("forgot")}
                    className="text-xs font-bold text-[#00B074] hover:text-[#009A65] hover:underline transition cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    id="admin-gate-password"
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    placeholder="Enter administrator password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className="w-full pl-10 pr-12 py-2.5 sm:py-3 rounded-2xl border border-slate-200 bg-white text-slate-900 text-sm font-medium placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#00B074]/30 focus:border-[#00B074] transition-all"
                  />
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    aria-pressed={showPassword}
                    title={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-0.5">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-[#00B074] focus:ring-[#00B074]/30 accent-[#00B074] cursor-pointer"
                  />
                  <span>Remember me</span>
                </label>
                <span className="text-[11px] font-medium text-slate-400">
                  {rememberMe ? "Saved on this browser" : "This session only"}
                </span>
              </div>

              <button
                type="submit"
                disabled={loginSubmitting}
                className="w-full py-3 bg-[#00B074] hover:bg-[#009A65] text-white font-bold rounded-2xl shadow-md shadow-[#00B074]/20 transition-all text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70 mt-2 active:scale-[0.99]"
              >
                {loginSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Verifying Credentials...</span>
                  </>
                ) : (
                  <>
                    <span>Sign In to Admin Console</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 font-medium">
              <span>Role-protected console</span>
              <Link
                to="/"
                className="text-[#00B074] hover:text-[#009A65] font-bold inline-flex items-center gap-1 hover:underline"
              >
                <HomeIcon className="w-3.5 h-3.5" />
                <span>Back to Home</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ==========================================================================
  // RENDER: NON-ADMIN AUTHENTICATED USER BLOCKED (RBAC)
  // ==========================================================================
  if (!isAdmin) {
    return (
      <div className="relative min-h-screen bg-[#F4F7F6] font-sans text-slate-900 antialiased selection:bg-emerald-100 selection:text-emerald-900 flex-grow flex flex-col items-center justify-center p-4 sm:p-6 overflow-hidden">
        <SEOHead
          title="Access Restricted · GetPYQ Admin"
          description="Administrator privileges required"
          noIndex={true}
        />

        <div className="absolute inset-0 z-0 pointer-events-none footer-bg-grid-light opacity-65" />

        <div className="relative z-10 w-full max-w-[460px] space-y-6">
          <div className="text-center space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200/70 text-xs font-bold w-fit mx-auto">
              Access Restricted
            </span>
            <h1 className="font-cabinet text-4xl sm:text-5xl font-black text-slate-900 tracking-tight leading-[1.12]">
              Administrator{" "}
              <span className="font-gochi text-rose-600 font-normal text-[1.12em] inline-block">
                Only
              </span>
              .
            </h1>
          </div>

          <div className="w-full bg-white rounded-3xl sm:rounded-[32px] shadow-[0_20px_60px_-15px_rgba(0,0,0,0.06)] border border-slate-100 p-6 sm:p-8 text-center space-y-5">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-200/70 text-rose-600 flex items-center justify-center mx-auto">
              <ShieldAlert className="w-6 h-6" />
            </div>

            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-medium">
              You are currently signed in as a Student Contributor (
              <strong className="text-slate-900">{user?.name}</strong> ·{" "}
              <span className="text-slate-500">{user?.email}</span>). Only administrator accounts can manage live database records.
            </p>

            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <button
                type="button"
                onClick={logout}
                className="flex-1 py-3 px-5 rounded-2xl bg-[#00B074] hover:bg-[#009A65] text-white text-xs sm:text-sm font-bold shadow-md shadow-[#00B074]/20 transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out &amp; Switch</span>
              </button>
              <Link
                to="/"
                className="flex-1 py-3 px-5 rounded-2xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-1.5 active:scale-95"
              >
                <HomeIcon className="w-4 h-4" />
                <span>Return Home</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ==========================================================================
  // RENDER: AUTHENTICATED ADMIN CONSOLE (Strict https://jugaadbro.app/ UI/UX)
  // ==========================================================================
  return (
    <div
      className="bg-[#FAFAFA] min-h-screen font-sans text-slate-900 antialiased selection:bg-emerald-100 selection:text-emerald-900 flex-grow"
      data-testid="admin-portal"
    >
      <SEOHead
        title="GetPYQ Admin Manager · Database & Syllabus Console"
        description="GetPYQ Admin Database & Syllabus Console"
        noIndex={true}
      />

      {/* JUGAADBRO.APP HERO HEADER + TECHNICAL GRID & SOFT AURORA */}
      <section className="relative pt-10 sm:pt-12 pb-10 overflow-hidden bg-[#FAFAFA]">
        <div className="absolute inset-0 z-0 pointer-events-none footer-bg-grid-light opacity-75" />
        <div className="absolute left-1/2 top-1/2 h-[65vh] w-[90vw] -translate-x-1/2 -translate-y-1/2 rounded-[50%] blur-[110px] pointer-events-none z-0 footer-aurora-light" />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          {/* Clean Eyebrow Tracker + Live Status */}
          <div className="flex flex-wrap items-center justify-center gap-3 text-xs font-bold mb-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EBF7F0] text-[#00B074] border border-emerald-200/70">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Admin Archive Controller</span>
            </span>

            <span className="text-slate-300" aria-hidden="true">
              ·
            </span>

            <span
              className={`inline-flex items-center gap-1.5 font-mono text-xs tabular-nums ${
                connectionState.status === "connected"
                  ? "text-emerald-700"
                  : connectionState.status === "error"
                  ? "text-rose-600"
                  : "text-slate-500"
              }`}
            >
              {connectionState.status === "checking" ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : connectionState.status === "error" ? (
                <WifiOff className="w-3.5 h-3.5" />
              ) : (
                <Database className="w-3.5 h-3.5 text-[#00B074]" />
              )}
              <span>
                {connectionState.status === "connected"
                  ? `Live Sheet Connected (${allPapers.length} Papers)`
                  : connectionState.status === "error"
                  ? "Offline (Check Endpoint)"
                  : "Checking Sheet..."}
              </span>
            </span>

            <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
              ·
            </span>

            <span className="text-slate-500 font-medium hidden sm:inline">
              Signed in as <strong className="text-slate-900">{user?.name}</strong>
            </span>
          </div>

          <h1 className="font-cabinet text-4xl sm:text-5xl lg:text-[54px] font-black text-slate-900 tracking-tight leading-[1.12] [text-wrap:balance] max-w-3xl mx-auto">
            GetPYQ{" "}
            <span className="font-gochi text-emerald-600 font-normal text-[1.12em] inline-block">
              Admin
            </span>{" "}
            Manager.
          </h1>

          <p className="text-slate-500 mt-3 text-sm sm:text-base font-medium leading-relaxed max-w-2xl mx-auto">
            Google Sheets &amp; Drive Controller · Manage curriculum matrix, verify uploaded PDFs, and sync changes live to the public student archive.
          </p>

          {/* Exact jugaadbro.app Pill CTA Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 mt-7">
            <button
              type="button"
              onClick={() => openCreateModal()}
              className="cursor-pointer select-none bg-[#00B074] hover:bg-[#009A65] text-white font-bold px-6 sm:px-7 py-3 sm:py-3.5 rounded-full shadow-lg shadow-[#00B074]/25 hover:shadow-[#00B074]/35 hover:-translate-y-0.5 active:scale-95 flex items-center gap-2 transition-all text-xs sm:text-sm whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4 stroke-[2.4]" />
              <span>Add Question Paper</span>
            </button>

            <button
              type="button"
              disabled={syncing}
              onClick={() => loadPapers(true)}
              title="Fetch latest papers from Google Sheet and sync public library"
              className="cursor-pointer select-none border border-slate-200/90 bg-white/95 hover:bg-white text-slate-800 font-bold px-5 sm:px-6 py-3 sm:py-3.5 rounded-full shadow-xs hover:shadow-md hover:-translate-y-0.5 active:scale-95 flex items-center gap-2 transition-all text-xs sm:text-sm whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              <RefreshCw
                className={`w-4 h-4 text-[#00B074] ${
                  syncing ? "animate-spin" : ""
                }`}
              />
              <span>Sync Public Data</span>
            </button>

            <button
              type="button"
              onClick={() => setConfigModalOpen(true)}
              title="View or edit Google Apps Script URL"
              className="cursor-pointer select-none border border-slate-200/90 bg-white/95 hover:bg-white text-slate-800 font-bold px-5 sm:px-6 py-3 sm:py-3.5 rounded-full shadow-xs hover:shadow-md hover:-translate-y-0.5 active:scale-95 flex items-center gap-2 transition-all text-xs sm:text-sm whitespace-nowrap shrink-0"
            >
              <Settings className="w-4 h-4 text-slate-600" />
              <span>API Config</span>
            </button>

            <button
              type="button"
              onClick={logout}
              title="Lock Admin Portal and Sign Out"
              className="cursor-pointer select-none border border-rose-200/90 bg-white/95 hover:bg-rose-50 text-rose-700 font-bold px-5 sm:px-6 py-3 sm:py-3.5 rounded-full shadow-xs hover:shadow-md hover:-translate-y-0.5 active:scale-95 flex items-center gap-2 transition-all text-xs sm:text-sm whitespace-nowrap shrink-0"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>

          {/* Search Input matching jugaadbro.app rounded-2xl Focus Inputs */}
          <form
            onSubmit={(e) => e.preventDefault()}
            className="w-full max-w-xl mt-7 flex gap-2.5 items-center mx-auto"
          >
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search subject, PYQ ID, student ID, Drive ID, branch, or year..."
                className="w-full pl-11 pr-10 py-3 rounded-2xl border border-slate-200 bg-white text-slate-900 text-xs sm:text-sm font-medium placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#00B074]/30 focus:border-[#00B074] shadow-xs transition-all"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search query"
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <button
              type="submit"
              className="py-3 px-6 bg-[#00B074] hover:bg-[#009A65] text-white rounded-2xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 shadow-md shadow-[#00B074]/20 transition-all cursor-pointer active:scale-95 shrink-0"
              title="Filter Papers"
            >
              <span>Search</span>
            </button>
          </form>
        </div>
      </section>

      {/* JUGAADBRO.APP MARQUEE-STYLE BRANCH FILTER CHIP STRIP */}
      <section
        className="border-y border-slate-200/70 bg-[#FAFAFA] py-4 select-none"
        aria-label="Branch filter chips"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-center flex-wrap gap-2.5">
            {ADMIN_BRANCH_FILTERS.map((b) => {
              const isActive =
                b === "All Branches"
                  ? selectedBranchTags.includes("All Branches") ||
                    selectedBranchTags.length === 0
                  : !selectedBranchTags.includes("All Branches") &&
                    selectedBranchTags.includes(b);

              const chipMeta = BRANCH_CHIP_STYLES[b] || {
                icon: GraduationCap,
                boxClass: "bg-slate-100 text-slate-700 border-slate-200",
              };
              const ChipIcon = chipMeta.icon;

              return (
                <button
                  key={b}
                  type="button"
                  onClick={() => selectBranchTag(b)}
                  title={
                    b === "All Branches"
                      ? "Show all branches"
                      : `Toggle ${b} filter`
                  }
                  className={`flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs font-bold transition-all active:scale-95 whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? "bg-[#00B074] border-[#00B074] text-white shadow-sm shadow-[#00B074]/20"
                      : "bg-white border-slate-200/80 text-slate-800 shadow-2xs hover:shadow-xs hover:border-slate-300"
                  }`}
                >
                  <span
                    className={`w-6 h-6 rounded-md border flex items-center justify-center shrink-0 ${
                      isActive
                        ? "bg-white/20 border-white/25 text-white"
                        : chipMeta.boxClass
                    }`}
                  >
                    <ChipIcon className="w-3.5 h-3.5" />
                  </span>
                  <span>{b}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* MAIN WORKSPACE CONTENT */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        {/* KPI PROOF STRIP (Interactive verification & engagement overview) */}
        <section className="bg-white rounded-3xl sm:rounded-[32px] border border-slate-200/90 shadow-xs grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200/70 overflow-hidden">
          <button
            type="button"
            onClick={() => setVerificationFilter("all")}
            className={`p-6 sm:p-7 text-left transition-colors cursor-pointer ${
              verificationFilter === "all"
                ? "bg-[#FAFCFB]"
                : "hover:bg-slate-50/80"
            }`}
          >
            <p className="text-xs font-bold text-slate-500">
              Total Indexed Papers
            </p>
            <p className="text-3xl sm:text-4xl font-black font-cabinet text-slate-900 mt-1.5 tabular-nums">
              {kpis.total}
            </p>
            <p className="text-[11px] font-medium text-slate-400 mt-1 tabular-nums">
              {kpis.uniqueBranches} branches · {kpis.driveFiles} Drive files
            </p>
          </button>

          <button
            type="button"
            onClick={() => {
              setVerificationFilter("unverified");
              setCurrentView("table");
            }}
            className={`p-6 sm:p-7 text-left transition-colors cursor-pointer ${
              verificationFilter === "unverified"
                ? "bg-amber-50/70"
                : "hover:bg-amber-50/40"
            }`}
          >
            <p className="text-xs font-bold text-amber-700 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              <span>Needs Verification</span>
            </p>
            <p className="text-3xl sm:text-4xl font-black font-cabinet text-amber-600 mt-1.5 tabular-nums">
              {kpis.unverified}
            </p>
            <p className="text-[11px] font-semibold text-amber-700/80 mt-1">
              Click to inspect pending papers
            </p>
          </button>

          <button
            type="button"
            onClick={() => setVerificationFilter("verified")}
            className={`p-6 sm:p-7 text-left transition-colors cursor-pointer ${
              verificationFilter === "verified"
                ? "bg-[#EBF7F0]/70"
                : "hover:bg-[#EBF7F0]/40"
            }`}
          >
            <p className="text-xs font-bold text-[#009A65] flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Verified Papers</span>
            </p>
            <p className="text-3xl sm:text-4xl font-black font-cabinet text-[#00B074] mt-1.5 tabular-nums">
              {kpis.verified}
            </p>
            <p className="text-[11px] font-medium text-slate-500 mt-1">
              Confirmed matching syllabus
            </p>
          </button>

          <div className="p-6 sm:p-7">
            <p className="text-xs font-bold text-slate-500">
              Total Upvotes &amp; Downloads
            </p>
            <p className="text-3xl sm:text-4xl font-black font-cabinet text-slate-900 mt-1.5 tabular-nums">
              {kpis.engagement.toLocaleString()}
            </p>
            <p className="text-[11px] font-medium text-slate-400 mt-1">
              Across all student visits
            </p>
          </div>
        </section>

        {/* FILTERBAR & VIEW SWITCHER (jugaadbro.app clean card + rounded-2xl inputs) */}
        <section className="bg-white p-5 sm:p-7 border border-slate-200/90 rounded-3xl sm:rounded-[32px] shadow-xs space-y-5">
          {/* Header Row */}
          <div className="flex items-center justify-between gap-4 flex-wrap pb-4 border-b border-slate-100">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-[#EBF7F0] text-[#00B074] flex items-center justify-center shrink-0">
                <Filter className="w-4 h-4 stroke-[2.2]" />
              </div>
              <div>
                <h2 className="font-cabinet font-black text-base sm:text-lg text-slate-900 tracking-tight">
                  Filter &amp; Switch Workspace View
                </h2>
                <p className="text-xs font-medium text-slate-500 tabular-nums">
                  Showing {filteredPapers.length} of {allPapers.length}{" "}
                  {allPapers.length === 1 ? "paper" : "papers"} (synced live with public library)
                </p>
              </div>
            </div>

            {/* Segmented Mode Control */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 border border-slate-200/70 rounded-full overflow-x-auto max-w-full">
              <button
                type="button"
                onClick={() => setCurrentView("matrix")}
                className={`relative flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  currentView === "matrix"
                    ? "text-white"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {currentView === "matrix" && (
                  <motion.span
                    layoutId="admin-view-tab-pill"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-[#00B074] shadow-xs"
                  />
                )}
                <LayoutGrid className="w-3.5 h-3.5 relative z-10" />
                <span className="relative z-10">Syllabus Matrix</span>
              </button>
              <button
                type="button"
                onClick={() => setCurrentView("table")}
                className={`relative flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  currentView === "table"
                    ? "text-white"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {currentView === "table" && (
                  <motion.span
                    layoutId="admin-view-tab-pill"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-[#00B074] shadow-xs"
                  />
                )}
                <Table2 className="w-3.5 h-3.5 relative z-10" />
                <span className="relative z-10">Catalog Table</span>
              </button>
              <button
                type="button"
                onClick={() => setCurrentView("users")}
                className={`relative flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  currentView === "users"
                    ? "text-white"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {currentView === "users" && (
                  <motion.span
                    layoutId="admin-view-tab-pill"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-[#00B074] shadow-xs"
                  />
                )}
                <UsersIcon className="w-3.5 h-3.5 relative z-10" />
                <span className="relative z-10">Users &amp; Roles</span>
              </button>
            </div>

            {/* Export & Reset Actions */}
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={exportToJSON}
                className="h-9 px-4 rounded-full bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-bold shadow-2xs transition-all cursor-pointer inline-flex items-center gap-1.5 active:scale-95"
              >
                <Download className="w-3.5 h-3.5 text-slate-500" />
                <span>JSON</span>
              </button>
              <button
                type="button"
                onClick={exportToCSV}
                className="h-9 px-4 rounded-full bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-bold shadow-2xs transition-all cursor-pointer inline-flex items-center gap-1.5 active:scale-95"
              >
                <Download className="w-3.5 h-3.5 text-slate-500" />
                <span>CSV</span>
              </button>
              <button
                type="button"
                onClick={resetFilters}
                disabled={!hasActiveFilters}
                className={`h-9 px-4 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer select-none shrink-0 ${
                  hasActiveFilters
                    ? "bg-[#EBF7F0] text-[#009A65] hover:bg-emerald-100 border border-emerald-200 active:scale-95"
                    : "bg-slate-100 text-slate-400 border border-slate-200/60 opacity-60 cursor-not-allowed"
                }`}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          {/* Selectors Grid (jugaadbro.app rounded-2xl Form Selects) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {/* Branch Dropdown */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5 select-none">
                <GraduationCap className="w-3.5 h-3.5 text-[#00B074]" />
                <span>Branch</span>
              </label>
              <div className="relative">
                <select
                  value={branchDropdownValue}
                  onChange={(e) => handleBranchDropdownChange(e.target.value)}
                  className={`w-full h-11 pl-3.5 pr-9 rounded-2xl border text-xs sm:text-sm font-semibold outline-none cursor-pointer appearance-none transition-all focus:ring-2 focus:ring-[#00B074]/30 focus:border-[#00B074] ${
                    branchDropdownValue !== "all"
                      ? "bg-[#EBF7F0] border-[#00B074] text-emerald-950"
                      : "bg-white border-slate-200 text-slate-900 hover:border-slate-300"
                  }`}
                >
                  <option value="all">All Branches</option>
                  <option value="Common to All Branches">
                    Common to All Branches (1st Year)
                  </option>
                  <option value="CSE">CSE</option>
                  <option value="CSE (AI & ML)">CSE (AI &amp; ML)</option>
                  <option value="ECE / ETC">ECE / ETC</option>
                  <option value="EE">EE</option>
                  <option value="EEE">EEE</option>
                  <option value="ME">ME</option>
                  <option value="Civil">Civil</option>
                  <option value="Chemical">Chemical</option>
                  <option value="Automobile">Automobile</option>
                  <option value="Material & Metallurgy">
                    Material &amp; Metallurgy
                  </option>
                  <option value="Biotech">Biotech</option>
                  {branchDropdownValue === "multi" && (
                    <option value="multi">
                      Multiple ({selectedBranchTags.length}):{" "}
                      {selectedBranchTags.join(", ")}
                    </option>
                  )}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none text-slate-400" />
              </div>
            </div>

            {/* Semester Filter */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5 select-none">
                <BookOpen className="w-3.5 h-3.5 text-blue-600" />
                <span>Semester</span>
              </label>
              <div className="relative">
                <select
                  value={semesterFilter}
                  onChange={(e) => setSemesterFilter(e.target.value)}
                  className={`w-full h-11 pl-3.5 pr-9 rounded-2xl border text-xs sm:text-sm font-semibold outline-none cursor-pointer appearance-none transition-all focus:ring-2 focus:ring-[#00B074]/30 focus:border-[#00B074] ${
                    semesterFilter !== "all"
                      ? "bg-[#EBF7F0] border-[#00B074] text-emerald-950"
                      : "bg-white border-slate-200 text-slate-900 hover:border-slate-300"
                  }`}
                >
                  <option value="all">All Semesters</option>
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                    <option key={s} value={String(s)}>
                      Semester {s}
                    </option>
                  ))}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none text-slate-400" />
              </div>
            </div>

            {/* Paper Type Filter */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5 select-none">
                <Layers className="w-3.5 h-3.5 text-purple-600" />
                <span>Exam Type</span>
              </label>
              <div className="relative">
                <select
                  value={examTypeFilter}
                  onChange={(e) => setExamTypeFilter(e.target.value)}
                  className={`w-full h-11 pl-3.5 pr-9 rounded-2xl border text-xs sm:text-sm font-semibold outline-none cursor-pointer appearance-none transition-all focus:ring-2 focus:ring-[#00B074]/30 focus:border-[#00B074] ${
                    examTypeFilter !== "all"
                      ? "bg-[#EBF7F0] border-[#00B074] text-emerald-950"
                      : "bg-white border-slate-200 text-slate-900 hover:border-slate-300"
                  }`}
                >
                  <option value="all">All Paper Types</option>
                  <option value="Regular/Back">Regular/Back</option>
                  <option value="Back">Back</option>
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none text-slate-400" />
              </div>
            </div>

            {/* Verification Status Filter */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5 select-none">
                <ShieldCheck className="w-3.5 h-3.5 text-[#00B074]" />
                <span>Verification</span>
              </label>
              <div className="relative">
                <select
                  value={verificationFilter}
                  onChange={(e) =>
                    setVerificationFilter(
                      e.target.value as "all" | "unverified" | "verified"
                    )
                  }
                  className={`w-full h-11 pl-3.5 pr-9 rounded-2xl border text-xs sm:text-sm font-semibold outline-none cursor-pointer appearance-none transition-all focus:ring-2 focus:ring-[#00B074]/30 focus:border-[#00B074] ${
                    verificationFilter === "unverified"
                      ? "bg-amber-50 border-amber-400 text-amber-950"
                      : verificationFilter === "verified"
                      ? "bg-[#EBF7F0] border-[#00B074] text-emerald-950"
                      : "bg-white border-slate-200 text-slate-900 hover:border-slate-300"
                  }`}
                >
                  <option value="all">All Statuses ({kpis.total})</option>
                  <option value="unverified">
                    Unverified ({kpis.unverified})
                  </option>
                  <option value="verified">
                    Verified Only ({kpis.verified})
                  </option>
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none text-slate-400" />
              </div>
            </div>

            {/* Student ID Filter */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5 select-none">
                <UserCheck className="w-3.5 h-3.5 text-[#00B074]" />
                <span>Student ID</span>
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={studentIdFilter}
                  onChange={(e) => setStudentIdFilter(e.target.value)}
                  placeholder="e.g. STU000001"
                  className={`w-full h-11 pl-3.5 pr-9 rounded-2xl border font-mono text-xs sm:text-sm font-semibold uppercase placeholder:normal-case placeholder:font-sans placeholder:font-medium placeholder:text-slate-400 outline-none transition-all focus:ring-2 focus:ring-[#00B074]/30 focus:border-[#00B074] ${
                    studentIdFilter.trim() !== ""
                      ? "bg-[#EBF7F0] border-[#00B074] text-emerald-950"
                      : "bg-white border-slate-200 text-slate-900 hover:border-slate-300"
                  }`}
                />
                {studentIdFilter && (
                  <button
                    type="button"
                    onClick={() => setStudentIdFilter("")}
                    aria-label="Clear Student ID filter"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================== */}
        {/* VIEW 1: SEMESTER SYLLABUS & ACADEMIC YEAR MATRIX VIEW              */}
        {/* ================================================================== */}
        {currentView === "matrix" && (
          <section className="space-y-6">
            {/* Editorial Header matching jugaadbro.app Section Headlines */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <p className="font-mono text-[11px] font-bold tracking-[0.22em] text-[#00B074] uppercase mb-1.5">
                  Curriculum Coverage
                </p>
                <h2 className="font-cabinet text-2xl sm:text-3xl font-black text-slate-900 tracking-tight leading-[1.15]">
                  Syllabus{" "}
                  <span className="font-gochi text-emerald-600 font-normal text-[1.12em] inline-block">
                    Matrix
                  </span>
                  : {matrixData.titleBranches}
                </h2>
              </div>

              <div className="flex items-center gap-4 text-xs font-bold text-slate-600">
                <span className="inline-flex items-center gap-1.5 text-[#009A65]">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#00B074]" />
                  <span>Regular/Back</span>
                </span>
                <span className="inline-flex items-center gap-1.5 text-amber-700">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                  <span>Back</span>
                </span>
              </div>
            </div>

            {loadingPapers ? (
              <div className="bg-white border border-slate-200/90 rounded-3xl sm:rounded-[32px] p-14 text-center text-slate-500 shadow-xs">
                <Loader2 className="w-8 h-8 text-[#00B074] animate-spin mx-auto mb-3" />
                <p className="text-sm font-semibold">
                  Loading syllabus matrix from Google Sheets...
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                {matrixData.semesters.map(
                  ({ sem, definedSubjects, semesterPapers, extraPapers }) => (
                    <div
                      key={sem}
                      className="bg-white border border-slate-200/90 hover:border-slate-300 rounded-3xl sm:rounded-[32px] shadow-xs overflow-hidden transition-colors"
                    >
                      {/* Clean Card Header */}
                      <div className="px-6 py-5 bg-white border-b border-slate-200/70 flex items-center justify-between flex-wrap gap-3">
                        <div className="flex items-center gap-3.5">
                          <span className="w-10 h-10 rounded-2xl bg-[#EBF7F0] text-[#00B074] flex items-center justify-center font-cabinet font-black text-base tabular-nums shrink-0">
                            S{sem}
                          </span>
                          <div>
                            <h3 className="font-cabinet font-black text-lg text-slate-900 tracking-tight">
                              Semester {sem} Curriculum ·{" "}
                              <span className="tabular-nums">
                                {definedSubjects.length}
                              </span>{" "}
                              Subjects
                            </h3>
                            <p className="text-xs font-medium text-slate-500 tabular-nums">
                              {semesterPapers.length} papers live in Google Sheets &amp; public library
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            openCreateModal({
                              branch: matrixData.activeBranch,
                              semester: sem,
                              subject: "",
                            })
                          }
                          className="px-5 py-2.5 rounded-full bg-[#00B074] hover:bg-[#009A65] text-white font-bold text-xs shadow-sm shadow-[#00B074]/20 transition-all cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 active:scale-95"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add Sem {sem} Paper</span>
                        </button>
                      </div>

                      {/* Matrix Table */}
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead>
                            <tr className="bg-[#FAFCFB] border-b border-slate-200/80 text-slate-500 font-bold uppercase tracking-wider text-[11px]">
                              <th className="py-3.5 px-6 min-w-[230px]">
                                Curriculum Subject Name
                              </th>
                              {matrixData.activeYears.map((yr) => (
                                <th
                                  key={yr}
                                  className="py-3.5 px-3 text-center min-w-[134px] font-mono font-bold tabular-nums"
                                >
                                  {yr}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200/70">
                            {definedSubjects.length === 0 ? (
                              <tr>
                                <td
                                  colSpan={1 + matrixData.activeYears.length}
                                  className="py-10 text-center text-slate-400 text-xs font-medium"
                                >
                                  No curriculum subjects match your search filter for Semester {sem}.
                                </td>
                              </tr>
                            ) : (
                              definedSubjects.map((subject) => {
                                const cleanSubj = cleanSubjectName(subject);
                                return (
                                  <tr
                                    key={subject}
                                    className="hover:bg-[#FAFCFB] transition-colors"
                                  >
                                    <td className="py-3.5 px-6 font-bold text-slate-800 text-xs sm:text-[13px]">
                                      {subject}
                                    </td>

                                    {matrixData.activeYears.map((year) => {
                                      const matchingPapers =
                                        semesterPapers.filter((p) => {
                                          const pYear =
                                            p.year || p.academicYear || "";
                                          if (pYear !== year) return false;
                                          const pName =
                                            p.paper || p.paperName || "";
                                          const pClean = cleanSubjectName(pName);
                                          return (
                                            pClean.includes(cleanSubj) ||
                                            cleanSubj.includes(pClean)
                                          );
                                        });

                                      const regBackPaper = matchingPapers.find(
                                        (p) =>
                                          (p.exam_type || p.paperType) ===
                                          "Regular/Back"
                                      );
                                      const backPaper = matchingPapers.find(
                                        (p) =>
                                          (p.exam_type || p.paperType) === "Back"
                                      );
                                      const otherPapers = matchingPapers.filter(
                                        (p) => {
                                          const t = p.exam_type || p.paperType;
                                          return (
                                            t !== "Regular/Back" && t !== "Back"
                                          );
                                        }
                                      );

                                      return (
                                        <td
                                          key={year}
                                          className="py-2.5 px-2 text-center align-middle"
                                        >
                                          <div className="flex flex-col gap-1.5 items-stretch justify-center min-w-[116px] max-w-[136px] mx-auto">
                                            {regBackPaper ? (
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  openPreviewById(regBackPaper.id)
                                                }
                                                title={
                                                  normalizeVerifiedFlag(
                                                    regBackPaper.isVerified ??
                                                      regBackPaper.is_verified
                                                  )
                                                    ? "Verified · Click to preview"
                                                    : "Needs Verification · Click to inspect & verify"
                                                }
                                                className="inline-flex items-center justify-center gap-1 w-full px-2.5 py-1.5 rounded-full border border-emerald-200 bg-[#EBF7F0] hover:bg-emerald-100 text-[#009A65] text-[11px] font-bold transition-all active:scale-95 cursor-pointer truncate"
                                              >
                                                {normalizeVerifiedFlag(
                                                  regBackPaper.isVerified ??
                                                    regBackPaper.is_verified
                                                ) ? (
                                                  <CheckCircle2 className="w-3 h-3 shrink-0 text-[#00B074]" />
                                                ) : (
                                                  <Clock className="w-3 h-3 shrink-0 text-amber-600" />
                                                )}
                                                <span className="truncate">
                                                  Regular/Back
                                                </span>
                                              </button>
                                            ) : (
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  openCreateModal({
                                                    branch:
                                                      matrixData.activeBranch,
                                                    semester: sem,
                                                    subject,
                                                    year,
                                                    examType: "Regular/Back",
                                                  })
                                                }
                                                title={`Upload Regular/Back Paper for ${year}`}
                                                className="inline-flex items-center justify-center gap-1 w-full text-[11px] text-[#009A65] bg-white hover:bg-[#EBF7F0] font-semibold border border-dashed border-emerald-300 hover:border-[#00B074] rounded-full px-2.5 py-1.5 transition-colors cursor-pointer truncate"
                                              >
                                                + Regular/Back
                                              </button>
                                            )}

                                            {backPaper ? (
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  openPreviewById(backPaper.id)
                                                }
                                                title={
                                                  normalizeVerifiedFlag(
                                                    backPaper.isVerified ??
                                                      backPaper.is_verified
                                                  )
                                                    ? "Verified · Click to preview"
                                                    : "Needs Verification · Click to inspect & verify"
                                                }
                                                className="inline-flex items-center justify-center gap-1 w-full px-2.5 py-1.5 rounded-full border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 text-[11px] font-bold transition-all active:scale-95 cursor-pointer truncate"
                                              >
                                                {normalizeVerifiedFlag(
                                                  backPaper.isVerified ??
                                                    backPaper.is_verified
                                                ) ? (
                                                  <CheckCircle2 className="w-3 h-3 shrink-0 text-[#00B074]" />
                                                ) : (
                                                  <Clock className="w-3 h-3 shrink-0 text-amber-600" />
                                                )}
                                                <span className="truncate">
                                                  Back
                                                </span>
                                              </button>
                                            ) : (
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  openCreateModal({
                                                    branch:
                                                      matrixData.activeBranch,
                                                    semester: sem,
                                                    subject,
                                                    year,
                                                    examType: "Back",
                                                  })
                                                }
                                                title={`Upload Back Paper for ${year}`}
                                                className="inline-flex items-center justify-center gap-1 w-full text-[11px] text-amber-700 bg-white hover:bg-amber-50 font-semibold border border-dashed border-amber-300 hover:border-amber-500 rounded-full px-2.5 py-1.5 transition-colors cursor-pointer truncate"
                                              >
                                                + Back
                                              </button>
                                            )}

                                            {otherPapers.map((p) => {
                                              const t =
                                                p.exam_type ||
                                                p.paperType ||
                                                "Paper";
                                              const verified =
                                                normalizeVerifiedFlag(
                                                  p.isVerified ?? p.is_verified
                                                );
                                              return (
                                                <button
                                                  key={p.id}
                                                  type="button"
                                                  onClick={() =>
                                                    openPreviewById(p.id)
                                                  }
                                                  title={
                                                    verified
                                                      ? "Verified · Click to view"
                                                      : "Needs Verification · Click to inspect & verify"
                                                  }
                                                  className="inline-flex items-center justify-center gap-1 w-full px-2.5 py-1.5 rounded-full border border-slate-200 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold transition-all active:scale-95 cursor-pointer truncate"
                                                >
                                                  {verified ? (
                                                    <CheckCircle2 className="w-3 h-3 shrink-0 text-[#00B074]" />
                                                  ) : (
                                                    <Clock className="w-3 h-3 shrink-0 text-amber-600" />
                                                  )}
                                                  <span className="truncate">
                                                    {t}
                                                  </span>
                                                </button>
                                              );
                                            })}
                                          </div>
                                        </td>
                                      );
                                    })}
                                  </tr>
                                );
                              })
                            )}
                          </tbody>
                        </table>
                      </div>

                      {/* Extra / Custom Uploaded Papers */}
                      {extraPapers.length > 0 && (
                        <div className="p-5 sm:px-6 bg-[#FAFCFB] border-t border-slate-200/70">
                          <span className="text-xs font-bold text-slate-700 block mb-3">
                            Additional &amp; Elective Papers in Database for Sem{" "}
                            {sem} ({extraPapers.length})
                          </span>
                          <div className="flex flex-wrap gap-2">
                            {extraPapers.map((p) => {
                              const verified = normalizeVerifiedFlag(
                                p.isVerified ?? p.is_verified
                              );
                              return (
                                <button
                                  key={p.id}
                                  type="button"
                                  onClick={() => openPreviewById(p.id)}
                                  className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-white border border-slate-200/90 hover:border-[#00B074] hover:bg-[#EBF7F0]/60 rounded-full text-xs font-bold transition-colors cursor-pointer shadow-2xs"
                                >
                                  {verified ? (
                                    <CheckCircle2 className="w-3.5 h-3.5 text-[#00B074] shrink-0" />
                                  ) : (
                                    <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                  )}
                                  <span className="text-slate-900">
                                    {p.paper || p.paperName}
                                  </span>
                                  <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                                    · {p.year || "N/A"} ·{" "}
                                    {p.exam_type || p.paperType || "Regular"}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  )
                )}
              </div>
            )}
          </section>
        )}

        {/* ================================================================== */}
        {/* VIEW 2: GRANULAR DATA TABLE VIEW (Clean Typography + Pill Actions) */}
        {/* ================================================================== */}
        {currentView === "table" && (
          <section className="space-y-4">
            <div className="flex items-end justify-between flex-wrap gap-3">
              <div>
                <p className="font-mono text-[11px] font-bold tracking-[0.22em] text-[#00B074] uppercase mb-1.5">
                  Archive Records
                </p>
                <h2 className="font-cabinet text-2xl sm:text-3xl font-black text-slate-900 tracking-tight leading-[1.15]">
                  Question Papers{" "}
                  <span className="font-gochi text-emerald-600 font-normal text-[1.12em] inline-block">
                    Catalog
                  </span>
                </h2>
              </div>

              <div className="flex items-center gap-2.5 flex-wrap">
                {kpis.unverified > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      setVerificationFilter((prev) =>
                        prev === "unverified" ? "all" : "unverified"
                      )
                    }
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer active:scale-95 ${
                      verificationFilter === "unverified"
                        ? "bg-amber-600 border-amber-600 text-white shadow-xs"
                        : "bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100"
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5" />
                    <span>Needs Verification ({kpis.unverified})</span>
                  </button>
                )}
                <span className="text-xs text-slate-500 font-medium">
                  Inspect PDF or toggle{" "}
                  <strong className="text-[#00B074]">Verified</strong> directly
                </span>
              </div>
            </div>

            <div className="bg-white border border-slate-200/90 rounded-3xl sm:rounded-[32px] shadow-xs overflow-hidden">
              <div className="overflow-x-auto min-h-[300px]">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-[#FAFCFB] border-b border-slate-200/80 text-slate-500 font-bold uppercase tracking-wider text-[11px]">
                      <th className="py-4 px-5">PYQ ID</th>
                      <th className="py-4 px-4">Subject / Paper</th>
                      <th className="py-4 px-4">Uploader &amp; Student ID</th>
                      <th className="py-4 px-4">Branch</th>
                      <th className="py-4 px-4">Sem</th>
                      <th className="py-4 px-4">Year</th>
                      <th className="py-4 px-4">Exam Type</th>
                      <th className="py-4 px-4">Verification</th>
                      <th className="py-4 px-4 text-center">Engagement</th>
                      <th className="py-4 px-5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/70">
                    {loadingPapers ? (
                      <tr>
                        <td
                          colSpan={10}
                          className="py-16 text-center text-slate-500 font-medium"
                        >
                          <Loader2 className="w-7 h-7 text-[#00B074] animate-spin mx-auto mb-3" />
                          <div>
                            Fetching past year question papers from Google Sheets...
                          </div>
                        </td>
                      </tr>
                    ) : connectionState.status === "error" &&
                      allPapers.length === 0 ? (
                      <tr>
                        <td
                          colSpan={10}
                          className="py-12 text-center text-rose-600 font-semibold"
                        >
                          <AlertTriangle className="w-7 h-7 mx-auto mb-2 text-rose-500" />
                          <div className="text-sm font-bold text-slate-900 mb-1">
                            Connection Issue
                          </div>
                          <div className="text-xs text-slate-500 mb-4">
                            {connectionState.message}
                          </div>
                          <button
                            type="button"
                            onClick={() => setConfigModalOpen(true)}
                            className="px-5 py-2.5 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold cursor-pointer shadow-2xs"
                          >
                            Verify Google Apps Script URL
                          </button>
                        </td>
                      </tr>
                    ) : filteredPapers.length === 0 ? (
                      <tr>
                        <td
                          colSpan={10}
                          className="py-14 text-center text-slate-500 font-medium"
                        >
                          <Search className="w-7 h-7 mx-auto mb-2 text-slate-300" />
                          <div className="font-bold text-slate-700">
                            No matching question papers found
                          </div>
                          <div className="text-xs text-slate-400 mt-1">
                            Try resetting your filters or add a new paper above.
                          </div>
                        </td>
                      </tr>
                    ) : (
                      filteredPapers.map((p, idx) => {
                        const id = p.id || `pyq-${idx}`;
                        const paperName =
                          p.paper || p.paperName || "Untitled Paper";
                        const branch = p.branch || "General";
                        const semester = p.semester || "1";
                        const year = p.year || p.academicYear || "2024-25";
                        const examType =
                          p.exam_type || p.paperType || "Regular/Back";
                        const uploaderName =
                          p.uploader_name || p.uploadedBy || "Anonymous Member";
                        const uploaderStudentId = String(
                          p.studentId || p.student_id || p.userId || p.user_id || ""
                        ).trim();
                        const verified = normalizeVerifiedFlag(
                          p.isVerified ?? p.is_verified
                        );
                        const isVerifying = verifyingId === id;
                        const upvotes = p.upvotes || 0;
                        const downloads = p.downloads || 0;

                        return (
                          <tr
                            key={id}
                            className="hover:bg-[#FAFCFB] transition-colors"
                          >
                            <td className="py-3.5 px-5 whitespace-nowrap font-mono font-bold text-[#00B074] tabular-nums">
                              {id}
                            </td>

                            <td className="py-3.5 px-4 font-bold text-slate-900 min-w-[200px]">
                              <button
                                type="button"
                                onClick={() => openPreviewById(id)}
                                className="text-left hover:text-[#00B074] hover:underline font-bold cursor-pointer"
                              >
                                {paperName}
                              </button>
                            </td>

                            <td className="py-3.5 px-4 whitespace-nowrap">
                              <div className="font-semibold text-slate-800">
                                {uploaderName}
                              </div>
                              {uploaderStudentId ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setStudentIdFilter((prev) =>
                                      prev.trim().toUpperCase() ===
                                      uploaderStudentId.toUpperCase()
                                        ? ""
                                        : uploaderStudentId
                                    )
                                  }
                                  title={`Filter papers uploaded by ${uploaderStudentId}`}
                                  className={`inline-flex items-center gap-1 font-mono text-[11px] font-bold tabular-nums mt-0.5 px-2 py-0.5 rounded-full border transition-colors cursor-pointer ${
                                    studentIdFilter.trim().toUpperCase() ===
                                    uploaderStudentId.toUpperCase()
                                      ? "bg-[#00B074] text-white border-[#00B074]"
                                      : "bg-slate-100 hover:bg-[#EBF7F0] text-slate-600 hover:text-[#009A65] border-slate-200/80 hover:border-emerald-200"
                                  }`}
                                >
                                  <span>{uploaderStudentId}</span>
                                </button>
                              ) : (
                                <div className="font-mono text-[11px] font-medium text-slate-400 tabular-nums mt-0.5">
                                  Legacy (No ID)
                                </div>
                              )}
                            </td>

                            <td className="py-3.5 px-4 whitespace-nowrap text-slate-700 font-semibold">
                              {branch}
                            </td>

                            <td className="py-3.5 px-4 whitespace-nowrap text-slate-700 font-semibold tabular-nums">
                              Sem {semester}
                            </td>

                            <td className="py-3.5 px-4 whitespace-nowrap font-mono text-slate-600 font-semibold tabular-nums">
                              {year}
                            </td>

                            <td className="py-3.5 px-4 whitespace-nowrap">
                              <span
                                className={`font-bold text-xs ${
                                  examType === "Regular/Back"
                                    ? "text-[#009A65]"
                                    : examType === "Back"
                                    ? "text-amber-700"
                                    : "text-slate-600"
                                }`}
                              >
                                {examType}
                              </span>
                            </td>

                            <td className="py-3.5 px-4 whitespace-nowrap">
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={isVerifying}
                                  onClick={() =>
                                    handleToggleVerify(p, !verified)
                                  }
                                  title={
                                    verified
                                      ? "Verified · Click to mark as Unverified"
                                      : "Unverified · Click to verify paper"
                                  }
                                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full border font-bold text-xs transition-all cursor-pointer active:scale-95 disabled:opacity-60 ${
                                    verified
                                      ? "border-emerald-200/80 bg-[#EBF7F0] hover:bg-emerald-100 text-[#009A65]"
                                      : "border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-800"
                                  }`}
                                >
                                  {isVerifying ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  ) : verified ? (
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                  ) : (
                                    <Clock className="w-3.5 h-3.5" />
                                  )}
                                  <span>
                                    {verified ? "Verified" : "Unverified"}
                                  </span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openPreviewById(id)}
                                  title="Open PDF in verification dialog"
                                  className="inline-flex items-center justify-center w-8 h-8 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 transition-all cursor-pointer active:scale-95"
                                >
                                  <Eye className="w-3.5 h-3.5 text-[#00B074]" />
                                </button>
                              </div>
                            </td>

                            <td className="py-3.5 px-4 text-center whitespace-nowrap font-mono text-[11px] font-semibold text-slate-500 tabular-nums">
                              <span>{upvotes} up</span>
                              <span className="mx-1.5 text-slate-300">·</span>
                              <span>{downloads} dl</span>
                            </td>

                            <td className="py-3.5 px-5 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1.5">
                                <Link
                                  to={`/pyq?pyqId=${encodeURIComponent(id)}`}
                                  title="Open live public student page for this paper"
                                  className="px-3 py-1.5 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs transition-all inline-flex items-center gap-1 active:scale-95"
                                >
                                  <Globe className="w-3 h-3 text-[#00B074]" />
                                  <span>Public</span>
                                </Link>
                                <button
                                  type="button"
                                  onClick={() => setReplacePaper(p)}
                                  title="Replace faulty or problematic PDF with a new file"
                                  className="px-3 py-1.5 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs transition-all cursor-pointer inline-flex items-center gap-1 active:scale-95"
                                >
                                  <RefreshCw className="w-3 h-3 text-slate-500" />
                                  <span>Replace</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditPaper(p)}
                                  title="Modify branch, year, exam type, subject"
                                  className="px-3 py-1.5 rounded-full border border-emerald-200/80 bg-[#EBF7F0] hover:bg-emerald-100 text-[#009A65] font-bold text-xs transition-all cursor-pointer inline-flex items-center gap-1 active:scale-95"
                                >
                                  <Pencil className="w-3 h-3" />
                                  <span>Edit</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeletePaper(p)}
                                  title="Delete row from Sheet and file from Drive"
                                  className="px-3 py-1.5 rounded-full border border-rose-200/80 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs transition-all cursor-pointer inline-flex items-center gap-1 active:scale-95"
                                >
                                  <Trash2 className="w-3 h-3" />
                                  <span>Delete</span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {/* ================================================================== */}
        {/* VIEW 3: USERS DIRECTORY & ROLE MANAGEMENT (contributor | admin)    */}
        {/* ================================================================== */}
        {currentView === "users" && (
          <section className="space-y-4">
            <div className="flex items-end justify-between flex-wrap gap-3">
              <div>
                <p className="font-mono text-[11px] font-bold tracking-[0.22em] text-[#00B074] uppercase mb-1.5">
                  Users Sheet Schema · Role Column
                </p>
                <h2 className="font-cabinet text-2xl sm:text-3xl font-black text-slate-900 tracking-tight leading-[1.15]">
                  Registered{" "}
                  <span className="font-gochi text-emerald-600 font-normal text-[1.12em] inline-block">
                    Users
                  </span>{" "}
                  &amp; Roles
                </h2>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-800 text-xs font-bold">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>
                    admin ({usersList.filter((u) => u.role === "admin").length})
                  </span>
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold">
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>
                    contributor ({usersList.filter((u) => u.role !== "admin").length})
                  </span>
                </span>
                <button
                  type="button"
                  onClick={loadUsers}
                  disabled={loadingUsers}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer transition-all disabled:opacity-60"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingUsers ? "animate-spin" : ""}`} />
                  <span>Refresh Users</span>
                </button>
              </div>
            </div>

            <div className="bg-white border border-slate-200/90 rounded-3xl sm:rounded-[32px] shadow-xs overflow-hidden">
              <div className="overflow-x-auto min-h-[240px]">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-[#FAFCFB] border-b border-slate-200/80 text-slate-500 font-bold uppercase tracking-wider text-[11px]">
                      <th className="py-4 px-5">User ID</th>
                      <th className="py-4 px-4">Full Name</th>
                      <th className="py-4 px-4">Branch</th>
                      <th className="py-4 px-4">Regd. No.</th>
                      <th className="py-4 px-4">Email</th>
                      <th className="py-4 px-4">Role</th>
                      <th className="py-4 px-5 text-right">Assign Role</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/70">
                    {loadingUsers ? (
                      <tr>
                        <td colSpan={7} className="py-14 text-center text-slate-500 font-medium">
                          <Loader2 className="w-7 h-7 text-[#00B074] animate-spin mx-auto mb-3" />
                          <div>Loading accounts from Users Google Sheet...</div>
                        </td>
                      </tr>
                    ) : usersList.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-14 text-center text-slate-500 font-medium">
                          <UsersIcon className="w-7 h-7 mx-auto mb-2 text-slate-300" />
                          <div className="font-bold text-slate-700">No user records returned yet</div>
                          <div className="text-xs text-slate-400 mt-1">
                            Deploy the updated Apps Script to manage contributor and admin roles live.
                          </div>
                        </td>
                      </tr>
                    ) : (
                      usersList.map((u) => {
                        const isSelf = user?.serialId === u.serialId;
                        const roleIsAdmin = u.role === "admin";
                        return (
                          <tr key={u.serialId || u.email} className="hover:bg-[#FAFCFB] transition-colors">
                            <td className="py-3.5 px-5 whitespace-nowrap font-mono font-bold text-[#00B074]">
                              <button
                                type="button"
                                onClick={() => {
                                  setStudentIdFilter(u.serialId);
                                  setCurrentView("table");
                                }}
                                title={`Filter Catalog Table by ${u.serialId}`}
                                className="hover:underline cursor-pointer"
                              >
                                {u.serialId}
                              </button>
                            </td>
                            <td className="py-3.5 px-4 font-bold text-slate-900 whitespace-nowrap">
                              {u.name}
                              {isSelf && (
                                <span className="ml-2 text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                                  You
                                </span>
                              )}
                            </td>
                            <td className="py-3.5 px-4 whitespace-nowrap text-slate-700 font-semibold">
                              {u.branch || "—"}
                            </td>
                            <td className="py-3.5 px-4 whitespace-nowrap font-mono text-slate-600 font-semibold">
                              {u.regdNo || "—"}
                            </td>
                            <td className="py-3.5 px-4 text-slate-600 font-medium">
                              {u.email}
                            </td>
                            <td className="py-3.5 px-4 whitespace-nowrap">
                              <span
                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                                  roleIsAdmin
                                    ? "bg-[#EBF7F0] text-[#009A65] border-emerald-200"
                                    : "bg-slate-100 text-slate-700 border-slate-200"
                                }`}
                              >
                                {roleIsAdmin ? (
                                  <ShieldCheck className="w-3 h-3" />
                                ) : (
                                  <UserCheck className="w-3 h-3" />
                                )}
                                <span>{roleIsAdmin ? "admin" : "contributor"}</span>
                              </span>
                            </td>
                            <td className="py-3.5 px-5 text-right whitespace-nowrap">
                              <select
                                aria-label={`Role for ${u.name}`}
                                value={u.role}
                                disabled={isSelf || updatingRoleId === u.serialId}
                                onChange={(e) =>
                                  handleToggleUserRole(u, e.target.value as UserRole)
                                }
                                className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800 outline-none focus:border-[#00B074] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                              >
                                <option value="contributor">contributor</option>
                                <option value="admin">admin</option>
                              </select>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {/* JUGAADBRO.APP LIGHT EDITORIAL CTA BANNER (Synced Public Frontend Link) */}
        <section className="pt-2">
          <div className="relative bg-white border border-slate-200/90 rounded-3xl sm:rounded-[36px] p-6 sm:p-10 shadow-xs overflow-hidden flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="space-y-1.5 text-center sm:text-left relative z-10">
              <p className="font-mono text-[11px] font-bold tracking-[0.22em] text-[#00B074] uppercase">
                Public Repository Sync
              </p>
              <h3 className="font-cabinet text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                Verify live student updates on{" "}
                <span className="font-gochi text-emerald-600 font-normal text-[1.12em] inline-block">
                  GetPYQ
                </span>
                .
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 font-medium">
                Every edit, PDF replacement, addition, or deletion syncs directly with the student library cache and Google Sheet.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0 relative z-10">
              <Link
                to="/browse"
                className="inline-flex items-center gap-2 bg-[#00B074] hover:bg-[#009A65] text-white rounded-full px-6 py-3 text-xs sm:text-sm font-bold shadow-lg shadow-[#00B074]/25 transition-all active:scale-95"
              >
                <span>Open Public Library</span>
                <ExternalLink className="w-4 h-4" />
              </Link>
              <Link
                to="/"
                className="inline-flex items-center gap-2 bg-white hover:bg-slate-50 text-slate-800 border border-slate-200/90 rounded-full px-6 py-3 text-xs sm:text-sm font-bold shadow-xs transition-all active:scale-95"
              >
                <HomeIcon className="w-4 h-4" />
                <span>Home Page</span>
              </Link>
            </div>
          </div>
        </section>
      </div>

      {/* ALL 6 ADMIN DIALOGS */}
      <PreviewDialogModal
        paper={previewPaper}
        verifyingId={verifyingId}
        onClose={() => setPreviewPaper(null)}
        onToggleVerify={handleToggleVerify}
        onTriggerReplace={(p) => setReplacePaper(p)}
        onTriggerEdit={(p) => setEditPaper(p)}
        onTriggerDelete={(p) => setDeletePaper(p)}
      />

      <EditPaperModal
        paper={editPaper}
        onClose={() => setEditPaper(null)}
        onUpdated={(updated) => {
          setAllPapers((prev) => {
            const next = prev.map((item) =>
              item.id === updated.id ? updated : item
            );
            syncPublicPYQCache(next);
            return next;
          });
          if (previewPaper && previewPaper.id === updated.id) {
            setPreviewPaper(updated);
          }
        }}
      />

      <DeletePaperModal
        paper={deletePaper}
        onClose={() => setDeletePaper(null)}
        onDeleted={(deletedId) => {
          setAllPapers((prev) => {
            const next = prev.filter((item) => item.id !== deletedId);
            syncPublicPYQCache(next);
            return next;
          });
        }}
      />

      <CreatePaperModal
        isOpen={createModalOpen}
        initialData={createInitialData}
        onClose={() => setCreateModalOpen(false)}
        onCreated={() => loadPapers(false)}
      />

      <ReplacePdfModal
        paper={replacePaper}
        onClose={() => setReplacePaper(null)}
        onReplaced={(pyqId, newFileId, fileName) => {
          const updatedFields = {
            fileID: newFileId,
            fileId: newFileId,
            fileName,
            file_name: fileName,
            file_url: newFileId
              ? `https://drive.google.com/file/d/${newFileId}/view?usp=drive_link`
              : "",
          };
          setAllPapers((prev) => {
            const next = prev.map((item) =>
              item.id === pyqId ? { ...item, ...updatedFields } : item
            );
            syncPublicPYQCache(next);
            return next;
          });
          setPreviewPaper((prev) =>
            prev && prev.id === pyqId ? { ...prev, ...updatedFields } : prev
          );
        }}
      />

      <ApiConfigModal
        isOpen={configModalOpen}
        onClose={() => setConfigModalOpen(false)}
        onSaved={() => loadPapers(true)}
      />
    </div>
  );
}
