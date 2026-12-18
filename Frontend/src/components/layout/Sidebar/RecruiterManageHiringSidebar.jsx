import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutGrid,
  FileText,
  List,
  Star,
  Check,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from 'lucide-react';

const PORTAL_LABEL = 'Premium-HR-Recruiter';

const RecruiterManageHiringSidebar = ({ isCollapsed, onToggleCollapse, closeSidebar }) => {
  const location = useLocation();
  const basePath = location.pathname.startsWith('/premium-hr-recruiter')
    ? '/premium-hr-recruiter'
    : '/recruiter-manage-hiring';

  const menuItems = [
    { name: 'Dashboard', path: `${basePath}/dashboard`, icon: LayoutGrid },
    { name: 'Jobs & Internships', path: `${basePath}/jobs`, icon: FileText },
    { name: 'Applications', path: `${basePath}/applications`, icon: List },
    { name: 'Shortlisted', path: `${basePath}/shortlisted`, icon: Star },
    { name: 'Selected', path: `${basePath}/selected`, icon: Check },
  ];

  const checkIsActive = (itemPath) => {
    if (itemPath === `${basePath}/shortlisted`) {
      return (
        location.pathname === `${basePath}/shortlisted` ||
        location.pathname === `${basePath}/candidates`
      );
    }
    if (itemPath === `${basePath}/jobs`) {
      return (
        location.pathname === `${basePath}/jobs` ||
        location.pathname.startsWith(`${basePath}/jobs/`) ||
        location.pathname === `${basePath}/internships` ||
        location.pathname.startsWith(`${basePath}/internships/`)
      );
    }
    return location.pathname === itemPath;
  };

  return (
    <div
      className={`h-full bg-white border-r border-slate-200/80 overflow-y-auto overflow-x-hidden shrink-0 flex flex-col justify-between transition-all duration-300 ease-in-out ${
        isCollapsed ? 'w-[74px]' : 'w-[280px] lg:w-[304px]'
      }`}
    >
      {/* Top Section */}
      <div>
        {/* Toggle Collapse Button Header (Desktop only) */}
        {onToggleCollapse && (
          <div
            className={`px-3 pt-3 pb-2 hidden md:flex items-center ${
              isCollapsed ? 'justify-center' : 'justify-between'
            } border-b border-slate-100/80`}
          >
            {!isCollapsed && (
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider px-2">
                {PORTAL_LABEL}
              </span>
            )}
            <button
              type="button"
              onClick={onToggleCollapse}
              className="p-1.5 rounded-lg text-slate-400 hover:text-[#003996] hover:bg-blue-50/80 transition-all cursor-pointer"
              title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {isCollapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
            </button>
          </div>
        )}

        {/* Mobile Drawer Header */}
        {closeSidebar && (
          <div className="flex md:hidden items-center justify-between px-4 py-3 border-b border-slate-100/80">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              {PORTAL_LABEL}
            </span>
            <button
              type="button"
              onClick={closeSidebar}
              aria-label="Close sidebar menu"
              className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>
        )}

        {/* Navigation Links */}
        <nav className="py-4 px-2.5 flex flex-col gap-1.5">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = checkIsActive(item.path);
            return (
              <NavLink
                key={item.name}
                to={item.path}
                title={isCollapsed ? item.name : undefined}
                onClick={() => {
                  if (closeSidebar) closeSidebar();
                }}
                className={`
                  group flex items-center rounded-xl font-medium transition-all duration-150
                  ${
                    isCollapsed
                      ? 'justify-center w-11 h-11 mx-auto px-0'
                      : 'w-full gap-3 px-3.5 py-3 text-[14px] sm:text-[15px]'
                  }
                  ${
                    isActive
                      ? isCollapsed
                        ? 'bg-blue-50 text-[#003996] ring-1 ring-blue-200/70 shadow-2xs font-semibold'
                        : 'bg-gradient-to-r from-blue-50 to-indigo-50/40 text-[#003996] font-semibold border-l-[3.5px] border-[#003996] shadow-2xs'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-[#003996]'
                  }
                `}
              >
                <Icon
                  size={20}
                  className={`transition-colors shrink-0 ${
                    isActive ? 'text-[#003996]' : 'text-slate-400 group-hover:text-[#003996]'
                  }`}
                />
                {!isCollapsed && <span className="flex-1 truncate">{item.name}</span>}
              </NavLink>
            );
          })}
        </nav>
      </div>
    </div>
  );
};

export default RecruiterManageHiringSidebar;
