import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { motion, AnimatePresence } from "motion/react";
import {
  X,
  Eye,
  RefreshCw,
  ExternalLink,
  Copy,
  CheckCircle2,
  Pencil,
  Trash2,
  AlertTriangle,
  FileUp,
  Settings,
  FlaskConical,
  RotateCcw,
  Loader2,
  FileText,
  Sparkles,
  ChevronDown,
  Globe,
  ShieldCheck,
  Clock,
} from "lucide-react";
import {
  ACTIVE_BRANCHES,
  AdminPaper,
  EMBEDDED_DEFAULT_ADMIN_URL,
  adminApiRequest,
  buildStandardAdminFilename,
  getAdminScriptUrl,
  getSyllabusSubjectsForModal,
  isCommonToAllBranchesAdmin,
  normalizeAdminBranch,
  normalizeVerifiedFlag,
  parseAdminBranches,
  setAdminScriptUrl,
} from "../../data/adminCurriculum";
import { useAuth } from "../../context/AuthContext";

const INPUT_CLASS =
  "w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 bg-white text-slate-900 text-xs sm:text-sm font-medium placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#00B074]/30 focus:border-[#00B074] transition-all";

const SELECT_CLASS =
  "w-full h-11 pl-3.5 pr-9 rounded-2xl border border-slate-200 bg-white text-slate-900 text-xs sm:text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[#00B074]/30 focus:border-[#00B074] cursor-pointer appearance-none transition-all";

const LABEL_CLASS = "block text-xs font-bold text-slate-800 mb-1.5";

// ============================================================================
// SHARED BRANCH & SUBJECT PICKER BLOCK (Used in Edit & Create Modals)
// ============================================================================
interface BranchPickerBlockProps {
  branchValue: string;
  onChangeBranch: (val: string) => void;
}

function BranchPickerBlock({ branchValue, onChangeBranch }: BranchPickerBlockProps) {
  const isCommon = isCommonToAllBranchesAdmin(branchValue);
  const parsedNorms = useMemo(
    () =>
      isCommon
        ? []
        : parseAdminBranches(branchValue).map(normalizeAdminBranch),
    [branchValue, isCommon]
  );

  const toggleBranch = (b: string) => {
    const base = isCommon ? "" : branchValue.trim();
    let list = parseAdminBranches(base).map(normalizeAdminBranch);
    const target = normalizeAdminBranch(b);
    if (list.includes(target)) {
      list = list.filter((item) => item !== target);
    } else {
      list.push(target);
    }
    onChangeBranch(list.join(", "));
  };

  return (
    <div className="bg-[#FAFCFB] border border-slate-200/80 rounded-2xl p-4 space-y-3">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <label className="block text-xs font-bold text-slate-800">
            Target Branch(es) <span className="text-rose-500">*</span>
          </label>
          <span className="text-[11px] font-medium text-slate-500">
            Select single, multiple (comma-separated), or common
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onChangeBranch("Common to All Branches")}
            className="px-3 py-1 rounded-full text-[11px] font-bold border border-amber-200/90 bg-amber-50 hover:bg-amber-100 text-amber-800 cursor-pointer active:scale-95 transition-all whitespace-nowrap shrink-0"
            title="Mark paper as Common to All Branches"
          >
            Common to All
          </button>
          <button
            type="button"
            onClick={() => onChangeBranch(ACTIVE_BRANCHES.join(", "))}
            className="px-3 py-1 rounded-full text-[11px] font-bold border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer active:scale-95 transition-all whitespace-nowrap shrink-0"
            title="Select all 11 active engineering branches"
          >
            Select All
          </button>
          <button
            type="button"
            onClick={() => onChangeBranch("")}
            className="px-3 py-1 rounded-full text-[11px] font-bold border border-rose-200 bg-white hover:bg-rose-50 text-rose-600 cursor-pointer active:scale-95 transition-all whitespace-nowrap shrink-0"
            title="Clear selected branches"
          >
            Clear
          </button>
        </div>
      </div>

      <input
        type="text"
        required
        value={branchValue}
        onChange={(e) => onChangeBranch(e.target.value)}
        placeholder="e.g. CSE, ECE / ETC or Common to All Branches"
        className={INPUT_CLASS}
      />

      <div className="text-[11px] font-medium text-slate-500 flex items-center justify-between">
        <span>Quick toggle branches:</span>
        <span className="font-mono text-[#00B074] font-bold tabular-nums">
          {isCommon
            ? "Common to All (11 Branches)"
            : `${parsedNorms.length} selected`}
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5 select-none max-h-28 overflow-y-auto p-2.5 bg-white border border-slate-200/80 rounded-2xl">
        {ACTIVE_BRANCHES.map((b) => {
          const norm = normalizeAdminBranch(b);
          const isSelected = !isCommon && parsedNorms.includes(norm);
          return (
            <button
              key={b}
              type="button"
              onClick={() => toggleBranch(b)}
              className={`px-3 py-1 rounded-full border text-xs font-bold transition-all cursor-pointer active:scale-95 whitespace-nowrap shrink-0 ${
                isCommon
                  ? "bg-amber-50 border-amber-200 text-amber-900"
                  : isSelected
                  ? "bg-[#00B074] border-[#00B074] text-white shadow-xs"
                  : "bg-slate-50 border-slate-200/80 text-slate-700 hover:bg-slate-100"
              }`}
            >
              {b}
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface SubjectPickerBlockProps {
  branch: string;
  semester: string;
  paperName: string;
  onChangePaperName: (val: string) => void;
  datalistId: string;
  placeholder: string;
}

function SubjectPickerBlock({
  branch,
  semester,
  paperName,
  onChangePaperName,
  datalistId,
  placeholder,
}: SubjectPickerBlockProps) {
  const subjects = useMemo(
    () => getSyllabusSubjectsForModal(branch, semester),
    [branch, semester]
  );
  const currentNorm = paperName.trim().toLowerCase();

  return (
    <div className="space-y-2">
      <div>
        <label className={LABEL_CLASS}>
          Subject / Paper Name <span className="text-rose-500">*</span>
        </label>
        <input
          type="text"
          list={datalistId}
          required
          value={paperName}
          onChange={(e) => onChangePaperName(e.target.value)}
          placeholder={placeholder}
          className={INPUT_CLASS}
        />
        <datalist id={datalistId}>
          {subjects.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[11px] font-medium text-slate-600">
          <span>
            Syllabus Subjects (
            <span className="font-mono text-[#00B074] font-bold tabular-nums">
              {subjects.length}
            </span>
            )
          </span>
          <span className="text-slate-400">Click to auto-fill</span>
        </div>
        <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto p-2.5 bg-[#FAFCFB] border border-slate-200/80 rounded-2xl select-none">
          {subjects.length === 0 ? (
            <span className="text-xs text-slate-400 italic py-0.5">
              No predefined syllabus subjects found for Sem {semester}. Type custom subject name above.
            </span>
          ) : (
            subjects.map((s) => {
              const isSelected = currentNorm === s.toLowerCase();
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => onChangePaperName(s)}
                  className={`px-3 py-1 rounded-full border text-xs font-semibold transition-all cursor-pointer active:scale-95 ${
                    isSelected
                      ? "bg-[#00B074] text-white border-[#00B074] shadow-xs"
                      : "bg-white text-slate-700 border-slate-200/80 hover:bg-[#EBF7F0] hover:border-[#00B074]/40 hover:text-[#009A65]"
                  }`}
                >
                  {s}
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 1. IN-PAGE PREVIEW & VERIFICATION DIALOG
// ============================================================================
interface PreviewDialogModalProps {
  paper: AdminPaper | null;
  verifyingId?: string | null;
  onClose: () => void;
  onToggleVerify?: (paper: AdminPaper, nextVerified: boolean) => Promise<void> | void;
  onTriggerReplace: (paper: AdminPaper) => void;
  onTriggerEdit: (paper: AdminPaper) => void;
  onTriggerDelete: (paper: AdminPaper) => void;
}

export function PreviewDialogModal({
  paper,
  verifyingId,
  onClose,
  onToggleVerify,
  onTriggerReplace,
  onTriggerEdit,
  onTriggerDelete,
}: PreviewDialogModalProps) {
  const [frameLoading, setFrameLoading] = useState(true);
  const [reloadNonce, setReloadNonce] = useState(0);

  const fileId = paper ? paper.fileID || paper.fileId || "" : "";

  useEffect(() => {
    setFrameLoading(true);
    setReloadNonce(0);
  }, [paper?.id, fileId]);

  const paperName = paper?.paper || paper?.paperName || "Untitled Paper";
  const branch = paper?.branch || "General";
  const semester = paper?.semester || "1";
  const year = paper?.year || paper?.academicYear || "2024-25";
  const examType = paper?.exam_type || paper?.paperType || "Regular/Back";
  const uploaderName = paper?.uploader_name || paper?.uploadedBy || "Anonymous Member";
  const uploaderUserId = String(
    paper?.studentId || paper?.student_id || paper?.userId || paper?.user_id || ""
  ).trim();
  const isVerified = paper
    ? normalizeVerifiedFlag(paper.isVerified ?? paper.is_verified)
    : false;
  const isVerifying = Boolean(paper && verifyingId === paper.id);

  const iframeSrc = fileId
    ? `https://drive.google.com/file/d/${fileId}/preview${
        reloadNonce > 0 ? `?_t=${reloadNonce}` : ""
      }`
    : "about:blank";

  const copyFileId = () => {
    if (!fileId) return;
    navigator.clipboard.writeText(fileId);
    toast.success("Copied Drive File ID to clipboard!");
  };

  return (
    <AnimatePresence>
      {paper && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 6 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="bg-white border border-slate-100 rounded-3xl sm:rounded-[32px] w-full max-w-6xl h-[92vh] max-h-[900px] shadow-[0_24px_70px_-15px_rgba(0,0,0,0.22)] overflow-hidden flex flex-col"
          >
            {/* Dialog Header */}
            <div className="px-5 sm:px-7 py-4 bg-[#FAFCFB] border-b border-slate-200/80 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-[#EBF7F0] text-[#00B074] flex items-center justify-center shrink-0">
                  <Eye className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h3 className="font-cabinet font-black text-base sm:text-lg text-slate-900 truncate tracking-tight">
                      {paperName}
                    </h3>
                    <span className="font-mono text-xs font-bold text-[#00B074] tabular-nums">
                      #{paper.id}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                        isVerified
                          ? "bg-[#EBF7F0] text-[#009A65] border-emerald-200"
                          : "bg-amber-50 text-amber-800 border-amber-200"
                      }`}
                    >
                      {isVerified ? (
                        <CheckCircle2 className="w-3 h-3" />
                      ) : (
                        <Clock className="w-3 h-3" />
                      )}
                      <span>{isVerified ? "Verified" : "Unverified"}</span>
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 font-medium">
                    Verification Dialog · Inspect PDF against Google Sheets row
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <Link
                  to={`/pyq?pyqId=${encodeURIComponent(paper.id)}`}
                  onClick={onClose}
                  className="hidden sm:inline-flex items-center gap-1.5 px-4 h-9 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold shadow-2xs transition-all"
                >
                  <Globe className="w-3.5 h-3.5 text-[#00B074]" />
                  <span>Open Public Page</span>
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setFrameLoading(true);
                    setReloadNonce(Date.now());
                  }}
                  title="Reload PDF frame"
                  className="w-9 h-9 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close container dialog"
                  className="w-9 h-9 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Dialog Split Body */}
            <div className="flex-1 flex flex-col lg:flex-row overflow-hidden min-h-0 bg-slate-50">
              {/* Left: Drive Embedded PDF Viewer */}
              <div className="flex-1 flex flex-col bg-slate-900 border-b lg:border-b-0 lg:border-r border-slate-200 relative min-h-[300px]">
                <div className="bg-slate-800/95 text-slate-200 px-5 py-2.5 flex items-center justify-between text-xs border-b border-slate-700 shrink-0">
                  <span className="font-mono text-[11px] text-slate-300 flex items-center gap-2">
                    <FileText className="w-3.5 h-3.5 text-[#00B074]" />
                    Google Drive Embedded Streamer
                  </span>
                  {fileId && (
                    <a
                      href={`https://drive.google.com/file/d/${fileId}/view`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-emerald-300 hover:text-emerald-200 hover:underline inline-flex items-center gap-1 font-bold text-xs"
                    >
                      <span>Open Drive Tab</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>

                <div className="flex-1 relative w-full h-full min-h-0">
                  <iframe
                    src={iframeSrc}
                    title={`PDF Preview - ${paperName}`}
                    onLoad={() => {
                      if (fileId) setFrameLoading(false);
                    }}
                    className="w-full h-full border-0 bg-slate-900"
                    allow="autoplay"
                  />

                  {(!fileId || frameLoading) && (
                    <div className="absolute inset-0 bg-slate-900 flex flex-col items-center justify-center text-white text-xs gap-3 font-medium pointer-events-none px-4 text-center">
                      {fileId ? (
                        <>
                          <Loader2 className="w-7 h-7 text-[#00B074] animate-spin" />
                          <span className="text-slate-300">
                            Streaming Document Preview from Drive...
                          </span>
                        </>
                      ) : (
                        <>
                          <AlertTriangle className="w-7 h-7 text-amber-400" />
                          <span className="text-slate-300">
                            No Drive File ID linked to this paper record.
                          </span>
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Right: Metadata & Verification Panel */}
              <div className="w-full lg:w-96 bg-white overflow-y-auto p-6 flex flex-col justify-between shrink-0 space-y-6">
                <div className="space-y-4">
                  <div className="border-b border-slate-100 pb-3.5">
                    <span className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-[#00B074]">
                      Metadata Verification
                    </span>
                    <h4 className="font-cabinet font-black text-xl text-slate-900 mt-1 leading-snug">
                      {paperName}
                    </h4>
                  </div>

                  {/* Clean hairline-divided spec list (Single elevation depth) */}
                  <div className="rounded-2xl border border-slate-200/80 bg-[#FAFCFB] divide-y divide-slate-200/70 text-xs overflow-hidden">
                    <div className="flex items-center justify-between px-4 py-3">
                      <span className="font-semibold text-slate-500">PYQ ID</span>
                      <span className="font-mono font-bold text-[#00B074] select-all tabular-nums">
                        {paper.id}
                      </span>
                    </div>

                    <div className="flex items-center justify-between px-4 py-3 gap-3">
                      <span className="font-semibold text-slate-500 shrink-0">Branch</span>
                      <span className="font-bold text-slate-900 text-right">
                        {branch}
                      </span>
                    </div>

                    <div className="flex items-center justify-between px-4 py-3">
                      <span className="font-semibold text-slate-500">Semester</span>
                      <span className="font-bold text-slate-900 tabular-nums">
                        Semester {semester}
                      </span>
                    </div>

                    <div className="flex items-center justify-between px-4 py-3">
                      <span className="font-semibold text-slate-500">Academic Year</span>
                      <span className="font-mono font-bold text-slate-800 tabular-nums">
                        {year}
                      </span>
                    </div>

                    <div className="flex items-center justify-between px-4 py-3">
                      <span className="font-semibold text-slate-500">Paper Type</span>
                      <span
                        className={`font-bold ${
                          examType === "Regular/Back"
                            ? "text-[#00B074]"
                            : examType === "Back"
                            ? "text-amber-700"
                            : "text-slate-700"
                        }`}
                      >
                        {examType}
                      </span>
                    </div>

                    <div className="px-4 py-3 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-500">Drive File ID</span>
                        {fileId && (
                          <button
                            type="button"
                            onClick={copyFileId}
                            className="inline-flex items-center gap-1 text-[11px] text-[#00B074] font-bold hover:underline cursor-pointer"
                          >
                            <Copy className="w-3 h-3" />
                            <span>Copy ID</span>
                          </button>
                        )}
                      </div>
                      <div className="font-mono text-[11px] text-slate-700 break-all select-all">
                        {fileId || "(No Google Drive File ID recorded)"}
                      </div>
                    </div>

                    <div className="flex items-center justify-between px-4 py-3">
                      <span className="font-semibold text-slate-500">Verification</span>
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                          isVerified
                            ? "bg-[#EBF7F0] text-[#009A65] border-emerald-200"
                            : "bg-amber-50 text-amber-800 border-amber-200"
                        }`}
                      >
                        {isVerified ? (
                          <CheckCircle2 className="w-3 h-3" />
                        ) : (
                          <Clock className="w-3 h-3" />
                        )}
                        <span>{isVerified ? "Verified" : "Unverified"}</span>
                      </span>
                    </div>

                    <div className="flex items-center justify-between px-4 py-3 gap-3">
                      <span className="font-semibold text-slate-500 shrink-0">Uploaded By</span>
                      <span className="font-bold text-slate-900 text-right truncate">
                        {uploaderName}
                      </span>
                    </div>

                    <div className="flex items-center justify-between px-4 py-3 gap-3">
                      <span className="font-semibold text-slate-500 shrink-0">Student ID</span>
                      <span className="font-mono font-bold text-slate-800 select-all">
                        {uploaderUserId || "Legacy (Not recorded)"}
                      </span>
                    </div>

                    <div className="flex items-center justify-between px-4 py-3 text-slate-600">
                      <span className="font-semibold text-slate-500">Engagement</span>
                      <div className="flex items-center gap-2 font-mono font-bold text-[11px] tabular-nums text-slate-800">
                        <span>{paper.upvotes || 0} upvotes</span>
                        <span aria-hidden="true">·</span>
                        <span>{paper.downloads || 0} downloads</span>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 bg-[#EBF7F0] border border-emerald-200/70 rounded-2xl text-emerald-950 text-xs space-y-1">
                    <div className="font-bold flex items-center gap-1.5 text-[#009A65]">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>Verification Checklist</span>
                    </div>
                    <p className="text-[11px] leading-relaxed text-emerald-900">
                      Confirm the subject name, semester, and academic year on the PDF match this Google Sheet row, then mark it Verified.
                    </p>
                  </div>
                </div>

                {/* Action Footer */}
                <div className="space-y-2.5 pt-4 border-t border-slate-100">
                  {onToggleVerify && (
                    <button
                      type="button"
                      disabled={isVerifying}
                      onClick={() => onToggleVerify(paper, !isVerified)}
                      className={`w-full h-11 px-5 rounded-full text-xs sm:text-sm font-bold cursor-pointer flex items-center justify-center gap-2 transition-all active:scale-95 disabled:opacity-60 ${
                        isVerified
                          ? "bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200"
                          : "bg-[#00B074] hover:bg-[#009A65] text-white shadow-md shadow-[#00B074]/20"
                      }`}
                    >
                      {isVerifying ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : isVerified ? (
                        <Clock className="w-4 h-4" />
                      ) : (
                        <ShieldCheck className="w-4 h-4" />
                      )}
                      <span>
                        {isVerifying
                          ? "Updating Verification..."
                          : isVerified
                          ? "Mark as Unverified"
                          : "Mark Paper as Verified"}
                      </span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onTriggerReplace(paper)}
                    className={`w-full h-11 px-5 rounded-full text-xs sm:text-sm font-bold cursor-pointer flex items-center justify-center gap-2 transition-all active:scale-95 ${
                      onToggleVerify && !isVerified
                        ? "border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 shadow-2xs"
                        : "bg-[#00B074] hover:bg-[#009A65] text-white shadow-md shadow-[#00B074]/20"
                    }`}
                  >
                    <RefreshCw className="w-4 h-4" />
                    <span>Replace Faulty PDF</span>
                  </button>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        const target = paper;
                        onClose();
                        onTriggerEdit(target);
                      }}
                      className="w-full h-10 px-3 border border-slate-200 rounded-full text-xs font-bold bg-white hover:bg-slate-50 text-slate-800 shadow-2xs cursor-pointer flex items-center justify-center gap-1.5 transition-all"
                    >
                      <Pencil className="w-3.5 h-3.5 text-[#00B074]" />
                      <span>Edit Record</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const target = paper;
                        onClose();
                        onTriggerDelete(target);
                      }}
                      className="w-full h-10 px-3 border border-rose-200 rounded-full text-xs font-bold bg-rose-50 hover:bg-rose-100 text-rose-700 cursor-pointer flex items-center justify-center gap-1.5 transition-all"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete Paper</span>
                    </button>
                  </div>
                  <Link
                    to={`/pyq?pyqId=${encodeURIComponent(paper.id)}`}
                    onClick={onClose}
                    className="sm:hidden w-full h-10 border border-slate-200 rounded-full text-xs font-bold bg-white hover:bg-slate-50 text-slate-800 flex items-center justify-center gap-1.5"
                  >
                    <Globe className="w-3.5 h-3.5 text-[#00B074]" />
                    <span>Open Public Page</span>
                  </Link>
                  <button
                    type="button"
                    onClick={onClose}
                    className="w-full h-10 border border-slate-200 rounded-full text-xs font-bold bg-slate-50 hover:bg-slate-100 text-slate-700 cursor-pointer transition-colors"
                  >
                    Close Dialog
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ============================================================================
// 2. EDIT / MODIFY PAPER MODAL
// ============================================================================
interface EditPaperModalProps {
  paper: AdminPaper | null;
  onClose: () => void;
  onUpdated: (updated: AdminPaper) => void;
}

export function EditPaperModal({ paper, onClose, onUpdated }: EditPaperModalProps) {
  const [branch, setBranch] = useState("CSE");
  const [semester, setSemester] = useState("1");
  const [year, setYear] = useState("2024-25");
  const [examType, setExamType] = useState("Regular/Back");
  const [paperName, setPaperName] = useState("");
  const [uploader, setUploader] = useState("");
  const [uploaderUserId, setUploaderUserId] = useState("");
  const [isVerified, setIsVerified] = useState(false);
  const [fileId, setFileId] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (paper) {
      setBranch(paper.branch || "CSE");
      setSemester(String(paper.semester || "1"));
      setYear(paper.year || paper.academicYear || "2024-25");
      setExamType(paper.exam_type || paper.paperType || "Regular/Back");
      setPaperName(paper.paper || paper.paperName || "");
      setUploader(paper.uploader_name || paper.uploadedBy || "");
      setUploaderUserId(
        String(paper.studentId || paper.student_id || paper.userId || paper.user_id || "")
      );
      setIsVerified(normalizeVerifiedFlag(paper.isVerified ?? paper.is_verified));
      setFileId(paper.fileID || paper.fileId || "");
    }
  }, [paper]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paper) return;
    const cleanBranch = branch.trim();
    if (!cleanBranch) {
      toast.error("Please select at least one branch for this paper");
      return;
    }

    setSaving(true);
    try {
      const cleanName = paperName.trim();
      const cleanYear = year.trim();
      const cleanUploader = uploader.trim();
      const cleanUserId = uploaderUserId.trim().toUpperCase();
      const cleanFileId = fileId.trim();

      const res = await adminApiRequest("updatePYQ", {
        pyqId: paper.id,
        paperName: cleanName,
        branch: cleanBranch,
        semester,
        academicYear: cleanYear,
        paperType: examType,
        uploadedBy: cleanUploader,
        userId: cleanUserId,
        studentId: cleanUserId,
        isVerified,
        fileId: cleanFileId,
      });

      if (res && (res.success || res.status === "updated")) {
        onUpdated({
          ...paper,
          paper: cleanName,
          paperName: cleanName,
          branch: cleanBranch,
          semester,
          year: cleanYear,
          academicYear: cleanYear,
          exam_type: examType,
          paperType: examType,
          uploader_name: cleanUploader,
          uploadedBy: cleanUploader,
          userId: cleanUserId,
          user_id: cleanUserId,
          studentId: cleanUserId,
          student_id: cleanUserId,
          isVerified,
          is_verified: isVerified,
          fileID: cleanFileId,
          fileId: cleanFileId,
          file_url: cleanFileId
            ? `https://drive.google.com/file/d/${cleanFileId}/view?usp=drive_link`
            : paper.file_url || "",
        });
        onClose();
        toast.success(`Updated "${cleanName}" in Google Sheet & public library!`);
      } else {
        throw new Error((res && res.message) || "Failed to update record.");
      }
    } catch (err: any) {
      toast.error("Update error: " + (err?.message || "Unknown error"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {paper && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={(e) => {
            if (e.target === e.currentTarget && !saving) onClose();
          }}
          className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 6 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="bg-white border border-slate-100 rounded-3xl sm:rounded-[32px] w-full max-w-lg shadow-[0_24px_70px_-15px_rgba(0,0,0,0.22)] overflow-hidden max-h-[92vh] flex flex-col"
          >
            <div className="px-6 py-4 bg-[#FAFCFB] border-b border-slate-200/70 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-2xl bg-[#EBF7F0] text-[#00B074] flex items-center justify-center">
                  <Pencil className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-cabinet font-black text-base sm:text-lg text-slate-900 leading-tight">
                    Modify Question Paper
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">
                    PYQ ID:{" "}
                    <span className="font-mono font-bold text-[#00B074] tabular-nums">
                      {paper.id}
                    </span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                disabled={saving}
                className="w-9 h-9 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-500 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="p-6 space-y-4 overflow-y-auto"
            >
              <BranchPickerBlock
                branchValue={branch}
                onChangeBranch={setBranch}
              />

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className={LABEL_CLASS}>
                    Semester <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <select
                      required
                      value={semester}
                      onChange={(e) => setSemester(e.target.value)}
                      className={SELECT_CLASS}
                    >
                      {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                        <option key={s} value={String(s)}>
                          Semester {s}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>

                <div>
                  <label className={LABEL_CLASS}>
                    Academic Year <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                    placeholder="e.g. 2024-25"
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label className={LABEL_CLASS}>
                    Paper Type <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <select
                      required
                      value={examType}
                      onChange={(e) => setExamType(e.target.value)}
                      className={SELECT_CLASS}
                    >
                      <option value="Regular/Back">Regular/Back</option>
                      <option value="Back">Back</option>
                    </select>
                    <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>
              </div>

              <SubjectPickerBlock
                branch={branch}
                semester={semester}
                paperName={paperName}
                onChangePaperName={setPaperName}
                datalistId="editSubjectDatalist"
                placeholder="Type or pick from syllabus below"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={LABEL_CLASS}>Uploader Name</label>
                  <input
                    type="text"
                    value={uploader}
                    onChange={(e) => setUploader(e.target.value)}
                    placeholder="e.g. Moderator / Student"
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Student ID</label>
                  <input
                    type="text"
                    value={uploaderUserId}
                    onChange={(e) => setUploaderUserId(e.target.value)}
                    placeholder="e.g. STU000001"
                    className={`${INPUT_CLASS} font-mono uppercase`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                <div>
                  <label className={LABEL_CLASS}>Drive File ID</label>
                  <input
                    type="text"
                    value={fileId}
                    onChange={(e) => setFileId(e.target.value)}
                    placeholder="Google Drive File ID"
                    className={`${INPUT_CLASS} font-mono`}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Verification Status</label>
                  <button
                    type="button"
                    onClick={() => setIsVerified((prev) => !prev)}
                    className={`w-full h-11 px-3.5 rounded-2xl border text-xs sm:text-sm font-bold flex items-center justify-between cursor-pointer transition-all ${
                      isVerified
                        ? "bg-[#EBF7F0] border-[#00B074] text-[#009A65]"
                        : "bg-amber-50 border-amber-300 text-amber-800"
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      {isVerified ? (
                        <CheckCircle2 className="w-4 h-4" />
                      ) : (
                        <Clock className="w-4 h-4" />
                      )}
                      <span>{isVerified ? "Verified" : "Unverified"}</span>
                    </span>
                    <span className="text-[11px] font-semibold opacity-75">
                      Click to toggle
                    </span>
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={saving}
                  className="px-4 h-10 rounded-full text-xs font-bold bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 cursor-pointer transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 h-10 rounded-full text-xs sm:text-sm font-bold bg-[#00B074] hover:bg-[#009A65] text-white shadow-md shadow-[#00B074]/20 cursor-pointer flex items-center gap-1.5 disabled:opacity-60 active:scale-95 transition-all"
                >
                  {saving ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Saving Changes...</span>
                    </>
                  ) : (
                    <span>Save Modifications</span>
                  )}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ============================================================================
// 3. DELETE CONFIRMATION MODAL
// ============================================================================
interface DeletePaperModalProps {
  paper: AdminPaper | null;
  onClose: () => void;
  onDeleted: (pyqId: string) => void;
}

export function DeletePaperModal({
  paper,
  onClose,
  onDeleted,
}: DeletePaperModalProps) {
  const [deleting, setDeleting] = useState(false);

  const executeDelete = async () => {
    if (!paper) return;
    setDeleting(true);
    const pyqId = paper.id;
    const fileId = paper.fileID || paper.fileId || "";

    try {
      const res = await adminApiRequest("deletePYQ", { pyqId, fileId });
      if (res && (res.success || res.status === "deleted")) {
        onDeleted(pyqId);
        onClose();
        toast.success(`Deleted ${pyqId} from Sheet & Drive!`);
      } else {
        throw new Error((res && res.message) || "Could not delete record.");
      }
    } catch (err: any) {
      toast.error("Delete failed: " + (err?.message || "Unknown error"));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AnimatePresence>
      {paper && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={(e) => {
            if (e.target === e.currentTarget && !deleting) onClose();
          }}
          className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 6 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="bg-white border border-slate-100 rounded-3xl sm:rounded-[32px] w-full max-w-md shadow-[0_24px_70px_-15px_rgba(0,0,0,0.22)] overflow-hidden"
          >
            <div className="px-6 py-4 bg-rose-50/70 border-b border-rose-200/70 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center">
                  <AlertTriangle className="w-4 h-4" />
                </div>
                <h3 className="font-cabinet font-black text-base sm:text-lg text-rose-950">
                  Permanent Deletion
                </h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                disabled={deleting}
                className="w-9 h-9 rounded-full border border-rose-200 bg-white hover:bg-rose-50 text-rose-600 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Are you sure you want to permanently delete this paper? This executes both steps immediately:
              </p>

              <div className="p-4 bg-rose-50/60 border border-rose-200/80 rounded-2xl space-y-2 text-xs">
                <div className="flex items-start gap-2 text-rose-900">
                  <span className="font-bold text-rose-600 tabular-nums">1.</span>
                  <span>
                    Permanently delete the row from the <strong>Papers</strong> Google Sheet.
                  </span>
                </div>
                <div className="flex items-start gap-2 text-rose-900">
                  <span className="font-bold text-rose-600 tabular-nums">2.</span>
                  <span>
                    Send the corresponding PDF file in <strong>Google Drive</strong> to Trash.
                  </span>
                </div>
              </div>

              <div className="p-4 bg-[#FAFCFB] border border-slate-200/80 rounded-2xl text-xs space-y-1.5 font-mono">
                <div>
                  <strong className="text-slate-500">PYQ ID:</strong>{" "}
                  <span className="text-[#00B074] font-bold tabular-nums">{paper.id}</span>
                </div>
                <div>
                  <strong className="text-slate-500">Subject:</strong>{" "}
                  <span className="text-slate-900 font-sans font-bold">
                    {paper.paper || paper.paperName || "Untitled"}
                  </span>
                </div>
                <div>
                  <strong className="text-slate-500">File ID:</strong>{" "}
                  <span className="text-slate-600 break-all">
                    {paper.fileID || paper.fileId || "(None)"}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={deleting}
                  className="px-4 h-10 rounded-full text-xs font-bold bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 cursor-pointer transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={executeDelete}
                  className="px-5 h-10 rounded-full text-xs sm:text-sm font-bold bg-rose-600 hover:bg-rose-700 text-white shadow-md shadow-rose-600/20 cursor-pointer flex items-center gap-1.5 disabled:opacity-60 active:scale-95 transition-all"
                >
                  {deleting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Deleting...</span>
                    </>
                  ) : (
                    <span>Delete Row &amp; File</span>
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ============================================================================
// 4. CREATE / UPLOAD NEW PAPER MODAL
// ============================================================================
export interface CreateModalInitialData {
  branch?: string;
  semester?: string;
  subject?: string;
  year?: string;
  examType?: string;
}

interface CreatePaperModalProps {
  isOpen: boolean;
  initialData: CreateModalInitialData | null;
  onClose: () => void;
  onCreated: () => void;
}

export function CreatePaperModal({
  isOpen,
  initialData,
  onClose,
  onCreated,
}: CreatePaperModalProps) {
  const { user } = useAuth();
  const [branch, setBranch] = useState("CSE");
  const [semester, setSemester] = useState("1");
  const [year, setYear] = useState("2024-25");
  const [examType, setExamType] = useState("Regular/Back");
  const [paperName, setPaperName] = useState("");
  const [existingFileId, setExistingFileId] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isVerified, setIsVerified] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setBranch(initialData?.branch || "CSE");
      setSemester(initialData?.semester || "1");
      setYear(initialData?.year || "2024-25");
      setExamType(initialData?.examType || "Regular/Back");
      setPaperName(initialData?.subject || "");
      setExistingFileId("");
      setSelectedFile(null);
      setIsVerified(false);
    }
  }, [isOpen, initialData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanBranch = branch.trim();
    if (!cleanBranch) {
      toast.error("Please select at least one branch for this paper");
      return;
    }

    setSubmitting(true);
    try {
      const cleanSubject = paperName.trim();
      const cleanYear = year.trim();
      const ext =
        selectedFile && selectedFile.name.includes(".")
          ? selectedFile.name.split(".").pop()!.toLowerCase()
          : "pdf";

      const fileName = buildStandardAdminFilename({
        branch: cleanBranch,
        semester,
        subject: cleanSubject,
        year: cleanYear,
        examType,
        ext,
      });

      let fileBase64 = "";
      if (selectedFile) {
        fileBase64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ""));
          reader.onerror = reject;
          reader.readAsDataURL(selectedFile);
        });
      }

      const payload = {
        paperName: cleanSubject,
        branch: cleanBranch,
        semester,
        academicYear: cleanYear,
        paperType: examType,
        fileName,
        uploadedBy: user?.name || "Admin Console",
        userId: user?.serialId || "",
        studentId: user?.serialId || "",
        isVerified,
        fileBase64,
        fileId: existingFileId.trim(),
      };

      const res = await adminApiRequest("upload", payload);
      if (res && (res.success || res.status === "success")) {
        toast.success(
          `Created paper ${res.pyqId || ""} & synced with public archive!`.replace(
            /\s+/g,
            " "
          )
        );
        onClose();
        onCreated();
      } else {
        throw new Error((res && res.message) || "Failed to create paper.");
      }
    } catch (err: any) {
      toast.error("Create failed: " + (err?.message || "Unknown error"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={(e) => {
            if (e.target === e.currentTarget && !submitting) onClose();
          }}
          className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 6 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="bg-white border border-slate-100 rounded-3xl sm:rounded-[32px] w-full max-w-lg shadow-[0_24px_70px_-15px_rgba(0,0,0,0.22)] overflow-hidden max-h-[92vh] flex flex-col"
          >
            <div className="px-6 py-4 bg-[#FAFCFB] border-b border-slate-200/70 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-2xl bg-[#EBF7F0] text-[#00B074] flex items-center justify-center">
                  <FileUp className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-cabinet font-black text-base sm:text-lg text-slate-900 leading-tight">
                    Upload &amp; Register Paper
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">
                    Add directly to Google Drive &amp; public Sheet index
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                className="w-9 h-9 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-500 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="p-6 space-y-4 overflow-y-auto"
            >
              <BranchPickerBlock
                branchValue={branch}
                onChangeBranch={setBranch}
              />

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className={LABEL_CLASS}>
                    Semester <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <select
                      required
                      value={semester}
                      onChange={(e) => setSemester(e.target.value)}
                      className={SELECT_CLASS}
                    >
                      {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                        <option key={s} value={String(s)}>
                          Semester {s}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>

                <div>
                  <label className={LABEL_CLASS}>
                    Academic Year <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label className={LABEL_CLASS}>
                    Paper Type <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <select
                      required
                      value={examType}
                      onChange={(e) => setExamType(e.target.value)}
                      className={SELECT_CLASS}
                    >
                      <option value="Regular/Back">Regular/Back</option>
                      <option value="Back">Back</option>
                    </select>
                    <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>
              </div>

              <SubjectPickerBlock
                branch={branch}
                semester={semester}
                paperName={paperName}
                onChangePaperName={setPaperName}
                datalistId="newSubjectDatalist"
                placeholder="Type or click any syllabus subject below"
              />

              <div>
                <label className={LABEL_CLASS}>
                  PDF File (optional for Drive auto-upload)
                </label>
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={(e) =>
                    setSelectedFile(e.target.files?.[0] || null)
                  }
                  className="w-full text-xs text-slate-500 file:mr-3 file:py-2 file:px-4 file:rounded-full file:border file:border-emerald-200 file:text-xs file:font-bold file:bg-[#EBF7F0] file:text-[#009A65] hover:file:bg-emerald-100 file:cursor-pointer"
                />
              </div>

              <div>
                <label className={LABEL_CLASS}>
                  Or Existing Google Drive File ID
                </label>
                <input
                  type="text"
                  value={existingFileId}
                  onChange={(e) => setExistingFileId(e.target.value)}
                  placeholder="e.g. 1a2B3c4D5e6F7g8H9..."
                  className={`${INPUT_CLASS} font-mono`}
                />
              </div>

              <div className="p-3.5 rounded-2xl border border-slate-200/80 bg-[#FAFCFB] flex items-center justify-between gap-3">
                <label className="inline-flex items-center gap-2.5 text-xs font-bold text-slate-800 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={isVerified}
                    onChange={(e) => setIsVerified(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-[#00B074] focus:ring-[#00B074]/30 accent-[#00B074] cursor-pointer"
                  />
                  <span>Mark as verified immediately</span>
                </label>
                <span className="text-[11px] font-medium text-slate-500">
                  {isVerified ? "Verified" : "Default: Unverified (false)"}
                </span>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={submitting}
                  className="px-4 h-10 rounded-full text-xs font-bold bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 cursor-pointer transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 h-10 rounded-full text-xs sm:text-sm font-bold bg-[#00B074] hover:bg-[#009A65] text-white shadow-md shadow-[#00B074]/20 cursor-pointer flex items-center gap-1.5 disabled:opacity-60 active:scale-95 transition-all"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Uploading...</span>
                    </>
                  ) : (
                    <span>Publish to Archive</span>
                  )}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ============================================================================
// 5. REPLACE FAULTY / PROBLEMATIC PDF MODAL
// ============================================================================
interface ReplacePdfModalProps {
  paper: AdminPaper | null;
  onClose: () => void;
  onReplaced: (pyqId: string, newFileId: string, fileName: string) => void;
}

export function ReplacePdfModal({
  paper,
  onClose,
  onReplaced,
}: ReplacePdfModalProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [calculatedFileName, setCalculatedFileName] = useState("");
  const [replacing, setReplacing] = useState(false);

  const oldFileId = paper ? paper.fileID || paper.fileId || "" : "";
  const subj = paper ? paper.paper || paper.paperName || "Untitled Paper" : "";
  const branch = paper?.branch || "CSE";
  const sem = paper?.semester || "1";
  const year = paper?.year || paper?.academicYear || "2024-25";
  const examType = paper?.exam_type || paper?.paperType || "Regular/Back";

  useEffect(() => {
    if (paper) {
      setSelectedFile(null);
      setCalculatedFileName(
        buildStandardAdminFilename({
          branch,
          semester: sem,
          subject: subj,
          year,
          examType,
          ext: "pdf",
        })
      );
    }
  }, [paper, branch, sem, subj, year, examType]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paper) return;
    if (!selectedFile) {
      toast.error("Please choose a replacement PDF file");
      return;
    }

    setReplacing(true);
    try {
      const fileBase64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ""));
        reader.onerror = reject;
        reader.readAsDataURL(selectedFile);
      });

      const targetFileName =
        calculatedFileName.trim() || `PYQ_${paper.id}_replacement.pdf`;

      const res = await adminApiRequest("replaceFile", {
        pyqId: paper.id,
        oldFileId,
        fileBase64,
        fileName: targetFileName,
      });

      if (res && (res.success || res.status === "replaced")) {
        const newFileId = res.fileID || res.fileId;
        onReplaced(paper.id, newFileId, targetFileName);
        onClose();
        toast.success(`Faulty PDF replaced! New Drive File ID: ${newFileId}`);
      } else {
        throw new Error((res && res.message) || "Failed to replace PDF file.");
      }
    } catch (err: any) {
      toast.error("Replace error: " + (err?.message || "Unknown error"));
    } finally {
      setReplacing(false);
    }
  };

  return (
    <AnimatePresence>
      {paper && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={(e) => {
            if (e.target === e.currentTarget && !replacing) onClose();
          }}
          className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 6 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="bg-white border border-slate-100 rounded-3xl sm:rounded-[32px] w-full max-w-lg shadow-[0_24px_70px_-15px_rgba(0,0,0,0.22)] overflow-hidden"
          >
            <div className="px-6 py-4 bg-[#FAFCFB] border-b border-slate-200/70 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-2xl bg-[#EBF7F0] text-[#00B074] flex items-center justify-center">
                  <RefreshCw className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-cabinet font-black text-base sm:text-lg text-slate-900 leading-tight">
                    Replace Faulty PDF
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">
                    PYQ ID:{" "}
                    <span className="font-mono font-bold text-[#00B074] tabular-nums">
                      {paper.id}
                    </span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                disabled={replacing}
                className="w-9 h-9 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-500 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="p-4 bg-[#FAFCFB] border border-slate-200/80 rounded-2xl space-y-2 text-xs">
                <div className="flex justify-between items-center gap-2 text-[11px] font-bold">
                  <span className="uppercase tracking-wider text-slate-500">
                    Selected Paper
                  </span>
                  <span className="text-[#00B074]">
                    {branch} · Sem {sem}
                  </span>
                </div>
                <div className="font-cabinet font-black text-slate-900 text-base">
                  {subj}
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-600 font-mono pt-2 border-t border-slate-200/70 gap-2">
                  <span className="shrink-0">Current Drive ID:</span>
                  <span className="font-bold text-rose-600 break-all select-all text-right">
                    {oldFileId || "(No file ID recorded)"}
                  </span>
                </div>
              </div>

              <div className="p-4 bg-amber-50/70 border border-amber-200/80 rounded-2xl text-xs text-amber-950 space-y-1.5">
                <div className="font-bold flex items-center gap-1.5 text-amber-900">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>What will happen on Replace:</span>
                </div>
                <ol className="list-decimal list-inside text-[11px] space-y-0.5 text-amber-900">
                  <li>
                    The previous corrupted/faulty file ID will be{" "}
                    <strong>trashed</strong> from Google Drive.
                  </li>
                  <li>Your freshly selected PDF will be uploaded to Google Drive.</li>
                  <li>
                    The new Drive File ID will update immediately in Google Sheets &amp; public frontend.
                  </li>
                </ol>
              </div>

              <div>
                <label className={LABEL_CLASS}>
                  Select Replacement PDF File <span className="text-rose-500">*</span>
                </label>
                <input
                  type="file"
                  accept="application/pdf"
                  required
                  onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                  className="w-full text-xs text-slate-500 file:mr-3 file:py-2 file:px-4 file:rounded-full file:border file:border-emerald-200 file:text-xs file:font-bold file:bg-[#EBF7F0] file:text-[#009A65] hover:file:bg-emerald-100 file:cursor-pointer"
                />
                {selectedFile && (
                  <div className="mt-2.5 p-2.5 bg-[#FAFCFB] border border-slate-200/80 rounded-xl text-xs flex items-center justify-between font-mono gap-2">
                    <span className="truncate font-bold text-slate-800">
                      {selectedFile.name}
                    </span>
                    <span className="text-[#00B074] font-bold shrink-0 tabular-nums">
                      {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                    </span>
                  </div>
                )}
              </div>

              <div>
                <label className={LABEL_CLASS}>
                  Replacement File Name in Drive
                </label>
                <input
                  type="text"
                  value={calculatedFileName}
                  onChange={(e) => setCalculatedFileName(e.target.value)}
                  className={`${INPUT_CLASS} font-mono`}
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={replacing}
                  className="px-4 h-10 rounded-full text-xs font-bold bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 cursor-pointer transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={replacing}
                  className="px-5 h-10 rounded-full text-xs sm:text-sm font-bold bg-[#00B074] hover:bg-[#009A65] text-white shadow-md shadow-[#00B074]/20 cursor-pointer flex items-center gap-1.5 disabled:opacity-60 active:scale-95 transition-all"
                >
                  {replacing ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Uploading &amp; Replacing...</span>
                    </>
                  ) : (
                    <span>Upload &amp; Replace File</span>
                  )}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ============================================================================
// 6. APPS SCRIPT CONFIG MODAL
// ============================================================================
interface ApiConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved: () => void;
}

export function ApiConfigModal({ isOpen, onClose, onSaved }: ApiConfigModalProps) {
  const [urlInput, setUrlInput] = useState("");
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{
    status: "idle" | "testing" | "ok" | "error";
    message: string;
    spreadsheetName?: string;
    paperCount?: number;
  }>({ status: "idle", message: "" });

  useEffect(() => {
    if (isOpen) {
      setUrlInput(getAdminScriptUrl());
      setTestResult({ status: "idle", message: "" });
    }
  }, [isOpen]);

  const testConnection = async () => {
    const trimmed = urlInput.trim();
    if (!trimmed) {
      toast.error("Please enter a valid Apps Script URL.");
      return;
    }
    setTesting(true);
    setTestResult({
      status: "testing",
      message: "Contacting Google Apps Script endpoint...",
    });

    try {
      const u = new URL(trimmed);
      u.searchParams.set("action", "verify");
      u.searchParams.set("_t", String(Date.now()));
      const res = await fetch(u.toString(), {
        method: "GET",
        redirect: "follow",
        credentials: "omit",
      });
      const data = await res.json();
      if (data && data.success) {
        setTestResult({
          status: "ok",
          message: "Connected!",
          spreadsheetName: data.spreadsheetName || "Active",
          paperCount: data.paperCount || 0,
        });
      } else {
        throw new Error((data && data.message) || "Invalid response");
      }
    } catch (err: any) {
      setTestResult({
        status: "error",
        message: "Connection Failed: " + (err?.message || "Unknown error"),
      });
    } finally {
      setTesting(false);
    }
  };

  const restoreDefault = () => {
    setUrlInput(EMBEDDED_DEFAULT_ADMIN_URL);
    setAdminScriptUrl(EMBEDDED_DEFAULT_ADMIN_URL);
    toast.info("Restored embedded default URL");
  };

  const saveUrl = () => {
    const trimmed = urlInput.trim();
    if (!trimmed.startsWith("https://script.google.com/macros/s/")) {
      toast.error(
        "Please enter a valid Google Apps Script Web App URL starting with https://script.google.com/macros/s/"
      );
      return;
    }
    setAdminScriptUrl(trimmed);
    onClose();
    toast.success("Updated API endpoint URL");
    onSaved();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 6 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="bg-white border border-slate-100 rounded-3xl sm:rounded-[32px] w-full max-w-lg shadow-[0_24px_70px_-15px_rgba(0,0,0,0.22)] overflow-hidden"
          >
            <div className="px-6 py-4 bg-[#FAFCFB] border-b border-slate-200/70 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-2xl bg-[#EBF7F0] text-[#00B074] flex items-center justify-center">
                  <Settings className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-cabinet font-black text-base sm:text-lg text-slate-900 leading-tight">
                    Backend API Endpoint
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">
                    Google Apps Script Web App URL
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-9 h-9 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-500 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className={LABEL_CLASS}>
                  Google Apps Script Web App URL
                </label>
                <input
                  type="url"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="https://script.google.com/macros/s/.../exec"
                  className={`${INPUT_CLASS} font-mono`}
                />
                <p className="text-[11px] text-slate-500 mt-1.5 font-medium">
                  Must end with <code className="font-mono font-bold">/exec</code>. Connects directly to Google Spreadsheet &amp; Drive.
                </p>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  disabled={testing}
                  onClick={testConnection}
                  className="px-4 h-10 border border-emerald-200 rounded-full text-xs font-bold bg-[#EBF7F0] hover:bg-emerald-100 text-[#009A65] cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-60 transition-colors"
                >
                  {testing ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <FlaskConical className="w-3.5 h-3.5" />
                  )}
                  <span>{testing ? "Testing..." : "Test Connection"}</span>
                </button>
                <button
                  type="button"
                  onClick={restoreDefault}
                  className="px-4 h-10 rounded-full text-xs font-bold bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 cursor-pointer inline-flex items-center gap-1.5 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Restore Default URL</span>
                </button>
              </div>

              {testResult.status !== "idle" && (
                <div
                  className={`p-3.5 rounded-2xl border text-xs font-semibold ${
                    testResult.status === "ok"
                      ? "bg-[#EBF7F0] border-emerald-200 text-emerald-900"
                      : testResult.status === "error"
                      ? "bg-rose-50 border-rose-200 text-rose-900"
                      : "bg-slate-50 border-slate-200 text-slate-700"
                  }`}
                >
                  {testResult.status === "ok" ? (
                    <span>
                      Connected · Spreadsheet:{" "}
                      <strong>{testResult.spreadsheetName}</strong> (
                      <span className="font-mono tabular-nums">
                        {testResult.paperCount}
                      </span>{" "}
                      papers synced)
                    </span>
                  ) : (
                    <span>{testResult.message}</span>
                  )}
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 h-10 rounded-full text-xs font-bold bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 cursor-pointer transition-colors"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={saveUrl}
                  className="px-5 h-10 rounded-full text-xs sm:text-sm font-bold bg-[#00B074] hover:bg-[#009A65] text-white shadow-md shadow-[#00B074]/20 cursor-pointer active:scale-95 transition-all"
                >
                  Save Endpoint
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
