
import {
  Briefcase,
  GraduationCap,
  Flag,
  Clock,
  CheckCircle2,
  FileText,
  User,
  AlertCircle,
  Trash2,
} from "lucide-react";

const ICON_CONFIG = {
  opportunity: { bg: "bg-[#EAF7F1]", text: "text-[#0B8B61]", Icon: GraduationCap },
  job: { bg: "bg-[#F3EEFF]", text: "text-[#8B5CF6]", Icon: Briefcase },
  offer: { bg: "bg-[#EEF4FF]", text: "text-[#2563EB]", Icon: Flag },
  profile: { bg: "bg-[#FFF3E8]", text: "text-[#F97316]", Icon: Clock },
  security: { bg: "bg-[#EEF4FF]", text: "text-[#2563EB]", Icon: CheckCircle2 },
  approved: { bg: "bg-[#EAF7F1]", text: "text-[#16A34A]", Icon: CheckCircle2, testId: "notification-icon-approved" },
  rejected: { bg: "bg-[#FEE2E2]", text: "text-[#DC2626]", Icon: AlertCircle, testId: "notification-icon-rejected" },
  recheck: { bg: "bg-[#FEF3C7]", text: "text-[#92400E]", Icon: AlertCircle, testId: "notification-icon-recheck" },
  deleted: { bg: "bg-[#FFE4E6]", text: "text-[#E11D48]", Icon: Trash2, testId: "notification-icon-deleted" },
  document: { bg: "bg-[#EAF7F1]", text: "text-[#0B8B61]", Icon: FileText },
};

const DEFAULT_ICON_CONFIG = { bg: "bg-[#EEF4FF]", text: "text-[#2563EB]", Icon: User };

const NotificationIcon = ({ type }) => {
  const { bg, text, Icon, testId } = ICON_CONFIG[type] || DEFAULT_ICON_CONFIG;
  return (
    <div
      data-testid={testId}
      className={`w-[44px] h-[44px] rounded-[12px] ${bg} flex items-center justify-center shrink-0`}
    >
      <Icon className={`w-[20px] h-[20px] ${text}`} />
    </div>
  );
};

export default NotificationIcon;
