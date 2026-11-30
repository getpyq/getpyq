import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { motion, AnimatePresence } from "motion/react";
import {
  FileText,
  Download,
  ThumbsUp,
  ExternalLink,
  Upload,
  RefreshCw,
  Search,
  Filter,
  LayoutGrid,
  Table2,
  Pencil,
  Trash2,
  Eye,
  Copy,
  CheckCircle2,
  Clock,
  Sparkles,
  BookOpen,
  GraduationCap,
  Layers,
  ArrowUpDown,
  RotateCcw,
  X,
  Loader2,
  AlertTriangle,
  ShieldCheck,
  LogIn,
  UserPlus,
  ChevronDown,
  FolderClock,
  FileUp,
  ArrowRight,
  Calendar,
} from "lucide-react";
import SEOHead from "../components/SEOHead";
import { useAuth } from "../context/AuthContext";
import {
  buildStructuredFileName,
  deletePYQ,
  downloadUrl,
  getUserUploadedPYQs,
  replacePYQFile,
  updatePYQ,
} from "../lib/api";
import { BRANCHES, EXAM_TYPES, SEMESTERS, YEARS } from "../lib/constants";
import { PYQ } from "../types";

function isPaperVerified(p: PYQ): boolean {
  return (
    p.isVerified === true ||
    p.is_verified === true ||
    String(p.isVerified ?? p.is_verified ?? "")
      .trim()
      .toLowerCase() === "true"
  );
}

function formatUploadDate(raw?: string): string {
  if (!raw) return "Recently";
  const d = new Date(raw);
  if (isNaN(d.getTime())) return "Recently";
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getDriveIdFromPaper(p: PYQ): string {
  if (p.file_id || p.fileId) return String(p.file_id || p.fileId);
  if (p.file_url) {
    const m = p.file_url.match(/\/d\/([a-zA-Z0-9_-]+)/);
    if (m && m[1]) return m[1];
  }
  return "";
}

const INPUT_CLASS =
  "w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 bg-white text-slate-900 text-xs sm:text-sm font-medium placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#00B074]/30 focus:border-[#00B074] transition-all";

const SELECT_CLASS =
  "w-full h-11 pl-3.5 pr-9 rounded-2xl border border-slate-200 bg-white text-slate-900 text-xs sm:text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[#00B074]/30 focus:border-[#00B074] cursor-pointer appearance-none transition-all";

export default function MyUploads() {
  const {
    user,
    isAuthenticated,
    isLoading: authLoading,
    openAuthModal,
  } = useAuth();

  const [uploads, setUploads] = useState<PYQ[]>([]);
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);

  // Filters & View Controls
  const [searchQuery, setSearchQuery] = useState("");
  const [branchFilter, setBranchFilter] = useState("all");
  const [semesterFilter, setSemesterFilter] = useState("all");
  const [examTypeFilter, setExamTypeFilter] = useState("all");
  const [verificationFilter, setVerificationFilter] = useState<
    "all" | "verified" | "unverified"
  >("all");
  const [sortBy, setSortBy] = useState<
    "recent" | "downloads" | "upvotes" | "name"
  >("recent");
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");

  // Action Modals
  const [previewPaper, setPreviewPaper] = useState<PYQ | null>(null);
  const [previewLoading, setPreviewLoading] = useState(true);
  const [previewNonce, setPreviewNonce] = useState(0);

  const [editPaper, setEditPaper] = useState<PYQ | null>(null);
  const [editForm, setEditForm] = useState({
    paper: "",
    branch: "CSE",
    semester: "1",
    year: "2024-25",
    exam_type: "Regular/Back",
  });
  const [savingEdit, setSavingEdit] = useState(false);

  const [replacePaper, setReplacePaper] = useState<PYQ | null>(null);
  const [replaceFile, setReplaceFile] = useState<File | null>(null);
  const [replacing, setReplacing] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<PYQ | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchUploads = useCallback(
    async (showFeedback = false) => {
      if (!user) return;
      if (showFeedback) setSyncing(true);
      else setLoading(true);

      try {
        const data = await getUserUploadedPYQs(user);
        setUploads(data);
        if (showFeedback) {
          toast.success(
            `Synced ${data.length} uploaded paper${data.length === 1 ? "" : "s"}!`
          );
        }
      } catch (err: any) {
        toast.error(err?.message || "Could not load your uploaded papers.");
      } finally {
        setLoading(false);
        setSyncing(false);
      }
    },
    [user]
  );

  useEffect(() => {
    if (isAuthenticated && user) {
      fetchUploads(false);
    } else {
      setUploads([]);
    }
  }, [isAuthenticated, user, fetchUploads]);

  // Escape closes active dialog
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (deleteTarget && !deleting) setDeleteTarget(null);
      else if (replacePaper && !replacing) setReplacePaper(null);
      else if (editPaper && !savingEdit) setEditPaper(null);
      else if (previewPaper) setPreviewPaper(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    deleteTarget,
    deleting,
    replacePaper,
    replacing,
    editPaper,
    savingEdit,
    previewPaper,
  ]);

  // Sync edit form when opening Edit modal
  useEffect(() => {
    if (editPaper) {
      setEditForm({
        paper: editPaper.paper || "",
        branch: editPaper.branch || "CSE",
        semester: String(editPaper.semester || "1"),
        year: editPaper.year || "2024-25",
        exam_type: editPaper.exam_type || "Regular/Back",
      });
    }
  }, [editPaper]);

  useEffect(() => {
    if (previewPaper) {
      setPreviewLoading(true);
      setPreviewNonce(0);
    }
  }, [previewPaper?.id]);

  // Stats
  const stats = useMemo(() => {
    const total = uploads.length;
    const verified = uploads.filter(isPaperVerified).length;
    const unverified = Math.max(0, total - verified);
    const totalDownloads = uploads.reduce(
      (sum, p) => sum + (Number(p.downloads) || 0),
      0
    );
    const totalUpvotes = uploads.reduce(
      (sum, p) => sum + (Number(p.upvotes) || 0),
      0
    );
    const contributedBranches = Array.from(
      new Set(uploads.map((p) => p.branch).filter(Boolean))
    ).sort();
    return {
      total,
      verified,
      unverified,
      totalDownloads,
      totalUpvotes,
      contributedBranches,
    };
  }, [uploads]);

  // Filtered & Sorted Uploads
  const filteredUploads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = uploads.filter((p) => {
      if (branchFilter !== "all" && p.branch !== branchFilter) return false;
      if (
        semesterFilter !== "all" &&
        String(p.semester) !== String(semesterFilter)
      ) {
        return false;
      }
      if (
        examTypeFilter !== "all" &&
        (p.exam_type || "Regular/Back") !== examTypeFilter
      ) {
        return false;
      }
      const verified = isPaperVerified(p);
      if (verificationFilter === "verified" && !verified) return false;
      if (verificationFilter === "unverified" && verified) return false;

      if (q) {
        const hay = [
          p.id,
          p.paper,
          p.branch,
          p.semester,
          p.year,
          p.exam_type,
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "downloads") {
        return (Number(b.downloads) || 0) - (Number(a.downloads) || 0);
      }
      if (sortBy === "upvotes") {
        return (Number(b.upvotes) || 0) - (Number(a.upvotes) || 0);
      }
      if (sortBy === "name") {
        return (a.paper || "").localeCompare(b.paper || "");
      }
      const tb = b.created_at ? new Date(b.created_at).getTime() : 0;
      const ta = a.created_at ? new Date(a.created_at).getTime() : 0;
      return tb - ta;
    });
  }, [
    uploads,
    branchFilter,
    semesterFilter,
    examTypeFilter,
    verificationFilter,
    searchQuery,
    sortBy,
  ]);

  const hasActiveFilters = Boolean(
    searchQuery.trim() !== "" ||
      branchFilter !== "all" ||
      semesterFilter !== "all" ||
      examTypeFilter !== "all" ||
      verificationFilter !== "all"
  );

  const resetFilters = () => {
    setSearchQuery("");
    setBranchFilter("all");
    setSemesterFilter("all");
    setExamTypeFilter("all");
    setVerificationFilter("all");
  };

  // Actions
  const handleCopyShareLink = (paper: PYQ) => {
    const shareUrl = `${window.location.origin}/pyq?pyqId=${encodeURIComponent(
      paper.id
    )}`;
    navigator.clipboard
      .writeText(shareUrl)
      .then(() => toast.success("Paper link copied to clipboard!"))
      .catch(() => toast.error("Could not copy link."));
  };

  const handleExportCSV = () => {
    if (!uploads.length) {
      toast.info("No uploaded papers to export yet.");
      return;
    }
    const headers = [
      "pyqId",
      "paperName",
      "branch",
      "semester",
      "academicYear",
      "paperType",
      "status",
      "downloads",
      "upvotes",
      "createdAt",
    ];
    const rows = uploads.map((p) => [
      p.id || "",
      `"${String(p.paper || "").replace(/"/g, '""')}"`,
      `"${String(p.branch || "").replace(/"/g, '""')}"`,
      p.semester || "",
      p.year || "",
      p.exam_type || "",
      isPaperVerified(p) ? "Verified" : "Pending Verification",
      p.downloads || 0,
      p.upvotes || 0,
      p.created_at || "",
    ]);
    const csv =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const a = document.createElement("a");
    a.href = encodeURI(csv);
    a.download = `my_getpyq_uploads_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast.success("Exported your uploads as CSV!");
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editPaper) return;
    if (!editForm.paper.trim()) {
      toast.error("Subject / Paper name is required.");
      return;
    }
    setSavingEdit(true);
    try {
      const updates = {
        paper: editForm.paper.trim(),
        branch: editForm.branch.trim(),
        semester: editForm.semester,
        year: editForm.year.trim(),
        exam_type: editForm.exam_type,
      };
      const res = await updatePYQ(editPaper.id, updates);
      if (res.success) {
        setUploads((prev) =>
          prev.map((item) =>
            item.id === editPaper.id ? { ...item, ...updates } : item
          )
        );
        setPreviewPaper((prev) =>
          prev && prev.id === editPaper.id ? { ...prev, ...updates } : prev
        );
        toast.success("Paper details updated!");
        setEditPaper(null);
      } else {
        throw new Error(res.message || "Update failed");
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to update paper details.");
    } finally {
      setSavingEdit(false);
    }
  };

  const handleExecuteReplace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replacePaper) return;
    if (!replaceFile) {
      toast.error("Please select a replacement PDF file.");
      return;
    }
    setReplacing(true);
    try {
      const oldFileId = getDriveIdFromPaper(replacePaper);
      const customFileName = buildStructuredFileName(
        replacePaper.branch,
        replacePaper.semester,
        replacePaper.paper,
        replacePaper.year,
        replacePaper.exam_type,
        replaceFile.name
      );
      const res = await replacePYQFile(
        replacePaper.id,
        oldFileId,
        replaceFile,
        customFileName
      );
      if (res.success) {
        const newFileId = res.fileId || oldFileId;
        const patch = {
          file_id: newFileId,
          fileId: newFileId,
          file_name: res.fileName || customFileName,
          fileName: res.fileName || customFileName,
          file_url: newFileId
            ? `https://drive.google.com/file/d/${newFileId}/view?usp=drive_link`
            : replacePaper.file_url,
        };
        setUploads((prev) =>
          prev.map((item) =>
            item.id === replacePaper.id ? { ...item, ...patch } : item
          )
        );
        setPreviewPaper((prev) =>
          prev && prev.id === replacePaper.id ? { ...prev, ...patch } : prev
        );
        toast.success("PDF file replaced successfully!");
        setReplacePaper(null);
        setReplaceFile(null);
      } else {
        throw new Error(res.message || "Could not replace PDF.");
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to replace PDF file.");
    } finally {
      setReplacing(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const fid = getDriveIdFromPaper(deleteTarget);
      const res = await deletePYQ(deleteTarget.id, fid);
      if (res.success) {
        setUploads((prev) => prev.filter((item) => item.id !== deleteTarget.id));
        if (previewPaper?.id === deleteTarget.id) setPreviewPaper(null);
        toast.success(`Deleted "${deleteTarget.paper}" from archive.`);
        setDeleteTarget(null);
      } else {
        throw new Error(res.message || "Delete failed.");
      }
    } catch (err: any) {
      toast.error(err?.message || "Could not delete paper.");
    } finally {
      setDeleting(false);
    }
  };

  // Loading auth session
  if (authLoading) {
    return (
      <div className="bg-[#FAFAFA] min-h-[75vh] font-sans text-slate-900 flex-grow flex flex-col items-center justify-center gap-3 px-4">
        <SEOHead
          title="My Uploaded PYQs · GetPYQ"
          description="Manage and track your contributed BPUT previous year question papers."
          noIndex={true}
        />
        <Loader2 className="w-8 h-8 text-[#00B074] animate-spin" />
        <p className="text-sm font-medium text-slate-500">
          Loading your contributor dashboard...
        </p>
      </div>
    );
  }

  // Unauthenticated state
  if (!isAuthenticated || !user) {
    return (
      <div className="relative min-h-[80vh] bg-[#F4F7F6] font-sans text-slate-900 antialiased flex-grow flex flex-col items-center justify-center p-4 sm:p-6 overflow-hidden">
        <SEOHead
          title="My Uploaded PYQs · GetPYQ"
          description="Sign in to view, manage, and track your contributed BPUT question papers."
          noIndex={true}
        />
        <div className="absolute inset-0 z-0 pointer-events-none footer-bg-grid-light opacity-65" />
        <div className="absolute left-1/2 top-1/2 h-[65vh] w-[85vw] -translate-x-1/2 -translate-y-1/2 rounded-[50%] blur-[110px] pointer-events-none z-0 footer-aurora-light" />

        <div className="relative z-10 w-full max-w-md space-y-6 text-center">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EBF7F0] text-[#00B074] text-xs font-bold">
              <FolderClock className="w-3.5 h-3.5" />
              <span>Contributor Workspace</span>
            </span>
            <h1 className="font-cabinet text-4xl sm:text-5xl font-black text-slate-900 tracking-tight leading-[1.12]">
              My Uploaded{" "}
              <span className="font-gochi text-emerald-600 font-normal text-[1.12em] inline-block">
                PYQs
              </span>
              .
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 font-medium leading-relaxed">
              Sign in with your contributor account to view upload stats, verify status, edit metadata, or replace PDFs.
            </p>
          </div>

          <div className="bg-white rounded-3xl sm:rounded-[32px] shadow-[0_20px_60px_-15px_rgba(0,0,0,0.06)] border border-slate-100 p-6 sm:p-8 space-y-4">
            <button
              type="button"
              onClick={() => openAuthModal("login")}
              className="w-full py-3 bg-[#00B074] hover:bg-[#009A65] text-white font-bold rounded-2xl shadow-md shadow-[#00B074]/20 transition-all text-sm flex items-center justify-center gap-2 cursor-pointer active:scale-[0.99]"
            >
              <LogIn className="w-4 h-4" />
              <span>Sign In to My Uploads</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => openAuthModal("signup")}
              className="w-full py-3 bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 font-bold rounded-2xl transition-all text-sm flex items-center justify-center gap-2 cursor-pointer active:scale-[0.99]"
            >
              <UserPlus className="w-4 h-4 text-[#00B074]" />
              <span>Create Contributor Account</span>
            </button>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span>Want to explore papers first?</span>
              <Link
                to="/browse"
                className="text-[#00B074] hover:text-[#009A65] font-bold hover:underline"
              >
                Browse Library
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="bg-[#FAFAFA] min-h-screen font-sans text-slate-900 antialiased selection:bg-emerald-100 selection:text-emerald-900 flex-grow"
      data-testid="my-uploads-page"
    >
      <SEOHead
        title="My Uploaded PYQs · GetPYQ"
        description="View and manage all BPUT question papers you have contributed to GetPYQ."
        noIndex={true}
      />

      {/* Hero Header */}
      <section className="relative pt-10 sm:pt-12 pb-10 overflow-hidden bg-[#FAFAFA] border-b border-slate-200/70">
        <div className="absolute inset-0 z-0 pointer-events-none footer-bg-grid-light opacity-75" />
        <div className="absolute left-1/2 top-1/2 h-[65vh] w-[90vw] -translate-x-1/2 -translate-y-1/2 rounded-[50%] blur-[110px] pointer-events-none z-0 footer-aurora-light" />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            {/* Contributor Identity */}
            <div className="flex items-start sm:items-center gap-4">
              <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-3xl bg-[#00B074] text-white flex items-center justify-center font-cabinet font-black text-2xl shadow-lg shadow-[#00B074]/25 shrink-0">
                {user.name.charAt(0).toUpperCase()}
              </div>
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#EBF7F0] text-[#009A65] border border-emerald-200/70 text-[11px] font-bold uppercase tracking-wider">
                    <ShieldCheck className="w-3 h-3" />
                    <span>{user.role === "admin" ? "Administrator" : "Contributor"}</span>
                  </span>
                  <span className="text-xs font-semibold text-slate-500">
                    {user.branch} · Regd:{" "}
                    <strong className="font-mono text-slate-800">
                      {user.regdNo}
                    </strong>
                  </span>
                </div>

                <h1 className="font-cabinet text-3xl sm:text-4xl lg:text-[44px] font-black text-slate-900 tracking-tight leading-[1.12]">
                  {user.name}&apos;s{" "}
                  <span className="font-gochi text-emerald-600 font-normal text-[1.1em] inline-block">
                    Uploads
                  </span>
                </h1>

                <p className="text-xs sm:text-sm text-slate-500 font-medium">
                  Track verification progress, inspect live PDFs, edit paper details, or replace faulty files in one workspace.
                </p>
              </div>
            </div>

            {/* Hero Actions */}
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <Link
                to="/upload"
                className="cursor-pointer select-none bg-[#00B074] hover:bg-[#009A65] text-white font-bold px-5 sm:px-6 py-3 rounded-full shadow-lg shadow-[#00B074]/25 hover:shadow-[#00B074]/35 hover:-translate-y-0.5 active:scale-95 flex items-center gap-2 transition-all text-xs sm:text-sm whitespace-nowrap"
              >
                <Upload className="w-4 h-4 stroke-[2.3]" />
                <span>Upload New Paper</span>
              </Link>

              <button
                type="button"
                disabled={syncing || loading}
                onClick={() => fetchUploads(true)}
                className="cursor-pointer select-none border border-slate-200/90 bg-white hover:bg-slate-50 text-slate-800 font-bold px-4 sm:px-5 py-3 rounded-full shadow-xs hover:shadow-md active:scale-95 flex items-center gap-2 transition-all text-xs sm:text-sm whitespace-nowrap disabled:opacity-60"
              >
                <RefreshCw
                  className={`w-4 h-4 text-[#00B074] ${
                    syncing || loading ? "animate-spin" : ""
                  }`}
                />
                <span>Refresh</span>
              </button>

              <button
                type="button"
                onClick={handleExportCSV}
                disabled={uploads.length === 0}
                className="cursor-pointer select-none border border-slate-200/90 bg-white hover:bg-slate-50 text-slate-800 font-bold px-4 sm:px-5 py-3 rounded-full shadow-xs hover:shadow-md active:scale-95 flex items-center gap-2 transition-all text-xs sm:text-sm whitespace-nowrap disabled:opacity-50"
              >
                <Download className="w-4 h-4 text-slate-500" />
                <span>Export CSV</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Main Workspace */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
        {/* Interactive KPI Strip */}
        <section className="bg-white rounded-3xl sm:rounded-[32px] border border-slate-200/90 shadow-xs grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200/70 overflow-hidden">
          <button
            type="button"
            onClick={() => setVerificationFilter("all")}
            className={`p-5 sm:p-6 text-left transition-colors cursor-pointer ${
              verificationFilter === "all"
                ? "bg-[#FAFCFB]"
                : "hover:bg-slate-50/80"
            }`}
          >
            <p className="text-xs font-bold text-slate-500">Total Uploaded</p>
            <p className="text-3xl sm:text-4xl font-black font-cabinet text-slate-900 mt-1 tabular-nums">
              {stats.total}
            </p>
            <p className="text-[11px] font-medium text-slate-400 mt-1">
              {stats.contributedBranches.length}{" "}
              {stats.contributedBranches.length === 1 ? "branch" : "branches"} covered
            </p>
          </button>

          <button
            type="button"
            onClick={() => setVerificationFilter("verified")}
            className={`p-5 sm:p-6 text-left transition-colors cursor-pointer ${
              verificationFilter === "verified"
                ? "bg-[#EBF7F0]/70"
                : "hover:bg-[#EBF7F0]/40"
            }`}
          >
            <p className="text-xs font-bold text-[#009A65] flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Verified</span>
            </p>
            <p className="text-3xl sm:text-4xl font-black font-cabinet text-[#00B074] mt-1 tabular-nums">
              {stats.verified}
            </p>
            <p className="text-[11px] font-medium text-slate-500 mt-1">
              Approved by moderators
            </p>
          </button>

          <button
            type="button"
            onClick={() => setVerificationFilter("unverified")}
            className={`p-5 sm:p-6 text-left transition-colors cursor-pointer ${
              verificationFilter === "unverified"
                ? "bg-amber-50/70"
                : "hover:bg-amber-50/40"
            }`}
          >
            <p className="text-xs font-bold text-amber-700 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              <span>Pending Review</span>
            </p>
            <p className="text-3xl sm:text-4xl font-black font-cabinet text-amber-600 mt-1 tabular-nums">
              {stats.unverified}
            </p>
            <p className="text-[11px] font-medium text-amber-700/80 mt-1">
              Live &amp; awaiting verification
            </p>
          </button>

          <div className="p-5 sm:p-6">
            <p className="text-xs font-bold text-slate-500">Community Reach</p>
            <p className="text-3xl sm:text-4xl font-black font-cabinet text-slate-900 mt-1 tabular-nums">
              {(stats.totalDownloads + stats.totalUpvotes).toLocaleString()}
            </p>
            <p className="text-[11px] font-medium text-slate-400 mt-1 tabular-nums">
              {stats.totalDownloads} downloads · {stats.totalUpvotes} upvotes
            </p>
          </div>
        </section>

        {/* Quick Branch Chips (when contributed across branches) */}
        {stats.contributedBranches.length > 1 && (
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-bold text-slate-500 mr-1">
              Your Branches:
            </span>
            <button
              type="button"
              onClick={() => setBranchFilter("all")}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                branchFilter === "all"
                  ? "bg-[#00B074] border-[#00B074] text-white"
                  : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
              }`}
            >
              All ({uploads.length})
            </button>
            {stats.contributedBranches.map((b) => {
              const count = uploads.filter((u) => u.branch === b).length;
              const active = branchFilter === b;
              return (
                <button
                  key={b}
                  type="button"
                  onClick={() => setBranchFilter(active ? "all" : b)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                    active
                      ? "bg-[#00B074] border-[#00B074] text-white"
                      : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {b} ({count})
                </button>
              );
            })}
          </div>
        )}

        {/* Filter, Search, Sort & View Controls */}
        <section className="bg-white p-5 sm:p-6 border border-slate-200/90 rounded-3xl sm:rounded-[32px] shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-4 flex-wrap pb-4 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-[#EBF7F0] text-[#00B074] flex items-center justify-center shrink-0">
                <Filter className="w-4 h-4 stroke-[2.2]" />
              </div>
              <div>
                <h2 className="font-cabinet font-black text-base sm:text-lg text-slate-900 tracking-tight">
                  Search &amp; Filter Your Contributions
                </h2>
                <p className="text-xs font-medium text-slate-500 tabular-nums">
                  Showing {filteredUploads.length} of {uploads.length}{" "}
                  {uploads.length === 1 ? "paper" : "papers"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 flex-wrap">
              {/* View Mode Switcher */}
              <div className="flex items-center gap-1 p-1 bg-slate-100 border border-slate-200/70 rounded-full">
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  className={`relative flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                    viewMode === "grid"
                      ? "text-white"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {viewMode === "grid" && (
                    <motion.span
                      layoutId="my-uploads-view-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-[#00B074] shadow-xs"
                    />
                  )}
                  <LayoutGrid className="w-3.5 h-3.5 relative z-10" />
                  <span className="relative z-10">Cards</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("table")}
                  className={`relative flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                    viewMode === "table"
                      ? "text-white"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {viewMode === "table" && (
                    <motion.span
                      layoutId="my-uploads-view-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-[#00B074] shadow-xs"
                    />
                  )}
                  <Table2 className="w-3.5 h-3.5 relative z-10" />
                  <span className="relative z-10">Table</span>
                </button>
              </div>

              <button
                type="button"
                onClick={resetFilters}
                disabled={!hasActiveFilters}
                className={`h-9 px-4 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shrink-0 ${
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

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3.5">
            {/* Search Input */}
            <div className="sm:col-span-2 flex flex-col gap-1.5">
              <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Search className="w-3.5 h-3.5 text-[#00B074]" />
                <span>Search</span>
              </label>
              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Subject, PYQ ID, branch, or year..."
                  className="w-full h-11 pl-10 pr-9 rounded-2xl border border-slate-200 bg-white text-slate-900 text-xs sm:text-sm font-medium placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#00B074]/30 focus:border-[#00B074] transition-all"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Branch Filter */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <GraduationCap className="w-3.5 h-3.5 text-[#00B074]" />
                <span>Branch</span>
              </label>
              <div className="relative">
                <select
                  value={branchFilter}
                  onChange={(e) => setBranchFilter(e.target.value)}
                  className={SELECT_CLASS}
                >
                  <option value="all">All Branches</option>
                  {Array.from(
                    new Set([...BRANCHES, ...stats.contributedBranches])
                  ).map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* Semester Filter */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-blue-600" />
                <span>Semester</span>
              </label>
              <div className="relative">
                <select
                  value={semesterFilter}
                  onChange={(e) => setSemesterFilter(e.target.value)}
                  className={SELECT_CLASS}
                >
                  <option value="all">All Semesters</option>
                  {SEMESTERS.map((s) => (
                    <option key={s} value={s}>
                      Semester {s}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* Exam Type Filter */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-purple-600" />
                <span>Exam Type</span>
              </label>
              <div className="relative">
                <select
                  value={examTypeFilter}
                  onChange={(e) => setExamTypeFilter(e.target.value)}
                  className={SELECT_CLASS}
                >
                  <option value="all">All Exam Types</option>
                  {EXAM_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* Sort By */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <ArrowUpDown className="w-3.5 h-3.5 text-slate-600" />
                <span>Sort By</span>
              </label>
              <div className="relative">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className={SELECT_CLASS}
                >
                  <option value="recent">Newest First</option>
                  <option value="downloads">Most Downloaded</option>
                  <option value="upvotes">Most Upvoted</option>
                  <option value="name">Subject A–Z</option>
                </select>
                <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>
          </div>

          {/* Verification Status Quick Switcher */}
          <div className="flex items-center gap-2 flex-wrap pt-1">
            <span className="text-xs font-bold text-slate-500 mr-1">
              Review Status:
            </span>
            {(
              [
                { id: "all", label: `All (${stats.total})` },
                { id: "verified", label: `Verified (${stats.verified})` },
                { id: "unverified", label: `Pending Review (${stats.unverified})` },
              ] as const
            ).map((opt) => {
              const active = verificationFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setVerificationFilter(opt.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                    active
                      ? opt.id === "unverified"
                        ? "bg-amber-600 border-amber-600 text-white"
                        : "bg-[#00B074] border-[#00B074] text-white"
                      : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </section>

        {/* Main Content Area */}
        {loading ? (
          <div className="bg-white border border-slate-200/90 rounded-3xl sm:rounded-[32px] p-16 text-center shadow-xs">
            <Loader2 className="w-8 h-8 text-[#00B074] animate-spin mx-auto mb-3" />
            <p className="text-sm font-semibold text-slate-600">
              Fetching your uploaded question papers...
            </p>
          </div>
        ) : uploads.length === 0 ? (
          <div className="bg-white border border-slate-200/90 rounded-3xl sm:rounded-[32px] p-10 sm:p-16 text-center shadow-xs space-y-4">
            <div className="w-16 h-16 rounded-3xl bg-[#EBF7F0] text-[#00B074] flex items-center justify-center mx-auto">
              <Sparkles className="w-8 h-8" />
            </div>
            <div className="space-y-1.5 max-w-md mx-auto">
              <h2 className="font-cabinet text-2xl font-black text-slate-900">
                No Uploaded Papers Yet
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
                Every previous year question paper you upload is automatically linked to your account so you can track downloads, upvotes, and verification status here.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                to="/upload"
                className="inline-flex items-center gap-2 px-6 py-3 bg-[#00B074] hover:bg-[#009A65] text-white text-xs sm:text-sm font-bold rounded-full shadow-md shadow-[#00B074]/20 transition-all active:scale-95"
              >
                <Upload className="w-4 h-4" />
                <span>Upload Your First PYQ</span>
              </Link>
              <Link
                to="/requests"
                className="inline-flex items-center gap-2 px-6 py-3 bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 text-xs sm:text-sm font-bold rounded-full transition-all active:scale-95"
              >
                <span>View Requested Papers</span>
              </Link>
            </div>
          </div>
        ) : filteredUploads.length === 0 ? (
          <div className="bg-white border border-slate-200/90 rounded-3xl sm:rounded-[32px] p-12 text-center shadow-xs space-y-3">
            <Search className="w-8 h-8 text-slate-300 mx-auto" />
            <h3 className="font-cabinet text-xl font-black text-slate-900">
              No matching uploads found
            </h3>
            <p className="text-xs sm:text-sm text-slate-500">
              Adjust your search keyword or reset active filters to view all {uploads.length} uploaded papers.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#EBF7F0] hover:bg-emerald-100 text-[#009A65] border border-emerald-200 text-xs font-bold cursor-pointer transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset All Filters</span>
            </button>
          </div>
        ) : viewMode === "grid" ? (
          /* CARD GRID VIEW */
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {filteredUploads.map((paper) => {
              const verified = isPaperVerified(paper);
              const fileId = getDriveIdFromPaper(paper);
              const dlUrl = downloadUrl(paper.id, paper.file_url, fileId, true);

              return (
                <div
                  key={paper.id}
                  className="bg-white border border-slate-200/90 hover:border-emerald-300 rounded-3xl p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    {/* Top Row: PYQ ID + Verification Badge */}
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-[#00B074] bg-[#EBF7F0] px-2.5 py-1 rounded-full tabular-nums">
                        #{paper.id}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                          verified
                            ? "bg-[#EBF7F0] text-[#009A65] border-emerald-200"
                            : "bg-amber-50 text-amber-800 border-amber-200"
                        }`}
                      >
                        {verified ? (
                          <CheckCircle2 className="w-3 h-3" />
                        ) : (
                          <Clock className="w-3 h-3" />
                        )}
                        <span>{verified ? "Verified" : "Pending Review"}</span>
                      </span>
                    </div>

                    {/* Subject Title */}
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-2xl bg-[#EBF7F0] border border-emerald-200/70 text-[#00B074] flex items-center justify-center shrink-0 mt-0.5">
                        <FileText className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <Link
                          to={`/pyq?pyqId=${encodeURIComponent(paper.id)}`}
                          className="font-cabinet font-black text-base sm:text-lg text-slate-900 hover:text-[#00B074] transition-colors line-clamp-2 leading-snug"
                        >
                          {paper.paper}
                        </Link>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 font-medium mt-1">
                          <span className="font-bold text-slate-700">
                            {paper.branch}
                          </span>
                          <span>·</span>
                          <span>Sem {paper.semester}</span>
                          <span>·</span>
                          <span className="font-mono">{paper.year}</span>
                          <span>·</span>
                          <span
                            className={
                              paper.exam_type === "Back"
                                ? "text-amber-700 font-semibold"
                                : "text-[#009A65] font-semibold"
                            }
                          >
                            {paper.exam_type}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Stats & Actions */}
                  <div className="space-y-3 pt-3 border-t border-slate-100">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <div className="flex items-center gap-3 font-mono font-semibold tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <Download className="w-3.5 h-3.5 text-[#00B074]" />
                          <span>{paper.downloads || 0}</span>
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <ThumbsUp className="w-3.5 h-3.5 text-amber-500" />
                          <span>{paper.upvotes || 0}</span>
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400">
                        <Calendar className="w-3 h-3" />
                        <span>{formatUploadDate(paper.created_at)}</span>
                      </span>
                    </div>

                    {/* Primary Buttons */}
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setPreviewPaper(paper)}
                        className="h-9 px-3 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5 text-[#00B074]" />
                        <span>Preview PDF</span>
                      </button>
                      <a
                        href={dlUrl}
                        download
                        target="_blank"
                        rel="noopener noreferrer"
                        className="h-9 px-3 rounded-full bg-[#00B074] hover:bg-[#009A65] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors shadow-xs"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download</span>
                      </a>
                    </div>

                    {/* Management Row */}
                    <div className="flex items-center justify-between gap-1.5 pt-1">
                      <Link
                        to={`/pyq?pyqId=${encodeURIComponent(paper.id)}`}
                        className="flex-1 h-8 px-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 text-[11px] font-bold flex items-center justify-center gap-1 transition-colors"
                        title="Open public paper page"
                      >
                        <ExternalLink className="w-3 h-3" />
                        <span>Open</span>
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleCopyShareLink(paper)}
                        className="flex-1 h-8 px-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer transition-colors"
                        title="Copy shareable link"
                      >
                        <Copy className="w-3 h-3" />
                        <span>Share</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditPaper(paper)}
                        className="flex-1 h-8 px-2.5 rounded-xl bg-[#EBF7F0] hover:bg-emerald-100 text-[#009A65] text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer transition-colors"
                        title="Edit paper metadata"
                      >
                        <Pencil className="w-3 h-3" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setReplaceFile(null);
                          setReplacePaper(paper);
                        }}
                        className="flex-1 h-8 px-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer transition-colors"
                        title="Replace PDF file"
                      >
                        <FileUp className="w-3 h-3" />
                        <span>PDF</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(paper)}
                        className="h-8 px-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-bold flex items-center justify-center cursor-pointer transition-colors"
                        title="Delete uploaded paper"
                        aria-label={`Delete ${paper.paper}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* COMPACT TABLE VIEW */
          <div className="bg-white border border-slate-200/90 rounded-3xl sm:rounded-[32px] shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-[#FAFCFB] border-b border-slate-200/80 text-slate-500 font-bold uppercase tracking-wider text-[11px]">
                    <th className="py-4 px-5">PYQ ID</th>
                    <th className="py-4 px-4">Subject / Paper</th>
                    <th className="py-4 px-4">Branch</th>
                    <th className="py-4 px-4">Sem</th>
                    <th className="py-4 px-4">Year</th>
                    <th className="py-4 px-4">Type</th>
                    <th className="py-4 px-4">Status</th>
                    <th className="py-4 px-4 text-center">Stats</th>
                    <th className="py-4 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70">
                  {filteredUploads.map((paper) => {
                    const verified = isPaperVerified(paper);
                    const fileId = getDriveIdFromPaper(paper);
                    const dlUrl = downloadUrl(paper.id, paper.file_url, fileId, true);

                    return (
                      <tr
                        key={paper.id}
                        className="hover:bg-[#FAFCFB] transition-colors"
                      >
                        <td className="py-3.5 px-5 whitespace-nowrap font-mono font-bold text-[#00B074] tabular-nums">
                          {paper.id}
                        </td>
                        <td className="py-3.5 px-4 font-bold text-slate-900 min-w-[200px]">
                          <button
                            type="button"
                            onClick={() => setPreviewPaper(paper)}
                            className="text-left hover:text-[#00B074] hover:underline font-bold cursor-pointer"
                          >
                            {paper.paper}
                          </button>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap font-semibold text-slate-700">
                          {paper.branch}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap font-semibold text-slate-700 tabular-nums">
                          Sem {paper.semester}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap font-mono font-semibold text-slate-600 tabular-nums">
                          {paper.year}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap font-bold">
                          <span
                            className={
                              paper.exam_type === "Back"
                                ? "text-amber-700"
                                : "text-[#009A65]"
                            }
                          >
                            {paper.exam_type}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[11px] font-bold ${
                              verified
                                ? "bg-[#EBF7F0] border-emerald-200 text-[#009A65]"
                                : "bg-amber-50 border-amber-200 text-amber-800"
                            }`}
                          >
                            {verified ? (
                              <CheckCircle2 className="w-3 h-3" />
                            ) : (
                              <Clock className="w-3 h-3" />
                            )}
                            <span>{verified ? "Verified" : "Pending"}</span>
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-center whitespace-nowrap font-mono text-[11px] font-semibold text-slate-500 tabular-nums">
                          <span>{paper.downloads || 0} dl</span>
                          <span className="mx-1.5 text-slate-300">·</span>
                          <span>{paper.upvotes || 0} up</span>
                        </td>
                        <td className="py-3.5 px-5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setPreviewPaper(paper)}
                              className="px-2.5 py-1.5 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs cursor-pointer inline-flex items-center gap-1"
                            >
                              <Eye className="w-3 h-3 text-[#00B074]" />
                              <span>Preview</span>
                            </button>
                            <a
                              href={dlUrl}
                              download
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-2.5 py-1.5 rounded-full bg-[#00B074] hover:bg-[#009A65] text-white font-bold text-xs inline-flex items-center gap-1"
                            >
                              <Download className="w-3 h-3" />
                              <span>PDF</span>
                            </a>
                            <button
                              type="button"
                              onClick={() => setEditPaper(paper)}
                              className="px-2.5 py-1.5 rounded-full border border-emerald-200 bg-[#EBF7F0] hover:bg-emerald-100 text-[#009A65] font-bold text-xs cursor-pointer inline-flex items-center gap-1"
                            >
                              <Pencil className="w-3 h-3" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setReplaceFile(null);
                                setReplacePaper(paper);
                              }}
                              className="px-2.5 py-1.5 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs cursor-pointer inline-flex items-center gap-1"
                            >
                              <FileUp className="w-3 h-3" />
                              <span>Replace</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(paper)}
                              className="px-2.5 py-1.5 rounded-full border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs cursor-pointer inline-flex items-center gap-1"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Delete</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* 1. IN-PAGE PDF PREVIEW MODAL */}
      <AnimatePresence>
        {previewPaper && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={(e) => {
              if (e.target === e.currentTarget) setPreviewPaper(null);
            }}
            className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 6 }}
              className="bg-white border border-slate-100 rounded-3xl sm:rounded-[32px] w-full max-w-5xl h-[90vh] max-h-[860px] shadow-2xl overflow-hidden flex flex-col"
            >
              <div className="px-5 sm:px-6 py-4 bg-[#FAFCFB] border-b border-slate-200/80 flex items-center justify-between gap-3 shrink-0">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-cabinet font-black text-base sm:text-lg text-slate-900 truncate">
                      {previewPaper.paper}
                    </h3>
                    <span className="font-mono text-xs font-bold text-[#00B074]">
                      #{previewPaper.id}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 font-medium">
                    {previewPaper.branch} · Sem {previewPaper.semester} ·{" "}
                    {previewPaper.year} · {previewPaper.exam_type}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Link
                    to={`/pyq?pyqId=${encodeURIComponent(previewPaper.id)}`}
                    onClick={() => setPreviewPaper(null)}
                    className="hidden sm:inline-flex items-center gap-1.5 px-4 h-9 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-[#00B074]" />
                    <span>Public Page</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewLoading(true);
                      setPreviewNonce(Date.now());
                    }}
                    title="Reload PDF"
                    className="w-9 h-9 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 flex items-center justify-center cursor-pointer"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewPaper(null)}
                    aria-label="Close preview"
                    className="w-9 h-9 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex-1 relative bg-slate-900 min-h-0">
                {(() => {
                  const fid = getDriveIdFromPaper(previewPaper);
                  const src = fid
                    ? `https://drive.google.com/file/d/${fid}/preview${
                        previewNonce ? `?_t=${previewNonce}` : ""
                      }`
                    : previewPaper.file_url || "";
                  return (
                    <>
                      {src ? (
                        <iframe
                          src={src}
                          title={`Preview - ${previewPaper.paper}`}
                          onLoad={() => setPreviewLoading(false)}
                          className="w-full h-full border-0 bg-slate-900"
                          allow="autoplay"
                        />
                      ) : null}
                      {(!src || previewLoading) && (
                        <div className="absolute inset-0 bg-slate-900 flex flex-col items-center justify-center text-slate-300 text-xs gap-2 pointer-events-none">
                          {src ? (
                            <>
                              <Loader2 className="w-7 h-7 text-[#00B074] animate-spin" />
                              <span>Loading PDF preview...</span>
                            </>
                          ) : (
                            <>
                              <AlertTriangle className="w-7 h-7 text-amber-400" />
                              <span>Preview unavailable for this file.</span>
                            </>
                          )}
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 2. EDIT PAPER METADATA MODAL */}
      <AnimatePresence>
        {editPaper && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={(e) => {
              if (e.target === e.currentTarget && !savingEdit) setEditPaper(null);
            }}
            className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 6 }}
              className="bg-white border border-slate-100 rounded-3xl sm:rounded-[32px] w-full max-w-lg shadow-2xl overflow-hidden"
            >
              <div className="px-6 py-4 bg-[#FAFCFB] border-b border-slate-200/70 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-2xl bg-[#EBF7F0] text-[#00B074] flex items-center justify-center">
                    <Pencil className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-cabinet font-black text-base sm:text-lg text-slate-900">
                      Edit Paper Details
                    </h3>
                    <p className="text-xs text-slate-500 font-mono">
                      PYQ #{editPaper.id}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setEditPaper(null)}
                  disabled={savingEdit}
                  className="w-9 h-9 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-500 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSaveEdit} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1.5">
                    Subject / Paper Name
                  </label>
                  <input
                    type="text"
                    required
                    value={editForm.paper}
                    onChange={(e) =>
                      setEditForm((f) => ({ ...f, paper: e.target.value }))
                    }
                    className={INPUT_CLASS}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1.5">
                      Branch
                    </label>
                    <input
                      type="text"
                      required
                      value={editForm.branch}
                      onChange={(e) =>
                        setEditForm((f) => ({ ...f, branch: e.target.value }))
                      }
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1.5">
                      Semester
                    </label>
                    <div className="relative">
                      <select
                        value={editForm.semester}
                        onChange={(e) =>
                          setEditForm((f) => ({ ...f, semester: e.target.value }))
                        }
                        className={SELECT_CLASS}
                      >
                        {SEMESTERS.map((s) => (
                          <option key={s} value={s}>
                            Semester {s}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1.5">
                      Academic Year
                    </label>
                    <div className="relative">
                      <select
                        value={editForm.year}
                        onChange={(e) =>
                          setEditForm((f) => ({ ...f, year: e.target.value }))
                        }
                        className={SELECT_CLASS}
                      >
                        {Array.from(new Set([...YEARS, editForm.year]))
                          .filter(Boolean)
                          .map((y) => (
                            <option key={y} value={y}>
                              {y}
                            </option>
                          ))}
                      </select>
                      <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1.5">
                      Exam Type
                    </label>
                    <div className="relative">
                      <select
                        value={editForm.exam_type}
                        onChange={(e) =>
                          setEditForm((f) => ({
                            ...f,
                            exam_type: e.target.value,
                          }))
                        }
                        className={SELECT_CLASS}
                      >
                        {EXAM_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setEditPaper(null)}
                    disabled={savingEdit}
                    className="px-4 h-10 rounded-full text-xs font-bold bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingEdit}
                    className="px-5 h-10 rounded-full text-xs sm:text-sm font-bold bg-[#00B074] hover:bg-[#009A65] text-white shadow-md shadow-[#00B074]/20 cursor-pointer flex items-center gap-1.5 disabled:opacity-60"
                  >
                    {savingEdit ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Saving...</span>
                      </>
                    ) : (
                      <span>Save Changes</span>
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 3. REPLACE PDF FILE MODAL */}
      <AnimatePresence>
        {replacePaper && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={(e) => {
              if (e.target === e.currentTarget && !replacing)
                setReplacePaper(null);
            }}
            className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 6 }}
              className="bg-white border border-slate-100 rounded-3xl sm:rounded-[32px] w-full max-w-md shadow-2xl overflow-hidden"
            >
              <div className="px-6 py-4 bg-[#FAFCFB] border-b border-slate-200/70 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-2xl bg-[#EBF7F0] text-[#00B074] flex items-center justify-center">
                    <FileUp className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-cabinet font-black text-base sm:text-lg text-slate-900">
                      Replace PDF File
                    </h3>
                    <p className="text-xs text-slate-500 font-mono">
                      PYQ #{replacePaper.id}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setReplacePaper(null)}
                  disabled={replacing}
                  className="w-9 h-9 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-500 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleExecuteReplace} className="p-6 space-y-4">
                <div className="p-3.5 rounded-2xl bg-[#FAFCFB] border border-slate-200/80 text-xs space-y-1">
                  <div className="font-bold text-slate-900">
                    {replacePaper.paper}
                  </div>
                  <div className="text-slate-500">
                    {replacePaper.branch} · Sem {replacePaper.semester} ·{" "}
                    {replacePaper.year}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1.5">
                    Select Corrected PDF
                  </label>
                  <input
                    type="file"
                    required
                    accept="application/pdf"
                    onChange={(e) =>
                      setReplaceFile(e.target.files?.[0] || null)
                    }
                    className="w-full text-xs text-slate-500 file:mr-3 file:py-2 file:px-4 file:rounded-full file:border file:border-emerald-200 file:text-xs file:font-bold file:bg-[#EBF7F0] file:text-[#009A65] hover:file:bg-emerald-100 file:cursor-pointer"
                  />
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setReplacePaper(null)}
                    disabled={replacing}
                    className="px-4 h-10 rounded-full text-xs font-bold bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={replacing}
                    className="px-5 h-10 rounded-full text-xs sm:text-sm font-bold bg-[#00B074] hover:bg-[#009A65] text-white shadow-md shadow-[#00B074]/20 cursor-pointer flex items-center gap-1.5 disabled:opacity-60"
                  >
                    {replacing ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Uploading Replacement...</span>
                      </>
                    ) : (
                      <span>Replace PDF</span>
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 4. DELETE CONFIRMATION MODAL */}
      <AnimatePresence>
        {deleteTarget && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={(e) => {
              if (e.target === e.currentTarget && !deleting)
                setDeleteTarget(null);
            }}
            className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 6 }}
              className="bg-white border border-slate-100 rounded-3xl sm:rounded-[32px] w-full max-w-md shadow-2xl overflow-hidden"
            >
              <div className="px-6 py-4 bg-rose-50/60 border-b border-rose-200/70 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center">
                    <AlertTriangle className="w-4 h-4" />
                  </div>
                  <h3 className="font-cabinet font-black text-base sm:text-lg text-rose-950">
                    Remove Uploaded Paper?
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(null)}
                  disabled={deleting}
                  className="w-9 h-9 rounded-full border border-rose-200 bg-white hover:bg-rose-50 text-rose-600 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-6 space-y-4">
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Are you sure you want to delete{" "}
                  <strong className="text-slate-900">
                    {deleteTarget.paper}
                  </strong>{" "}
                  (#{deleteTarget.id})? This will permanently remove the paper from the archive.
                </p>

                <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(null)}
                    disabled={deleting}
                    className="px-4 h-10 rounded-full text-xs font-bold bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={handleConfirmDelete}
                    className="px-5 h-10 rounded-full text-xs sm:text-sm font-bold bg-rose-600 hover:bg-rose-700 text-white shadow-md shadow-rose-600/20 cursor-pointer flex items-center gap-1.5 disabled:opacity-60"
                  >
                    {deleting ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Deleting...</span>
                      </>
                    ) : (
                      <span>Delete Paper</span>
                    )}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
