



import { sanitizeHtml } from "../../../../utils/helper/sanitizeHtml";

const renderHtmlOrList = (content) => {
  if (!content) return null;

  if (Array.isArray(content)) {
    const joined = content.join("");
    if (/<[a-z][\s\S]*>/i.test(joined)) {
      return (
        <div
          className="text-[#334155] font-medium leading-relaxed [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:space-y-2 [&_li]:mb-1 [&_p]:mb-2"
          dangerouslySetInnerHTML={{ __html: sanitizeHtml(joined) }}
        />
      );
    }
    return (
      <ul className="list-disc sm:list-none pl-5 sm:pl-0 marker:text-[#0D6EFD] space-y-3 text-[#334155] font-medium text-left min-w-0 wrap-anywhere">
        {content.map((item) => {
          const itemKey = typeof item === "string" && item ? item : JSON.stringify(item);
          return <li key={itemKey} className="min-w-0 wrap-anywhere">{item}</li>;
        })}
      </ul>
    );
  }

  const str = String(content);
  if (/<[a-z][\s\S]*>/i.test(str)) {
    return (
      <div
        className="text-[#334155] font-medium leading-relaxed [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:space-y-2 [&_li]:mb-1 [&_p]:mb-2"
        dangerouslySetInnerHTML={{ __html: sanitizeHtml(str) }}
      />
    );
  }

  return <p className="text-[#334155] font-medium whitespace-pre-line min-w-0 wrap-anywhere">{str}</p>;
};

export default function DescriptionSection({
  description,
  responsibilities,
  qualifications,
  eligibility,
  skills,
}) {
  return (
    <div className="mt-10 space-y-8 text-slate-700 leading-relaxed text-[15px] min-w-0 wrap-anywhere">


      {/* About the Role */}
      {description && (
        <div className="flex flex-col gap-2 min-w-0">
          <h2 className="text-lg font-bold text-[#0D1B3E]">About the Role</h2>
          {renderHtmlOrList(description)}
        </div>
      )}

      {/* Responsibilities */}
      {responsibilities && (Array.isArray(responsibilities) ? responsibilities.length > 0 : Boolean(responsibilities)) && (
        <div className="flex flex-col gap-3 min-w-0">
          <h2 className="text-lg font-bold text-[#0D1B3E]">Role Responsibilities</h2>
          {renderHtmlOrList(responsibilities)}
        </div>
      )}

      {/* Qualifications */}
      {qualifications && (Array.isArray(qualifications) ? qualifications.length > 0 : Boolean(qualifications)) && (
        <div className="flex flex-col gap-3 min-w-0">
          <h2 className="text-lg font-bold text-[#0D1B3E]">Preferred Qualifications</h2>
          {renderHtmlOrList(qualifications)}
        </div>
      )}

      {/* Who Can Apply */}
      {eligibility && (Array.isArray(eligibility) ? eligibility.length > 0 : Boolean(eligibility)) && (
        <div className="flex flex-col gap-3 min-w-0">
          <h2 className="text-lg font-bold text-[#0D1B3E]">Who Can Apply</h2>
          {renderHtmlOrList(eligibility)}
        </div>
      )}

      {/* Requirements & Skills (Pills) */}
      {skills && skills.length > 0 && (
        <div className="flex flex-col gap-3 min-w-0">
          <h2 className="text-lg font-bold text-[#0D1B3E]">Requirements & Skills</h2>
          <div className="flex flex-wrap gap-2.5 min-w-0">
            {skills.map((skill) => (
              <span
                key={skill}
                className="px-4 py-1.5 bg-[#E8F1FF] text-[#0D6EFD] border border-[#BBD9FF] text-xs font-semibold rounded-full select-none flex items-center gap-1.5 max-w-full min-w-0"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="#0D6EFD" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="w-3 h-3 shrink-0">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                <span className="min-w-0 wrap-anywhere">{skill}</span>
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
