import { useInternships } from "../../../features/internships/hooks/useInternships";
import OpportunityHero from "../../../components/cards/OpportunityCard/OpportunityHero";
import PublicOpportunityListPage from "../../../components/cards/OpportunityCard/PublicOpportunityListPage";
import { PUBLIC_WORK_MODE_TABS } from "../../../constants/constants";

const INTERNSHIP_SEO = {
  title: "Explore Internship Opportunities | Hireshala",
  description: "Discover verified hybrid, remote, and onsite internship opportunities at leading companies including Microsoft, Google, Swiggy, Adobe, and Swiggy, managed directly by Hireshala.",
  canonicalPath: "/internships",
  ogTitle: "Explore High-Quality Internships - Hireshala",
  ogDescription: "Apply to premium software engineering, UI/UX, product, and business internships. Verified directly by Hireshala.",
};

export default function InternshipList() {
  const {
    searchVal, workMode, visibleInternships, filteredCount,
    isLoading, error, hasMore, isLoadingMore, loadMore,
    handleSearchChange, handleWorkModeChange,
  } = useInternships();

  return (
    <PublicOpportunityListPage
      seo={INTERNSHIP_SEO}
      hero={<OpportunityHero type="internship" />}
      searchVal={searchVal}
      onSearchChange={handleSearchChange}
      workMode={workMode}
      onWorkModeChange={handleWorkModeChange}
      searchType="internship"
      tabs={PUBLIC_WORK_MODE_TABS}
      items={filteredCount === 0 && !isLoading ? [] : visibleInternships}
      gridType="internship"
      isLoading={isLoading}
      error={error}
      isLoadingMore={isLoadingMore}
      hasMore={hasMore}
      loadMore={loadMore}
      loadingText="Loading internships..."
      emptyTitle="No internships found"
      emptyDefaultMessage="No internship opportunities available matching your selected filters. Try clearing the filters or check back later."
    />
  );
}
