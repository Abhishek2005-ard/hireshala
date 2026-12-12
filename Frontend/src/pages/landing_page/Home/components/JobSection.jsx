import { memo } from 'react';
import OpportunityCard from '../../../../components/cards/OpportunityCard/OpportunityCard';
import OpportunityCarouselSection from './OpportunityCarouselSection';

const JobSection = ({ jobs = [], onCardClick }) => (
  <OpportunityCarouselSection
    title="Job Opportunities"
    subtitle="Pathway to Top Opportunities."
    ctaLabel="View All Jobs"
    ctaPath="/jobs"
    ctaWidthClass="sm:w-[180px] sm:px-4"
    items={jobs}
    renderCard={(job) => (
      <OpportunityCard opportunity={job} type="job" onClick={() => onCardClick?.(job)} />
    )}
    emptyMessage="No active jobs available at the moment."
    sectionStyle={{ background: 'linear-gradient(2.82deg, #C5DEFE 2.35%, #FFFFFF 95.42%)' }}
    ariaLabelPrefix="jobs"
  />
);

export default memo(JobSection);
