import { memo } from "react";
import AdminStatsGrid, { AdminStatCard } from "../../../../components/admin/common/AdminStatsGrid";

export const LaunchpadStatCard = memo(function LaunchpadStatCard({
  label,
  sublabel,
  value,
  isActive = false,
  onClick,
}) {
  return (
    <AdminStatCard
      label={label}
      subtext={sublabel}
      value={value}
      isActive={isActive}
      onClick={onClick}
    />
  );
});

export default memo(function LaunchpadStats({
  stats = {},
  activeStatus = "All",
  onSelectStatus,
}) {
  const cards = [
    { id: "All", label: "All", value: stats.all ?? 0 },
    { id: "Not Approved", label: "Not Approved", value: stats.approved ?? 0 },
    { id: "Approved/Payment Due", label: "Approved/Payment Due", value: stats.paymentDue ?? 0 },
    { id: "Payment Completed", label: "Payment Completed", value: stats.paymentCompleted ?? 0 },
    { id: "Onboarded", label: "Onboarded", value: stats.onboarded ?? 0 },
    { id: "Rejected", label: "Rejected", value: stats.rejected ?? 0 },
  ];

  return (
    <AdminStatsGrid
      stats={cards}
      columns="grid-cols-2 sm:grid-cols-3 xl:grid-cols-6"
      className="mb-6 gap-3"
      activeCardId={activeStatus}
      onCardClick={(item) => onSelectStatus && onSelectStatus(item.id)}
    />
  );
});
