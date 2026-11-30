/**
 * GETPYQ - Google Apps Script Backend Database Controller
 * 
 * Instructions:
 * 1. Open Google Sheets. Create a new Spreadsheet or use your existing one.
 * 2. In Google Sheets, click "Extensions" -> "Apps Script".
 * 3. Delete ANY default code in Code.gs and replace it with this EXACT code.
 * 4. Click the "Save" disk icon.
 * 5. Click the "Deploy" button (top right) -> "New deployment".
 * 6. Click the gear icon next to "Select type", select "Web app".
 * 7. Configure:
 *    - Description: GetPYQ Realtime API v2.2
 *    - Execute as: Me (<your-email>)
 *    - Who has access: Anyone (CRITICAL: Do NOT select "Anyone with Google Account" or "Only myself")
 * 8. Click "Deploy". Authorize permissions when prompted.
 * 9. Copy the Web App URL and paste it into the Database Verification dialog in GetPYQ!
 */

// Helper to get or create Spreadsheet sheets with appropriate headers
function getOrCreateSheet(name) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(name);
  if (!sheet && name === "Contacts") {
    sheet = ss.getSheetByName("Contact") || ss.getSheetByName("ContactForm") || ss.getSheetByName("Messages") || ss.getSheetByName("Feedback");
  }
  if (!sheet && (name === "Notices" || name === "Announcements" || name === "Notice")) {
    sheet = ss.getSheetByName("Notices") || ss.getSheetByName("Notice") || ss.getSheetByName("Announcements") || ss.getSheetByName("Wishes");
  }
  if (!sheet) {
    sheet = ss.insertSheet(name);
    if (name === "Papers") {
      sheet.appendRow([
        "pyqId",
        "paperName",
        "branch",
        "semester",
        "academicYear",
        "paperType",
        "fileName",
        "fileID",
        "uploadedBy",
        "uploadTimestamp",
        "upvotes",
        "downloads",
        "studentId",
        "isVerified"
      ]);
      sheet.getRange("A1:N1").setFontWeight("bold").setBackground("#F3F4F6");
    } else if (name === "Solutions") {
      sheet.appendRow([
        "id",
        "pyq_id",
        "content",
        "author_name",
        "created_at"
      ]);
      sheet.getRange("A1:E1").setFontWeight("bold").setBackground("#F3F4F6");
    } else if (name === "Requests") {
      sheet.appendRow([
        "id",
        "subject_name",
        "branch",
        "semester",
        "year",
        "exam_type",
        "requester_name",
        "note",
        "created_at",
        "status",
        "fulfilled_pyq_id",
        "upvotes"
      ]);
      sheet.getRange("A1:L1").setFontWeight("bold").setBackground("#F3F4F6");
    } else if (name === "Contacts") {
      sheet.appendRow([
        "ticketId",
        "name",
        "email",
        "subject",
        "message",
        "submittedAt",
        "status"
      ]);
      sheet.getRange("A1:G1").setFontWeight("bold").setBackground("#F3F4F6");
    } else if (name === "Notices" || name === "Announcements" || name === "Notice") {
      sheet.appendRow([
        "noticeId",
        "type",
        "title",
        "description",
        "startTimestamp",
        "endTimestamp",
        "buttonLabel",
        "url",
        "active"
      ]);
      sheet.getRange("A1:I1").setFontWeight("bold").setBackground("#F3F4F6");
      sheet.appendRow([
        "000001",
        "exam_update",
        "BPUT Semester Examination Schedule & Question Bank",
        "Upcoming regular and back semester examinations are approaching! All branch question archives from 2020 through 2025 have been verified and indexed for 1st to 8th semesters.",
        "2026-10-01T00:00:00Z",
        "2026-11-30T23:59:59Z",
        "View Exam Papers",
        "/browse",
        "true"
      ]);
      sheet.appendRow([
        "000002",
        "announcement",
        "Specialized Engineering Disciplines Now Live",
        "We have updated the repository with dedicated branch-wise and semester-wise papers for CSE (AI & ML), ECE / ETC, EEE, and Mechanical Engineering.",
        "2026-10-10T00:00:00Z",
        "2026-12-15T23:59:59Z",
        "Explore Branches",
        "/browse",
        "true"
      ]);
      sheet.appendRow([
        "000003",
        "festival",
        "Warm Festive Greetings from Team GetPYQ!",
        "Wishing all engineering students, faculty mentors, and student contributors a vibrant, joyous, and prosperous festive season! Celebrate safely and study smart.",
        "2026-10-15T00:00:00Z",
        "2026-11-20T23:59:59Z",
        "Contribute a Paper",
        "/upload",
        "true"
      ]);
      sheet.appendRow([
        "000004",
        "wish",
        "Best Wishes for Top SGPA & CGPA Scores!",
        "Consistent practice with previous year question papers is the highest-yield revision strategy. Believe in yourself and excel in your engineering semester exams!",
        "2026-10-01T00:00:00Z",
        "2026-12-31T23:59:59Z",
        "Start Studying",
        "/browse",
        "true"
      ]);
    } else if (name === "Users") {
      sheet.appendRow([
        "serialId",      // A: e.g. STU000001 or ADM000001
        "name",          // B: Student Full Name
        "branch",        // C: Branch / Discipline
        "regdNo",        // D: BPUT Registration Number
        "email",         // E: Email Address
        "password",      // F: Plain-text Password
        "role",          // G: contributor or admin
        "createdAt",     // H: ISO Creation Timestamp
        "otpCode",       // I: 6-digit OTP code for password reset
        "otpExpiry"      // J: Expiry timestamp for OTP
      ]);
      sheet.getRange("A1:J1").setFontWeight("bold").setBackground("#F3F4F6");
      // Seed default admin account in Google Sheet
      sheet.appendRow([
        "ADM000001",
        "GetPYQ Admin",
        "CSE",
        "0000000000",
        "admin@getpyq.com",
        "Admin@123",
        "admin",
        new Date().toISOString(),
        "",
        ""
      ]);
    }
  } else if (name === "Papers") {
    ensurePapersSheetSchema(sheet);
  } else if (name === "Users") {
    ensureUsersSheetSchema(sheet);
  }
  return sheet;
}

// Ensures existing "Papers" sheets include "studentId" (or "userId") and "isVerified" (default false) columns without shifting A..L
function ensurePapersSheetSchema(sheet) {
  var lastCol = Math.max(sheet.getLastColumn(), 1);
  var headerRow = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
  var headersLower = headerRow.map(function(h) { return String(h || "").trim().toLowerCase(); });

  if (
    headersLower.indexOf("studentid") === -1 &&
    headersLower.indexOf("student_id") === -1 &&
    headersLower.indexOf("userid") === -1 &&
    headersLower.indexOf("user_id") === -1
  ) {
    lastCol += 1;
    sheet.getRange(1, lastCol).setValue("studentId").setFontWeight("bold").setBackground("#F3F4F6");
    headersLower.push("studentid");
  }

  var verifiedColIdx = headersLower.indexOf("isverified");
  if (verifiedColIdx === -1) verifiedColIdx = headersLower.indexOf("is_verified");
  if (verifiedColIdx === -1) verifiedColIdx = headersLower.indexOf("verified");
  if (verifiedColIdx === -1) {
    lastCol += 1;
    sheet.getRange(1, lastCol).setValue("isVerified").setFontWeight("bold").setBackground("#F3F4F6");
    verifiedColIdx = lastCol - 1;
  }

  var lastRow = sheet.getLastRow();
  if (lastRow > 1 && verifiedColIdx !== -1) {
    var colRange = sheet.getRange(2, verifiedColIdx + 1, lastRow - 1, 1);
    var vals = colRange.getValues();
    var dirty = false;
    for (var i = 0; i < vals.length; i++) {
      var raw = vals[i][0];
      if (raw === "" || raw === null || raw === undefined) {
        vals[i][0] = false;
        dirty = true;
      }
    }
    if (dirty) {
      colRange.setValues(vals);
    }
  }
}

function normalizeVerifiedFlag(raw) {
  return raw === true || String(raw || "").trim().toLowerCase() === "true";
}

// Ensures existing "Users" sheets include a normalized "role" column, plain-text "password" header, and a seeded admin account
function ensureUsersSheetSchema(sheet) {
  var lastCol = Math.max(sheet.getLastColumn(), 1);
  var headerRow = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
  var headersLower = headerRow.map(function(h) { return String(h || "").trim().toLowerCase(); });

  var roleColIdx = headersLower.indexOf("role");
  var serialColIdx = headersLower.indexOf("serialid") !== -1 ? headersLower.indexOf("serialid") : 0;
  var emailColIdx = headersLower.indexOf("email") !== -1 ? headersLower.indexOf("email") : 4;
  var passColIdx = headersLower.indexOf("password");
  if (passColIdx === -1) passColIdx = headersLower.indexOf("passwordhash");

  // Rename legacy passwordHash header to password
  if (passColIdx !== -1 && headersLower[passColIdx] === "passwordhash") {
    sheet.getRange(1, passColIdx + 1).setValue("password");
  }

  // Insert "role" column at G (col 7) if missing on legacy 9-column Users sheets
  if (roleColIdx === -1) {
    var insertAt = Math.min(7, lastCol + 1);
    if (insertAt <= lastCol) {
      sheet.insertColumnBefore(insertAt);
    }
    sheet.getRange(1, insertAt).setValue("role").setFontWeight("bold").setBackground("#F3F4F6");
    roleColIdx = insertAt - 1;
    if (emailColIdx >= roleColIdx) emailColIdx += 1;
    if (passColIdx >= roleColIdx) passColIdx += 1;
  }

  // Normalize all existing rows so every user has either "contributor" or "admin"
  var lastRow = sheet.getLastRow();
  var hasAdmin = false;
  if (lastRow > 1) {
    var allValues = sheet.getRange(2, 1, lastRow - 1, Math.max(sheet.getLastColumn(), roleColIdx + 1)).getValues();
    for (var i = 0; i < allValues.length; i++) {
      var serialVal = String(allValues[i][serialColIdx] || "").trim().toUpperCase();
      var emailVal = String(allValues[i][emailColIdx] || "").trim().toLowerCase();
      var currentRole = String(allValues[i][roleColIdx] || "").trim().toLowerCase();
      var targetRole = currentRole;

      if (targetRole !== "admin" && targetRole !== "contributor") {
        targetRole = (serialVal.indexOf("ADM") === 0 || emailVal === "admin@getpyq.com") ? "admin" : "contributor";
        sheet.getRange(i + 2, roleColIdx + 1).setValue(targetRole);
      }
      if (targetRole === "admin") hasAdmin = true;

      // Convert legacy seeded default admin SHA-256 hash to plain text so sheet stays plain text
      if (
        passColIdx !== -1 &&
        String(allValues[i][passColIdx] || "").trim() === "c8c4a4f89d2d8804680879ec3798aa124cfbe327ecad8828abddf0a51c72dd89"
      ) {
        sheet.getRange(i + 2, passColIdx + 1).setValue("Admin@123");
      }
    }
  }

  // Ensure default admin exists in sheet if sheet had no admin account yet
  if (!hasAdmin) {
    sheet.appendRow([
      "ADM000001",
      "GetPYQ Admin",
      "CSE",
      "0000000000",
      "admin@getpyq.com",
      "Admin@123",
      "admin",
      new Date().toISOString(),
      "",
      ""
    ]);
  }
}

function getUsersColumnMap(sheet) {
  var lastCol = Math.max(sheet.getLastColumn(), 1);
  var headerRow = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
  var map = {
    serialId: 0,
    name: 1,
    branch: 2,
    regdNo: 3,
    email: 4,
    password: 5,
    role: 6,
    createdAt: 7,
    otpCode: 8,
    otpExpiry: 9
  };
  for (var c = 0; c < headerRow.length; c++) {
    var h = String(headerRow[c] || "").trim().toLowerCase();
    if (h === "serialid" || h === "id") map.serialId = c;
    else if (h === "name") map.name = c;
    else if (h === "branch") map.branch = c;
    else if (h === "regdno" || h === "regd_no") map.regdNo = c;
    else if (h === "email") map.email = c;
    else if (h === "password" || h === "passwordhash") map.password = c;
    else if (h === "role") map.role = c;
    else if (h === "createdat" || h === "created_at") map.createdAt = c;
    else if (h === "otpcode") map.otpCode = c;
    else if (h === "otpexpiry") map.otpExpiry = c;
  }
  return map;
}

function normalizeUserRole(raw) {
  return String(raw || "").trim().toLowerCase() === "admin" ? "admin" : "contributor";
}

// Dynamic column mapping helper so 11-col, 12-col, and 14-col Papers sheets work cleanly
function getPapersColumnMap(sheet) {
  var lastCol = Math.max(sheet.getLastColumn(), 1);
  var headerRow = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
  
  var map = {
    pyqId: 0,
    paperName: 1,
    branch: 2,
    semester: 3,
    academicYear: 4,
    paperType: 5,
    fileName: -1,
    fileID: 6,
    uploadedBy: 7,
    uploadTimestamp: 8,
    upvotes: 9,
    downloads: 10,
    userId: -1,
    isVerified: -1
  };

  for (var c = 0; c < headerRow.length; c++) {
    var h = String(headerRow[c] || "").trim().toLowerCase();
    if (h === "pyqid" || h === "id") map.pyqId = c;
    else if (h === "papername" || h === "subject" || h === "paper") map.paperName = c;
    else if (h === "branch") map.branch = c;
    else if (h === "semester" || h === "sem") map.semester = c;
    else if (h === "academicyear" || h === "year") map.academicYear = c;
    else if (h === "papertype" || h === "exam_type" || h === "type") map.paperType = c;
    else if (h === "filename" || h === "file_name") map.fileName = c;
    else if (h === "fileid" || h === "file_id") map.fileID = c;
    else if (h === "uploadedby" || h === "uploader") map.uploadedBy = c;
    else if (h === "uploadtimestamp" || h === "timestamp" || h === "created_at") map.uploadTimestamp = c;
    else if (h === "upvotes") map.upvotes = c;
    else if (h === "downloads") map.downloads = c;
    else if (
      h === "studentid" ||
      h === "student_id" ||
      h === "userid" ||
      h === "user_id" ||
      h === "uploaderid" ||
      h === "uploader_id"
    ) {
      map.userId = c;
    }
    else if (h === "isverified" || h === "is_verified" || h === "verified") map.isVerified = c;
  }

  // If fileName column not explicitly named but sheet has 12+ columns, assume standard order
  if (map.fileName === -1 && headerRow.length >= 12) {
    map.fileName = 6;
    map.fileID = 7;
    map.uploadedBy = 8;
    map.uploadTimestamp = 9;
    map.upvotes = 10;
    map.downloads = 11;
  }
  if (map.userId === -1 && headerRow.length >= 13) map.userId = 12;
  if (map.isVerified === -1 && headerRow.length >= 14) map.isVerified = 13;
  
  return map;
}

// OPTIONS preflight handler for CORS
function doOptions(e) {
  return ContentService.createTextOutput("")
    .setMimeType(ContentService.MimeType.TEXT);
}

// GET API endpoint
function doGet(e) {
  var action = (e && e.parameter && e.parameter.action) || "getAll";
  var jsonResponse;
  
  try {
    if (action === "verify" || action === "ping") {
      jsonResponse = verifyDatabaseConnection();
    } else if (action === "getPYQ") {
      var id = e.parameter.id || e.parameter.pyqId || e.parameter.pyqid || e.parameter.pyq_id;
      jsonResponse = getPYQById(id);
    } else if (action === "getSolutions") {
      var pyq_id = e.parameter.pyqId;
      jsonResponse = getSolutionsForPYQ(pyq_id);
    } else if (action === "getStats") {
      jsonResponse = calculateStats();
    } else if (action === "getRequests") {
      jsonResponse = getAllRequests();
    } else if (action === "updatePYQ" || action === "update" || action === "editPYQ" || action === "edit" || action === "verifyPYQ" || action === "toggleVerify") {
      jsonResponse = handleUpdatePYQ(e.parameter);
    } else if (action === "deletePYQ" || action === "delete") {
      var idToDelete = e.parameter.pyqId || e.parameter.id;
      var fileIdToDelete = e.parameter.fileId || e.parameter.fileID;
      jsonResponse = handleDeletePYQ({ pyqId: idToDelete, fileId: fileIdToDelete });
    } else if (action === "contact" || action === "submitContact") {
      jsonResponse = handleSubmitContact(e.parameter);
    } else if (action === "getContacts" || action === "getAllContacts") {
      jsonResponse = getAllContacts();
    } else if (action === "getNotices" || action === "notices" || action === "getAllNotices") {
      jsonResponse = getAllNotices();
    } else if (action === "getUserUploads" || action === "userUploads") {
      jsonResponse = handleGetUserUploads(e.parameter);
    } else if (action === "getUsers") {
      jsonResponse = handleGetUsers(e.parameter);
    } else {
      // Default: fetch all papers
      jsonResponse = getAllPapers();
    }
  } catch (err) {
    jsonResponse = { error: true, message: err.toString() };
  }
  
  // NOTE: Do NOT call .setHeader()! Apps Script handles CORS automatically.
  return ContentService.createTextOutput(JSON.stringify(jsonResponse))
    .setMimeType(ContentService.MimeType.JSON);
}

// POST API endpoint
function doPost(e) {
  var jsonResponse;
  try {
    var rawData = (e && e.postData && e.postData.contents) || "{}";
    var data = JSON.parse(rawData);
    var action = data.action;
    
    if (action === "upload") {
      jsonResponse = handleUpload(data);
    } else if (action === "replaceFile" || action === "replacePDF") {
      jsonResponse = handleReplaceFile(data);
    } else if (action === "upvote") {
      jsonResponse = handleUpvote(data.pyqId);
    } else if (action === "updatePYQ" || action === "update" || action === "editPYQ" || action === "edit" || action === "verifyPYQ" || action === "toggleVerify") {
      jsonResponse = handleUpdatePYQ(data);
    } else if (action === "deletePYQ" || action === "delete") {
      jsonResponse = handleDeletePYQ(data);
    } else if (action === "signup" || action === "register") {
      jsonResponse = handleSignup(data);
    } else if (action === "login") {
      jsonResponse = handleLogin(data);
    } else if (action === "getUsers") {
      jsonResponse = handleGetUsers(data);
    } else if (action === "updateUserRole") {
      jsonResponse = handleUpdateUserRole(data);
    } else if (action === "sendOTP" || action === "forgotPassword") {
      jsonResponse = handleSendOTP(data);
    } else if (action === "verifyOTP") {
      jsonResponse = handleVerifyOTP(data);
    } else if (action === "resetPassword") {
      jsonResponse = handleResetPassword(data);
    } else if (action === "getUserUploads" || action === "userUploads") {
      jsonResponse = handleGetUserUploads(data);
    } else if (action === "addSolution") {
      jsonResponse = handleAddSolution(data);
    } else if (action === "createRequest") {
      jsonResponse = handleCreateRequest(data);
    } else if (action === "upvoteRequest") {
      jsonResponse = handleUpvoteRequest(data.requestId);
    } else if (action === "fulfillRequest") {
      jsonResponse = handleFulfillRequest(data);
    } else if (action === "contact" || action === "submitContact") {
      jsonResponse = handleSubmitContact(data);
    } else if (action === "createNotice" || action === "addNotice") {
      jsonResponse = handleCreateNotice(data);
    } else if (action === "getNotices" || action === "notices" || action === "getAllNotices") {
      jsonResponse = getAllNotices();
    } else if (action === "getAll" || action === "papers" || action === "getAllPapers") {
      jsonResponse = getAllPapers();
    } else if (action === "getStats" || action === "stats") {
      jsonResponse = getStats();
    } else {
      jsonResponse = { error: true, message: "Invalid action specifier: " + action };
    }
  } catch (err) {
    jsonResponse = { error: true, message: err.toString() };
  }
  
  return ContentService.createTextOutput(JSON.stringify(jsonResponse))
    .setMimeType(ContentService.MimeType.JSON);
}

// Verify live database and sheet connection
function verifyDatabaseConnection() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var papersSheet = getOrCreateSheet("Papers");
  var solutionsSheet = getOrCreateSheet("Solutions");
  var requestsSheet = getOrCreateSheet("Requests");
  var contactsSheet = getOrCreateSheet("Contacts");
  var usersSheet = getOrCreateSheet("Users");
  
  var paperCount = Math.max(0, papersSheet.getDataRange().getValues().length - 1);
  var solutionCount = Math.max(0, solutionsSheet.getDataRange().getValues().length - 1);
  var requestCount = Math.max(0, requestsSheet.getDataRange().getValues().length - 1);
  var contactCount = Math.max(0, contactsSheet.getDataRange().getValues().length - 1);
  var userCount = Math.max(0, usersSheet.getDataRange().getValues().length - 1);
  
  return {
    success: true,
    status: "connected",
    mode: "realtime",
    spreadsheetName: ss.getName(),
    spreadsheetId: ss.getId(),
    activeSheets: ["Papers", "Solutions", "Requests", "Contacts", "Users"],
    paperCount: paperCount,
    solutionCount: solutionCount,
    requestCount: requestCount,
    contactCount: contactCount,
    userCount: userCount,
    serverTimestamp: new Date().toISOString()
  };
}

// Store contact feedback/query in Google Sheet Contacts tab
function handleSubmitContact(data) {
  var sheet = getOrCreateSheet("Contacts");
  var ticketId = "TKT-" + Math.floor(100000 + Math.random() * 900000);
  var name = String(data.name || "Anonymous Student").trim();
  var email = String(data.email || "").trim();
  var subject = String(data.subject || "General Inquiry").trim();
  var message = String(data.message || "").trim();
  var submittedAt = new Date().toISOString();
  var status = "open";

  sheet.appendRow([
    ticketId,
    name,
    email,
    subject,
    message,
    submittedAt,
    status
  ]);

  return {
    success: true,
    status: "success",
    ticketId: ticketId,
    message: "Contact message stored successfully in Contacts Google Sheet!"
  };
}

// Process base64 PDF upload and spreadsheet entry
function handleUpload(data) {
  var sheet = getOrCreateSheet("Papers");
  var map = getPapersColumnMap(sheet);
  
  // Strictly subject name only!
  var paperName = String(data.paperName || data.paper || "Engineering Subject").trim();
  var branch = String(data.branch || "CSE").trim();
  var semester = String(data.semester || "1").trim();
  var academicYear = String(data.academicYear || data.year || "2024-25").trim();
  var paperType = String(data.paperType || data.exam_type || "Regular/Back").trim();
  var fileBase64 = data.fileBase64;
  var uploadedBy = data.uploadedBy || "Anonymous Member";
  var userId = String(
    data.studentId || data.student_id || data.userId || data.user_id || data.uploaderId || ""
  ).trim().toUpperCase();
  var isVerified = normalizeVerifiedFlag(data.isVerified !== undefined ? data.isVerified : data.is_verified);

  // Strictly enforce structured file format for Google Drive storage: Branch_Sem_Subject_Year_Type.extension
  var ext = "pdf";
  var rawIncomingName = String(data.fileName || data.file_name || "").trim();
  if (rawIncomingName && rawIncomingName.indexOf(".") !== -1) {
    var parts = rawIncomingName.split(".");
    var candidateExt = parts[parts.length - 1].toLowerCase().replace(/[^a-z0-9]/g, "");
    if (candidateExt && candidateExt.length >= 2 && candidateExt.length <= 5) {
      ext = candidateExt;
    }
  }

  var cleanBranch = String(branch || "CSE")
    .replace(/[,\s]+/g, "-")
    .replace(/[()]/g, "")
    .replace(/[/\\?%*:|"<>]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

  var cleanSemNum = String(semester || "1").replace(/[^0-9]/g, "") || "1";
  var cleanSem = "Sem" + cleanSemNum;

  var cleanSubject = String(paperName || "Paper")
    .replace(/[/\\?%*:|"<>]+/g, "-")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

  var cleanYear = String(academicYear || "2024-25")
    .replace(/[/\\?%*:|"<>]+/g, "-")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

  var cleanType = String(paperType || "Regular-Back")
    .replace(/[/\\?%*:|"<>]+/g, "-")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

  var fileName = cleanBranch + "_" + cleanSem + "_" + cleanSubject + "_" + cleanYear + "_" + cleanType + "." + ext;

  // 1. Strict duplicate validation checks:
  var rows = sheet.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    var rName = String(rows[i][map.paperName] || "").trim();
    var rBranch = String(rows[i][map.branch] || "").trim();
    var rSem = String(rows[i][map.semester] || "").trim();
    var rYear = String(rows[i][map.academicYear] || "").trim();
    var rType = String(rows[i][map.paperType] || "").trim();
    
    if (rName.toLowerCase() === paperName.toLowerCase() && rSem === semester && rYear === academicYear && rType.toLowerCase() === paperType.toLowerCase()) {
      var isAll1 = branch.toLowerCase().indexOf("all") !== -1 || branch.toLowerCase().indexOf("common") !== -1;
      var isAll2 = rBranch.toLowerCase().indexOf("all") !== -1 || rBranch.toLowerCase().indexOf("common") !== -1;
      if (isAll1 || isAll2) {
        return { 
          error: true, 
          status: "exists", 
          message: "This examination paper has already been contributed in this semester library!" 
        };
      }
      var b1 = branch.toLowerCase().split(/[,/|;&\s]+/).map(function(s) { return s.trim(); });
      var b2 = rBranch.toLowerCase().split(/[,/|;&\s]+/).map(function(s) { return s.trim(); });
      var matchedBranch = b1.some(function(bValue) {
        return bValue && b2.indexOf(bValue) !== -1;
      });
      
      if (matchedBranch) {
        return { 
          error: true, 
          status: "exists", 
          message: "This examination paper has already been contributed for this branch / semester!" 
        };
      }
    }
  }
  
  // 2. Drive file generation from Base64 upload
  var fileId = "";
  if (fileBase64) {
    var folder;
    var folderId = "";
    
    try {
      if (folderId) {
        folder = DriveApp.getFolderById(folderId);
      } else {
        var folders = DriveApp.getFoldersByName("GetPYQ_Papers");
        if (folders.hasNext()) {
          folder = folders.next();
        } else {
          folder = DriveApp.createFolder("GetPYQ_Papers");
        }
      }
    } catch (fError) {
      folder = DriveApp;
    }
    
    var contentType = "application/pdf";
    var base64Data = fileBase64;
    var parts = fileBase64.split(",");
    
    if (parts.length > 1) {
      contentType = parts[0].split(";")[0].split(":")[1] || "application/pdf";
      base64Data = parts[1];
    }
    
    var decodedBytes = Utilities.base64Decode(base64Data);
    var blob = Utilities.newBlob(decodedBytes, contentType, fileName);
    var driveFile = folder.createFile(blob);
    
    driveFile.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    fileId = driveFile.getId();
  }
  
  // 3. Detect serial number strictly serially across existing rows (strictly starting from 000001, 6 digits without prefix)
  var maxSerial = 0;
  for (var k = 1; k < rows.length; k++) {
    var cellVal = String(rows[k][map.pyqId] || "").trim();
    if (!cellVal) continue;
    var digits = cellVal.replace(/\\D/g, "");
    if (digits.length > 0) {
      var num = parseInt(digits, 10);
      if (!isNaN(num) && num < 1000000 && num > maxSerial) {
        maxSerial = num;
      }
    }
  }

  var nextSerial = maxSerial > 0 ? maxSerial + 1 : (rows.length > 1 ? rows.length : 1);
  var pyqId = ("000000" + nextSerial).slice(-6);
  var timestamp = new Date().toISOString();
  
  var totalCols = Math.max(sheet.getLastColumn(), map.userId + 1, map.isVerified + 1, 14);
  var newRow = new Array(totalCols).join(",").split(",").map(function() { return ""; });
  if (map.pyqId !== -1) newRow[map.pyqId] = pyqId;
  if (map.paperName !== -1) newRow[map.paperName] = paperName;
  if (map.branch !== -1) newRow[map.branch] = branch;
  if (map.semester !== -1) newRow[map.semester] = semester;
  if (map.academicYear !== -1) newRow[map.academicYear] = academicYear;
  if (map.paperType !== -1) newRow[map.paperType] = paperType;
  if (map.fileName !== -1) newRow[map.fileName] = fileName;
  if (map.fileID !== -1) newRow[map.fileID] = fileId;
  if (map.uploadedBy !== -1) newRow[map.uploadedBy] = uploadedBy;
  if (map.uploadTimestamp !== -1) newRow[map.uploadTimestamp] = timestamp;
  if (map.upvotes !== -1) newRow[map.upvotes] = 0;
  if (map.downloads !== -1) newRow[map.downloads] = 0;
  if (map.userId !== -1) newRow[map.userId] = userId;
  if (map.isVerified !== -1) newRow[map.isVerified] = isVerified;
  sheet.appendRow(newRow);
  
  invalidateScriptCache();
  return {
    success: true,
    status: "success",
    pyqId: pyqId,
    fileID: fileId,
    fileId: fileId,
    fileName: fileName,
    paperName: paperName,
    userId: userId,
    studentId: userId,
    isVerified: isVerified,
    message: "Paper uploaded and stored successfully!"
  };
}

// Invalidate in-memory script cache on mutations
function invalidateScriptCache() {
  try {
    CacheService.getScriptCache().remove("getpyq_all_papers");
  } catch (e) {}
}

// Fetch all papers from Spreadsheet with high-speed CacheService RAM caching
function getAllPapers() {
  try {
    var cached = CacheService.getScriptCache().get("getpyq_all_papers");
    if (cached) {
      return JSON.parse(cached);
    }
  } catch (cErr) {}

  var sheet = getOrCreateSheet("Papers");
  var rows = sheet.getDataRange().getValues();
  if (rows.length <= 1) return [];

  var map = getPapersColumnMap(sheet);
  var papers = [];
  
  for (var i = 1; i < rows.length; i++) {
    var pId = rows[i][map.pyqId];
    if (pId === undefined || pId === null || String(pId).trim() === "") continue;

    var formattedId = String(pId).trim();
    if (/^\d{1,6}$/.test(formattedId)) {
      formattedId = ("000000" + formattedId).slice(-6);
    }

    var fId = map.fileID !== -1 ? String(rows[i][map.fileID] || "") : "";
    var fName = map.fileName !== -1 ? String(rows[i][map.fileName] || "") : "";
    var subj = String(rows[i][map.paperName] || "");
    var rowUserId = map.userId !== -1 ? String(rows[i][map.userId] || "").trim().toUpperCase() : "";
    var rowVerified = map.isVerified !== -1 ? normalizeVerifiedFlag(rows[i][map.isVerified]) : false;

    papers.push({
      id: formattedId,
      paper: subj,
      branch: String(rows[i][map.branch] || "CSE"),
      semester: String(rows[i][map.semester] || "1"),
      year: String(rows[i][map.academicYear] || "2024-25"),
      exam_type: String(rows[i][map.paperType] || "Regular/Back"),
      file_name: fName,
      fileName: fName,
      file_id: fId,
      fileId: fId,
      file_url: fId ? "https://drive.google.com/file/d/" + fId + "/view?usp=drive_link" : "",
      uploader_name: map.uploadedBy !== -1 ? String(rows[i][map.uploadedBy] || "Anonymous Member") : "Anonymous Member",
      userId: rowUserId,
      user_id: rowUserId,
      studentId: rowUserId,
      student_id: rowUserId,
      isVerified: rowVerified,
      is_verified: rowVerified,
      created_at: map.uploadTimestamp !== -1 ? String(rows[i][map.uploadTimestamp] || new Date().toISOString()) : new Date().toISOString(),
      upvotes: map.upvotes !== -1 ? Number(rows[i][map.upvotes] || 0) : 0,
      downloads: map.downloads !== -1 ? Number(rows[i][map.downloads] || 0) : 0,
      content_type: (function(filename) {
        var fn = String(filename || "").toLowerCase();
        if (fn.endsWith(".png")) return "image/png";
        if (fn.endsWith(".jpg") || fn.endsWith(".jpeg")) return "image/jpeg";
        if (fn.endsWith(".webp")) return "image/webp";
        return "application/pdf";
      })(fName || subj)
    });
  }
  
  var reversed = papers.reverse();
  try {
    var serialized = JSON.stringify(reversed);
    if (serialized.length < 95000) {
      CacheService.getScriptCache().put("getpyq_all_papers", serialized, 300); // 5 min RAM cache
    }
  } catch (cErr) {}

  return reversed;
}

// Fetch single paper by PYQ ID (Primary Key)
function getPYQById(id) {
  if (!id) return null;
  var target = String(id).trim().toLowerCase();
  var normTarget = target.replace(/[-_]/g, "");
  var targetDigits = target.replace(/\D/g, "");
  var targetNum = targetDigits ? parseInt(targetDigits, 10) : NaN;
  var baseTarget = target.replace(/-\d+$/, "");
  var normBaseTarget = baseTarget.replace(/[-_]/g, "");

  var papers = getAllPapers();
  for (var i = 0; i < papers.length; i++) {
    var pId = String(papers[i].id || "").trim().toLowerCase();
    var normPid = pId.replace(/[-_]/g, "");
    var pDigits = pId.replace(/\D/g, "");
    var pNum = pDigits ? parseInt(pDigits, 10) : NaN;
    var basePid = pId.replace(/-\d+$/, "");
    var fId = String(papers[i].file_id || papers[i].fileId || "").trim().toLowerCase();

    if (pId === target || normPid === normTarget) {
      return papers[i];
    }
    // Serial number match (e.g. "1" matches "000001", "pyq-000001" matches "000001")
    if (!isNaN(targetNum) && !isNaN(pNum) && targetNum === pNum) {
      return papers[i];
    }
    if (pId.replace(/^pyq[-_]?/i, "") === target.replace(/^pyq[-_]?/i, "")) {
      return papers[i];
    }
    if (basePid && (basePid === target || basePid === baseTarget || basePid === normTarget)) {
      return papers[i];
    }
    if (pId && (pId === baseTarget || normPid === normBaseTarget)) {
      return papers[i];
    }
    if (fId && (fId === target || target.indexOf(fId) !== -1 || fId.indexOf(target) !== -1)) {
      return papers[i];
    }
  }
  return null;
}

// Handle Incremental Upvoting
function handleUpvote(pyqId) {
  var sheet = getOrCreateSheet("Papers");
  var rows = sheet.getDataRange().getValues();
  var map = getPapersColumnMap(sheet);
  
  var target = String(pyqId || "").trim().toLowerCase();
  var targetDigits = target.replace(/\D/g, "");
  var targetNum = targetDigits ? parseInt(targetDigits, 10) : NaN;

  for (var i = 1; i < rows.length; i++) {
    var rId = String(rows[i][map.pyqId] || "").trim().toLowerCase();
    var rDigits = rId.replace(/\D/g, "");
    var rNum = rDigits ? parseInt(rDigits, 10) : NaN;

    var isMatch = (rId === target) ||
      (rId.replace(/[-_]/g, "") === target.replace(/[-_]/g, "")) ||
      (rId.replace(/^pyq[-_]?/i, "") === target.replace(/^pyq[-_]?/i, "")) ||
      (!isNaN(targetNum) && !isNaN(rNum) && targetNum === rNum);

    if (isMatch) {
      var colUpvotes = map.upvotes !== -1 ? map.upvotes : 10;
      var currentUpvotes = Number(rows[i][colUpvotes] || 0);
      var nextUpvotes = currentUpvotes + 1;
      sheet.getRange(i + 1, colUpvotes + 1).setValue(nextUpvotes);
      invalidateScriptCache();
      return { success: true, upvotes: nextUpvotes };
    }
  }
  return { error: true, message: "Paper code " + pyqId + " not found." };
}

// Handle deletion of paper from sheet and Drive
function handleDeletePYQ(data) {
  var pyqId = data.pyqId || data.id;
  var fileId = data.fileId || data.fileID;
  
  if (!pyqId) {
    return { error: true, message: "Missing required pyqId for deletion." };
  }
  
  var sheet = getOrCreateSheet("Papers");
  var rows = sheet.getDataRange().getValues();
  var map = getPapersColumnMap(sheet);
  var deleted = false;
  var targetFileId = fileId || "";
  var targetClean = String(pyqId).trim().toLowerCase();
  var targetDigits = targetClean.replace(/\D/g, "");
  var targetNum = targetDigits ? parseInt(targetDigits, 10) : NaN;
  
  for (var i = 1; i < rows.length; i++) {
    var rowId = String(rows[i][map.pyqId] || "").trim().toLowerCase();
    var rDigits = rowId.replace(/\D/g, "");
    var rNum = rDigits ? parseInt(rDigits, 10) : NaN;

    var isMatch = (rowId === targetClean) ||
      (rowId.replace(/[-_]/g, "") === targetClean.replace(/[-_]/g, "")) ||
      (rowId.replace(/^pyq[-_]?/i, "") === targetClean.replace(/^pyq[-_]?/i, "")) ||
      (!isNaN(targetNum) && !isNaN(rNum) && targetNum === rNum);

    if (isMatch) {
      if (!targetFileId && map.fileID !== -1 && rows[i][map.fileID]) {
        targetFileId = String(rows[i][map.fileID]).trim();
      }
      sheet.deleteRow(i + 1);
      deleted = true;
      break;
    }
  }
  
  // Also delete/trash Drive file if targetFileId exists
  var fileDeleted = false;
  if (targetFileId) {
    try {
      var file = DriveApp.getFileById(targetFileId);
      if (file) {
        file.setTrashed(true);
        fileDeleted = true;
      }
    } catch (fErr) {
      // File may already be removed or ID invalid
    }
  }
  
  // Also delete associated solutions
  try {
    var solSheet = getOrCreateSheet("Solutions");
    var solRows = solSheet.getDataRange().getValues();
    for (var j = solRows.length - 1; j >= 1; j--) {
      var sPyqId = String(solRows[j][1] || "").trim().toLowerCase();
      if (sPyqId === targetClean || sPyqId.replace(/[-_]/g, "") === targetClean.replace(/[-_]/g, "")) {
        solSheet.deleteRow(j + 1);
      }
    }
  } catch (sErr) {}
  
  if (deleted) {
    invalidateScriptCache();
    return {
      success: true,
      status: "deleted",
      pyqId: pyqId,
      fileDeleted: fileDeleted,
      message: "PYQ record and associated Drive file removed successfully."
    };
  } else {
    return {
      error: true,
      message: "PYQ with ID " + pyqId + " was not found in the spreadsheet."
    };
  }
}

// Handle modifying/editing paper details in Google Sheet
function handleUpdatePYQ(data) {
  var pyqId = data.pyqId || data.id;
  if (!pyqId) {
    return { error: true, message: "Missing required pyqId for update." };
  }
  
  var sheet = getOrCreateSheet("Papers");
  var rows = sheet.getDataRange().getValues();
  var map = getPapersColumnMap(sheet);
  var targetClean = String(pyqId).trim().toLowerCase();
  var targetDigits = targetClean.replace(/\D/g, "");
  var targetNum = targetDigits ? parseInt(targetDigits, 10) : NaN;
  var updated = false;
  var rowIndex = -1;
  
  for (var i = 1; i < rows.length; i++) {
    var rowId = String(rows[i][map.pyqId] || "").trim().toLowerCase();
    var rDigits = rowId.replace(/\D/g, "");
    var rNum = rDigits ? parseInt(rDigits, 10) : NaN;

    var isMatch = (rowId === targetClean) ||
      (rowId.replace(/[-_]/g, "") === targetClean.replace(/[-_]/g, "")) ||
      (rowId.replace(/^pyq[-_]?/i, "") === targetClean.replace(/^pyq[-_]?/i, "")) ||
      (!isNaN(targetNum) && !isNaN(rNum) && targetNum === rNum);

    if (isMatch) {
      rowIndex = i + 1; // 1-based row index in sheet
      
      // Update paper name / subject
      if (data.paperName !== undefined || data.paper !== undefined || data.subject !== undefined) {
        var newPaper = String(data.paperName || data.paper || data.subject || "").trim();
        if (newPaper && map.paperName !== -1) {
          sheet.getRange(rowIndex, map.paperName + 1).setValue(newPaper);
        }
      }
      
      // Update branch
      if (data.branch !== undefined) {
        var newBranch = String(data.branch || "").trim();
        if (newBranch && map.branch !== -1) {
          sheet.getRange(rowIndex, map.branch + 1).setValue(newBranch);
        }
      }
      
      // Update semester
      if (data.semester !== undefined) {
        var newSem = String(data.semester || "").trim();
        if (newSem && map.semester !== -1) {
          sheet.getRange(rowIndex, map.semester + 1).setValue(newSem);
        }
      }
      
      // Update academic year
      if (data.academicYear !== undefined || data.year !== undefined) {
        var newYear = String(data.academicYear || data.year || "").trim();
        if (newYear && map.academicYear !== -1) {
          sheet.getRange(rowIndex, map.academicYear + 1).setValue(newYear);
        }
      }
      
      // Update exam type / paper type
      if (data.paperType !== undefined || data.exam_type !== undefined) {
        var newType = String(data.paperType || data.exam_type || "").trim();
        if (newType && map.paperType !== -1) {
          sheet.getRange(rowIndex, map.paperType + 1).setValue(newType);
        }
      }
      
      // Update uploader name
      if (data.uploadedBy !== undefined || data.uploader_name !== undefined) {
        var newUploader = String(data.uploadedBy || data.uploader_name || "").trim();
        if (newUploader && map.uploadedBy !== -1) {
          sheet.getRange(rowIndex, map.uploadedBy + 1).setValue(newUploader);
        }
      }
      
      // Update file ID if provided
      if (data.fileId !== undefined || data.fileID !== undefined) {
        var newFileId = String(data.fileId || data.fileID || "").trim();
        if (newFileId && map.fileID !== -1) {
          sheet.getRange(rowIndex, map.fileID + 1).setValue(newFileId);
        }
      }

      // Update uploader studentId / userId if provided
      if (
        (data.studentId !== undefined ||
          data.student_id !== undefined ||
          data.userId !== undefined ||
          data.user_id !== undefined) &&
        map.userId !== -1
      ) {
        var rawUid =
          data.studentId !== undefined
            ? data.studentId
            : data.student_id !== undefined
            ? data.student_id
            : data.userId !== undefined
            ? data.userId
            : data.user_id;
        var newUserId = String(rawUid).trim().toUpperCase();
        sheet.getRange(rowIndex, map.userId + 1).setValue(newUserId);
      }

      // Update isVerified boolean status if provided
      if ((data.isVerified !== undefined || data.is_verified !== undefined) && map.isVerified !== -1) {
        var nextVerified = normalizeVerifiedFlag(
          data.isVerified !== undefined ? data.isVerified : data.is_verified
        );
        sheet.getRange(rowIndex, map.isVerified + 1).setValue(nextVerified);
      }

      updated = true;
      break;
    }
  }
  
  if (updated) {
    invalidateScriptCache();
    return {
      success: true,
      status: "updated",
      pyqId: pyqId,
      message: "PYQ record updated successfully in Google Sheet!"
    };
  } else {
    return {
      error: true,
      message: "PYQ with ID " + pyqId + " was not found in the spreadsheet."
    };
  }
}

// Replace a problematic PDF file: uploads new file to Drive, trashes old file, and updates Sheet row
function handleReplaceFile(data) {
  var pyqId = data.pyqId || data.id;
  if (!pyqId) {
    return { error: true, message: "Missing required pyqId for replaceFile." };
  }

  var sheet = getOrCreateSheet("Papers");
  var rows = sheet.getDataRange().getValues();
  var map = getPapersColumnMap(sheet);
  var targetClean = String(pyqId).trim().toLowerCase();
  var targetDigits = targetClean.replace(/\D/g, "");
  var targetNum = targetDigits ? parseInt(targetDigits, 10) : NaN;
  var rowIndex = -1;
  var existingFileId = String(data.oldFileId || data.oldFileID || "").trim();

  for (var i = 1; i < rows.length; i++) {
    var rowId = String(rows[i][map.pyqId] || "").trim().toLowerCase();
    var rDigits = rowId.replace(/\D/g, "");
    var rNum = rDigits ? parseInt(rDigits, 10) : NaN;

    var isMatch = (rowId === targetClean) ||
      (rowId.replace(/[-_]/g, "") === targetClean.replace(/[-_]/g, "")) ||
      (rowId.replace(/^pyq[-_]?/i, "") === targetClean.replace(/^pyq[-_]?/i, "")) ||
      (!isNaN(targetNum) && !isNaN(rNum) && targetNum === rNum);

    if (isMatch) {
      rowIndex = i + 1; // 1-based index in sheet
      if (!existingFileId && map.fileID !== -1) {
        existingFileId = String(rows[i][map.fileID] || "").trim();
      }
      break;
    }
  }

  if (rowIndex === -1) {
    return { error: true, message: "Paper record with ID " + pyqId + " not found in Google Sheets." };
  }

  var newFileId = String(data.fileId || data.fileID || "").trim();
  var fileBase64 = data.fileBase64;
  var fileName = String(data.fileName || data.file_name || ("PYQ_" + pyqId + "_replacement.pdf")).trim();

  // If a new base64 file is provided, upload it to Google Drive
  if (fileBase64) {
    var folder;
    try {
      var folders = DriveApp.getFoldersByName("GetPYQ_Papers");
      if (folders.hasNext()) {
        folder = folders.next();
      } else {
        folder = DriveApp.createFolder("GetPYQ_Papers");
      }
    } catch (fErr) {
      folder = DriveApp;
    }

    var base64Data = fileBase64;
    var mimeType = "application/pdf";
    if (fileBase64.indexOf("base64,") !== -1) {
      var parts = fileBase64.split("base64,");
      var metaPart = parts[0];
      base64Data = parts[1];
      if (metaPart.indexOf("image/jpeg") !== -1 || metaPart.indexOf("image/jpg") !== -1) {
        mimeType = "image/jpeg";
      } else if (metaPart.indexOf("image/png") !== -1) {
        mimeType = "image/png";
      } else if (metaPart.indexOf("image/webp") !== -1) {
        mimeType = "image/webp";
      }
    }

    var decodedBytes = Utilities.base64Decode(base64Data);
    var blob = Utilities.newBlob(decodedBytes, mimeType, fileName);
    var driveFile = folder.createFile(blob);
    driveFile.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    newFileId = driveFile.getId();
  }

  if (!newFileId) {
    return { error: true, message: "No new PDF file or File ID provided for replacement." };
  }

  // Delete/Trash the previous file in Drive if existing
  if (existingFileId && existingFileId !== newFileId) {
    try {
      DriveApp.getFileById(existingFileId).setTrashed(true);
    } catch (dErr) {
      // old file may already be deleted or invalid
    }
  }

  // Update Google Sheet row with new fileId and fileName
  if (map.fileID !== -1) {
    sheet.getRange(rowIndex, map.fileID + 1).setValue(newFileId);
  }
  if (map.fileName !== -1 && fileName) {
    sheet.getRange(rowIndex, map.fileName + 1).setValue(fileName);
  }

  invalidateScriptCache();

  return {
    success: true,
    status: "replaced",
    pyqId: pyqId,
    fileID: newFileId,
    fileId: newFileId,
    oldFileId: existingFileId,
    fileName: fileName,
    message: "Faulty PDF replaced successfully! New Drive File ID: " + newFileId
  };
}

// Create new solution
function handleAddSolution(data) {
  var sheet = getOrCreateSheet("Solutions");
  var id = "sol-" + new Date().getTime() + "-" + Math.floor(Math.random() * 1000);
  var createdAt = new Date().toISOString();
  
  sheet.appendRow([
    id,
    data.pyqId,
    data.content,
    data.authorName || "Anonymous Student",
    createdAt
  ]);
  
  return {
    success: true,
    solution: {
      id: id,
      pyq_id: data.pyqId,
      content: data.content,
      author_name: data.authorName || "Anonymous Student",
      created_at: createdAt
    }
  };
}

// Get solutions for a specific paper
function getSolutionsForPYQ(pyqId) {
  var sheet = getOrCreateSheet("Solutions");
  var rows = sheet.getDataRange().getValues();
  var solutions = [];
  
  for (var i = 1; i < rows.length; i++) {
    if (rows[i][1] === pyqId) {
      solutions.push({
        id: rows[i][0],
        pyq_id: rows[i][1],
        content: rows[i][2],
        author_name: rows[i][3] || "Anonymous Student",
        created_at: rows[i][4] || new Date().toISOString()
      });
    }
  }
  
  return solutions.reverse();
}

// Calculate statistical counters across spreadsheet data
function calculateStats() {
  var sheet = getOrCreateSheet("Papers");
  var rows = sheet.getDataRange().getValues();
  var map = getPapersColumnMap(sheet);
  var count = Math.max(0, rows.length - 1);
  var totalDownloads = 0;
  var totalUpvotes = 0;
  var branchSet = {};
  
  for (var i = 1; i < rows.length; i++) {
    if (map.downloads !== -1) {
      totalDownloads += Number(rows[i][map.downloads] || 0);
    }
    if (map.upvotes !== -1) {
      totalUpvotes += Number(rows[i][map.upvotes] || 0);
    }
    
    var bVal = map.branch !== -1 ? String(rows[i][map.branch] || "") : "";
    var branches = bVal.split(/[,\\\\s]+/);
    for (var j = 0; j < branches.length; j++) {
      var b = branches[j].trim();
      if (b) {
        branchSet[b] = true;
      }
    }
  }
  
  var branchCount = Object.keys(branchSet).length;
  
  return {
    total_pyqs: count,
    total_branches: branchCount > 0 ? branchCount : 8,
    total_downloads: totalDownloads,
    total_upvotes: totalUpvotes
  };
}

// Student Paper Requests Handlers
function getAllRequests() {
  var sheet = getOrCreateSheet("Requests");
  var rows = sheet.getDataRange().getValues();
  var requests = [];
  
  for (var i = 1; i < rows.length; i++) {
    requests.push({
      id: String(rows[i][0] || ""),
      subject_name: String(rows[i][1] || ""),
      branch: String(rows[i][2] || "CSE"),
      semester: String(rows[i][3] || "1"),
      year: String(rows[i][4] || "2024-25"),
      exam_type: String(rows[i][5] || "Regular/Back"),
      requester_name: String(rows[i][6] || "Anonymous"),
      note: String(rows[i][7] || ""),
      created_at: String(rows[i][8] || new Date().toISOString()),
      status: String(rows[i][9] || "open"),
      fulfilled_pyq_id: String(rows[i][10] || ""),
      upvotes: Number(rows[i][11] || 1)
    });
  }
  
  return requests.reverse();
}

function handleCreateRequest(data) {
  var sheet = getOrCreateSheet("Requests");
  var id = "req-" + new Date().getTime() + "-" + Math.floor(Math.random() * 1000);
  var createdAt = new Date().toISOString();
  
  sheet.appendRow([
    id,
    data.subject_name || "",
    data.branch || "CSE",
    String(data.semester || "1"),
    String(data.year || "2024-25"),
    String(data.exam_type || "Regular/Back"),
    data.requester_name || "Anonymous",
    data.note || "",
    createdAt,
    "open",
    "",
    1
  ]);
  
  return {
    success: true,
    request: {
      id: id,
      subject_name: data.subject_name || "",
      branch: data.branch || "CSE",
      semester: String(data.semester || "1"),
      year: String(data.year || "2024-25"),
      exam_type: String(data.exam_type || "Regular/Back"),
      requester_name: data.requester_name || "Anonymous",
      note: data.note || "",
      created_at: createdAt,
      status: "open",
      upvotes: 1
    }
  };
}

function handleUpvoteRequest(requestId) {
  var sheet = getOrCreateSheet("Requests");
  var rows = sheet.getDataRange().getValues();
  
  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === String(requestId)) {
      var currentUpvotes = Number(rows[i][11] || 1);
      var nextUpvotes = currentUpvotes + 1;
      sheet.getRange(i + 1, 12).setValue(nextUpvotes);
      return { success: true, upvotes: nextUpvotes };
    }
  }
  return { error: true, message: "Request ID not found in sheet." };
}

function handleFulfillRequest(data) {
  var sheet = getOrCreateSheet("Requests");
  var rows = sheet.getDataRange().getValues();
  var requestId = data.requestId;
  var pyqId = data.pyqId;
  
  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === String(requestId)) {
      sheet.getRange(i + 1, 10).setValue("fulfilled");
      sheet.getRange(i + 1, 11).setValue(pyqId);
      return { success: true, message: "Request marked as fulfilled!" };
    }
  }
  return { error: true, message: "Request ID not found in sheet." };
}

// Fetch all recorded contacts from the Contacts Google Sheet
function getAllContacts() {
  var sheet = getOrCreateSheet("Contacts");
  var rows = sheet.getDataRange().getValues();
  if (rows.length <= 1) return [];
  var contacts = [];
  for (var i = 1; i < rows.length; i++) {
    contacts.push({
      ticketId: String(rows[i][0] || ""),
      name: String(rows[i][1] || ""),
      email: String(rows[i][2] || ""),
      subject: String(rows[i][3] || ""),
      message: String(rows[i][4] || ""),
      submittedAt: String(rows[i][5] || ""),
      status: String(rows[i][6] || "open")
    });
  }
  return contacts.reverse();
}

// Fetch all active notices, wishes, and announcements from the Notices Google Sheet
function getAllNotices() {
  var sheet = getOrCreateSheet("Notices");
  var rows = sheet.getDataRange().getValues();
  if (rows.length <= 1) return [];

  var header = rows[0].map(function(h) { return String(h).trim().toLowerCase(); });
  var map = {
    noticeId: header.indexOf("noticeid") !== -1 ? header.indexOf("noticeid") : 0,
    type: header.indexOf("type") !== -1 ? header.indexOf("type") : 1,
    title: header.indexOf("title") !== -1 ? header.indexOf("title") : 2,
    description: header.indexOf("description") !== -1 ? header.indexOf("description") : 3,
    startTimestamp: header.indexOf("starttimestamp") !== -1 ? header.indexOf("starttimestamp") : (header.indexOf("startdate") !== -1 ? header.indexOf("startdate") : 4),
    endTimestamp: header.indexOf("endtimestamp") !== -1 ? header.indexOf("endtimestamp") : (header.indexOf("enddate") !== -1 ? header.indexOf("enddate") : 5),
    buttonLabel: header.indexOf("buttonlabel") !== -1 ? header.indexOf("buttonlabel") : (header.indexOf("button_label") !== -1 ? header.indexOf("button_label") : (header.indexOf("label") !== -1 ? header.indexOf("label") : 6)),
    url: header.indexOf("url") !== -1 ? header.indexOf("url") : (header.indexOf("buttonurl") !== -1 ? header.indexOf("buttonurl") : (header.indexOf("link") !== -1 ? header.indexOf("link") : 7)),
    active: header.indexOf("active") !== -1 ? header.indexOf("active") : 8
  };

  var notices = [];
  var now = new Date().getTime();

  for (var i = 1; i < rows.length; i++) {
    var row = rows[i];
    var id = String(row[map.noticeId] || ("00000" + i).slice(-6)).trim();
    if (!id) continue;

    var type = String(row[map.type] || "announcement").trim().toLowerCase();
    var title = String(row[map.title] || "").trim();
    var desc = String(row[map.description] || "").trim();
    var startTs = row[map.startTimestamp] ? String(row[map.startTimestamp]).trim() : "";
    var endTs = row[map.endTimestamp] ? String(row[map.endTimestamp]).trim() : "";
    var btnLabel = row[map.buttonLabel] ? String(row[map.buttonLabel]).trim() : "Explore";
    var url = row[map.url] ? String(row[map.url]).trim() : "";
    var activeVal = map.active !== -1 ? String(row[map.active]).trim().toLowerCase() : "true";
    var isActive = activeVal === "" || activeVal === "true" || activeVal === "1" || activeVal === "yes";

    // Enforce active period timestamps if provided
    if (startTs) {
      var sTime = new Date(startTs).getTime();
      if (!isNaN(sTime) && sTime > now) continue;
    }
    if (endTs) {
      var eTime = new Date(endTs).getTime();
      if (!isNaN(eTime) && eTime < now) continue;
    }
    if (!isActive) continue;

    notices.push({
      id: id,
      noticeId: id,
      type: type,
      title: title,
      description: desc,
      startTimestamp: startTs,
      endTimestamp: endTs,
      buttonLabel: btnLabel,
      url: url,
      buttonUrl: url,
      active: true
    });
  }

  return notices;
}

// Add a new notice/wish directly into the Google Sheet
function handleCreateNotice(data) {
  var sheet = getOrCreateSheet("Notices");
  var rows = sheet.getDataRange().getValues();

  var maxSerial = 0;
  for (var k = 1; k < rows.length; k++) {
    var cellVal = String(rows[k][0] || "").trim();
    var num = parseInt(cellVal.replace(/\D/g, ""), 10);
    if (!isNaN(num) && num > maxSerial && num < 1000000) {
      maxSerial = num;
    }
  }
  var nextSerial = maxSerial + 1;
  var nextId = ("000000" + nextSerial).slice(-6);

  var type = (data.type || "announcement").trim().toLowerCase();
  var title = (data.title || "").trim();
  var description = (data.description || "").trim();
  var startTimestamp = (data.startTimestamp || data.startDate || new Date().toISOString()).trim();
  var endTimestamp = (data.endTimestamp || data.endDate || new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString()).trim();
  var buttonLabel = (data.buttonLabel || data.label || "Explore").trim();
  var url = (data.url || data.buttonUrl || "/browse").trim();
  var active = data.active !== undefined ? String(data.active) : "true";

  sheet.appendRow([
    nextId,
    type,
    title,
    description,
    startTimestamp,
    endTimestamp,
    buttonLabel,
    url,
    active
  ]);

  return {
    success: true,
    message: "Notice created successfully in sheet!",
    noticeId: nextId
  };
}

// -------------------------------------------------------------
// Authentication, Contributor Management & Email OTP Handlers
// -------------------------------------------------------------

// Computes SHA-256 hash for secure password storage in Users sheet
function hashPassword(password) {
  if (!password) return "";
  var digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(password), Utilities.Charset.UTF_8);
  var hash = "";
  for (var i = 0; i < digest.length; i++) {
    var byteVal = digest[i];
    if (byteVal < 0) byteVal += 256;
    var byteHex = byteVal.toString(16);
    if (byteHex.length == 1) byteHex = "0" + byteHex;
    hash += byteHex;
  }
  return hash;
}

// Student contributor signup with auto-generated Serial ID (STUxxxxxx) & default role "contributor"
function handleSignup(data) {
  var sheet = getOrCreateSheet("Users");
  var colMap = getUsersColumnMap(sheet);
  var rows = sheet.getDataRange().getValues();

  var name = String(data.name || "").trim();
  var branch = String(data.branch || "CSE").trim();
  var regdNo = String(data.regdNo || "").trim().toUpperCase();
  var email = String(data.email || "").trim().toLowerCase();
  var password = String(data.password || "");

  if (!name) return { error: "Full Name is required." };
  if (!branch) return { error: "Branch selection is required." };
  if (!regdNo) return { error: "BPUT Registration Number is required." };
  if (!email || email.indexOf("@") === -1) return { error: "Valid email address is required." };
  if (!password || password.length < 6) return { error: "Password must be at least 6 characters." };

  // Check for duplicate email or BPUT registration number
  var maxStuNum = 0;
  for (var i = 1; i < rows.length; i++) {
    var rowEmail = String(rows[i][colMap.email] || "").trim().toLowerCase();
    var rowRegd = String(rows[i][colMap.regdNo] || "").trim().toUpperCase();
    var rowSerial = String(rows[i][colMap.serialId] || "").trim().toUpperCase();

    if (rowEmail === email) {
      return { error: "This email is already registered. Please sign in instead." };
    }
    if (rowRegd === regdNo) {
      return { error: "This BPUT Registration Number is already registered." };
    }

    if (rowSerial.indexOf("STU") === 0) {
      var numPart = parseInt(rowSerial.replace(/[^0-9]/g, ""), 10);
      if (!isNaN(numPart) && numPart > maxStuNum) {
        maxStuNum = numPart;
      }
    }
  }

  // Generate unique student serial ID (e.g. STU000001, STU000002...)
  var nextNum = maxStuNum + 1;
  var serialId = "STU" + ("000000" + nextNum).slice(-6);
  var createdAt = new Date().toISOString();
  var role = "contributor";

  var newRow = new Array(Math.max(sheet.getLastColumn(), 10)).join(",").split(",").map(function() { return ""; });
  newRow[colMap.serialId] = serialId;
  newRow[colMap.name] = name;
  newRow[colMap.branch] = branch;
  newRow[colMap.regdNo] = regdNo;
  newRow[colMap.email] = email;
  newRow[colMap.password] = password;
  newRow[colMap.role] = role;
  newRow[colMap.createdAt] = createdAt;
  sheet.appendRow(newRow);

  return {
    success: true,
    message: "Registration successful! Your Unique Contributor ID is " + serialId,
    user: {
      serialId: serialId,
      name: name,
      branch: branch,
      regdNo: regdNo,
      email: email,
      role: role,
      createdAt: createdAt
    }
  };
}

// Contributor / Admin login via Email, BPUT Regd No, or Serial ID + Plain-text Password from Google Sheet
function handleLogin(data) {
  var sheet = getOrCreateSheet("Users");
  var colMap = getUsersColumnMap(sheet);
  var rows = sheet.getDataRange().getValues();

  var identifier = String(data.identifier || "").trim();
  var password = String(data.password || "");

  if (!identifier) return { error: "Email or BPUT Registration Number is required." };
  if (!password) return { error: "Password is required." };

  var cleanLower = identifier.toLowerCase();
  var cleanUpper = identifier.toUpperCase();

  for (var i = 1; i < rows.length; i++) {
    var rowSerial = String(rows[i][colMap.serialId] || "").trim().toUpperCase();
    var rowName = String(rows[i][colMap.name] || "").trim();
    var rowBranch = String(rows[i][colMap.branch] || "").trim();
    var rowRegd = String(rows[i][colMap.regdNo] || "").trim().toUpperCase();
    var rowEmail = String(rows[i][colMap.email] || "").trim().toLowerCase();
    var storedPassword = String(rows[i][colMap.password] || "").trim();
    var rowRole = normalizeUserRole(rows[i][colMap.role]);
    var rowCreatedAt = String(rows[i][colMap.createdAt] || "").trim();

    var isMatch = (rowEmail === cleanLower) || (rowRegd === cleanUpper) || (rowSerial === cleanUpper);
    if (isMatch) {
      var isPlainMatch = storedPassword === password;
      var isLegacyHashMatch =
        !isPlainMatch &&
        storedPassword.length === 64 &&
        /^[a-f0-9]{64}$/i.test(storedPassword) &&
        storedPassword.toLowerCase() === hashPassword(password);

      if (isPlainMatch || isLegacyHashMatch) {
        if (isLegacyHashMatch) {
          sheet.getRange(i + 1, colMap.password + 1).setValue(password);
        }
        return {
          success: true,
          message: "Signed in successfully.",
          user: {
            serialId: rowSerial,
            name: rowName,
            branch: rowBranch,
            regdNo: rowRegd,
            email: rowEmail,
            role: rowRole,
            createdAt: rowCreatedAt || new Date().toISOString()
          }
        };
      } else {
        return { error: "Incorrect password. Please verify and try again." };
      }
    }
  }

  return { error: "No account found with this Email, ID, or BPUT Registration Number." };
}

// Lists sanitized user records with role ("contributor" | "admin") for Admin Portal
function handleGetUsers(data) {
  if (normalizeUserRole(data && data.requesterRole) !== "admin") {
    return { error: "Administrator privileges required." };
  }
  var sheet = getOrCreateSheet("Users");
  var colMap = getUsersColumnMap(sheet);
  var rows = sheet.getDataRange().getValues();
  if (rows.length <= 1) return [];

  var list = [];
  for (var i = 1; i < rows.length; i++) {
    var serialId = String(rows[i][colMap.serialId] || "").trim().toUpperCase();
    var email = String(rows[i][colMap.email] || "").trim().toLowerCase();
    if (!serialId && !email) continue;
    list.push({
      serialId: serialId,
      name: String(rows[i][colMap.name] || "").trim(),
      branch: String(rows[i][colMap.branch] || "").trim(),
      regdNo: String(rows[i][colMap.regdNo] || "").trim().toUpperCase(),
      email: email,
      role: normalizeUserRole(rows[i][colMap.role]),
      createdAt: String(rows[i][colMap.createdAt] || "").trim()
    });
  }
  return list;
}

// Updates a user's role in the Users sheet ("contributor" | "admin")
function handleUpdateUserRole(data) {
  if (normalizeUserRole(data && data.requesterRole) !== "admin") {
    return { error: "Administrator privileges required." };
  }
  var targetSerial = String(data.serialId || "").trim().toUpperCase();
  var targetRole = normalizeUserRole(data.role);
  if (!targetSerial) return { error: "Target user serialId is required." };

  var sheet = getOrCreateSheet("Users");
  var colMap = getUsersColumnMap(sheet);
  var rows = sheet.getDataRange().getValues();

  for (var i = 1; i < rows.length; i++) {
    var rowSerial = String(rows[i][colMap.serialId] || "").trim().toUpperCase();
    if (rowSerial === targetSerial) {
      sheet.getRange(i + 1, colMap.role + 1).setValue(targetRole);
      return {
        success: true,
        message: "Updated role for " + rowSerial + " to " + targetRole + ".",
        role: targetRole
      };
    }
  }
  return { error: "User account not found." };
}

// Dispatches a 6-digit verification code to the student's registered email via MailApp.sendEmail
function handleSendOTP(data) {
  var sheet = getOrCreateSheet("Users");
  var colMap = getUsersColumnMap(sheet);
  var rows = sheet.getDataRange().getValues();

  var identifier = String(data.identifier || "").trim();
  if (!identifier) return { error: "Please enter your Email or BPUT Registration Number." };

  var cleanLower = identifier.toLowerCase();
  var cleanUpper = identifier.toUpperCase();

  for (var i = 1; i < rows.length; i++) {
    var rowSerial = String(rows[i][colMap.serialId] || "").trim().toUpperCase();
    var rowName = String(rows[i][colMap.name] || "").trim();
    var rowRegd = String(rows[i][colMap.regdNo] || "").trim().toUpperCase();
    var rowEmail = String(rows[i][colMap.email] || "").trim().toLowerCase();

    var isMatch = (rowEmail === cleanLower) || (rowRegd === cleanUpper) || (rowSerial === cleanUpper);
    if (isMatch) {
      var otpCode = Math.floor(100000 + Math.random() * 900000).toString();
      var expiryTs = (Date.now() + 15 * 60 * 1000).toString();

      sheet.getRange(i + 1, colMap.otpCode + 1).setValue(otpCode);
      sheet.getRange(i + 1, colMap.otpExpiry + 1).setValue(expiryTs);

      try {
        var subject = "GetPYQ Password Reset Verification Code: " + otpCode;
        var emailLines = [
          "Hello " + rowName + ",",
          "",
          "We received a request to reset your GetPYQ contributor account password.",
          "",
          "Your 6-digit verification code (OTP) is: " + otpCode,
          "",
          "This code is valid for 15 minutes.",
          "If you did not request this, please disregard this email.",
          "",
          "Warm regards,",
          "GetPYQ - BPUT University Academic Community"
        ];
        var emailBody = emailLines.join(String.fromCharCode(10));
        MailApp.sendEmail(rowEmail, subject, emailBody);
      } catch (mailErr) {
        Logger.log("Email dispatch note: " + mailErr.toString());
      }

      var maskedEmail = rowEmail.replace(/^(.)(.*)(@.*)$/, function(m, a, b, c) {
        var stars = "";
        for (var s = 0; s < b.length; s++) stars += "*";
        return a + stars + c;
      });

      return {
        success: true,
        message: "A 6-digit verification code has been dispatched to your email.",
        email: maskedEmail
      };
    }
  }

  return { error: "No student account matches this Email or BPUT Registration Number." };
}

// Verifies the 6-digit OTP code entered by the user
function handleVerifyOTP(data) {
  var sheet = getOrCreateSheet("Users");
  var colMap = getUsersColumnMap(sheet);
  var rows = sheet.getDataRange().getValues();

  var identifier = String(data.identifier || "").trim();
  var otp = String(data.otp || "").trim();

  if (!identifier) return { error: "Identifier is required." };
  if (!otp) return { error: "OTP code is required." };

  var cleanLower = identifier.toLowerCase();
  var cleanUpper = identifier.toUpperCase();

  for (var i = 1; i < rows.length; i++) {
    var rowSerial = String(rows[i][colMap.serialId] || "").trim().toUpperCase();
    var rowRegd = String(rows[i][colMap.regdNo] || "").trim().toUpperCase();
    var rowEmail = String(rows[i][colMap.email] || "").trim().toLowerCase();
    var storedOtp = String(rows[i][colMap.otpCode] || "").trim();
    var storedExpiry = Number(rows[i][colMap.otpExpiry] || 0);

    var isMatch = (rowEmail === cleanLower) || (rowRegd === cleanUpper) || (rowSerial === cleanUpper);
    if (isMatch) {
      if (storedOtp !== otp) {
        return { error: "Invalid OTP code. Please verify and try again." };
      }
      if (Date.now() > storedExpiry) {
        return { error: "This OTP code has expired. Please request a new verification code." };
      }
      return { success: true, message: "OTP verified successfully." };
    }
  }

  return { error: "User account not found." };
}

// Updates student's password after validating OTP
function handleResetPassword(data) {
  var sheet = getOrCreateSheet("Users");
  var colMap = getUsersColumnMap(sheet);
  var rows = sheet.getDataRange().getValues();

  var identifier = String(data.identifier || "").trim();
  var otp = String(data.otp || "").trim();
  var newPassword = String(data.newPassword || "");

  if (!identifier) return { error: "Identifier is required." };
  if (!otp) return { error: "OTP code is required." };
  if (!newPassword || newPassword.length < 6) return { error: "New password must be at least 6 characters." };

  var cleanLower = identifier.toLowerCase();
  var cleanUpper = identifier.toUpperCase();

  for (var i = 1; i < rows.length; i++) {
    var rowSerial = String(rows[i][colMap.serialId] || "").trim().toUpperCase();
    var rowRegd = String(rows[i][colMap.regdNo] || "").trim().toUpperCase();
    var rowEmail = String(rows[i][colMap.email] || "").trim().toLowerCase();
    var storedOtp = String(rows[i][colMap.otpCode] || "").trim();
    var storedExpiry = Number(rows[i][colMap.otpExpiry] || 0);

    var isMatch = (rowEmail === cleanLower) || (rowRegd === cleanUpper) || (rowSerial === cleanUpper);
    if (isMatch) {
      if (storedOtp !== otp) {
        return { error: "Invalid OTP code." };
      }
      if (Date.now() > storedExpiry) {
        return { error: "OTP code has expired. Please request a new one." };
      }

      sheet.getRange(i + 1, colMap.password + 1).setValue(newPassword);
      sheet.getRange(i + 1, colMap.otpCode + 1).setValue("");
      sheet.getRange(i + 1, colMap.otpExpiry + 1).setValue("");

      return {
        success: true,
        message: "Password updated successfully! You can now sign in with your new password."
      };
    }
  }

  return { error: "User account not found." };
}

// Retrieves all previous year question papers uploaded by a specific user.
// Filters primarily by exact studentId/userId column when recorded on the row,
// falling back to uploadedBy match only for legacy rows without studentId.
function handleGetUserUploads(data) {
  var sheet = getOrCreateSheet("Papers");
  var rows = sheet.getDataRange().getValues();
  if (rows.length <= 1) return [];

  var map = getPapersColumnMap(sheet);

  var searchName = String(data.name || "").trim().toLowerCase();
  var searchRegd = String(data.regdNo || "").trim().toLowerCase();
  var searchUserId = String(
    data.studentId || data.student_id || data.userId || data.user_id || ""
  ).trim().toLowerCase();

  var userPapers = [];

  for (var i = 1; i < rows.length; i++) {
    var pId = rows[i][map.pyqId];
    if (pId === undefined || pId === null || String(pId).trim() === "") continue;

    var formattedId = String(pId).trim();
    if (/^[0-9]{1,6}$/.test(formattedId)) {
      formattedId = ("000000" + formattedId).slice(-6);
    }

    var uploadedBy = map.uploadedBy !== -1 ? String(rows[i][map.uploadedBy] || "").trim() : "";
    var uploadedByLower = uploadedBy.toLowerCase();
    var rowUserIdOriginal = map.userId !== -1 ? String(rows[i][map.userId] || "").trim().toUpperCase() : "";
    var rowUserIdLower = rowUserIdOriginal.toLowerCase();

    var isMatch = false;
    if (rowUserIdLower) {
      // Primary filter: when studentId/userId is recorded on the paper row, match strictly by ID
      isMatch = Boolean(searchUserId) && rowUserIdLower === searchUserId;
    } else {
      // Legacy fallback only when row has no studentId
      if (searchUserId && uploadedByLower === searchUserId) isMatch = true;
      if (searchRegd && uploadedByLower.indexOf(searchRegd) !== -1) isMatch = true;
      if (searchName && uploadedByLower === searchName) isMatch = true;
    }

    if (isMatch) {
      var fId = map.fileID !== -1 ? String(rows[i][map.fileID] || "").trim() : "";
      var fName = map.fileName !== -1 ? String(rows[i][map.fileName] || "").trim() : "";
      var driveUrl = fId ? "https://drive.google.com/file/d/" + fId + "/view?usp=drive_link" : "";
      var rowVerified = map.isVerified !== -1 ? normalizeVerifiedFlag(rows[i][map.isVerified]) : false;

      userPapers.push({
        id: formattedId,
        pyqId: formattedId,
        paper: String(rows[i][map.paperName] || "").trim(),
        branch: String(rows[i][map.branch] || "").trim(),
        semester: String(rows[i][map.semester] || "").trim(),
        year: String(rows[i][map.academicYear] || "").trim(),
        exam_type: String(rows[i][map.paperType] || "").trim(),
        fileName: fName,
        file_name: fName,
        file_id: fId,
        fileId: fId,
        file_url: driveUrl,
        uploader_name: uploadedBy,
        uploadedBy: uploadedBy,
        uploaded_name: uploadedBy,
        userId: rowUserIdOriginal,
        user_id: rowUserIdOriginal,
        studentId: rowUserIdOriginal,
        student_id: rowUserIdOriginal,
        isVerified: rowVerified,
        is_verified: rowVerified,
        created_at: map.uploadTimestamp !== -1 ? String(rows[i][map.uploadTimestamp] || "") : "",
        upvotes: map.upvotes !== -1 ? Number(rows[i][map.upvotes] || 0) : 0,
        downloads: map.downloads !== -1 ? Number(rows[i][map.downloads] || 0) : 0,
        content_type: "application/pdf"
      });
    }
  }

  return userPapers;
}


