import { COMPENSATION_TYPES, OFFER_TYPES } from "../models/offer.model.js";
import { escapeHtml, stripHeaderNewlines } from "../../../utils/html.util.js";
import { formatCurrency, formatDate } from "./offer.helpers.js";

export const buildOfferEmail = ({
  candidateName, role,
  department, compensation,
  compensationType, targetDoj,
  companyName, offerType,
}) =>
   {
  const offerLabel = offerType === OFFER_TYPES.INTERNSHIP ? "Internship" : "employment";
  const packageLabel = offerType === OFFER_TYPES.INTERNSHIP
    ? "Stipend"
    : "Employment Package Structure";

  const joiningLabel = "Tentative Joining Date";
  const amount = formatCurrency(compensation, 
    compensationType || COMPENSATION_TYPES.LPA);
  const doj = formatDate(targetDoj);
  // Match the UI subject separator exactly for consistent offer previews and emails.
  const subject = stripHeaderNewlines(`Offer Letter \u2013 ${role}`);
  const text = [
    `Dear ${candidateName},`,
    "",
    `We are absolutely delighted to offer you ${offerLabel} at ${companyName} for the role of ${role}.`,
    "Your pre-screened assessment scores reflect our team culture fits.",
    "",
    `${packageLabel}: ${amount}`,
    `${joiningLabel}: ${doj}`,
    `Department: ${department}`,
  ].join("\n");

  
  // Use inline email styles because many clients strip stylesheet rules.
  const html = [
    `<p>Dear ${escapeHtml(candidateName)},</p>`,
    `<p>We are absolutely delighted to offer you ${escapeHtml(offerLabel)} at <strong>${escapeHtml(companyName)}</strong> for the role of ${escapeHtml(role)}.</p>`,
    `<p>Your pre-screened assessment scores reflect our team culture fits.</p>`,
    `<p><strong>${escapeHtml(packageLabel)}:</strong> ${escapeHtml(amount)}</p>`,
    `<p><strong>${escapeHtml(joiningLabel)}:</strong> ${escapeHtml(doj)}</p>`,
    `<p><strong>Department:</strong> ${escapeHtml(department)}</p>`,
  ].join("");

  return { subject, text, html };
};
