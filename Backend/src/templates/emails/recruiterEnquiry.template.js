import { escapeHtml } from "../../utils/html.util.js";

export const recruiterEnquiryTemplate = ({
  recruiterFullName,
  designation,
  companyName,
  contactNumber,
  officialEmail,
}) => {
  const safeName = String(recruiterFullName ?? "");
  const safeDesignation = String(designation ?? "");
  const safeCompany = String(companyName ?? "");
  const safeContact = String(contactNumber ?? "");
  const safeEmail = String(officialEmail ?? "");

  return {
    subject: "New Recruiter Enquiry - Managed Hiring",

    html: `
    <div style="font-family: Arial, sans-serif; color: #1f2937; line-height: 1.6;">

      <h2 style="margin-bottom: 12px;">
        New Recruiter Enquiry
      </h2>

      <p>
        A recruiter has submitted a new Managed Hiring enquiry.
      </p>

      <table style="border-collapse: collapse;">

        <tr>
          <td><strong>Recruiter Name</strong></td>
          <td style="padding-left:10px;">${escapeHtml(safeName)}</td>
        </tr>

        <tr>
          <td><strong>Designation</strong></td>
          <td style="padding-left:10px;">${escapeHtml(safeDesignation)}</td>
        </tr>

        <tr>
          <td><strong>Company Name</strong></td>
          <td style="padding-left:10px;">${escapeHtml(safeCompany)}</td>
        </tr>

        <tr>
          <td><strong>Contact Number</strong></td>
          <td style="padding-left:10px;">${escapeHtml(safeContact)}</td>
        </tr>

        <tr>
          <td><strong>Official Email</strong></td>
          <td style="padding-left:10px;">${escapeHtml(safeEmail)}</td>
        </tr>

      </table>

      <br/>

      <p>
        Regards,<br/>
        HireShala Team
      </p>

    </div>
  `,

    text: `
New Recruiter Enquiry

Recruiter Name : ${safeName}

Designation : ${safeDesignation}

Company Name : ${safeCompany}

Contact Number : ${safeContact}

Official Email : ${safeEmail}
`,
  };
};

export default recruiterEnquiryTemplate;