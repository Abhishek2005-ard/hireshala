import PDFDocument from "pdfkit";
import ApiError from "../../../utils/apiError.util.js";
import { countOffers, findOfferById, findOffers } from "../repositories/offer.repository.js";
import { ensureRecruiter, formatCurrency, formatDate, normalizeOffer } from "./offer.helpers.js";
import { sanitizeCsvCell } from "../../admin/reports/exporters/csv.exporter.js";

const EXPORT_BATCH_SIZE = 500;

const csvValue = (value) => {
  const stringValue = sanitizeCsvCell(value);
  return `"${stringValue.replaceAll('"', '""')}"`;
};

const offerToCsvRow = (offer, index) => [
  index + 1,
  offer.candidateName,
  offer.candidateEmail,
  offer.role,
  offer.department,
  formatCurrency(offer.compensation, offer.compensationType),
  offer.status,
  formatDate(offer.targetDoj),
];

export const streamOffersCsvService = async (user, writable, filters = {}) => {
  const recruiterId = ensureRecruiter(user);
  const total = await countOffers({ ...filters, recruiterId });
  const header = ["S.No", "Candidate", "Email", "Role", "Department", "Compensation", "Status", "Target DOJ"];
  let exportedCount = 0;

  writable.write(`${header.map(csvValue).join(",")}\n`);

  const totalPages = Math.ceil(total / EXPORT_BATCH_SIZE);

  for (let page = 1; page <= totalPages; page += 1) {
    const offers = await findOffers({
      ...filters,
      recruiterId,
      page,
      limit: EXPORT_BATCH_SIZE,
    });

    if (!offers.length) break;

    for (const offer of offers) {
      writable.write(`${offerToCsvRow(offer, exportedCount).map(csvValue).join(",")}\n`);
      exportedCount += 1;
    }
  }

  return { exportedCount, total };
};

export const exportOffersCsvService = async (user, filters = {}) => {
  const chunks = [];

  await streamOffersCsvService(user, {
    write: (chunk) => chunks.push(chunk),
  }, filters);

  return chunks.join("").replace(/\n$/, "");
};

const buildSimplePdf = (lines) => new Promise((resolve, reject) => {
  // Use pdfkit so Unicode names, rupee symbols, and special characters render safely.
  const doc = new PDFDocument({ margin: 50, size: "A4" });
  const chunks = [];

  doc.on("data", (chunk) => chunks.push(chunk));
  doc.on("error", reject);
  doc.on("end", () => resolve(Buffer.concat(chunks)));

  lines.forEach((line) => {
    if (line) doc.text(line, { lineGap: 6 });
    else doc.moveDown();
  });

  doc.end();
});

export const downloadOfferPdfService = async (user, offerId) => {
  const recruiterId = ensureRecruiter(user);
  const existingOffer = await findOfferById(offerId, recruiterId);

  if (!existingOffer) {
    throw new ApiError(404, "Offer not found.");
  }

  const offer = normalizeOffer(existingOffer);
  const lines = [
    // Match the generated offer email subject in downloaded PDFs.
    offer.emailSubject || `Offer Letter \u2013 ${offer.role}`,
    "",
    `Dear ${offer.candidateName},`,
    `We are delighted to offer you the role of ${offer.role} at ${offer.companyName}.`,
    `Compensation: ${offer.displayCompensation}`,
    `Tentative Joining Date: ${offer.targetDoj}`,
    `Department: ${offer.department}`,
  ];

  return {
    filename: `offer-${offer._id}.pdf`,
    buffer: await buildSimplePdf(lines),
  };
};
