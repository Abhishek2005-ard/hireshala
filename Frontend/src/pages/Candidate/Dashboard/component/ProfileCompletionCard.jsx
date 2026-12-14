import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Button from "../../../../components/Common_ui/Button/Button";
import { CheckCircle, AlertCircle } from "lucide-react";
import { getCandidateDashboard } from "../../../../services/candidate/candidateServices";

function ProfileBadgeItem({ label, completed, onClick }) {
  const bgClass = completed
    ? "bg-emerald-50 hover:bg-emerald-100/80 text-emerald-700 border border-emerald-200/80"
    : "bg-[#FFDAD64D] hover:bg-[#FFDAD680] text-[#BA1A1A] border border-[#BA1A1A]/20";
  const textClass = completed ? "text-emerald-700" : "text-[#BA1A1A]";

  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center justify-center gap-[4px] px-[10px] sm:px-[12px] py-[4px] h-[28px] sm:h-[32px] rounded-full cursor-pointer transition-all active:scale-95 ${bgClass}`}
      title={completed ? `Completed: ${label} (Click to edit)` : `Incomplete: ${label} (Click to update)`}
    >
      {completed ? (
        <CheckCircle size={14} className="text-emerald-600 shrink-0" />
      ) : (
        <AlertCircle size={14} className="text-[#BA1A1A] shrink-0" />
      )}
      <span className={`text-[13px] sm:text-[14px] font-medium ${textClass}`}>
        {label}
      </span>
    </button>
  );
}

const formatSectionLabel = (secKey) => {
  if (!secKey) return "";
  const key = String(secKey).toLowerCase().trim();
  const map = {
    personal: "Personal Information",
    "personal info": "Personal Information",
    "personal information": "Personal Information",
    personalinfo: "Personal Information",
    academics: "Academic Details",
    academic: "Academic Details",
    "academic details": "Academic Details",
    education: "Academic Details",
    experience: "Work Experience",
    "work experience": "Work Experience",
    workexperience: "Work Experience",
    work_experience: "Work Experience",
    preferences: "Career Preferences",
    careerpreferences: "Career Preferences",
    "career preferences": "Career Preferences",
    resume: "Resume Link",
    "resume link": "Resume Link",
    "resume / cv": "Resume Link",
    cv: "Resume Link",
  };
  return map[key] || (typeof secKey === "string" ? secKey.charAt(0).toUpperCase() + secKey.slice(1) : String(secKey));
};

const getSectionRoute = (secKeyOrLabel) => {
  if (!secKeyOrLabel) return "/student/profile";
  const key = String(secKeyOrLabel).toLowerCase().trim();

  if (key.includes("work") || key.includes("exp")) {
    return "/work-experience";
  }
  if (key.includes("acad") || key.includes("edu")) {
    return "/academic-credentials";
  }
  if (key.includes("pref")) {
    return "/career-preferences";
  }
  if (key.includes("resum") || key.includes("cv")) {
    return "/resume-upload";
  }
  if (key.includes("person") || key.includes("info")) {
    return "/personal-info";
  }
  return "/student/profile";
};

const DEFAULT_BADGES = [
  { key: "personal", label: "Personal Information", completed: false },
  { key: "academics", label: "Academic Details", completed: false },
  { key: "experience", label: "Work Experience", completed: false },
  { key: "preferences", label: "Career Preferences", completed: false },
  { key: "resume", label: "Resume Link", completed: false },
];

export default function ProfileCompletionCard({
  percentage: propPercentage,
  dashboardData: propDashboardData,
}) {
  const navigate = useNavigate();
  const [completionPercentage, setCompletionPercentage] = useState(propPercentage ?? 0);
  // const [profileCompleted, setProfileCompleted] = useState(false);
  const [profileCompleted, setProfileCompleted] = useState(
  Boolean(propDashboardData?.profileCompleted) || (propPercentage ?? 0) >= 100
);
  const [incompleteSections, setIncompleteSections] = useState([
    "personal",
    "academics",
    "preferences",
    "experience",
    "resume",
  ]);
  // const [badges, setBadges] = useState([
  //   { key: "personal", label: "Personal Info", completed: false },
  //   { key: "academics", label: "Education", completed: false },
  //   { key: "preferences", label: "Preferences", completed: false },
  //   { key: "experience", label: "Work Experience", completed: false },
  //   { key: "resume", label: "Resume", completed: false },
  // ]);

  const [badges, setBadges] = useState(() =>
  (propPercentage ?? 0) >= 100
    ? DEFAULT_BADGES.map((b) => ({ ...b, completed: true }))
    : DEFAULT_BADGES
);

  useEffect(() => {
  const allDone = profileCompleted || completionPercentage >= 100;
  if (allDone && badges.some((b) => !b.completed)) {
    setBadges((prev) => prev.map((b) => ({ ...b, completed: true })));
    setIncompleteSections([]);
  }
}, [profileCompleted, completionPercentage, badges]);

  const applyDashboardData = (data) => {
    if (!data) return;

    const fetchedPercentage =
      data?.profileCompletionPercentage ??
      data?.completionPercentage ??
      data?.percentage;
    if (fetchedPercentage !== undefined && fetchedPercentage !== null) {
      setCompletionPercentage(Number(fetchedPercentage) || 0);
    }

    if (data?.profileCompleted !== undefined) {
      setProfileCompleted(Boolean(data.profileCompleted));
    } else if (fetchedPercentage !== undefined) {
      setProfileCompleted(Number(fetchedPercentage) >= 100);
    }

    if (data?.sections && typeof data.sections === "object" && !Array.isArray(data.sections)) {
      const newBadges = [];
      const incSections = [];

      if (Array.isArray(data.sections.completed)) {
        data.sections.completed.forEach((sec) => {
          newBadges.push({ key: sec, label: formatSectionLabel(sec), completed: true });
        });
      }
      if (Array.isArray(data.sections.incomplete)) {
        data.sections.incomplete.forEach((sec) => {
          incSections.push(sec);
          newBadges.push({ key: sec, label: formatSectionLabel(sec), completed: false });
        });
      }

      setIncompleteSections(incSections);
      if (newBadges.length > 0) {
        setBadges(newBadges);
      }
    } else if (data?.badges && Array.isArray(data.badges)) {
      const formattedBadges = data.badges.map((b) => ({
        ...b,
        key: b.key || b.name || b.label,
        label: formatSectionLabel(b.label || b.name || b.key),
        completed: Boolean(b.completed),
      }));
      setBadges(formattedBadges);
      setIncompleteSections(
        formattedBadges.filter((b) => !b.completed).map((b) => b.key || b.label)
      );
    } else if (Array.isArray(data?.sections)) {
      const formattedBadges = data.sections.map((s) => ({
        key: s.key || s.name || s.label || s,
        label: formatSectionLabel(s.name || s.label || s),
        completed: Boolean(s.completed),
      }));
      setBadges(formattedBadges);
      setIncompleteSections(
        formattedBadges.filter((s) => !s.completed).map((s) => s.key || s.label)
      );
    }
  };

  const [prevPropPct, setPrevPropPct] = useState(propPercentage);
  if (propPercentage !== prevPropPct) {
    setPrevPropPct(propPercentage);
    if (propPercentage !== undefined && propPercentage !== null) {
      setCompletionPercentage(propPercentage);
      setProfileCompleted(propPercentage >= 100);
    }
  }

  const [prevDashboardData, setPrevDashboardData] = useState(propDashboardData);
  if (propDashboardData !== prevDashboardData) {
    setPrevDashboardData(propDashboardData);
    if (propDashboardData) {
      applyDashboardData(propDashboardData);
    }
  }

  useEffect(() => {
    if (propDashboardData !== undefined) return;

    const fetchDashboard = async () => {
      try {
        const result = await getCandidateDashboard();
        if (result?.success) {
          applyDashboardData(result.data?.data || result.data);
        }
      } catch (error) {
        console.error("Failed to fetch candidate dashboard in ProfileCompletionCard:", error);
      }
    };

    void fetchDashboard();
  }, [propDashboardData]);

  const displayPercentage = completionPercentage ?? 0;
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (displayPercentage / 100) * circumference;
  const isComplete = profileCompleted || displayPercentage >= 100;

  const getDynamicTitle = () => {
    if (isComplete) {
      return "Profile Completed!";
    }
    if (displayPercentage > 0) {
      return `Your profile is ${displayPercentage}% complete`;
    }
    return "Complete your profile";
  };

  const getDynamicDescription = () => {
    if (isComplete) {
      return "Great job! Your profile is 100% complete. Keep your information up to date to get the best personalized opportunities.";
    }
    if (incompleteSections.length > 0) {
      const sectionNames = incompleteSections.map(formatSectionLabel).join(", ");
      return `Your profile is almost ready. Complete your ${sectionNames} section to unlock personalized opportunities and recommendations.`;
    }
    return "Your profile is almost ready. Complete your profile to unlock personalized opportunities and recommendations.";
  };

  const getButtonText = () => {
    return isComplete ? "View Profile" : "Update Now";
  };

  const handleActionClick = () => {
    if (isComplete) {
      localStorage.setItem("profileCompletedAt", String(Date.now()));
      navigate("/student/profile");
      return;
    }

    // Determine target incomplete section to update
    let targetSection = null;
    if (incompleteSections && incompleteSections.length > 0) {
      targetSection = incompleteSections[0];
    } else {
      const firstIncompleteBadge = badges.find((b) => !b.completed);
      if (firstIncompleteBadge) {
        targetSection = firstIncompleteBadge.key || firstIncompleteBadge.label;
      }
    }

    const route = getSectionRoute(targetSection);
    navigate(route, { state: { from: "/student/dashboard" } });
  };

  return (
    <div
      className="bg-[#FFFFFF] rounded-[16px] border border-[#C3C6D5] shadow-[0px_1px_2px_0px_#0000000D] p-4 sm:p-6 flex flex-col md:flex-row items-center justify-between font-inter w-full min-h-[177px] relative overflow-hidden shrink-0 opacity-100 gap-4 md:gap-[10px]"
      style={{ transform: "rotate(0deg)" }}
    >
      <div
        className="hidden md:block absolute rounded-full pointer-events-none z-0"
        style={{
          width: "256px",
          height: "256px",
          top: "-79px",
          right: "-79px",
          background: "#0031801A",
          filter: "blur(64px)",
          WebkitFilter: "blur(64px)",
        }}
      />

      <div className="flex flex-col sm:flex-row items-center text-center sm:text-left gap-4 sm:gap-6 z-10 relative w-full md:w-auto">
        <div className="relative w-[100px] h-[100px] sm:w-[128px] sm:h-[128px] flex items-center justify-center shrink-0">
          <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
            <circle
              cx="50"
              cy="50"
              r={radius}
              className="stroke-[#E5E7EB]"
              strokeWidth="8"
              fill="transparent"
            />
            <circle
              cx="50"
              cy="50"
              r={radius}
              className="stroke-[#0A2665]"
              strokeWidth="8"
              fill="transparent"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              style={{ transition: "stroke-dashoffset 1.5s ease-out" }}
            />
          </svg>
          <div className="absolute flex items-center justify-center font-bold text-sm text-[#0A2665]">
            {displayPercentage}%
          </div>
        </div>

        <div className="flex flex-col items-center sm:items-start">
          <h2 className="w-full text-[16px] font-bold leading-[24px] text-[#121C28] mb-[4px] sm:mb-[8px] flex items-center justify-center sm:justify-start">
            {getDynamicTitle()}
          </h2>
          <p className="w-full sm:w-[396px] max-w-[448px] text-[13px] sm:text-[14px] font-medium leading-[18px] sm:leading-[20px] text-[#1F2630AD]">
            {getDynamicDescription()}
          </p>

          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 sm:gap-[21px] mt-3 sm:mt-[16px]">
            {badges.map((badge, index) => (
              <ProfileBadgeItem
                key={`${badge.key || badge.label}-${index}`}
                label={badge.label}
                completed={badge.completed}
                onClick={() => {
                  const target = badge.key || badge.label;
                  const route = getSectionRoute(target);
                  navigate(route, { state: { from: "/student/dashboard" } });
                }}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="mt-3 md:mt-0 w-full md:w-auto shrink-0 z-10 relative flex justify-center">
        <Button
          variant="primary"
          onClick={handleActionClick}
          className="w-full md:w-[160px] h-[48px] md:h-[56px] px-[32px] py-[16px] rounded-[12px] font-semibold text-white flex items-center justify-center cursor-pointer hover:shadow-[0_8px_20px_rgba(0,0,0,0.2)] hover:ring-2 hover:ring-white/90"
          style={{
            background: "linear-gradient(180deg, #003996 0%, #005DF6 100%)",
            transition: "all 300ms linear",
          }}
        >
          <span className="text-[15px] sm:text-[16px] font-bold text-white text-center flex items-center justify-center">
            {getButtonText()}
          </span>
        </Button>
      </div>
    </div>
  );
}
