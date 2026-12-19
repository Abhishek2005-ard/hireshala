export default function MockEnquiryModule({
  initialData,
  exportFilename,
  categoryColumn,
  searchPlaceholder,
  uniqueIdLabel,
}) {
  return (
    <div data-testid="mock-enquiry-module">
      <span data-testid="export-filename">{exportFilename}</span>
      <span data-testid="unique-id-label">{uniqueIdLabel}</span>
      <span data-testid="category-column-key">{categoryColumn.key}</span>
      <span data-testid="category-column-label">{categoryColumn.label}</span>
      <span data-testid="search-placeholder">{searchPlaceholder}</span>
      <div data-testid="enquiry-rows">
        {initialData?.map((item, index) => {
          const testKey = item.id || `row-${index}`;
          return (
            <div key={testKey} data-testid={`row-${testKey}`}>
              <span data-testid={`sNo-${testKey}`}>{item.sNo}</span>
              <span data-testid={`studentId-${testKey}`}>{item.studentId}</span>
              <span data-testid={`uniqueId-${testKey}`}>{item.uniqueId}</span>
              <span data-testid={`name-${testKey}`}>{item.name}</span>
              <span data-testid={`email-${testKey}`}>{item.email}</span>
              <span data-testid={`mobile-${testKey}`}>{item.mobile}</span>
              <span data-testid={`topic-${testKey}`}>{item.topic}</span>
              <span data-testid={`profile-${testKey}`}>{item.internshipProfile}</span>
              <span data-testid={`status-${testKey}`}>{item.status}</span>
              <span data-testid={`enquiryDate-${testKey}`}>{item.enquiryDate}</span>
              <span data-testid={`rawDate-${testKey}`}>{item.rawDate}</span>
              <span data-testid={`desc-${testKey}`}>{item.description}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
