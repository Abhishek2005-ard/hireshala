import LegalDocumentPage, { LegalMailLink } from "../components/LegalDocumentPage";

const SECTIONS = [
  {
    heading: "1. Information We Collect",
    items: [
      <><strong>Personal Information:</strong> Name, email address, phone number, resume, and profile details you provide during registration.</>,
      <><strong>Usage Data:</strong> Pages visited, features used, and time spent on the platform.</>,
      <><strong>Device Information:</strong> IP address, browser type, and operating system.</>,
    ],
  },
  {
    heading: "2. How We Use Your Information",
    items: [
      "To provide and improve our job and internship matching services.",
      "To communicate with you about relevant opportunities and updates.",
      "To ensure platform security and prevent fraudulent activity.",
      "To comply with legal obligations.",
    ],
  },
  {
    heading: "3. Data Sharing",
    body: "We do not sell your personal information. We may share your data with verified employers or recruiters only when you apply for a job or internship through our platform. Third-party service providers who assist us in operating the platform are bound by confidentiality agreements.",
  },
  {
    heading: "4. Data Security",
    body: "We implement industry-standard security measures to protect your personal data. However, no method of transmission over the internet is 100% secure, and we cannot guarantee absolute security.",
  },
  {
    heading: "5. Your Rights",
    body: <>You have the right to access, update, or delete your personal information at any time. To exercise these rights, contact us at <LegalMailLink email="privacy@hireshala.com" />.</>,
  },
  {
    heading: "6. Contact Us",
    body: <>For any privacy-related queries, reach us at <LegalMailLink email="privacy@hireshala.com" />.</>,
  },
];

export default function PrivacyPolicy() {
  return (
    <LegalDocumentPage
      title="Privacy Policy"
      lastUpdated="November 2026"
      intro='Hireshala ("we", "our", or "us") is committed to protecting your privacy. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our platform.'
      sections={SECTIONS}
    />
  );
}
