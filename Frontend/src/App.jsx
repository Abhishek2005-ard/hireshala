import { Component, lazy, Suspense, useEffect, useState } from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import PublicRoute from "./routes/PublicRoute";
import { Toaster } from "react-hot-toast";
import ScrollToTop from "./components/Common_ui/ScrollToTop";
import Loader from "./components/Common_ui/Loader/Loader";
import { tokenStorage } from "./utils/helper/tokenStorage";
import {
  hasStoredSessionHint,
  hydrateSessionFromCookie,
} from "./utils/helper/getTokenForPrivateApi";

// Lazy-loaded Portal Routers (Code Splitting & Performance Optimization)
const RecruiterRoute = lazy(() => import("./routes/RecruiterRoute"));
const RecruiterManageHiringRoute = lazy(() => import("./routes/RecruiterManageHiringRoute"));
const HrManagerRoute = lazy(() => import("./routes/HrManagerRoute"));
const AdminRouter = lazy(() => import("./routes/AdminRoute"));
const StudentPortalRoute = lazy(() => import("./routes/StudentPortalRoute"));

function RecruiterManageHiringRedirect() {
  const location = useLocation();
  const subPath = location.pathname.replace(/^\/recruiter-manage-hiring\/?/, "");
  const targetPath = subPath ? `/premium-hr-recruiter/${subPath}` : "/premium-hr-recruiter/dashboard";
  return <Navigate to={`${targetPath}${location.search}${location.hash}`} replace />;
}

function CandidateRedirect() {
  const location = useLocation();
  const subPath = location.pathname.replace(/^\/candidate\/?/i, "");
  const targetPath = subPath ? `/student/${subPath}` : "/student/dashboard";
  return <Navigate to={`${targetPath}${location.search}${location.hash}`} replace />;
}


class RouteErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F8FAFD] px-4">
          <div
            role="alert"
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-2xs space-y-4"
          >
            <h2 className="text-lg font-bold text-slate-900">
              Something went wrong
            </h2>
            <p className="text-sm text-slate-600">
              We could not load this page. Please reload to continue.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center rounded-xl bg-[#0052CC] hover:bg-[#0041a8] px-5 py-2.5 text-sm font-semibold text-white cursor-pointer transition-colors"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const PROTECTED_PORTAL_PREFIXES = [
  "/recruiter",
  "/premium-hr-recruiter",
  "/recruiter-manage-hiring",
  "/premium-job-manager",
  "/hr-manager",
  "/admin",
  "/student",
  "/candidate",
  "/my-profile",
  "/opportunities/explore-opprtunity",
  "/opportunities/explore-job",
];

const isProtectedPortalPath = (pathname = "") => {
  const normalized = pathname.toLowerCase();
  return PROTECTED_PORTAL_PREFIXES.some(
    (prefix) => normalized === prefix || normalized.startsWith(`${prefix}/`),
  );
};

function App() {
  const location = useLocation();
  const [isHydratingSession, setIsHydratingSession] = useState(
    () => !tokenStorage.hasToken() && hasStoredSessionHint(),
  );
  const [hydrationTransientError, setHydrationTransientError] = useState(false);

  useEffect(() => {
    if (!isHydratingSession) return;
    let active = true;
    void hydrateSessionFromCookie()
      .then((result) => {
        if (!active) return;
        const isTransientFailure =
          !result?.success &&
          result?.error?.code === "REFRESH_FAILED" &&
          isProtectedPortalPath(location.pathname);
        setHydrationTransientError(isTransientFailure);
      })
      .finally(() => {
        if (active) setIsHydratingSession(false);
      });
    return () => {
      active = false;
    };
  }, [isHydratingSession, location.pathname]);

  if (isHydratingSession) {
    return <Loader fullscreen />;
  }

  if (hydrationTransientError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFD] px-4">
        <div
          role="alert"
          className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-2xs space-y-4"
        >
          <h2 className="text-lg font-bold text-slate-900">
            Reconnecting to server
          </h2>
          <p className="text-sm text-slate-600">
            The server is temporarily unreachable. Retry to restore your session without signing in again.
          </p>
          <button
            type="button"
            onClick={() => {
              setHydrationTransientError(false);
              setIsHydratingSession(true);
            }}
            className="inline-flex items-center justify-center rounded-xl bg-[#0052CC] hover:bg-[#0041a8] px-5 py-2.5 text-sm font-semibold text-white cursor-pointer transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <ScrollToTop />

      <Routes>
        {/* Recruiter Routes */}
        <Route
          path="/recruiter/*"
          element={
            <Suspense fallback={<Loader fullscreen />}>
              <RecruiterRoute />
            </Suspense>
          }
        />
        <Route
          path="/premium-hr-recruiter/*"
          element={
            <Suspense fallback={<Loader fullscreen />}>
              <RecruiterManageHiringRoute />
            </Suspense>
          }
        />
        <Route path="/recruiter-manage-hiring/*" element={<RecruiterManageHiringRedirect />} />

        {/* Premium Job Manager Route */}
        <Route
          path="/premium-job-manager/*"
          element={
            <Suspense fallback={<Loader fullscreen />}>
              <HrManagerRoute />
            </Suspense>
          }
        />
        <Route
          path="/hr-manager/*"
          element={<Navigate to="/premium-job-manager" replace />}
        />

        {/* Admin Portal Route */}
        <Route
          path="/admin/*"
          element={
            <Suspense fallback={<Loader fullscreen />}>
              <AdminRouter />
            </Suspense>
          }
        />

        {/* Student / Candidate Portal Route */}
        <Route
          path="/student/*"
          element={
            <RouteErrorBoundary>
              <Suspense fallback={<Loader fullscreen />}>
                <StudentPortalRoute />
              </Suspense>
            </RouteErrorBoundary>
          }
        />

        <Route path="/candidate/*" element={<CandidateRedirect />} />
        <Route path="/Candidate/*" element={<CandidateRedirect />} />
        <Route path="/my-profile" element={<Navigate to="/student/profile" replace />} />
        <Route
          path="/opportunities/explore-opprtunity"
          element={<Navigate to="/student/opportunities/internship" replace />}
        />
        <Route
          path="/opportunities/explore-job"
          element={<Navigate to="/student/opportunities/job" replace />}
        />


        <Route path="/*" element={<PublicRoute />} />
      </Routes>

      <Toaster
        position="top-right"
        containerStyle={{ zIndex: 999999 }}
        toastOptions={{
          duration: 3000,
          style: {
            background: "#333",
            color: "#fff",
          },
        }}
      />
    </>
  );
}

export default App;
