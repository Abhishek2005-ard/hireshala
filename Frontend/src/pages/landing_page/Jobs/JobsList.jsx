import { useJobs } from "../../../features/jobs/hooks/useJobs";
import OpportunityHero from "../../../components/cards/OpportunityCard/OpportunityHero";
import PublicOpportunityListPage from "../../../components/cards/OpportunityCard/PublicOpportunityListPage";
import { PUBLIC_WORK_MODE_TABS } from "../../../constants/constants";

const JOBS_SEO = {
  title: "Explore Job Opportunities | Hireshala",
  description: "Discover verified hybrid, remote, and onsite job opportunities at leading companies including Microsoft, Google, Swiggy, Adobe, and Paytm, managed directly by Hireshala.",
  canonicalPath: "/jobs",
  ogTitle: "Explore High-Quality Jobs - Hireshala",
  ogDescription: "Apply to premium software engineering, UI/UX, product, and business jobs. Verified directly by Hireshala.",
};

export default function JobsList() {
  const {
    searchVal, workMode, visibleJobs, filteredCount,
    isLoading, error, hasMore, isLoadingMore, loadMore,
    handleSearchChange, handleWorkModeChange,
  } = useJobs();

  return (
    <PublicOpportunityListPage
      seo={JOBS_SEO}
      hero={<OpportunityHero type="job" />}
      searchVal={searchVal}
      onSearchChange={handleSearchChange}
      workMode={workMode}
      onWorkModeChange={handleWorkModeChange}
      searchType="job"
      tabs={PUBLIC_WORK_MODE_TABS}
      items={filteredCount === 0 && !isLoading ? [] : visibleJobs}
      gridType="job"
      isLoading={isLoading}
      error={error}
      isLoadingMore={isLoadingMore}
      hasMore={hasMore}
      loadMore={loadMore}
      loadingText="Loading jobs..."
      emptyTitle="No jobs found"
      emptyDefaultMessage="No job opportunities available matching your selected filters. Try clearing the filters or check back later."
    />
  );
}
