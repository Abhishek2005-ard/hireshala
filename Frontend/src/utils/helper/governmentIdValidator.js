const VERHOEFF_D = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 2, 3, 4, 0, 6, 7, 8, 9, 5],
  [2, 3, 4, 0, 1, 7, 8, 9, 5, 6],
  [3, 4, 0, 1, 2, 8, 9, 5, 6, 7],
  [4, 0, 1, 2, 3, 9, 5, 6, 7, 8],
  [5, 9, 8, 7, 6, 0, 4, 3, 2, 1],
  [6, 5, 9, 8, 7, 1, 0, 4, 3, 2],
  [7, 6, 5, 9, 8, 2, 1, 0, 4, 3],
  [8, 7, 6, 5, 9, 3, 2, 1, 0, 4],
  [9, 8, 7, 6, 5, 4, 3, 2, 1, 0],
];

const VERHOEFF_P = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 5, 7, 6, 2, 8, 3, 0, 9, 4],
  [5, 8, 0, 3, 7, 9, 6, 1, 4, 2],
  [8, 9, 1, 6, 0, 4, 3, 5, 2, 7],
  [9, 4, 5, 3, 1, 2, 6, 8, 7, 0],
  [4, 2, 8, 6, 5, 7, 3, 9, 0, 1],
  [2, 7, 9, 3, 8, 0, 6, 4, 1, 5],
  [7, 0, 4, 6, 9, 1, 3, 2, 5, 8],
];

export const verifyVerhoeff = (digits) => {
  if (!/^[0-9]+$/.test(String(digits || ""))) return false;
  let checksum = 0;
  const len = digits.length;
  for (let i = 0; i < len; i += 1) {
    checksum = VERHOEFF_D[checksum][VERHOEFF_P[i % 8][Number(digits[len - 1 - i])]];
  }
  return checksum === 0;
};

const stripAllWhitespace = (val) => String(val ?? "").replace(/\s+/g, "").toUpperCase();
const stripSpacesAndHyphensUpper = (val) => String(val ?? "").replace(/[\s-]+/g, "").toUpperCase();
const trimUpper = (val) => String(val ?? "").trim().toUpperCase();
const trimRaw = (val) => String(val ?? "").trim();

const idSpec = (regex, placeholder, message, normalize, maxLength) => ({
  regex,
  placeholder,
  message,
  normalize,
  maxLength,
});

const ID_RULES = {
  "aadhaar card": idSpec(
    /^[2-9][0-9]{3}[ -]?[0-9]{4}[ -]?[0-9]{4}$/,
    "e.g. 2345 6789 0123",
    "Enter valid Aadhaar number",
    trimRaw,
    14
  ),
  "pan card": idSpec(
    /^[A-Z]{5}[0-9]{4}[A-Z]$/,
    "e.g. ABCDE1234F",
    "Enter valid PAN number",
    trimUpper,
    10
  ),
  passport: idSpec(
    /^[A-Z][0-9]{7}$/,
    "e.g. A1234567",
    "Enter valid Passport number",
    trimUpper,
    8
  ),
  "voter id": idSpec(
    /^[A-Z]{3}[0-9]{7}$/,
    "e.g. ABC1234567",
    "Enter valid Voter ID number",
    stripAllWhitespace,
    12
  ),
  "driving license": idSpec(
    /^[A-Z]{2}[0-9]{2}[0-9]{4}[0-9]{7}$/,
    "e.g. AP0220201234567",
    "Enter valid Driving License number",
    stripSpacesAndHyphensUpper,
    17
  ),
};

const resolveRuleKey = (idType) => {
  const lower = String(idType || "").trim().toLowerCase();
  if (!lower) return "";
  if (lower.includes("aadhaar") || lower.includes("aadhar")) return "aadhaar card";
  if (lower.includes("pan")) return "pan card";
  if (lower.includes("passport")) return "passport";
  if (lower.includes("voter") || lower.includes("epic")) return "voter id";
  if (lower.includes("driving") || lower === "dl") return "driving license";
  return "";
};

export const getGovernmentIdMeta = (idType) =>
  ID_RULES[resolveRuleKey(idType)] || {
    placeholder: "Enter ID number",
    maxLength: 30,
  };

export const isMaskedAadhaar = (value) =>
  /^XXXX[ -]?XXXX[ -]?[0-9]{4}$/i.test(String(value || "").trim());

export const maskAadhaarNumber = (value) => {
  const trimmed = String(value || "").trim();
  if (!trimmed) return "";
  if (isMaskedAadhaar(trimmed)) {
    const tail = trimmed.slice(-4);
    return `XXXX XXXX ${tail}`;
  }
  const digits = trimmed.replace(/[\s-]+/g, "");
  if (digits.length === 12) {
    return `XXXX XXXX ${digits.slice(-4)}`;
  }
  return trimmed;
};

export const formatGovernmentIdInput = (idType, value) => {
  const str = String(value ?? "");
  const key = resolveRuleKey(idType);
  if (!key || key === "aadhaar card") return str;
  return str.toUpperCase();
};

export const validateGovernmentId = (
  idType,
  value,
  { allowMaskedAadhaar = false } = {}
) => {
  const key = resolveRuleKey(idType);
  if (!key) return "Select a valid government ID type";

  const trimmed = String(value ?? "").trim();
  if (!trimmed) return "ID Number is required";

  if (key === "aadhaar card") {
    if (allowMaskedAadhaar && isMaskedAadhaar(trimmed)) return true;
    const rule = ID_RULES[key];
    if (!rule.regex.test(trimmed)) return rule.message;
    const digits = trimmed.replace(/[\s-]+/g, "");
    if (!verifyVerhoeff(digits)) return rule.message;
    return true;
  }

  const rule = ID_RULES[key];
  const normalized = rule.normalize(trimmed);
  return rule.regex.test(normalized) ? true : rule.message;
};

export const prepareGovernmentIdForSubmit = (idType, value) => {
  const key = resolveRuleKey(idType);
  const trimmed = String(value ?? "").trim();
  if (!trimmed) return "";
  if (key === "aadhaar card") {
    return isMaskedAadhaar(trimmed)
      ? maskAadhaarNumber(trimmed)
      : trimmed.replace(/[\s-]+/g, "");
  }
  const rule = ID_RULES[key];
  return rule ? rule.normalize(trimmed) : trimmed;
};
