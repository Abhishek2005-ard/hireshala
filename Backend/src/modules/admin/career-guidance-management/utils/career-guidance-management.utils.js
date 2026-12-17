import { Parser } from "json2csv";
import { buildSafeRegex } from "../../../../utils/regex.util.js";

export const buildGuidanceQuery = (query) => {
  const { status, search, startDate, endDate } = query;
  const queryObject = {};

  // Default filter: only paid consultations are shown on admin dashboard
  queryObject.paymentStatus = "SUCCESS";

  if (status) {
    queryObject.bookingStatus = status.trim().toUpperCase();
  }

  const pattern = buildSafeRegex(search);
  if (pattern) {
    queryObject.$or = [
      { fullName: pattern },
      { emailAddress: pattern },
      { mobileNumber: pattern },
    ];
  }

  if (startDate || endDate) {
    queryObject.bookingDate = {};
    if (startDate) {
      queryObject.bookingDate.$gte = startDate.trim();
    }
    if (endDate) {
      queryObject.bookingDate.$lte = endDate.trim();
    }
  }

  return queryObject;
};

export const convertToCSV = (requests) => {
  const data = requests.map((req, index) => {
    let callingDateFormatted = "-";
    if (req.callingDate) {
      const d = new Date(req.callingDate);
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, "0");
      const dd = String(d.getDate()).padStart(2, "0");
      const hh = String(d.getHours() % 12 || 12).padStart(2, "0");
      const min = String(d.getMinutes()).padStart(2, "0");
      const ampm = d.getHours() >= 12 ? "PM" : "AM";
      callingDateFormatted = `${yyyy}-${mm}-${dd} ${hh}:${min} ${ampm}`;
    }

    return {
      "S.No.": String(index + 1).padStart(2, "0"),
      Name: req.fullName,
      Email: req.emailAddress,
      "Mobile No.": req.mobileNumber,
      "Booking Date": req.bookingDate || "-",
      "Scheduled Time": req.scheduledTime || "-",
      Status: req.bookingStatus,
      "Calling Date": callingDateFormatted,
      "Goals & Challenges": req.goalsAndChallenges,
    };
  });

  const parser = new Parser();
  return parser.parse(data);
};
