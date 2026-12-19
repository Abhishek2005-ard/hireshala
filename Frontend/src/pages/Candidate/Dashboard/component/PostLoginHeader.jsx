import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  Link,
  useLocation,
} from "react-router-dom";
import { ChevronDown, Menu, LayoutDashboard } from "lucide-react";
import { MailIcon, UserIcon, SettingsIcon, LogoutIcon } from "../../Onboarding/Components/Icons";
import profileImg from "../../../../assets/images/male avatar.svg";
import bellIcon from "../../../../assets/icons/bell.svg";
import frame50Logo from "../../../../assets/icons/Frame 50.svg";
import NotificationDrawer from "../../Notifications/components/NotificationDrawer";
import ContactSupport from "./ContactSupport";
import LogoutModal from "../../../../components/Common_ui/Logout/LogoutModal";
import UserAvatar from "../../../../components/Common_ui/Avatar/UserAvatar";
import { useLogout } from "../../../../hooks/useLogout";
import { getUnreadNotificationCount } from "../../../../services/candidate/candidateServices";
import { useCandidateProfile } from "../../../../hooks/useCandidateProfile";

function getHeaderTitle(isCorporateLaunchpad, isInternshipProgram, defaultTitle) {
  if (isCorporateLaunchpad) return "Corporate Launchpad";
  if (isInternshipProgram) return "Internship Program";
  return defaultTitle;
}

export default function PostLoginHeader({
  title = "Dashboard",
  onToggle,
}) {
  const handleToggle = () => {
    if (onToggle) {
      onToggle();
    } else {
      window.dispatchEvent(new CustomEvent("toggle-sidebar"));
    }
  };
  const [isProfileDropdownOpen, setIsProfileDropdownOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isContactOpen, setIsContactOpen] = useState(false);
  const [dropdownCoords, setDropdownCoords] = useState({ top: 0, right: 0 });
  const buttonRef = useRef(null);
  const location = useLocation();

  const {
    isLogoutModalOpen,
    openLogoutModal,
    closeLogoutModal,
    handleSignOut,
  } = useLogout("candidate");

  const isCorporateLaunchpad = location.pathname.includes("corporate-launchpad");
  const isInternshipProgram = location.pathname.includes("internship-program");
  const isPremiumTheme = isCorporateLaunchpad || isInternshipProgram;

  const toggleProfileDropdown = () => {
    if (!isProfileDropdownOpen && buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      setDropdownCoords({
        top: rect.bottom + 12,
        right: window.innerWidth - rect.right,
      });
    }
    setIsProfileDropdownOpen(!isProfileDropdownOpen);
  };

  const headerTitle = getHeaderTitle(isCorporateLaunchpad, isInternshipProgram, title);

  const menuItems = [
    { type: "link", to: "/student/dashboard", IconComponent: LayoutDashboard, label: "Dashboard" },
    { type: "link", to: "/student/profile", IconComponent: UserIcon, label: "Your Profile" },
    { type: "link", to: "/candidate/settings", IconComponent: SettingsIcon, label: "Settings" },
    { type: "action", action: () => setIsContactOpen(true), IconComponent: MailIcon, label: "Contact Us" },
  ];
  const { profile, isLoading: isProfileLoading } = useCandidateProfile();

  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    const fetchUnread = async () => {
      try {
        const res = await getUnreadNotificationCount();
        if (res?.success) {
          const count =
            res.data?.data?.count ??
            res.data?.data?.unreadCount ??
            res.data?.count ??
            res.data?.unreadCount ??
            0;
          setUnreadCount(Number(count));
        }
      } catch (err) {
        console.error("Failed to fetch unread notification count:", err);
      }
    };
    void fetchUnread();

    const handleUpdate = () => {
      void fetchUnread();
    };
    window.addEventListener("notification-updated", handleUpdate);
    return () => {
      window.removeEventListener("notification-updated", handleUpdate);
    };
  }, [isNotificationsOpen]);

  const candidateFirstName = profile.firstName;
  const candidateLastName = profile.lastName;
  const fullName = isProfileLoading
    ? "Loading profile..."
    : `${candidateFirstName || ""} ${candidateLastName || ""}`.trim() ||
      "Unavailable";
  const userEmail = profile.email;
  const firstName = isProfileLoading
    ? "Loading..."
    : candidateFirstName || "Unavailable";

  return (
    <header
      className={`sticky top-0 z-30 w-full h-[64px] lg:h-[80px] ${isPremiumTheme ? "bg-[#06328A]" : "bg-[#012C95] lg:bg-[#F8F9FF]"
        } border-b ${isPremiumTheme
          ? "border-[#01247A] lg:border-[#1B3A8A]"
          : "border-[#01247A] lg:border-[#C4C5D5]"
        } shadow-[0px_2px_8px_0px_rgba(0,0,0,0.06)] flex items-center justify-center px-3 sm:px-8 lg:px-[48px] font-inter shrink-0 opacity-100 transition-all duration-200`}
    >
      <div className="w-full flex items-center justify-between gap-3 lg:gap-6">
        {/* Left side */}
        <div className="flex items-center gap-2 sm:gap-4 flex-1 min-w-0">
          <button
            type="button"
            onClick={handleToggle}
            className="lg:hidden text-white p-1 rounded-lg hover:bg-white/10 transition cursor-pointer shrink-0 flex items-center justify-center"
            aria-label="Toggle Navigation Menu"
          >
            <Menu size={24} className="text-white" />
          </button>

          <div className="flex items-center justify-center shrink-0">
            <Link
              to="/student/dashboard"
              aria-label="Go to candidate dashboard"
              className="lg:hidden flex items-center shrink-0"
            >
              <img
                src={frame50Logo}
                alt="Hireshala"
                className="w-[175px] h-[41.48px] object-contain shrink-0"
              />
            </Link>
            <h1
              className={`hidden lg:flex h-[32px] text-[24px] font-bold leading-[32px] tracking-tight items-center whitespace-nowrap shrink-0 ${isPremiumTheme ? "text-white" : "text-[#002068]"
                }`}
            >
              {headerTitle}
            </h1>
          </div>

        </div>

        {/* Right side */}
        <div className="flex items-center gap-3 sm:gap-4 lg:gap-6 shrink-0">
          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
              className="relative transition-all duration-200 cursor-pointer flex items-center justify-center p-1.5 rounded-[12px] hover:bg-white/10 lg:hover:bg-transparent shadow-sm active:scale-[0.98] shrink-0"
            >
              <img
                src={bellIcon}
                alt="Notifications"
                className={`w-[21px] h-[25px] shrink-0 ${isPremiumTheme
                  ? "brightness-0 invert"
                  : "brightness-0 invert lg:brightness-100 lg:invert-0"
                  }`}
              />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-[7px] h-[7px] bg-[#E02B2B] rounded-full border border-[#0B257E] lg:border-white" />
              )}
            </button>

            <NotificationDrawer
              isOpen={isNotificationsOpen}
              onClose={() => setIsNotificationsOpen(false)}
            />
          </div>

          {/* User Profile Dropdown Toggle */}
          <div className="relative shrink-0">
            <button
              type="button"
              ref={buttonRef}
              onClick={toggleProfileDropdown}
              className="relative z-10 flex items-center justify-between px-2 sm:px-3 w-[72px] lg:w-auto lg:min-w-[130px] h-[38px] lg:h-[51px] border border-white/20 lg:border-[#C3C6D5] rounded-full lg:rounded-[20px] bg-white/15 lg:bg-[#EEF4FF] hover:bg-white/25 lg:hover:bg-[#E4EDFF] transition-all duration-200 cursor-pointer shadow-sm active:scale-[0.98] gap-2 shrink-0"
            >
              <div className="flex items-center gap-2">
                <UserAvatar
                  src={profileImg}
                  name={firstName || "Candidate"}
                  className="w-[28px] h-[28px] lg:w-[32px] lg:h-[32px] rounded-full object-cover shrink-0"
                />
                <span className="hidden lg:inline text-[16px] font-semibold text-[#31373F]">
                  {firstName}
                </span>
              </div>
              <ChevronDown
                size={16}
                className={`text-white lg:text-[#4B5563] transition-transform duration-200 shrink-0 ${isProfileDropdownOpen ? "rotate-180" : ""}`}
              />
            </button>

            {isProfileDropdownOpen &&
              createPortal(
                <>
                  <button
                    type="button"
                    aria-label="Close profile menu"
                    className="fixed inset-0 z-40 bg-black/25 transition-opacity duration-200 border-0 cursor-default"
                    onClick={() => setIsProfileDropdownOpen(false)}
                  />

                  <div
                    className="fixed z-50 w-[288px] bg-white rounded-[12px] border border-[#C4C6D3] shadow-[0_25px_50px_-12px_rgba(0,0,0,0.25)] overflow-hidden animate-in fade-in duration-150 flex flex-col"
                    style={{
                      top: `${dropdownCoords.top}px`,
                      right: `${dropdownCoords.right}px`,
                    }}
                  >
                    {/* Header — name + email + Student ID */}
                    <div className="bg-[#EEF4FF] px-5 py-4">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[17px] font-bold text-[#1A202C] leading-tight truncate">
                          {fullName}
                        </p>
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-100 text-[#005DF6] border border-blue-200 shrink-0 font-mono">
                          ID: {isProfileLoading
                            ? "Loading..."
                            : profile.studentId || "Unavailable"}
                        </span>
                      </div>
                      <p className="text-[14px] text-[#4A5568] mt-1 break-all truncate">
                        {userEmail}
                      </p>
                    </div>

                    {/* Menu Items */}
                    <div className="px-2 py-3 flex flex-col gap-1 border-b border-dashed border-[#E2E8F0]">
                      {menuItems.map((item) => {
                        const menuItemStyle =
                          "w-full h-[48px] flex items-center gap-4 px-4 rounded-[8px] text-[16px] text-[#2D3748] hover:bg-[#F1F5F9] transition cursor-pointer";

                        if (item.type === "link") {
                          return (
                            <Link
                              key={item.to}
                              to={item.to}
                              onClick={() => setIsProfileDropdownOpen(false)}
                              className={menuItemStyle}
                            >
                              {item.IconComponent ? (
                                <item.IconComponent className="w-[22px] h-[22px] shrink-0 text-[#2D3748]" />
                              ) : (
                                <img src={item.icon} alt={item.label} className={`${item.iconSize} object-contain shrink-0`} />
                              )}
                              <span>{item.label}</span>
                            </Link>
                          );
                        }

                        return (
                          <button
                            key={item.label}
                            type="button"
                            onClick={() => {
                              setIsProfileDropdownOpen(false);
                              item.action();
                            }}
                            className={menuItemStyle}
                          >
                            {item.IconComponent ? (
                              <item.IconComponent className="w-[22px] h-[22px] shrink-0 text-[#2D3748]" />
                            ) : (
                              <img src={item.icon} alt={item.label} className={`${item.iconSize} object-contain shrink-0`} />
                            )}
                            <span>{item.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Sign Out */}
                    <div className="p-2">
                      <button
                        type="button"
                        onClick={() => {
                          setIsProfileDropdownOpen(false);
                          openLogoutModal();
                        }}
                        className="w-full h-[48px] flex items-center gap-4 px-4 rounded-[8px] text-[16px] font-semibold text-[#E02B2B] hover:bg-[#FDECEC] transition cursor-pointer"
                      >
                        <LogoutIcon className="w-[22px] h-[22px] shrink-0 text-[#E02B2B]" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  </div>
                </>,
                document.body,
              )}
          </div>
        </div>
      </div>

      <ContactSupport
        isOpen={isContactOpen}
        onClose={() => setIsContactOpen(false)}
      />

      <LogoutModal
        isOpen={isLogoutModalOpen}
        onClose={closeLogoutModal}
        onConfirm={handleSignOut}
        panelName="the portal"
      />
    </header>
  );
}
