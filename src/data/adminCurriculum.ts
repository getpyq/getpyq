import { COMMON_PAPERS, FIRST_YEAR_COMMON_SUBJECTS } from "../lib/constants";

export const EMBEDDED_DEFAULT_ADMIN_URL =
  "https://script.google.com/macros/s/AKfycbxH2MychlaD4JXQrQjYu1S6UC7kuLKPMLmI-6u0Pl7Xb_8lBudRibMI-Er86YxfNVHx/exec";
export const ADMIN_STORAGE_KEY = "getpyq_admin_script_url";
const LEGACY_ADMIN_URLS = new Set([
  "https://script.google.com/macros/s/AKfycbxJSHB7Gz0Syj3F-uh-N2Ve3n8P545kd0cgrmWYDYaHD_LSpP5JeBy6PkqWSCb9w8Xy/exec",
  "https://script.google.com/macros/s/AKfycbyvHIntS6FzxqV2W1xzx7Ju_NTAC2KIF5R3vc-ERcgiRg-QusJyrWppS2E5hX78iuti/exec",
]);

export function getAdminScriptUrl(): string {
  if (typeof window === "undefined") return EMBEDDED_DEFAULT_ADMIN_URL;
  try {
    const saved = localStorage.getItem(ADMIN_STORAGE_KEY);
    if (saved && LEGACY_ADMIN_URLS.has(saved)) {
      localStorage.removeItem(ADMIN_STORAGE_KEY);
      return EMBEDDED_DEFAULT_ADMIN_URL;
    }
    return saved || EMBEDDED_DEFAULT_ADMIN_URL;
  } catch {
    return EMBEDDED_DEFAULT_ADMIN_URL;
  }
}

export function setAdminScriptUrl(url?: string): void {
  if (typeof window === "undefined") return;
  if (url && url.trim()) {
    localStorage.setItem(ADMIN_STORAGE_KEY, url.trim());
  } else {
    localStorage.removeItem(ADMIN_STORAGE_KEY);
  }
}

export function normalizeVerifiedFlag(val: unknown): boolean {
  return val === true || String(val ?? "").trim().toLowerCase() === "true";
}

export interface AdminPaper {
  id: string;
  paper?: string;
  paperName?: string;
  branch?: string;
  semester?: string | number;
  year?: string;
  academicYear?: string;
  exam_type?: string;
  paperType?: string;
  uploader_name?: string;
  uploadedBy?: string;
  userId?: string;
  user_id?: string;
  studentId?: string;
  student_id?: string;
  isVerified?: boolean | string;
  is_verified?: boolean | string;
  fileID?: string;
  fileId?: string;
  fileName?: string;
  file_name?: string;
  file_url?: string;
  upvotes?: number | string;
  downloads?: number | string;
}

export const ACTIVE_BRANCHES = [
  "CSE",
  "CSE (AI & ML)",
  "ECE / ETC",
  "EE",
  "EEE",
  "ME",
  "Civil",
  "Chemical",
  "Automobile",
  "Material & Metallurgy",
  "Biotech",
];

export const ADMIN_BRANCH_FILTERS = [
  "All Branches",
  "Common to All Branches",
  ...ACTIVE_BRANCHES,
];

export const MATRIX_YEARS = [
  "2025-26",
  "2024-25",
  "2023-24",
  "2022-23",
  "2021-22",
  "2020-21",
];

export const FIRST_YEAR_COMMON = FIRST_YEAR_COMMON_SUBJECTS["1"];
export const SECOND_YEAR_COMMON = FIRST_YEAR_COMMON_SUBJECTS["2"];

// Ensure 7th sem CSE (AI & ML) includes "Applied Deep Learning" exactly as in admin_e94b7965.html
const cseAimlSem7 = COMMON_PAPERS["CSE (AI & ML)"]?.["7"] || [];
export const BRANCH_CURRICULUM: Record<string, Record<string, string[]>> = {
  ...COMMON_PAPERS,
  "CSE (AI & ML)": {
    ...COMMON_PAPERS["CSE (AI & ML)"],
    "7": cseAimlSem7.includes("Applied Deep Learning")
      ? cseAimlSem7
      : [...cseAimlSem7, "Applied Deep Learning"],
  },
};

export function isCommonToAllBranchesAdmin(branchStr?: string | null): boolean {
  if (!branchStr) return false;
  const b = branchStr.trim().toLowerCase();
  return (
    b === "all" ||
    b === "all branches" ||
    b === "all branches (common)" ||
    b === "common" ||
    b === "common to all" ||
    b === "common to all branches" ||
    b.includes("all branch") ||
    b.includes("common to all")
  );
}

export function parseAdminBranches(branchStr?: string | null): string[] {
  if (!branchStr) return [];
  if (isCommonToAllBranchesAdmin(branchStr)) {
    return [...ACTIVE_BRANCHES];
  }
  return branchStr
    .split(/[,|;]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function normalizeAdminBranch(branch?: string | null): string {
  if (!branch) return "";
  const b = branch.trim().toLowerCase();
  if (b.includes("ai & ml") || b.includes("aiml") || b.includes("ai/ml")) {
    return "CSE (AI & ML)";
  }
  if (b === "ece" || b === "etc" || b.includes("telecommunication")) {
    return "ECE / ETC";
  }
  if (
    b === "eee" ||
    b.includes("electrical & elec") ||
    b.includes("electrical and elec")
  ) {
    return "EEE";
  }
  if (b.includes("metallurgy") || b.includes("material")) {
    return "Material & Metallurgy";
  }
  if (b.includes("auto")) return "Automobile";
  if (b.includes("biotech")) return "Biotech";
  if (b.includes("civil") || b === "ce") return "Civil";
  if (b.includes("mech") || b === "me") return "ME";
  if (b.includes("elect") && !b.includes("electronics")) return "EE";
  if (b.includes("chem")) return "Chemical";
  if (b === "it" || b.includes("information tech")) return "CSE";
  if (b === "cse" || b === "cs" || b.includes("computer")) return "CSE";
  return branch.trim();
}

export function matchesAdminBranchFilter(
  paperBranch?: string | null,
  targetBranch?: string | string[] | null
): boolean {
  if (!targetBranch) return true;
  if (targetBranch === "all" || targetBranch === "All Branches") return true;
  if (!paperBranch) return false;

  if (isCommonToAllBranchesAdmin(paperBranch)) return true;

  let targetList: string[] = [];
  if (Array.isArray(targetBranch)) {
    targetList = targetBranch;
  } else if (typeof targetBranch === "string") {
    if (targetBranch === "Common to All Branches") {
      return isCommonToAllBranchesAdmin(paperBranch);
    }
    targetList = parseAdminBranches(targetBranch);
  }

  if (
    !targetList.length ||
    targetList.includes("All Branches") ||
    targetList.includes("all")
  ) {
    return true;
  }

  if (
    targetList.includes("Common to All Branches") &&
    isCommonToAllBranchesAdmin(paperBranch)
  ) {
    return true;
  }

  const paperNorms = parseAdminBranches(paperBranch).map(normalizeAdminBranch);
  const targetNorms = targetList
    .filter((t) => t !== "All Branches" && t !== "all")
    .map(normalizeAdminBranch);

  return targetNorms.some((t) => paperNorms.includes(t));
}

export function getSyllabusSubjectsForModal(
  branch: string,
  semester: string | number
): string[] {
  const sem = String(semester || "1").trim();
  if (sem === "1") return [...FIRST_YEAR_COMMON];
  if (sem === "2") return [...SECOND_YEAR_COMMON];

  const subjects = new Set<string>();
  if (isCommonToAllBranchesAdmin(branch) || !branch) {
    ACTIVE_BRANCHES.forEach((b) => {
      const curriculum = BRANCH_CURRICULUM[b];
      const list = curriculum?.[sem] || [];
      list.forEach((s) => subjects.add(s));
    });
  } else {
    const branches = parseAdminBranches(branch).map(normalizeAdminBranch);
    branches.forEach((b) => {
      const curriculum = BRANCH_CURRICULUM[b] || BRANCH_CURRICULUM["CSE"];
      const list = curriculum?.[sem] || [];
      list.forEach((s) => subjects.add(s));
    });
  }
  return Array.from(subjects).sort();
}

export function cleanSubjectName(name?: string | null): string {
  if (!name) return "";
  return name.trim().toLowerCase().replace(/[^a-z0-9]/g, "");
}

export function buildStandardAdminFilename(params: {
  branch: string;
  semester: string | number;
  subject: string;
  year: string;
  examType: string;
  ext?: string;
}): string {
  const { branch, semester, subject, year, examType, ext = "pdf" } = params;
  const fileBranch = isCommonToAllBranchesAdmin(branch)
    ? "Common-Branch"
    : branch.replace(/[\s,/]+/g, "-").replace(/^[-_]+|[-_]+$/g, "");
  const cleanSubject = subject
    .replace(/[/\\?%*:|"<>]+/g, "-")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  const cleanYear = year
    .replace(/[/\\?%*:|"<>]+/g, "-")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  const cleanType = examType
    .replace(/[/\\?%*:|"<>]+/g, "-")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return `${fileBranch}_Sem${semester}_${cleanSubject}_${cleanYear}_${cleanType}.${ext}`;
}

export async function adminApiRequest(
  action: string,
  payload: Record<string, any> = {}
): Promise<any> {
  const scriptUrl = getAdminScriptUrl();
  const body = JSON.stringify({ action, ...payload });

  try {
    const res = await fetch(scriptUrl, {
      method: "POST",
      redirect: "follow",
      credentials: "omit",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body,
    });
    if (res.ok) {
      const text = await res.text();
      try {
        return JSON.parse(text);
      } catch {
        // fallback to GET below if non-JSON response
      }
    }
  } catch (err) {
    console.warn("POST failed, attempting GET fallback:", err);
  }

  try {
    const url = new URL(scriptUrl);
    url.searchParams.set("action", action);
    for (const [key, value] of Object.entries(payload)) {
      if (value !== undefined && value !== null) {
        url.searchParams.set(key, String(value));
      }
    }
    const getRes = await fetch(url.toString(), {
      method: "GET",
      redirect: "follow",
      credentials: "omit",
      cache: "no-store",
    });
    return await getRes.json();
  } catch (err: any) {
    throw new Error("API communication failed: " + (err?.message || String(err)));
  }
}
