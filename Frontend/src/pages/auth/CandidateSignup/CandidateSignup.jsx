import  { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ShieldCheck, Mail, Lock, Eye, EyeOff } from "lucide-react";
import toast from "react-hot-toast";

import LeftPanel from "../CandidateLogin/components/LeftPanel";
import AuthInput from "../CandidateLogin/components/AuthInput";
import GoogleButton from "../CandidateLogin/components/GoogleButton";
import AuthDivider from "../CandidateLogin/components/AuthDivider";
import BackButton from "../CandidateLogin/components/BackButton";
import PrimaryButton from "../CandidateLogin/components/PrimaryButton";
import {
  validateEmail,
  validatePassword,
  validateConfirmPassword,
  validateName,
  setAuthMeta,
} from "../utils/authValidators";
import { sendOtpHandler } from "../../../services/constants/constantServices";
import { tokenStorage } from "../../../utils/helper/tokenStorage";

const NAME_MAX = 50;
const EMAIL_MAX = 100;
const PASSWORD_MAX = 50;

// single source of truth for the field rules
const computeErrors = ({ firstName, lastName, email, password, confirmPassword }) => ({
  firstName: validateName(firstName, "First Name"),
  lastName: validateName(lastName, "Last Name"),
  email: validateEmail(email, { maxLength: EMAIL_MAX }),
  password: validatePassword(password, { minLength: 8, maxLength: PASSWORD_MAX, strict: true }),
  confirmPassword: validateConfirmPassword(password, confirmPassword),
});

export default function CandidateSignup() {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [errors, setErrors] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const [touched, setTouched] = useState({});

  const navigate = useNavigate();

  useEffect(() => {
    setAuthMeta({
      title: "Candidate Registration | Hireshala",
      description:
        "Create your candidate account to connect with top tech companies and internships.",
    });
  }, []);

  const handleBlur = (field) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    runValidation(field);
  };

  // `overrides` carries the value just typed, since state hasn't updated yet
  const runValidation = (fieldKey, overrides = {}) => {
    const all = computeErrors({
      firstName: overrides.firstName ?? firstName,
      lastName: overrides.lastName ?? lastName,
      email: overrides.email ?? email,
      password: overrides.password ?? password,
      confirmPassword: overrides.confirmPassword ?? confirmPassword,
    });

    setErrors((prev) => (fieldKey ? { ...prev, [fieldKey]: all[fieldKey] } : all));
  };

  // strips anything that isn't a letter, space, apostrophe or hyphen
  const cleanName = (val) => val.replace(/[^a-zA-Z\s'-]/g, "").slice(0, NAME_MAX);

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validate all fields
    const newErrors = computeErrors({ firstName, lastName, email, password, confirmPassword });

    setErrors(newErrors);
    setTouched({
      firstName: true,
      lastName: true,
      email: true,
      password: true,
      confirmPassword: true,
    });

    // Stop if there are validation errors
    if (Object.values(newErrors).some((err) => err !== "")) {
      return;
    }

    setIsSubmitting(true);
    const normalizedEmail = email.trim().toLowerCase();
    const trimmedFirstName = firstName.trim();
    const trimmedLastName = lastName.trim();

    try {
      // Step 1: Send OTP before signup
      const otpResult = await sendOtpHandler(normalizedEmail, "REGISTER");

      if (!otpResult.success) {
        const errorMessage = otpResult.message || "Failed to send verification code";
        
        // Show email-specific error if it's about duplicate/existing email
        if (errorMessage.toLowerCase().includes("already") || 
            errorMessage.toLowerCase().includes("verified") ||
            errorMessage.toLowerCase().includes("exist")) {
          setErrors((prev) => ({ ...prev, email: errorMessage }));
        }
        
        toast.error(errorMessage);
        return;
      }

      // Store signup info for UI purposes
      tokenStorage.setCandidateSignupInfo(trimmedFirstName, trimmedLastName, normalizedEmail);

      // Store complete signup payload for verification page
      sessionStorage.setItem('pendingCandidateSignup', JSON.stringify({
        firstName: trimmedFirstName,
        lastName: trimmedLastName,
        email: normalizedEmail,
        password,
        confirmPassword,
      }));
      
      toast.success("Verification code sent! Please check your email.");
      await navigate("/student-signup/verify", { state: { email: normalizedEmail, fromSignup: true } });
      
    } catch (error) {
      console.error("❌ [CANDIDATE SIGNUP] Error:", error);
      
      const errorMessage = error?.response?.data?.message || 
                          error?.message || 
                          "An error occurred. Please try again.";
      
      // Handle email already exists error
      if (errorMessage.toLowerCase().includes("already") || 
          errorMessage.toLowerCase().includes("exist")) {
        setErrors((prev) => ({ ...prev, email: errorMessage }));
      }
      
      toast.error(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-dvh min-h-screen lg:h-screen lg:max-h-screen w-full flex-col bg-white lg:flex-row overflow-x-hidden lg:overflow-hidden">
      <LeftPanel widthClassName="w-full lg:w-1/2 min-h-[550px] sm:min-h-[650px] lg:min-h-screen" />

      <main className="relative z-10 flex w-full justify-center bg-white px-5 py-9 lg:w-1/2 lg:px-12 lg:py-10 lg:h-screen lg:overflow-y-auto rounded-t-[24px] lg:rounded-none -mt-[40px] lg:mt-0 border-t-[3px] border-t-[#0070FF] lg:border-t-0 shadow-[0_-8px_20px_rgba(0,0,0,0.1)] lg:shadow-none">
        <BackButton
          onClick={() => navigate(-1)}
          className="left-5 top-5 lg:left-12 lg:top-9"
        />

        <div className="w-full max-w-lg xl:max-w-[520px] mt-8 lg:mt-12 xl:mt-20">
          <h2 className="mb-2 text-2xl font-semibold text-slate-900 lg:text-3xl xl:text-4xl lg:mb-3">
            Create Candidate Account
          </h2>
          <p className="mb-5 text-sm leading-relaxed text-slate-500 lg:text-base lg:mb-7">
            Start Exploring Opportunities - It&apos;s Free
            <br />
            Join the community and start your professional journey today.
          </p>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4 lg:gap-5">
            <div className="grid grid-cols-1 gap-4 lg:gap-5 lg:grid-cols-2">
              <AuthInput
                id="firstName"
                label="FIRST NAME"
                value={firstName}
                onChange={(e) => {
                  const val = cleanName(e.target.value);
                  setFirstName(val);
                  if (touched.firstName) runValidation("firstName", { firstName: val });
                }}
                onBlur={() => handleBlur("firstName")}
                error={errors.firstName}
                placeholder="Enter First Name"
                roundedClassName="rounded-xl"
                maxLength={NAME_MAX}
              />
              <AuthInput
                id="lastName"
                label="LAST NAME"
                value={lastName}
                onChange={(e) => {
                  const val = cleanName(e.target.value);
                  setLastName(val);
                  if (touched.lastName) runValidation("lastName", { lastName: val });
                }}
                onBlur={() => handleBlur("lastName")}
                error={errors.lastName}
                placeholder="Enter Last Name"
                roundedClassName="rounded-xl"
                maxLength={NAME_MAX}
              />
            </div>

            <AuthInput
              id="email"
              label="EMAIL ADDRESS"
              icon={Mail}
              type="email"
              value={email}
              onChange={(e) => {
                const val = e.target.value.slice(0, EMAIL_MAX);
                setEmail(val);
                if (touched.email) runValidation("email", { email: val });
              }}
              onBlur={() => handleBlur("email")}
              error={errors.email}
              placeholder="Enter Your Email"
              roundedClassName="rounded-xl"
              maxLength={EMAIL_MAX}
            />

            <div className="grid grid-cols-1 gap-4 lg:gap-5 sm:grid-cols-2">
              <AuthInput
                id="password"
                label="PASSWORD"
                icon={Lock}
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => {
                  const val = e.target.value.slice(0, PASSWORD_MAX);
                  setPassword(val);
                  if (touched.password) runValidation("password", { password: val });
                }}
                onBlur={() => handleBlur("password")}
                error={errors.password}
                placeholder="Enter Your Password"
                roundedClassName="rounded-xl"
                maxLength={PASSWORD_MAX}
                rightElement={
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="flex items-center text-[#94A3B8] hover:text-[#334155] transition-colors p-1 cursor-pointer"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                }
              />

              <AuthInput
                id="confirmPassword"
                label="CONFIRM PASSWORD"
                icon={ShieldCheck}
                type={showConfirmPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => {
                  const val = e.target.value.slice(0, PASSWORD_MAX);
                  setConfirmPassword(val);
                  if (touched.confirmPassword)
                    runValidation("confirmPassword", { confirmPassword: val });
                }}
                onBlur={() => handleBlur("confirmPassword")}
                error={errors.confirmPassword}
                placeholder="Confirm Your Password"
                roundedClassName="rounded-xl"
                maxLength={PASSWORD_MAX}
                rightElement={
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                    className="flex items-center text-[#94A3B8] hover:text-[#334155] transition-colors p-1 cursor-pointer"
                  >
                    {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                }
              />
            </div>

            <PrimaryButton
              className="mt-3 lg:mt-4"
              gradientClassName="bg-[linear-gradient(180deg,#003996_0%,#005DF6_100%)]"
              disabled={isSubmitting}
              loading={isSubmitting}
            >
              SignUp
            </PrimaryButton>
          </form>

          <AuthDivider text="OR " className="my-7" />

          <GoogleButton />

          <p className="mt-5 pb-2 text-center text-sm lg:text-base text-slate-500">
            Already have an account?
            <Link
              to="/candidate-login"
              className="ml-1.5 font-semibold text-[#004AC6] hover:underline"
            >
              Log In
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}