import { Mail, Send, Server, ShieldCheck, CheckCircle2 } from "lucide-react";

const EmailDeliverabilityCard = ({ onSendTestMail }) => {

  return (
    <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-xs p-4 sm:p-6 md:p-7">
      {/* Header */}
      <div className="flex items-center justify-between mb-4 sm:mb-6 gap-2">
        <div className="flex items-center gap-2.5 sm:gap-3">
          <div
            className="w-[36px] h-[36px] sm:w-[48px] sm:h-[48px] rounded-[8px] bg-[#DCE9FF] text-[#001D54] flex items-center justify-center shrink-0"
            style={{ borderRadius: "8px", backgroundColor: "#DCE9FF" }}
          >
            <Mail className="stroke-[2.2] text-[#001D54] w-5 h-5 sm:w-[22px] sm:h-[22px]" style={{ color: "#001D54" }} />
          </div>
          <h2
            className="font-inter font-semibold text-[15px] sm:text-[20px] leading-[20px] sm:leading-[28px] tracking-normal text-[#001D54]"
            style={{ fontFamily: "'Inter', sans-serif", fontWeight: 600, color: "#001D54" }}
          >
            Email &amp; Deliverability Configuration
          </h2>
        </div>

        <button
          type="button"
          onClick={onSendTestMail}
          className="flex items-center justify-center gap-[4px] sm:gap-[8px] px-2.5 sm:px-[16px] py-[6px] sm:py-[8px] h-[32px] sm:h-[36px] rounded-[8px] bg-[#D3E4FE] text-[#004395] cursor-pointer shrink-0 hover:bg-[#C2DAFE] transition-colors"
          style={{
            backgroundColor: "#D3E4FE",
            borderRadius: "8px",
          }}
        >
          <Send className="stroke-[2.2] text-[#004395] w-3.5 h-3.5 sm:w-[18px] sm:h-[18px]" />
          <span
            className="font-inter font-medium text-[11px] sm:text-[14px] leading-[16px] sm:leading-[20px] tracking-[0.14px] text-[#004395] text-center"
            style={{ fontFamily: "'Inter', sans-serif", fontWeight: 500, color: "#004395" }}
          >
            Send Test Mail
          </span>
        </button>
      </div>

      {/* Content Boxes */}
      <div className="space-y-4">
        {/* SMTP Server Relay Banner */}
        <div className="border-2 border-[#C6C6CD] bg-[#F8FAFC] rounded-xl p-2.5 sm:p-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 sm:gap-3.5 min-w-0">
            <div
              className="w-[32px] h-[32px] sm:w-[40px] sm:h-[40px] rounded-[8px] bg-[#DCE9FF] text-[#0058BE] flex items-center justify-center shrink-0"
              style={{ borderRadius: "8px", backgroundColor: "#DCE9FF" }}
            >
              <Server
                className="text-[#0058BE] w-3.5 h-3.5 sm:w-[18px] sm:h-[19px]"
                style={{ color: "#0058BE" }}
              />
            </div>
            <div className="min-w-0">
              <div
                className="font-inter font-bold text-[9px] sm:text-[12px] leading-[12px] sm:leading-[16px] tracking-[0.3px] uppercase text-[#45464D]"
                style={{ fontFamily: "'Inter', sans-serif", fontWeight: 700, color: "#45464D" }}
              >
                SMTP SERVER RELAY
              </div>
              <div
                className="font-mono font-bold text-[11px] sm:text-[16px] leading-[15px] sm:leading-[24px] tracking-normal text-[#0B1C30] mt-0.5 truncate"
                style={{ fontFamily: "'Liberation Mono', monospace", fontWeight: 700, color: "#0B1C30" }}
              >
                smtp.Hireshala.com:587 (TLS)
              </div>
            </div>
          </div>

          <span
            className="inline-flex items-center justify-center gap-[4px] px-2 sm:px-[16px] py-[4px] sm:py-[8px] h-[26px] sm:h-[32px] rounded-[8px] bg-[#6FFBBE] text-[#009668] shrink-0 font-inter font-bold text-[9px] sm:text-[12px] leading-[12px] sm:leading-[16px] tracking-normal uppercase"
            style={{ backgroundColor: "#6FFBBE", borderRadius: "8px", color: "#009668", fontFamily: "'Inter', sans-serif", fontWeight: 700 }}
          >
            <CheckCircle2 size={12} className="stroke-[2.2] text-[#009668] shrink-0 sm:w-[14px] sm:h-[14px]" />
            <span>AUTHENTICATED</span>
          </span>
        </div>

        {/* Sender Identity, API Key & HTML Templates Table */}
        <div className="border-2 border-[#C6C6CD] rounded-xl overflow-hidden divide-y-2 divide-[#C6C6CD]">
          {/* Sender Identity */}
          <div className="flex items-center justify-between p-3 sm:p-[24px] min-h-[54px] sm:min-h-[73px] bg-white hover:bg-gray-50/40 transition-colors gap-2">
            <div
              className="font-inter font-medium text-[12px] sm:text-[16px] leading-[18px] sm:leading-[20px] tracking-[0.14px] text-[#45464D] shrink-0"
              style={{ fontFamily: "'Inter', sans-serif", fontWeight: 500, color: "#45464D" }}
            >
              Sender Identity
            </div>
            <div
              className="text-right font-inter font-bold text-[10px] sm:text-[16px] leading-[14px] sm:leading-[24px] tracking-normal text-[#0B1C30] whitespace-nowrap"
              style={{ fontFamily: "'Inter', sans-serif", fontWeight: 700, color: "#0B1C30" }}
            >
              Hireshala Team &lt;no-reply@Hireshala.com&gt;
            </div>
          </div>

          {/* SMTP Credential Status (never exposed in client) */}
          <div className="flex items-center justify-between p-3 sm:p-[24px] min-h-[54px] sm:min-h-[73px] bg-white hover:bg-gray-50/40 transition-colors gap-2">
            <div
              className="font-inter font-medium text-[12px] sm:text-[16px] leading-[18px] sm:leading-[20px] tracking-[0.14px] text-[#45464D] shrink-0"
              style={{ fontFamily: "'Inter', sans-serif", fontWeight: 500, color: "#45464D" }}
            >
              SMTP Credentials
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <div
                className="text-right font-mono font-normal text-[10px] sm:text-[14px] leading-[14px] sm:leading-[20px] tracking-[0.3px] text-[#45464D] whitespace-nowrap"
                style={{ fontFamily: "'Liberation Mono', monospace", fontWeight: 400, color: "#45464D" }}
              >
                ••••••••••••••••
              </div>
              <span
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#DCE9FF] text-[#004395] font-inter font-semibold text-[10px] sm:text-[12px]"
                title="SMTP secrets are managed exclusively in server environment variables and are never exposed."
              >
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span>Server Env Managed</span>
              </span>
            </div>
          </div>

          {/* HTML Email Templates */}
          <div className="flex items-center justify-between p-3 sm:p-[24px] min-h-[54px] sm:min-h-[73px] bg-white hover:bg-gray-50/40 transition-colors gap-2">
            <div
              className="font-inter font-medium text-[13px] sm:text-[16px] leading-[18px] sm:leading-[20px] tracking-[0.14px] text-[#45464D] shrink-0"
              style={{ fontFamily: "'Inter', sans-serif", fontWeight: 500, color: "#45464D" }}
            >
              HTML Email Templates
            </div>
            <div className="text-right shrink-0">
              <span
                className="inline-flex items-center justify-center gap-[4px] px-2.5 sm:px-[12px] py-[4px] sm:py-[6px] rounded-[6px] bg-[#6FFBBE] text-[#009668] font-inter font-bold text-[10px] sm:text-[12px] leading-[14px] sm:leading-[16px] tracking-normal uppercase"
                style={{ backgroundColor: "#6FFBBE", borderRadius: "6px", color: "#009668", fontFamily: "'Inter', sans-serif", fontWeight: 700 }}
              >
                ACTIVE
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmailDeliverabilityCard;
