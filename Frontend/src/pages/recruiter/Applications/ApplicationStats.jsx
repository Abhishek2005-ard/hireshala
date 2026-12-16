import { RecruiterStatsCards } from "../common";

const ApplicationStats = ({
  stats,
  loading = false,
  activeStatus = "All",
  onStatusSelect,
}) => {
  const totalApplications = stats?.totalApplications ?? stats?.totalApplicant ?? stats?.total ?? 0;
  const appliedCount = stats?.pendingInterview ?? stats?.applied ?? stats?.newApplicant ?? stats?.new ?? 0;
  const shortlistedCount = stats?.shortlisted ?? 0;
  const selectedCount = stats?.selected ?? stats?.hired ?? 0;

  const cards = [
    {
      id: "All",
      label: "Total Applications",
      value: totalApplications,
    },
    {
      id: "Pending Interview",
      label: "Pending Interview",
      value: appliedCount,
    },
    {
      id: "Shortlisted",
      label: "Shortlisted",
      value: shortlistedCount,
    },
    {
      id: "Selected",
      label: "Selected",
      value: selectedCount,
    },
  ];

  return (
    <RecruiterStatsCards
      cards={cards}
      loading={loading}
      activeId={activeStatus}
      onSelect={onStatusSelect}
      gridColsClass="grid-cols-2 lg:grid-cols-4"
    />
  );
};

export default ApplicationStats;
