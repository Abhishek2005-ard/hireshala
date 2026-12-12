import LegalDocumentPage, { LegalMailLink } from "../components/LegalDocumentPage";

const SECTIONS = [
  {
    heading: "1. Acceptance of Terms",
    body: "By creating an account or using Hireshala, you agree to these Terms. If you do not agree, please discontinue use of our platform.",
  },
  {
    heading: "2. Use of the Platform",
    items: [
      "You must be at least 18 years old to use Hireshala.",
      "You are responsible for maintaining the confidentiality of your account credentials.",
      "You agree not to use the platform for any unlawful or fraudulent activities.",
      "Posting misleading job listings or misrepresenting your qualifications is strictly prohibited.",
    ],
  },
  {
    heading: "3. Intellectual Property",
    body: "All content, trademarks, and technology on the Hireshala platform are the intellectual property of Hireshala Technologies. You may not reproduce, distribute, or create derivative works without our explicit written consent.",
  },
  {
    heading: "4. Limitation of Liability",
    body: "Hireshala is a platform connecting job seekers and employers. We do not guarantee employment or the accuracy of listings posted by third parties. We are not liable for any losses arising from the use of information on our platform.",
  },
  {
    heading: "5. Termination",
    body: "We reserve the right to suspend or terminate your account if you violate these Terms. You may also delete your account at any time by contacting our support team.",
  },
  {
    heading: "6. Contact Us",
    body: <>For any questions about these Terms, contact us at <LegalMailLink email="hello@hireshala.com" />.</>,
  },
];

export default function TermsAndServices() {
  return (
    <LegalDocumentPage
      title="Terms of Services"
      lastUpdated="November 2026"
      intro="By accessing or using the Hireshala platform, you agree to be bound by these Terms of Services. Please read them carefully before using our services."
      sections={SECTIONS}
    />
  );
}
