/**
 * Reusable mailto link styled consistently across public legal pages.
 */
export function LegalMailLink({ email }) {
  return (
    <a href={`mailto:${email}`} className="text-[#004AC6] underline hover:opacity-80">
      {email}
    </a>
  );
}

/**
 * Shared layout shell for static public legal pages (Privacy Policy, Terms, Grievance Redressal).
 */
export default function LegalDocumentPage({ title, lastUpdated, intro, sections }) {
  return (
    <main className="min-h-screen bg-gray-50 py-16 px-4">
      <div className="mx-auto max-w-3xl">
        <h1 className={`${lastUpdated ? "mb-2" : "mb-6"} text-3xl font-bold text-[#004AC6]`}>
          {title}
        </h1>
        {lastUpdated && (
          <p className="mb-6 text-sm text-gray-500">Last updated: {lastUpdated}</p>
        )}

        <p className={`${lastUpdated ? "mb-6" : "mb-4"} text-gray-700 leading-7`}>
          {intro}
        </p>

        {sections.map((section, idx) => {
          const isLast = idx === sections.length - 1;
          const ListTag = section.listType === "ol" ? "ol" : "ul";
          const listClass = section.listType === "ol" ? "list-decimal" : "list-disc";

          return (
            <section key={section.heading} className={isLast ? undefined : "mb-8"}>
              <h2 className="mb-3 text-xl font-semibold text-gray-800">
                {section.heading}
              </h2>
              {section.items ? (
                <ListTag className={`${listClass} pl-5 space-y-2 text-gray-700 leading-7`}>
                  {section.items.map((item, itemIdx) => (
                    <li key={itemIdx}>{item}</li>
                  ))}
                </ListTag>
              ) : (
                <p className="text-gray-700 leading-7">{section.body}</p>
              )}
            </section>
          );
        })}
      </div>
    </main>
  );
}
