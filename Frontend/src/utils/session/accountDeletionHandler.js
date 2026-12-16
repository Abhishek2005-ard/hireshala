import toast from "react-hot-toast";
import { clearAuthStorage } from "../helper/storageHelper";
import { tokenStorage } from "../helper/tokenStorage";
import { normalizeRole, isManagerRole } from "../helper/roleUtils";
import { ADMIN_LOGIN_ROUTE } from "../helper/recruiterBasePath";
import { stopTokenExpirationWatcher } from "./tokenExpirationHandler";

export const ACCOUNT_DELETED_CODE = "ACCOUNT_DELETED";
export const RECRUITER_DELETED_CODE = "RECRUITER_ACCOUNT_DELETED";
export const ACCOUNT_DELETED_MESSAGE =
  "This account has been removed. Please contact the HireShala support team.";

const ACCOUNT_DELETED_NOTICE_KEY = "hireshala:account-deleted-notice";

let isRedirectingForDeletion = false;

if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
  window.addEventListener("hireshala:auth-set", () => {
    isRedirectingForDeletion = false;
  });
}

export const isDeletedAccountPayload = ({ code, message, status } = {}) => {
  if (code === ACCOUNT_DELETED_CODE || code === RECRUITER_DELETED_CODE) {
    return true;
  }
  return (
    status === 403 &&
    typeof message === "string" &&
    message.trim() === ACCOUNT_DELETED_MESSAGE
  );
};

export const isDeletedAccountError = (error) => {
  if (!error) return false;
  const status =
    error?.response?.status ?? error?.error?.status ?? error?.status;
  const code =
    error?.response?.data?.code ?? error?.error?.code ?? error?.code;
  const message =
    error?.response?.data?.message ?? error?.error?.message ?? error?.message;
  return isDeletedAccountPayload({ code, message, status });
};

export const persistAccountDeletedNotice = (
  message = ACCOUNT_DELETED_MESSAGE,
) => {
  try {
    if (typeof sessionStorage !== "undefined") {
      sessionStorage.setItem(ACCOUNT_DELETED_NOTICE_KEY, message);
    }
  } catch {
    // Ignore sessionStorage failures in restricted environments
  }
};

export const readAccountDeletedNotice = () => {
  try {
    if (typeof sessionStorage === "undefined") return "";
    return sessionStorage.getItem(ACCOUNT_DELETED_NOTICE_KEY) || "";
  } catch {
    return "";
  }
};

export const clearAccountDeletedNotice = () => {
  try {
    if (typeof sessionStorage !== "undefined") {
      sessionStorage.removeItem(ACCOUNT_DELETED_NOTICE_KEY);
    }
  } catch {
    // Ignore sessionStorage failures
  }
};

export const resolveDeletedAccountLoginPath = () => {
  const path = typeof window !== "undefined" ? window.location?.pathname || "" : "";
  const role =
    typeof localStorage !== "undefined"
      ? String(localStorage.getItem("userRole") || "").toLowerCase()
      : "";

  if (
    path.startsWith("/admin") ||
    path.startsWith("/premium-job-manager") ||
    role === "admin" ||
    normalizeRole(role) === "subadmin" ||
    isManagerRole(role)
  ) {
    return ADMIN_LOGIN_ROUTE;
  }

  if (
    path.startsWith("/premium-hr-recruiter") ||
    path.startsWith("/recruiter-manage-hiring") ||
    role === "managed_hiring_recruiter" ||
    role === "managed_recruiter"
  ) {
    return ADMIN_LOGIN_ROUTE;
  }

  if (
    path.startsWith("/recruiter") ||
    role === "recruiter" ||
    role === "employer" ||
    role === "company"
  ) {
    return "/recruiter-login";
  }

  if (
    path.startsWith("/student") ||
    path.startsWith("/candidate") ||
    role === "candidate" ||
    role === "student"
  ) {
    return "/candidate-login";
  }

  return "/recruiter-login";
};

export const resetAccountDeletionRedirectState = () => {
  isRedirectingForDeletion = false;
};

export const handleAccountDeletedSession = ({
  redirectPath,
  onBeforeClear,
} = {}) => {
  const targetPath = redirectPath || resolveDeletedAccountLoginPath();

  onBeforeClear?.();
  stopTokenExpirationWatcher();
  tokenStorage.removeToken();
  clearAuthStorage();
  persistAccountDeletedNotice(ACCOUNT_DELETED_MESSAGE);
  toast.error(ACCOUNT_DELETED_MESSAGE, {
    id: "account-deleted-toast",
    duration: 6000,
  });

  if (typeof window === "undefined") {
    return targetPath;
  }

  const currentPath = window.location?.pathname || "";
  if (
    !isRedirectingForDeletion &&
    currentPath !== targetPath &&
    typeof window.location?.replace === "function"
  ) {
    isRedirectingForDeletion = true;
    window.location.replace(targetPath);
  }

  return targetPath;
};
