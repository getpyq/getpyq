import React, { useState, useEffect, useRef } from "react";
import { useAuth } from "../context/AuthContext";
import { BRANCHES } from "../lib/constants";
import { toast } from "sonner";
import { motion, AnimatePresence } from "motion/react";
import {
  X,
  Mail,
  Lock,
  User as UserIcon,
  BookOpen,
  Hash,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  KeyRound,
  ArrowRight,
  ArrowLeft,
  ChevronDown,
  LogIn,
  UserPlus,
  RotateCw,
  ShieldCheck,
} from "lucide-react";

const INPUT_BASE =
  "w-full min-h-[44px] pl-10 pr-3.5 py-2.5 text-sm text-slate-900 bg-slate-50/80 border border-slate-200 rounded-xl placeholder:text-slate-400 hover:border-slate-300 focus:bg-white focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 outline-none transition-all";

export function AuthModal() {
  const {
    isAuthModalOpen,
    authModalMode,
    closeAuthModal,
    login,
    signup,
    sendOTP,
    resetPassword,
  } = useAuth();

  const [mode, setMode] = useState<"login" | "signup" | "forgot">("login");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // Login form state
  const [loginIdentifier, setLoginIdentifier] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);

  // Signup form state
  const [signupName, setSignupName] = useState("");
  const [signupBranch, setSignupBranch] = useState("CSE");
  const [signupRegdNo, setSignupRegdNo] = useState("");
  const [signupEmail, setSignupEmail] = useState("");
  const [signupPassword, setSignupPassword] = useState("");

  // Forgot password form state
  const [forgotStep, setForgotStep] = useState<"request" | "verify">("request");
  const [forgotIdentifier, setForgotIdentifier] = useState("");
  const [maskedEmail, setMaskedEmail] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [resendCooldown, setResendCooldown] = useState(0);

  const primaryInputRef = useRef<HTMLInputElement>(null);

  const clearFeedback = () => {
    if (errorMsg) setErrorMsg("");
    if (successMsg) setSuccessMsg("");
  };

  const switchMode = (nextMode: "login" | "signup" | "forgot") => {
    setMode(nextMode);
    setErrorMsg("");
    setSuccessMsg("");
    setShowPassword(false);
    setShowConfirmPassword(false);
    if (nextMode !== "forgot") {
      setForgotStep("request");
    }
  };

  // Sync mode when modal opens from context
  useEffect(() => {
    if (isAuthModalOpen) {
      setMode(authModalMode || "login");
      setErrorMsg("");
      setSuccessMsg("");
      setShowPassword(false);
      setShowConfirmPassword(false);
      if (authModalMode !== "forgot") {
        setForgotStep("request");
      }
    }
  }, [authModalMode, isAuthModalOpen]);

  // Body scroll lock & autofocus when modal is open
  useEffect(() => {
    if (!isAuthModalOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusTimer = window.setTimeout(() => {
      primaryInputRef.current?.focus();
    }, 120);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.clearTimeout(focusTimer);
    };
  }, [isAuthModalOpen, mode, forgotStep]);

  // Handle Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isAuthModalOpen && !loading) {
        closeAuthModal();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isAuthModalOpen, closeAuthModal, loading]);

  // Resend OTP countdown timer
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const identifier = loginIdentifier.trim();
    if (!identifier || !loginPassword) {
      setErrorMsg("Please enter your email or registration number and password.");
      return;
    }

    setErrorMsg("");
    setSuccessMsg("");
    setLoading(true);
    try {
      const signedInUser = await login(identifier, loginPassword, rememberMe);
      toast.success(`Welcome back, ${signedInUser.name}!`);
    } catch (err: any) {
      setErrorMsg(err.message || "Invalid credentials. Please check your details and try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = signupName.trim();
    const cleanRegd = signupRegdNo.trim().toUpperCase();
    const cleanEmail = signupEmail.trim().toLowerCase();

    if (!cleanName || !cleanRegd || !cleanEmail) {
      setErrorMsg("Please fill in all required fields.");
      return;
    }
    if (signupPassword.length < 6) {
      setErrorMsg("Password must be at least 6 characters long.");
      return;
    }

    setErrorMsg("");
    setSuccessMsg("");
    setLoading(true);
    try {
      const newUser = await signup({
        name: cleanName,
        branch: signupBranch,
        regdNo: cleanRegd,
        email: cleanEmail,
        password: signupPassword,
      });
      toast.success(`Account created! Welcome to GetPYQ, ${newUser.name}.`);
    } catch (err: any) {
      setErrorMsg(err.message || "Registration failed. Please verify your inputs and try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleRequestOTPSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const identifier = forgotIdentifier.trim();
    if (!identifier) {
      setErrorMsg("Please enter your registered email or BPUT registration number.");
      return;
    }

    setErrorMsg("");
    setSuccessMsg("");
    setLoading(true);
    try {
      const res = await sendOTP(identifier);
      setMaskedEmail(res.email || identifier);
      setSuccessMsg(res.message || "Verification code sent to your email.");
      setForgotStep("verify");
      setResendCooldown(30);
    } catch (err: any) {
      setErrorMsg(err.message || "Could not send verification code. Please check your details.");
    } finally {
      setLoading(false);
    }
  };

  const handleResendOTP = async () => {
    if (resendCooldown > 0 || loading) return;
    setErrorMsg("");
    setSuccessMsg("");
    setLoading(true);
    try {
      const res = await sendOTP(forgotIdentifier.trim());
      setMaskedEmail(res.email || forgotIdentifier.trim());
      setSuccessMsg(res.message || "A fresh 6-digit code has been sent.");
      setResendCooldown(30);
    } catch (err: any) {
      setErrorMsg(err.message || "Unable to resend OTP right now.");
    } finally {
      setLoading(false);
    }
  };

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    if (otpCode.trim().length < 6) {
      setErrorMsg("Please enter the complete 6-digit verification code.");
      return;
    }
    if (newPassword.length < 6) {
      setErrorMsg("New password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg("Passwords do not match. Please re-enter carefully.");
      return;
    }

    setLoading(true);
    try {
      const res = await resetPassword(forgotIdentifier.trim(), otpCode.trim(), newPassword);
      setSuccessMsg(res.message || "Password updated! Redirecting you to Sign In...");
      toast.success("Password reset successfully. Please sign in.");
      window.setTimeout(() => {
        setMode("login");
        setLoginIdentifier(forgotIdentifier.trim());
        setLoginPassword("");
        setForgotStep("request");
        setOtpCode("");
        setNewPassword("");
        setConfirmPassword("");
        setSuccessMsg("");
      }, 1300);
    } catch (err: any) {
      setErrorMsg(err.message || "Password reset failed. Please verify the OTP code.");
    } finally {
      setLoading(false);
    }
  };

  const signupPasswordValid = signupPassword.length >= 6;
  const resetPasswordValid = newPassword.length >= 6;
  const passwordsMatch =
    confirmPassword.length > 0 && newPassword === confirmPassword;
  const passwordsMismatch =
    confirmPassword.length > 0 && newPassword !== confirmPassword;

  return (
    <AnimatePresence>
      {isAuthModalOpen && (
        <motion.div
          key="auth-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/55 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget && !loading) closeAuthModal();
          }}
        >
          <motion.div
            key="auth-modal-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="auth-modal-title"
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-[460px] bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl shadow-slate-950/20 border border-slate-200/90 overflow-hidden flex flex-col max-h-[92vh] font-sans text-slate-900"
          >
            {/* Mobile bottom-sheet handle */}
            <div className="sm:hidden flex justify-center pt-2.5 pb-1 bg-emerald-50/40 shrink-0">
              <div className="w-10 h-1 rounded-full bg-slate-300/80" />
            </div>

            {/* Modal Header */}
            <div className="flex items-start justify-between gap-4 px-6 pt-4 sm:pt-5 pb-4 border-b border-slate-100 bg-gradient-to-b from-emerald-50/60 via-white to-white shrink-0">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-sm shadow-emerald-600/20 shrink-0">
                  {mode === "login" && <LogIn className="w-5 h-5" />}
                  {mode === "signup" && <UserPlus className="w-5 h-5" />}
                  {mode === "forgot" && <KeyRound className="w-5 h-5" />}
                </div>
                <div className="min-w-0">
                  <h2
                    id="auth-modal-title"
                    className="font-cabinet text-xl font-extrabold text-slate-900 tracking-tight leading-tight truncate"
                  >
                    {mode === "login" && "Welcome back"}
                    {mode === "signup" && "Join GetPYQ"}
                    {mode === "forgot" && "Reset your password"}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5 leading-snug">
                    {mode === "login" && "Sign in to upload papers & manage your archive"}
                    {mode === "signup" && "Create a student contributor account in seconds"}
                    {mode === "forgot" &&
                      (forgotStep === "request"
                        ? "Step 1 of 2 · Receive a 6-digit email OTP"
                        : "Step 2 of 2 · Verify OTP & set new password")}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={closeAuthModal}
                disabled={loading}
                aria-label="Close modal"
                className="w-9 h-9 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 active:scale-95 transition-all cursor-pointer shrink-0 disabled:opacity-50"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Segmented Mode Switcher (Sign In / Create Account) */}
            {mode !== "forgot" && (
              <div className="px-6 pt-4 shrink-0">
                <div
                  role="tablist"
                  aria-label="Authentication mode"
                  className="grid grid-cols-2 p-1 bg-slate-100/90 border border-slate-200/70 rounded-2xl relative"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === "login"}
                    onClick={() => switchMode("login")}
                    className={`relative z-10 min-h-[38px] py-2 px-3 text-xs font-semibold rounded-xl transition-colors cursor-pointer whitespace-nowrap ${
                      mode === "login"
                        ? "text-slate-900"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    {mode === "login" && (
                      <motion.span
                        layoutId="auth-mode-pill"
                        transition={{ type: "spring", stiffness: 460, damping: 34 }}
                        className="absolute inset-0 bg-white rounded-xl shadow-xs border border-slate-200/60 -z-10"
                      />
                    )}
                    Sign In
                  </button>

                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === "signup"}
                    onClick={() => switchMode("signup")}
                    className={`relative z-10 min-h-[38px] py-2 px-3 text-xs font-semibold rounded-xl transition-colors cursor-pointer whitespace-nowrap ${
                      mode === "signup"
                        ? "text-slate-900"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    {mode === "signup" && (
                      <motion.span
                        layoutId="auth-mode-pill"
                        transition={{ type: "spring", stiffness: 460, damping: 34 }}
                        className="absolute inset-0 bg-white rounded-xl shadow-xs border border-slate-200/60 -z-10"
                      />
                    )}
                    Create Account
                  </button>
                </div>
              </div>
            )}

            {/* Scrollable Body */}
            <div className="px-6 pt-4 pb-6 overflow-y-auto flex-1">
              {/* Alert / Status Messages */}
              <div aria-live="polite">
                <AnimatePresence mode="sync">
                  {errorMsg && (
                    <motion.div
                      key="auth-error"
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.18 }}
                      className="p-3 mb-4 text-xs font-medium text-rose-800 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2.5"
                    >
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                      <span className="leading-relaxed">{errorMsg}</span>
                    </motion.div>
                  )}

                  {successMsg && (
                    <motion.div
                      key="auth-success"
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.18 }}
                      className="p-3 mb-4 text-xs font-medium text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-xl flex items-start gap-2.5"
                    >
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                      <span className="leading-relaxed">{successMsg}</span>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <AnimatePresence mode="wait">
                {/* MODE 1: SIGN IN */}
                {mode === "login" && (
                  <motion.form
                    key="form-login"
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 8 }}
                    transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                    onSubmit={handleLoginSubmit}
                    className="space-y-4"
                  >
                    <div>
                      <label
                        htmlFor="auth-login-identifier"
                        className="block text-xs font-semibold text-slate-700 mb-1.5"
                      >
                        Email or BPUT Registration Number
                      </label>
                      <div className="relative">
                        <input
                          ref={primaryInputRef}
                          id="auth-login-identifier"
                          type="text"
                          required
                          autoComplete="username"
                          placeholder="rahul@example.com or 2101201045"
                          value={loginIdentifier}
                          onChange={(e) => {
                            clearFeedback();
                            setLoginIdentifier(e.target.value);
                          }}
                          className={INPUT_BASE}
                        />
                        <UserIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label
                          htmlFor="auth-login-password"
                          className="block text-xs font-semibold text-slate-700"
                        >
                          Password
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            setForgotIdentifier(loginIdentifier);
                            switchMode("forgot");
                          }}
                          className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 hover:underline cursor-pointer"
                        >
                          Forgot password?
                        </button>
                      </div>
                      <div className="relative">
                        <input
                          id="auth-login-password"
                          type={showPassword ? "text" : "password"}
                          required
                          autoComplete="current-password"
                          placeholder="Enter your password"
                          value={loginPassword}
                          onChange={(e) => {
                            clearFeedback();
                            setLoginPassword(e.target.value);
                          }}
                          className={`${INPUT_BASE} pr-11`}
                        />
                        <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <button
                          type="button"
                          onClick={() => setShowPassword((p) => !p)}
                          aria-label={showPassword ? "Hide password" : "Show password"}
                          className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-200/50 transition-colors cursor-pointer"
                        >
                          {showPassword ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-0.5">
                      <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={rememberMe}
                          onChange={(e) => setRememberMe(e.target.checked)}
                          className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500/30 accent-emerald-600 cursor-pointer"
                        />
                        <span>Remember me on this device</span>
                      </label>
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full min-h-[44px] py-2.5 px-5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-full shadow-md shadow-emerald-600/20 active:scale-[0.99] transition-all flex items-center justify-center gap-2 disabled:opacity-55 cursor-pointer"
                    >
                      {loading ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          <span>Signing In...</span>
                        </>
                      ) : (
                        <>
                          <span>Sign In</span>
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                      <span>New to GetPYQ?</span>
                      <button
                        type="button"
                        onClick={() => switchMode("signup")}
                        className="font-semibold text-emerald-700 hover:text-emerald-800 hover:underline cursor-pointer"
                      >
                        Create contributor account →
                      </button>
                    </div>
                  </motion.form>
                )}

                {/* MODE 2: CREATE ACCOUNT */}
                {mode === "signup" && (
                  <motion.form
                    key="form-signup"
                    initial={{ opacity: 0, x: 8 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -8 }}
                    transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                    onSubmit={handleSignupSubmit}
                    className="space-y-3.5"
                  >
                    <div>
                      <label
                        htmlFor="auth-signup-name"
                        className="block text-xs font-semibold text-slate-700 mb-1"
                      >
                        Full Name <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative">
                        <input
                          ref={primaryInputRef}
                          id="auth-signup-name"
                          type="text"
                          required
                          autoComplete="name"
                          placeholder="e.g. Rahul Sharma"
                          value={signupName}
                          onChange={(e) => {
                            clearFeedback();
                            setSignupName(e.target.value);
                          }}
                          className={INPUT_BASE}
                        />
                        <UserIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label
                          htmlFor="auth-signup-regd"
                          className="block text-xs font-semibold text-slate-700 mb-1"
                        >
                          BPUT Regd. No. <span className="text-rose-500">*</span>
                        </label>
                        <div className="relative">
                          <input
                            id="auth-signup-regd"
                            type="text"
                            required
                            autoComplete="off"
                            placeholder="2101201045"
                            value={signupRegdNo}
                            onChange={(e) => {
                              clearFeedback();
                              setSignupRegdNo(e.target.value);
                            }}
                            className={`${INPUT_BASE} font-mono uppercase`}
                          />
                          <Hash className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="auth-signup-branch"
                          className="block text-xs font-semibold text-slate-700 mb-1"
                        >
                          Branch <span className="text-rose-500">*</span>
                        </label>
                        <div className="relative">
                          <select
                            id="auth-signup-branch"
                            required
                            value={signupBranch}
                            onChange={(e) => {
                              clearFeedback();
                              setSignupBranch(e.target.value);
                            }}
                            className={`${INPUT_BASE} pr-9 appearance-none cursor-pointer`}
                          >
                            {BRANCHES.map((b) => (
                              <option key={b} value={b}>
                                {b}
                              </option>
                            ))}
                          </select>
                          <BookOpen className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        </div>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="auth-signup-email"
                        className="block text-xs font-semibold text-slate-700 mb-1"
                      >
                        Email Address <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative">
                        <input
                          id="auth-signup-email"
                          type="email"
                          required
                          autoComplete="email"
                          placeholder="rahul@example.com"
                          value={signupEmail}
                          onChange={(e) => {
                            clearFeedback();
                            setSignupEmail(e.target.value);
                          }}
                          className={`${INPUT_BASE} lowercase`}
                        />
                        <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                      <p className="mt-1 text-[11px] text-slate-500">
                        Used for password recovery OTPs. You can sign in using your email or Regd. No.
                      </p>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label
                          htmlFor="auth-signup-password"
                          className="block text-xs font-semibold text-slate-700"
                        >
                          Password <span className="text-rose-500">*</span>
                        </label>
                        {signupPassword.length > 0 && (
                          <span
                            className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
                              signupPasswordValid ? "text-emerald-700" : "text-amber-700"
                            }`}
                          >
                            {signupPasswordValid ? (
                              <>
                                <CheckCircle2 className="w-3 h-3" />
                                <span>Ready</span>
                              </>
                            ) : (
                              <span>{6 - signupPassword.length} more chars needed</span>
                            )}
                          </span>
                        )}
                      </div>
                      <div className="relative">
                        <input
                          id="auth-signup-password"
                          type={showPassword ? "text" : "password"}
                          required
                          minLength={6}
                          autoComplete="new-password"
                          placeholder="Create a password (min 6 chars)"
                          value={signupPassword}
                          onChange={(e) => {
                            clearFeedback();
                            setSignupPassword(e.target.value);
                          }}
                          className={`${INPUT_BASE} pr-11`}
                        />
                        <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <button
                          type="button"
                          onClick={() => setShowPassword((p) => !p)}
                          aria-label={showPassword ? "Hide password" : "Show password"}
                          className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-200/50 transition-colors cursor-pointer"
                        >
                          {showPassword ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full min-h-[44px] mt-1 py-2.5 px-5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-full shadow-md shadow-emerald-600/20 active:scale-[0.99] transition-all flex items-center justify-center gap-2 disabled:opacity-55 cursor-pointer"
                    >
                      {loading ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          <span>Creating Account...</span>
                        </>
                      ) : (
                        <>
                          <span>Create Contributor Account</span>
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                      <span>Already registered?</span>
                      <button
                        type="button"
                        onClick={() => switchMode("login")}
                        className="font-semibold text-emerald-700 hover:text-emerald-800 hover:underline cursor-pointer"
                      >
                        Sign In instead →
                      </button>
                    </div>
                  </motion.form>
                )}

                {/* MODE 3: FORGOT PASSWORD */}
                {mode === "forgot" && (
                  <motion.div
                    key={`form-forgot-${forgotStep}`}
                    initial={{ opacity: 0, x: 8 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -8 }}
                    transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                  >
                    {/* Step Progress Bar */}
                    <div className="flex items-center gap-2 mb-4">
                      <div className="h-1.5 flex-1 rounded-full bg-emerald-600" />
                      <div
                        className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${
                          forgotStep === "verify" ? "bg-emerald-600" : "bg-slate-200"
                        }`}
                      />
                    </div>

                    {forgotStep === "request" ? (
                      <form onSubmit={handleRequestOTPSubmit} className="space-y-4">
                        <p className="text-xs text-slate-600 leading-relaxed">
                          Enter your registered email address or BPUT registration number. We will send a 6-digit verification code to reset your password.
                        </p>

                        <div>
                          <label
                            htmlFor="auth-forgot-identifier"
                            className="block text-xs font-semibold text-slate-700 mb-1.5"
                          >
                            Email or BPUT Registration Number
                          </label>
                          <div className="relative">
                            <input
                              ref={primaryInputRef}
                              id="auth-forgot-identifier"
                              type="text"
                              required
                              autoComplete="username"
                              placeholder="rahul@example.com or 2101201045"
                              value={forgotIdentifier}
                              onChange={(e) => {
                                clearFeedback();
                                setForgotIdentifier(e.target.value);
                              }}
                              className={INPUT_BASE}
                            />
                            <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          </div>
                        </div>

                        <button
                          type="submit"
                          disabled={loading}
                          className="w-full min-h-[44px] py-2.5 px-5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-full shadow-md shadow-emerald-600/20 active:scale-[0.99] transition-all flex items-center justify-center gap-2 disabled:opacity-55 cursor-pointer"
                        >
                          {loading ? (
                            <>
                              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                              <span>Sending OTP...</span>
                            </>
                          ) : (
                            <>
                              <span>Send Verification Code</span>
                              <ArrowRight className="w-4 h-4" />
                            </>
                          )}
                        </button>

                        <div className="pt-2 border-t border-slate-100 text-center">
                          <button
                            type="button"
                            onClick={() => switchMode("login")}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                          >
                            <ArrowLeft className="w-3.5 h-3.5" />
                            <span>Back to Sign In</span>
                          </button>
                        </div>
                      </form>
                    ) : (
                      <form onSubmit={handleResetPasswordSubmit} className="space-y-3.5">
                        <div className="p-3 bg-slate-50 border border-slate-200/80 rounded-xl flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-slate-800">
                              Code sent to{" "}
                              <span className="font-mono text-emerald-700 break-all">
                                {maskedEmail}
                              </span>
                            </p>
                            <p className="text-[11px] text-slate-500 mt-0.5">
                              Expires in 15 minutes
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              clearFeedback();
                              setForgotStep("request");
                            }}
                            className="text-xs font-semibold text-emerald-700 hover:underline shrink-0 cursor-pointer"
                          >
                            Change
                          </button>
                        </div>

                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <label
                              htmlFor="auth-forgot-otp"
                              className="block text-xs font-semibold text-slate-700"
                            >
                              6-Digit OTP Code
                            </label>
                            <button
                              type="button"
                              onClick={handleResendOTP}
                              disabled={resendCooldown > 0 || loading}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:text-emerald-800 disabled:text-slate-400 cursor-pointer disabled:cursor-not-allowed"
                            >
                              <RotateCw className="w-3 h-3" />
                              <span>
                                {resendCooldown > 0
                                  ? `Resend in ${resendCooldown}s`
                                  : "Resend OTP"}
                              </span>
                            </button>
                          </div>
                          <input
                            ref={primaryInputRef}
                            id="auth-forgot-otp"
                            type="text"
                            inputMode="numeric"
                            autoComplete="one-time-code"
                            required
                            maxLength={6}
                            placeholder="••••••"
                            value={otpCode}
                            onChange={(e) => {
                              clearFeedback();
                              setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6));
                            }}
                            className="w-full min-h-[48px] px-4 py-2.5 text-center text-xl tracking-[0.45em] font-mono font-bold text-slate-900 bg-slate-50/80 border border-slate-200 rounded-xl placeholder:text-slate-300 focus:bg-white focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 outline-none transition-all"
                          />
                        </div>

                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <label
                              htmlFor="auth-forgot-newpass"
                              className="block text-xs font-semibold text-slate-700"
                            >
                              New Password
                            </label>
                            {newPassword.length > 0 && (
                              <span
                                className={`text-[11px] font-semibold ${
                                  resetPasswordValid ? "text-emerald-700" : "text-amber-700"
                                }`}
                              >
                                {resetPasswordValid
                                  ? "Min 6 chars met"
                                  : `${6 - newPassword.length} more chars`}
                              </span>
                            )}
                          </div>
                          <div className="relative">
                            <input
                              id="auth-forgot-newpass"
                              type={showPassword ? "text" : "password"}
                              required
                              minLength={6}
                              autoComplete="new-password"
                              placeholder="Min 6 characters"
                              value={newPassword}
                              onChange={(e) => {
                                clearFeedback();
                                setNewPassword(e.target.value);
                              }}
                              className={`${INPUT_BASE} pr-11`}
                            />
                            <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <button
                              type="button"
                              onClick={() => setShowPassword((p) => !p)}
                              aria-label={showPassword ? "Hide password" : "Show password"}
                              className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-200/50 transition-colors cursor-pointer"
                            >
                              {showPassword ? (
                                <EyeOff className="w-4 h-4" />
                              ) : (
                                <Eye className="w-4 h-4" />
                              )}
                            </button>
                          </div>
                        </div>

                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <label
                              htmlFor="auth-forgot-confirmpass"
                              className="block text-xs font-semibold text-slate-700"
                            >
                              Confirm New Password
                            </label>
                            {passwordsMatch && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                                <CheckCircle2 className="w-3 h-3" />
                                <span>Matches</span>
                              </span>
                            )}
                            {passwordsMismatch && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600">
                                <AlertCircle className="w-3 h-3" />
                                <span>Doesn&apos;t match</span>
                              </span>
                            )}
                          </div>
                          <div className="relative">
                            <input
                              id="auth-forgot-confirmpass"
                              type={showConfirmPassword ? "text" : "password"}
                              required
                              minLength={6}
                              autoComplete="new-password"
                              placeholder="Re-enter new password"
                              value={confirmPassword}
                              onChange={(e) => {
                                clearFeedback();
                                setConfirmPassword(e.target.value);
                              }}
                              className={`${INPUT_BASE} pr-11`}
                            />
                            <ShieldCheck className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <button
                              type="button"
                              onClick={() => setShowConfirmPassword((p) => !p)}
                              aria-label={
                                showConfirmPassword ? "Hide confirm password" : "Show confirm password"
                              }
                              className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-200/50 transition-colors cursor-pointer"
                            >
                              {showConfirmPassword ? (
                                <EyeOff className="w-4 h-4" />
                              ) : (
                                <Eye className="w-4 h-4" />
                              )}
                            </button>
                          </div>
                        </div>

                        <button
                          type="submit"
                          disabled={loading}
                          className="w-full min-h-[44px] py-2.5 px-5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-full shadow-md shadow-emerald-600/20 active:scale-[0.99] transition-all flex items-center justify-center gap-2 disabled:opacity-55 cursor-pointer"
                        >
                          {loading ? (
                            <>
                              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                              <span>Updating Password...</span>
                            </>
                          ) : (
                            <>
                              <span>Reset Password</span>
                              <ArrowRight className="w-4 h-4" />
                            </>
                          )}
                        </button>

                        <div className="pt-2 border-t border-slate-100 text-center">
                          <button
                            type="button"
                            onClick={() => switchMode("login")}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                          >
                            <ArrowLeft className="w-3.5 h-3.5" />
                            <span>Back to Sign In</span>
                          </button>
                        </div>
                      </form>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
