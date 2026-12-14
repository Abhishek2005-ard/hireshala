import { lazy, Suspense, useEffect, useState } from "react";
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


function App() {
  const [isHydratingSession, setIsHydratingSession] = useState(
    () => !tokenStorage.hasToken() && hasStoredSessionHint(),
  );

  useEffect(() => {
    if (!isHydratingSession) return;
    let active = true;
    void hydrateSessionFromCookie().finally(() => {
      if (active) setIsHydratingSession(false);
    });
    return () => {
      active = false;
    };
  }, [isHydratingSession]);

  if (isHydratingSession) {
    return <Loader fullscreen />;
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
            <Suspense fallback={<Loader fullscreen />}>
              <StudentPortalRoute />
            </Suspense>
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
