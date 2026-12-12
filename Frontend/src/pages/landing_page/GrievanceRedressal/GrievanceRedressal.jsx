import LegalDocumentPage, { LegalMailLink } from "../components/LegalDocumentPage";

const SECTIONS = [
  {
    heading: "How to Raise a Grievance",
    listType: "ol",
    items: [
      <>Email us at <LegalMailLink email="grievance@hireshala.com" /> with the subject line <strong>&quot;Grievance – [Your Name]&quot;</strong>.</>,
      "Provide a clear description of the issue, including relevant dates, account details, and any supporting documents.",
      <>Our Grievance Officer will acknowledge your complaint within <strong>48 hours</strong> of receipt.</>,
      <>Resolution will be communicated within <strong>14 working days</strong>.</>,
    ],
  },
  {
    heading: "Grievance Officer",
    body: (
      <>
        <strong>Name:</strong> Grievance Officer, Hireshala
        <br />
        <strong>Email:</strong> <LegalMailLink email="grievance@hireshala.com" />
        <br />
        <strong>Address:</strong> Hireshala Technologies, India
      </>
    ),
  },
  {
    heading: "Escalation",
    body: <>If your grievance is not resolved within the stipulated time, you may escalate it to our senior management at <LegalMailLink email="hello@hireshala.com" />.</>,
  },
];

export default function GrievanceRedressal() {
  return (
    <LegalDocumentPage
      title="Grievance Redressal"
      intro="At Hireshala, we are committed to addressing any grievances raised by our users in a fair, timely, and transparent manner. If you have a concern or complaint, please follow the process outlined below."
      sections={SECTIONS}
    />
  );
}
