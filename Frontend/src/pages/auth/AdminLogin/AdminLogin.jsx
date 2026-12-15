import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Mail, Lock, Eye, EyeOff } from "lucide-react";
import toast from "react-hot-toast";

import AdminLeftHero from "./components/AdminLeftHero";
import ForgotPassword from "../ForgotPassword/ForgotPassword";
import { adminLogin } from "../../../services/admin/admin-auth";
import { getRoleDashboard, getUserRole } from "../../../routes/authUtils";
import {
  clearAccountDeletedNotice,
  readAccountDeletedNotice,
} from "../../../utils/session/accountDeletionHandler";

export default function AdminLogin() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [errors, setErrors] = useState({ email: "", password: "" });
  const [accountRemovedMessage] = useState(() => readAccountDeletedNotice());

  useEffect(() => {
    if (!accountRemovedMessage) return undefined;
    clearAccountDeletedNotice();
    toast.error(accountRemovedMessage, {
      id: "account-deleted-toast",
      duration: 6000,
    });
    return undefined;
  }, [accountRemovedMessage]);

  useEffect(() => {
    // Anti-Google & Anti-Crawler Shield: ensures Google NEVER indexes or snippets this URL
    let metaRobots = document.querySelector('meta[name="robots"]');
    if (!metaRobots) {
      metaRobots = document.createElement("meta");
      metaRobots.setAttribute("name", "robots");
      document.head.appendChild(metaRobots);
    }
    metaRobots.setAttribute(
      "content",
      "noindex, nofollow, noarchive, nosnippet, noimageindex"
    );

    let metaGoogle = document.querySelector('meta[name="googlebot"]');
    if (!metaGoogle) {
      metaGoogle = document.createElement("meta");
      metaGoogle.setAttribute("name", "googlebot");
      document.head.appendChild(metaGoogle);
    }
    metaGoogle.setAttribute(
      "content",
      "noindex, nofollow, noarchive, nosnippet"
    );

    document.title = "System Control";

    return () => {
      metaRobots?.remove();
      metaGoogle?.remove();
    };
  }, []);

  const handleBack = () => {
    if (window.history.length > 2) {
      navigate(-1);
    } else {
      navigate("/");
    }
  };

  const validate = () => {
    let valid = true;
    const newErrors = { email: "", password: "" };

    if (!email.trim()) {
      newErrors.email = "Email address is required";
      valid = false;
    } else if (!/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(email)) {
      newErrors.email = "Enter a valid email address";
      valid = false;
    }

    if (!password) {
      newErrors.password = "Password is required";
      valid = false;
    } else if (password.length < 6) {
      newErrors.password = "Password must be at least 6 characters";
      valid = false;
    }

    setErrors(newErrors);
    return valid;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      const result = await adminLogin({ email: email.trim(), password });

      if (result.success) {
        const targetDashboard =
          getRoleDashboard(getUserRole()) || "/admin/dashboard";
        toast.success("Login successful! Welcome back.");
        await navigate(targetDashboard);
      } else {
        const errorMsg =
          result.error?.message ||
          result.message ||
          "Invalid email or password. Please try again.";
        toast.error(errorMsg);
      }
    } catch (err) {
      console.error("Admin login error:", err);
      toast.error("An unexpected error occurred. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full min-h-screen flex flex-col lg:flex-row bg-white font-inter selection:bg-blue-100 selection:text-blue-900">
      {/* ================= LEFT HERO PANEL ================= */}
      <AdminLeftHero />

      {/* ================= RIGHT FORM PANEL ================= */}
      <div className="w-full lg:w-[54%] xl:w-[58%] min-h-screen flex flex-col justify-center relative p-6 sm:p-12 lg:p-16 bg-white overflow-hidden">
        {/* Subtle decorative background gradient accent */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-blue-50/50 rounded-full blur-3xl pointer-events-none -z-0" />

        {/* Centered Back Arrow */}
        <div className="absolute top-6 sm:top-8 left-2 sm:left-[5%] z-20">
          <button
            type="button"
            onClick={handleBack}
            aria-label="Go back"
            className="group w-11 h-11 rounded-full flex items-center justify-center text-[#0A58D0] bg-white border border-slate-200 hover:border-[#0A58D0] hover:bg-blue-50/80 shadow-xs hover:shadow-md active:scale-95 transition-all cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5 transition-transform group-hover:-translate-x-0.5" strokeWidth={2.5} />
          </button>
        </div>

        {/* Center Content Container */}
        <div className="w-full max-w-[460px] mx-auto relative z-10 my-auto py-8 lg:py-0">
          {/* Header */}
          <div className="text-left mb-8">
            <h2 className="text-3xl sm:text-[36px] font-extrabold text-[#0F172A] tracking-tight leading-tight">
              Welcome Back!
            </h2>
            <p className="text-sm sm:text-[15px] text-[#4F84EB] mt-2 font-normal leading-relaxed">
              Sign in to access the Hireshala administration platform.
            </p>
          </div>

          {accountRemovedMessage && (
            <div
              role="alert"
              className="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
            >
              {accountRemovedMessage}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* EMAIL ADDRESS */}
            <div>
              <label
                htmlFor="admin-email"
                className="block text-sm font-semibold text-[#1E293B] mb-2"
              >
                Email Address
              </label>
              <div className="relative flex items-center">
                <Mail className="w-5 h-5 text-[#0A58D0] absolute left-4 pointer-events-none stroke-[1.8]" />
                <input
                  id="admin-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errors.email) setErrors((prev) => ({ ...prev, email: "" }));
                  }}
                  placeholder="Enter Your Email"
                  className={`w-full h-12 pl-12 pr-4 rounded-xl border bg-white text-sm text-[#0F172A] placeholder:text-[#8FA0BE] outline-none transition-all duration-200 shadow-[0_1px_2px_rgba(16,24,40,0.04)] ${errors.email
                    ? "border-rose-400 focus:border-rose-500 focus:ring-4 focus:ring-rose-100"
                    : "border-[#D5E0F5] hover:border-[#B5CBF4] focus:border-[#0A58D0] focus:ring-4 focus:ring-[#0A58D0]/12"
                    }`}
                />
              </div>
              {errors.email && (
                <p className="mt-1.5 text-xs text-rose-500 font-medium">{errors.email}</p>
              )}
            </div>

            {/* PASSWORD */}
            <div>
              <label
                htmlFor="admin-password"
                className="block text-sm font-semibold text-[#1E293B] mb-2"
              >
                Password
              </label>
              <div className="relative flex items-center">
                <Lock className="w-5 h-5 text-[#0A58D0] absolute left-4 pointer-events-none stroke-[1.8]" />
                <input
                  id="admin-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errors.password) setErrors((prev) => ({ ...prev, password: "" }));
                  }}
                  placeholder="Enter Your Password"
                  className={`w-full h-12 pl-12 pr-12 rounded-xl border bg-white text-sm text-[#0F172A] placeholder:text-[#8FA0BE] outline-none transition-all duration-200 shadow-[0_1px_2px_rgba(16,24,40,0.04)] ${errors.password
                    ? "border-rose-400 focus:border-rose-500 focus:ring-4 focus:ring-rose-100"
                    : "border-[#D5E0F5] hover:border-[#B5CBF4] focus:border-[#0A58D0] focus:ring-4 focus:ring-[#0A58D0]/12"
                    }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3.5 p-1 text-[#0A58D0] hover:text-[#0848AA] hover:bg-blue-50/70 rounded-md transition-all focus:outline-none cursor-pointer"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <EyeOff className="w-5 h-5 stroke-[1.8]" />
                  ) : (
                    <Eye className="w-5 h-5 stroke-[1.8]" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1.5 text-xs text-rose-500 font-medium">{errors.password}</p>
              )}
            </div>

            {/* FORGOT PASSWORD? LINK */}
            <div className="flex justify-end pt-0.5">
              <button
                type="button"
                onClick={() => setShowForgotPassword(true)}
                className="text-sm font-medium text-[#0A58D0] hover:text-[#0848AA] hover:underline transition-colors cursor-pointer"
              >
                Forgot Password?
              </button>
            </div>

            {/* LOG IN BUTTON */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-12 mt-3 rounded-xl bg-gradient-to-r from-[#0A58D0] to-[#094CC6] hover:from-[#094BBF] hover:to-[#083EAA] active:scale-[0.99] text-white font-semibold text-[15px] tracking-wide transition-all duration-200 shadow-[0_4px_14px_rgba(10,88,208,0.28)] hover:shadow-[0_6px_20px_rgba(10,88,208,0.36)] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                "Log In"
              )}
            </button>
          </form>
        </div>
      </div>

      {/* Forgot Password Modal */}
      {showForgotPassword && (
        <ForgotPassword
          isOpen={showForgotPassword}
          portal="admin"
          onClose={() => setShowForgotPassword(false)}
        />
      )}
    </div>
  );
}
