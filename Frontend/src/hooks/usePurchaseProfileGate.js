import { useCallback, useRef, useState } from "react";
import toast from "react-hot-toast";
import { getCandidateProfile } from "../services/candidate/candidateServices";
import { tokenStorage } from "../utils/helper/tokenStorage";
import { normalizeProfile } from "./useCandidateProfile";

const PROFILE_CHECK_ERROR_MSG =
  "Unable to verify your profile completion status. Please try again.";

export function isProfileIncompleteError(errOrResponse) {
  if (!errOrResponse) return false;
  const status =
    errOrResponse?.response?.status ??
    errOrResponse?.error?.status ??
    errOrResponse?.status;
  const code =
    errOrResponse?.response?.data?.code ??
    errOrResponse?.error?.code ??
    errOrResponse?.data?.code ??
    errOrResponse?.code;
  return status === 403 && code === "PROFILE_INCOMPLETE";
}

/**
 * Reusable purchase gate hook that checks fresh candidate profile completion
 * only when an authenticated student triggers the final purchase action.
 *
 * - Unauthenticated public visitors are not gated as incomplete students.
 * - Authenticated students with `isComplete === false` are blocked and shown ProfileIncompleteModal.
 * - Failed or unknown profile checks fail closed (block payment, show retry feedback).
 */
export function usePurchaseProfileGate({
  fetchProfile = getCandidateProfile,
} = {}) {
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isCheckingProfile, setIsCheckingProfile] = useState(false);
  const [profileCheckError, setProfileCheckError] = useState("");
  const inFlightRef = useRef(null);

  const closeProfileModal = useCallback(() => {
    setIsProfileModalOpen(false);
  }, []);

  const ensureProfileComplete = useCallback(async () => {
    // Preserve public / unauthenticated guest flows.
    if (!tokenStorage.getToken()) {
      return { allowed: true, reason: "unauthenticated" };
    }

    if (inFlightRef.current) {
      return inFlightRef.current;
    }

    setProfileCheckError("");
    setIsCheckingProfile(true);

    const checkPromise = (async () => {
      try {
        const response = await fetchProfile();
        if (!response?.success) {
          const msg = response?.message || PROFILE_CHECK_ERROR_MSG;
          setProfileCheckError(msg);
          toast.error(msg);
          return { allowed: false, reason: "error", message: msg };
        }

        const normalized = normalizeProfile(response);
        if (!normalized.hasCompletionStatus) {
          setProfileCheckError(PROFILE_CHECK_ERROR_MSG);
          toast.error(PROFILE_CHECK_ERROR_MSG);
          return {
            allowed: false,
            reason: "unknown",
            message: PROFILE_CHECK_ERROR_MSG,
          };
        }

        if (!normalized.isComplete) {
          setIsProfileModalOpen(true);
          return { allowed: false, reason: "incomplete" };
        }

        return { allowed: true, reason: "complete" };
      } catch (err) {
        const msg =
          err?.response?.data?.message ||
          err?.message ||
          PROFILE_CHECK_ERROR_MSG;
        setProfileCheckError(msg);
        toast.error(msg);
        return { allowed: false, reason: "error", message: msg };
      } finally {
        setIsCheckingProfile(false);
        inFlightRef.current = null;
      }
    })();

    inFlightRef.current = checkPromise;
    return checkPromise;
  }, [fetchProfile]);

  const handleProfileGateError = useCallback((errOrResponse) => {
    if (isProfileIncompleteError(errOrResponse)) {
      setIsProfileModalOpen(true);
      return true;
    }
    return false;
  }, []);

  return {
    isProfileModalOpen,
    isCheckingProfile,
    profileCheckError,
    closeProfileModal,
    ensureProfileComplete,
    handleProfileGateError,
  };
}

export default usePurchaseProfileGate;
