import { useEffect, useRef, useState } from "react";
import { AdminPageHeader } from "../../../components/admin/common";
import PrivateApi from "../../../utils/privateApi";
import PersonalInfoCard from "./components/PersonalInfoCard";
import PlatformOverviewCard from "./components/PlatformOverviewCard";
import ProfessionalSummaryCard from "./components/ProfessionalSummaryCard";
import AccessLevelCard from "./components/AccessLevelCard";
import AccountSecurityCard from "./components/AccountSecurityCard";
import { getStoredProfileUser, persistProfileUser } from "./profileUtils";

const extractMePayload = (response) => {
    const candidate =
        response?.data?.data?.user ||
        response?.data?.data ||
        response?.data?.user ||
        response?.data;
    return candidate && typeof candidate === "object" ? candidate : null;
};

const MyProfile = () => {
    const [profileUser, setProfileUser] = useState(() => getStoredProfileUser());
     const profileUpdateVersion = useRef(0);
    useEffect(() => {
        let isMounted = true;

    const syncProfile = async () => {
    const requestVersion = profileUpdateVersion.current;

    try {
        const response = await PrivateApi.get("/auth/me", { skipToast: true });
        const fetched = extractMePayload(response);

        if (
            !isMounted ||
            !fetched ||
            requestVersion !== profileUpdateVersion.current
        ) {
            return;
        }

        const merged = persistProfileUser(fetched);
        setProfileUser(merged);
    } catch {
        // Keep stored profile details if background refresh fails
    }
};

        void syncProfile();
        return () => {
            isMounted = false;
        };
    }, []);

    return (
        <div className="space-y-6 max-w-[1400px] mx-auto pb-10">
            {/* Page Header */}
            <AdminPageHeader
                variant="plain"
                title="My Profile"
                subtitle="Manage your personal, academic, and career information in one place."
            />

            {/* TOP SECTION: Personal Information Card */}
            <PersonalInfoCard user={profileUser} onUserUpdated={(updatedUser) => {
        profileUpdateVersion.current += 1;
        setProfileUser(updatedUser);
    }} />

            {/* BOTTOM SECTION: 2 Column Grid (Left 65%, Right 35%) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* LEFT COLUMN */}
                <div className="lg:col-span-7 xl:col-span-8 space-y-6">
                    {/* Platform Overview Card */}
                    <PlatformOverviewCard />

                    {/* Professional Summary Card */}
                    <ProfessionalSummaryCard />
                </div>

                {/* RIGHT COLUMN */}
                <div className="lg:col-span-5 xl:col-span-4 space-y-6">
                    {/* Access Level Card */}
                    <AccessLevelCard />

                    {/* Account Security Card */}
                    <AccountSecurityCard user={profileUser} />
                </div>
            </div>
        </div>
    );
};

export default MyProfile;
