import { useManagedHiringData } from "../../../hooks/useManagedHiringData";
import ManagedHiringBanner from "../../Candidate/managedhiring/ManagedHiringBanner";
import PublicOpportunityListPage from "../../../components/cards/OpportunityCard/PublicOpportunityListPage";

const MANAGED_HIRING_SEO = {
  title: "Explore Premium Opportunities | Hireshala",
  description: "Discover verified managed internship and job opportunities with end-to-end support managed directly by Hireshala.",
  canonicalPath: "/premium-opportunities",
  ogTitle: "Explore Premium Opportunities - Hireshala",
  ogDescription: "Apply to premium managed software engineering, UI/UX, product, and business roles verified directly by Hireshala.",
};

export default function ManagedHiringList() {
  const {
    searchVal, workMode, handleSearchChange, handleWorkModeChange,
    visibleOpportunities, hasMore, loadMore, isLoading, error,
    isLoadingMore, MANAGED_TABS,
  } = useManagedHiringData();

  return (
    <PublicOpportunityListPage
      seo={MANAGED_HIRING_SEO}
      hero={<ManagedHiringBanner />}
      searchVal={searchVal}
      onSearchChange={handleSearchChange}
      workMode={workMode}
      onWorkModeChange={handleWorkModeChange}
      searchType="internship"
      tabs={MANAGED_TABS}
      items={visibleOpportunities}
      gridType={(item) => (item.opportunityType === "JOB" ? "job" : "internship")}
      isLoading={isLoading}
      error={error}
      isLoadingMore={isLoadingMore}
      hasMore={hasMore}
      loadMore={loadMore}
      loadingText="Loading premium opportunities..."
      emptyTitle="No managed opportunities found"
      emptyDefaultMessage="No managed opportunities available matching your selected filters. Try clearing the filters or check back later."
    />
  );
}
