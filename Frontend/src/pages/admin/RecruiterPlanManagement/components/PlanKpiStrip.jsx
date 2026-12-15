import { memo } from "react";

const PlanKpiStrip = ({ kpis, defaults, activeFilter, onSelectFilter }) => {
  const defaultFreeLimit = defaults?.freeLimitPerMonth ?? 5;
  const defaultAppLimit = defaults?.applicationLimitPerJob ?? 50;

  const cards = [
    {
      key: "All",
      label: "Total Recruiters",
      count: kpis?.totalRecruiters ?? 0,
      subtext: "All active portal accounts",
      accentClass: "text-blue-600",
    },
    {
      key: "Default",
      label: "Default Plans",
      count: kpis?.defaultPlans ?? 0,
      subtext: `${defaultFreeLimit} free jobs/mo · ${defaultAppLimit} cap`,
      accentClass: "text-indigo-600",
    },
    {
      key: "ActiveCustom",
      label: "Active Custom Plans",
      count: kpis?.activeCustomPlans ?? 0,
      subtext: "Active custom overrides",
      accentClass: "text-emerald-600",
    },
    {
      key: "ExpiredCustom",
      label: "Expired Custom Plans",
      count: kpis?.expiredCustomPlans ?? 0,
      subtext: "Validity period ended",
      accentClass: "text-amber-500",
    },
    {
      key: "PaidServices",
      label: "Purchased Paid Services",
      count: kpis?.purchasedPaidServices ?? 0,
      subtext: "Recruiters with paid posts",
      accentClass: "text-blue-600",
    },
  ];

  return (
    <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 sm:gap-4">
      {cards.map((c) => {
        const isSelected = activeFilter === c.key;
        const borderStyle = isSelected
          ? "border-[#005DF6] ring-2 ring-[#005DF6]/15 bg-blue-50/25 shadow-xs"
          : "border-slate-200/80 bg-white hover:border-slate-300 hover:shadow-xs shadow-2xs";

        return (
          <button
            key={c.key}
            type="button"
            onClick={() => onSelectFilter(c.key)}
            className={`text-left rounded-2xl border p-4 sm:p-5 transition-all duration-200 cursor-pointer ${borderStyle}`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-600 truncate">
                {c.label}
              </span>
              {isSelected && (
                <span className="px-2 py-0.5 rounded-full bg-[#005DF6] text-white text-[10px] font-medium shrink-0">
                  Active
                </span>
              )}
            </div>
            <p
              className={`text-xl sm:text-[22px] font-semibold tracking-tight ${c.accentClass} mt-1.5 leading-none`}
            >
              {c.count}
            </p>
            <p className="text-[11px] text-slate-400 font-normal mt-2 truncate">
              {c.subtext}
            </p>
          </button>
        );
      })}
    </section>
  );
};

export default memo(PlanKpiStrip);
