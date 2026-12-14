import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Mail, Lock, Eye, EyeOff } from "lucide-react";
import toast from "react-hot-toast";
import LeftPanel from "./components/LeftPanel";
import AuthInput from "./components/AuthInput";
import GoogleButton from "./components/GoogleButton";
import AuthDivider from "./components/AuthDivider";
import BackButton from "./components/BackButton";
import PrimaryButton from "./components/PrimaryButton";
import ForgotPassword from "../ForgotPassword/ForgotPassword";
import { candidateLogin } from "../../../services/candidate/candidate-auth/candidate-authentication";
import {
  validateEmail,
  validatePassword,
} from "../../../utils/helper/validation";
import { handleCandidateLoginRedirect } from "../../../utils/helper/candidateLoginRedirect";
import { useApiError } from "../../../hooks/useApiError";

const EMAIL_MAX = 100;
const PASSWORD_MAX = 50;

function CandidateLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [errors, setErrors] = useState({
    email: "",
    password: "",
  });

  const [touched, setTouched] = useState({
    email: false,
    password: false,
  });

  const navigate = useNavigate();
  //I called the api-error hook
  const { handleError } = useApiError();

  const handleEmailChange = (e) => {
    const val = e.target.value.slice(0, EMAIL_MAX);
    setEmail(val);
    if (touched.email || errors.email) {
      setErrors((prev) => ({
        ...prev,
        email: validateEmail(val, { maxLength: EMAIL_MAX }),
      }));
    }
  };

  const handlePasswordChange = (e) => {
    const val = e.target.value.slice(0, PASSWORD_MAX);
    setPassword(val);
    if (touched.password || errors.password) {
      setErrors((prev) => ({
        ...prev,
        password: validatePassword(val, {
          minLength: 6,
          maxLength: PASSWORD_MAX,
        }),
      }));
    }
  };

  const handleEmailBlur = () => {
    setTouched((prev) => ({ ...prev, email: true }));
    setErrors((prev) => ({
      ...prev,
      email: validateEmail(email, { maxLength: EMAIL_MAX }),
    }));
  };

  const handlePasswordBlur = () => {
    setTouched((prev) => ({ ...prev, password: true }));
    setErrors((prev) => ({
      ...prev,
      password: validatePassword(password, {
        minLength: 6,
        maxLength: PASSWORD_MAX,
      }),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const emailErr = validateEmail(email, { maxLength: EMAIL_MAX });
    const passwordErr = validatePassword(password, {
      minLength: 6,
      maxLength: PASSWORD_MAX,
    });

    setTouched({ email: true, password: true });
    setErrors({ email: emailErr, password: passwordErr });

    if (emailErr || passwordErr) {
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await candidateLogin({ email, password });

      if (response.success) {
        toast.success("Login successful!");
        await handleCandidateLoginRedirect(navigate, response);
      } else {
        // Use the hook to handle errors programmatically
        const errorInfo = handleError(
          response.originalError || new Error(response.message),
          {
            showToast: false, // Suppress automatic toast to handle manually
          },
        );

        let errorMessage =
          response.message || "Invalid email or password. Please try again.";

        if (Array.isArray(errorMessage)) {
          errorMessage = errorMessage.join(", ");
        } else if (typeof errorMessage !== "string") {
          errorMessage = "Invalid email or password. Please try again.";
        }
        if (errorMessage.includes("verify")) {
          setErrors((prev) => ({
            ...prev,
            email:
              "Please verify your email first. Check your inbox for the OTP.",
          }));
          toast.error("Please verify your email first.");
        } else if (errorMessage.includes("disabled")) {
          setErrors((prev) => ({
            ...prev,
            email: "Your account has been disabled. Please contact support.",
          }));
          toast.error("Your account has been disabled.");
        } else {
          setErrors((prev) => ({
            ...prev,
            email: errorMessage,
          }));
          toast.error(errorMessage);
        }
      }
    } catch (error) {
      // Handle API errors from the catch block
      const errorInfo = handleError(error, {
        showToast: true, // Show error automatically
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="flex min-h-dvh min-h-screen lg:h-screen lg:max-h-screen w-full flex-col bg-white lg:flex-row overflow-x-hidden lg:overflow-hidden"
      style={{
        fontFamily:
          "'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
      }}
    >
      <LeftPanel widthClassName="w-full lg:w-1/2 min-h-[550px] sm:min-h-[650px] lg:min-h-screen" />

      <main className="relative z-10 flex w-full justify-center bg-white px-5 py-7 sm:py-8 lg:w-1/2 lg:px-12 lg:py-8 xl:py-10 lg:h-screen lg:overflow-y-auto rounded-t-[24px] lg:rounded-none -mt-[40px] lg:mt-0 border-t-[3px] border-t-[#0070FF] lg:border-t-0 shadow-[0_-8px_20px_rgba(0,0,0,0.1)] lg:shadow-none">
        <BackButton
          onClick={() => navigate("/")}
          className="left-5 top-5 lg:left-12 lg:top-8"
        />

        <div className="w-full max-w-lg xl:max-w-[520px] mt-10 sm:mt-12 lg:mt-12 xl:mt-16">
          <h2 className="mb-1 text-2xl font-semibold text-slate-900 lg:text-3xl xl:text-4xl lg:mb-2">
            Welcome Candidate
          </h2>
          <p className="mb-4 font-['Inter'] font-normal text-sm leading-relaxed tracking-normal align-middle text-slate-500 lg:text-base lg:mb-5">
            Every Great Career Begins with One Click. <br />
            Login to explore new opportunities at Hireshala platform.
          </p>

          <form
            onSubmit={handleSubmit}
            className="flex flex-col gap-2.5 lg:gap-4"
          >
            <AuthInput
              id="email"
              label="EMAIL ADDRESS"
              icon={Mail}
              type="email"
              value={email}
              onChange={handleEmailChange}
              onBlur={handleEmailBlur}
              error={errors.email}
              placeholder="Enter Your Email"
              autoComplete="email"
              maxLength={EMAIL_MAX}
            />

            <div className="flex flex-col gap-1">
              <AuthInput
                id="password"
                label="PASSWORD"
                icon={Lock}
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={handlePasswordChange}
                onBlur={handlePasswordBlur}
                error={errors.password}
                placeholder="Enter Your Password"
                autoComplete="current-password"
                maxLength={PASSWORD_MAX}
                rightElement={
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    className="flex items-center text-[#94A3B8] hover:text-[#334155] transition-colors p-1 cursor-pointer"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                }
              />
              <div className="flex justify-end pt-0.5">
                <button
                  type="button"
                  onClick={() => setShowForgotPassword(true)}
                  className="text-[11px] font-semibold text-[#2563EB] hover:text-[#1d46b0] hover:underline transition-colors cursor-pointer font-inter uppercase tracking-wider"
                >
                  FORGOT PASSWORD?
                </button>
              </div>
            </div>

            <PrimaryButton
              className="mt-1 lg:mt-3"
              gradientClassName="bg-[linear-gradient(180deg,#003996_0%,#005DF6_100%)]"
              disabled={isSubmitting}
              loading={isSubmitting}
            >
              Log In
            </PrimaryButton>
          </form>

          <AuthDivider text="OR" className="my-3 lg:my-4" />

          <div className="relative z-20">
            <GoogleButton />
          </div>

          <p className="mt-3 text-center text-sm lg:text-base text-slate-500 lg:mt-5">
            Don&apos;t have an account?
            <Link
              to="/candidate-signup"
              className="ml-1.5 font-semibold text-[#004AC6] hover:underline font-inter"
            >
              SignUp
            </Link>
          </p>
        </div>
      </main>

      {showForgotPassword && (
        <ForgotPassword
          portal="candidate"
          onClose={() => setShowForgotPassword(false)}
        />
      )}
    </div>
  );
}

export default CandidateLogin;