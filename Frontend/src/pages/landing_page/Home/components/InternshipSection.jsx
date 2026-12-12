import { memo } from 'react';
import InternshipCard from '../../../../components/cards/InternshipCard/InternshipCard';
import OpportunityCarouselSection from './OpportunityCarouselSection';

const InternshipSection = ({ internships = [], onCardClick }) => (
  <OpportunityCarouselSection
    title="Internships"
    subtitle="Discover internship opportunities that help you apply your knowledge in real-world environments."
    ctaLabel="View All Internships"
    ctaPath="/internships"
    ctaWidthClass="sm:w-[230px] sm:px-7"
    items={internships}
    renderCard={(internship) => (
      <InternshipCard internship={internship} onClick={() => onCardClick?.(internship)} />
    )}
    emptyMessage="No active internships available at the moment."
    sectionClassName="bg-[#EBF4FF]"
    ariaLabelPrefix="internships"
  />
);

export default memo(InternshipSection);
