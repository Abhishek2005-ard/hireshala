import { useEffect, useState } from "react";
import { Shield, Smartphone, History } from "lucide-react";
import {
    ADMIN_PROFILE_UPDATED_EVENT,
    formatLastLogin,
    getStoredProfileUser,
} from "../profileUtils";

const AccountSecurityCard = ({ user: controlledUser }) => {
    const [storedUser, setStoredUser] = useState(() => getStoredProfileUser());

    useEffect(() => {
        const handleProfileUpdated = (event) => {
            setStoredUser(event?.detail || getStoredProfileUser());
        };
        window.addEventListener(ADMIN_PROFILE_UPDATED_EVENT, handleProfileUpdated);
        return () => {
            window.removeEventListener(ADMIN_PROFILE_UPDATED_EVENT, handleProfileUpdated);
        };
    }, []);

    const activeUser = controlledUser || storedUser;
    const lastLoginDisplay = formatLastLogin(
        activeUser?.lastLogin,
        activeUser?.lastLoginIp
    );

    return (
        <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/80 shadow-xs">
            <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#EEF4FF] text-[#0052D4] flex items-center justify-center shrink-0">
                    <Shield className="w-5 h-5 text-[#0052D4]" />
                </div>
                <h2 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
                    Account Security
                </h2>
            </div>

            <div className="mt-4 space-y-3">
                {/* Two-Factor Auth */}
                <div className="border border-slate-200/80 rounded-xl p-3.5 bg-white flex items-center justify-between gap-2 shadow-2xs">
                    <div className="flex items-center gap-3">
                        <Smartphone className="w-5 h-5 text-slate-600 shrink-0" />
                        <div>
                            <h4 className="font-bold text-slate-900 text-xs sm:text-sm leading-snug">
                                Two-Factor Authentication
                            </h4>
                            <p className="text-[11px] text-slate-400 font-medium">
                                Enabled via Authenticator App
                            </p>
                        </div>
                    </div>
                    <span className="bg-[#EEF2FF] text-[#4F46E5] font-extrabold text-[11px] px-2.5 py-0.5 rounded-full shrink-0 flex items-center gap-1">
                        ✓ Active
                    </span>
                </div>

                {/* Last Login */}
                <div className="border border-slate-200/80 rounded-xl p-3.5 bg-white flex items-center gap-3 shadow-2xs">
                    <History className="w-5 h-5 text-slate-600 shrink-0" />
                    <div>
                        <h4 className="font-bold text-slate-900 text-xs sm:text-sm leading-snug">
                            Last Login
                        </h4>
                        <p className="text-[11px] text-slate-400 font-medium">
                            {lastLoginDisplay}
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AccountSecurityCard;
