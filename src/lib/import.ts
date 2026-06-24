import * as XLSX from "xlsx";
import mammoth from "mammoth";
import { DonorCategory, CATEGORY_LABELS } from "@/types/donor";
import { normalizeDonorName } from "@/lib/storage";

export interface ParsedDonorRow {
  donorName: string;
  referenceName: string;
  amount: number;
  contact: string;
  address: string;
  message: string;
  paymentReceived: boolean;
  category: DonorCategory;
  rowIndex: number;
  valid: boolean;
  error?: string;
  isDuplicate?: boolean;
}

export interface ImportPreview {
  fileName: string;
  fileType: "excel" | "word" | "pdf";
  rows: ParsedDonorRow[];
  sheetInfo?: string[];
}

type FieldKey =
  | "donorName"
  | "referenceName"
  | "amount"
  | "contact"
  | "address"
  | "message"
  | "paymentReceived"
  | "category";

const COLUMN_ALIASES: Record<string, FieldKey> = {
  "donor name": "donorName",
  name: "donorName",
  donor: "donorName",
  "donor_name": "donorName",
  "full name": "donorName",
  "member name": "donorName",
  "person name": "donorName",
  "reference name": "referenceName",
  reference: "referenceName",
  "reference person": "referenceName",
  "referred by": "referenceName",
  referrer: "referenceName",
  "donor id": "referenceName",
  "donor code": "referenceName",
  code: "referenceName",
  id: "referenceName",
  amount: "amount",
  donation: "amount",
  "donation amount": "amount",
  rs: "amount",
  "rs.": "amount",
  rupees: "amount",
  total: "amount",
  contact: "contact",
  phone: "contact",
  mobile: "contact",
  "contact number": "contact",
  "phone number": "contact",
  cell: "contact",
  tel: "contact",
  telephone: "contact",
  whatsapp: "contact",
  address: "address",
  location: "address",
  city: "address",
  message: "message",
  notes: "message",
  remarks: "message",
  comment: "message",
  paid: "paymentReceived",
  "payment received": "paymentReceived",
  "payment status": "paymentReceived",
};

const HEADER_SKIP_FIELDS = new Set([
  "date",
  "donation date",
  "pay date",
  "payment date",
  "month",
  "year",
  "s no",
  "sno",
  "sr",
  "sr no",
  "serial",
  "#",
  "no",
]);

interface ColumnMapping {
  donorName?: number;
  referenceName?: number;
  amount?: number;
  contact?: number;
  address?: number;
  message?: number;
  paymentReceived?: number;
}

function isDateValue(value: string): boolean {
  const s = value.trim();
  if (!s) return false;
  if (/^\d{1,2}-\d{1,2}-\d{1,2}$/.test(s)) return true;
  if (/^\d{1,2}-\d{2}-\d{2}$/.test(s)) return true;
  if (/^\d{1,2}\/\d{1,2}\/\d{2,4}$/.test(s)) return true;
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return true;
  if (/^\d{1,2}-\w{3}-\d{2,4}$/i.test(s)) return true;
  return false;
}

function isPhoneValue(value: string): boolean {
  const s = value.trim();
  if (!s) return false;
  const digits = s.replace(/[\s\-().]/g, "").replace(/^\+/, "");
  if (/^(92)?0?3\d{9}$/.test(digits)) return true;
  if (/^0\d{10}$/.test(digits)) return true;
  if (digits.length >= 10 && digits.length <= 13 && /^\d+$/.test(digits)) {
    return digits.startsWith("03") || digits.startsWith("0");
  }
  return false;
}

function isReferenceCode(value: string): boolean {
  return /^[A-Z]{2}\s?\d{3,6}$/i.test(value.trim());
}

function isLikelyAmountValue(value: string): boolean {
  const num = parseAmount(value);
  return num >= 50 && num <= 50_000_000;
}

function isLikelyNameValue(value: string): boolean {
  const s = value.trim();
  if (!s || s.length < 2) return false;
  if (isDateValue(s)) return false;
  if (isPhoneValue(s)) return false;
  if (isReferenceCode(s)) return false;
  if (isLikelyAmountValue(s) && /^[\d,.\sRs]+$/i.test(s)) return false;
  if (/^\d+$/.test(s)) return false;
  if (/[a-zA-Z\u0600-\u06FF]/.test(s)) return true;
  return s.length >= 3 && !/^\d/.test(s);
}

function inferColumnMapping(
  dataRows: unknown[][],
  headerMap?: Map<number, FieldKey>
): ColumnMapping {
  const mapping: ColumnMapping = {};
  if (dataRows.length === 0) return mapping;

  const colCount = Math.max(...dataRows.map((r) => r?.length ?? 0));
  const sampleRows = dataRows.slice(0, Math.min(20, dataRows.length));

  const scores: Record<
    number,
    { name: number; contact: number; amount: number; ref: number; address: number }
  > = {};

  for (let col = 0; col < colCount; col++) {
    scores[col] = { name: 0, contact: 0, amount: 0, ref: 0, address: 0 };
    for (const row of sampleRows) {
      const val = String(row?.[col] ?? "").trim();
      if (!val) continue;
      if (isLikelyNameValue(val)) scores[col].name++;
      if (isPhoneValue(val)) scores[col].contact++;
      if (isLikelyAmountValue(val)) scores[col].amount++;
      if (isReferenceCode(val)) scores[col].ref++;
      if (val.length > 8 && !isPhoneValue(val) && !isDateValue(val) && !isLikelyAmountValue(val)) {
        scores[col].address++;
      }
    }
  }

  if (headerMap) {
    for (const [col, field] of headerMap.entries()) {
      if (field === "donorName") mapping.donorName = col;
      if (field === "referenceName") mapping.referenceName = col;
      if (field === "amount") mapping.amount = col;
      if (field === "contact") mapping.contact = col;
      if (field === "address") mapping.address = col;
      if (field === "message") mapping.message = col;
      if (field === "paymentReceived") mapping.paymentReceived = col;
    }
  }

  const usedCols = new Set<number>();

  const pickBest = (
    field: keyof ColumnMapping,
    scoreKey: keyof (typeof scores)[number],
    minScore = 1
  ) => {
    if (mapping[field] !== undefined) {
      usedCols.add(mapping[field]!);
      return;
    }
    let bestCol = -1;
    let bestScore = minScore - 1;
    for (const [colStr, s] of Object.entries(scores)) {
      const col = Number(colStr);
      if (usedCols.has(col)) continue;
      if (s[scoreKey] > bestScore) {
        bestScore = s[scoreKey];
        bestCol = col;
      }
    }
    if (bestCol >= 0) {
      mapping[field] = bestCol;
      usedCols.add(bestCol);
    }
  };

  pickBest("amount", "amount");
  pickBest("contact", "contact");
  pickBest("donorName", "name");
  pickBest("referenceName", "ref", 0);
  pickBest("address", "address", 0);

  return mapping;
}

function extractRowWithMapping(
  row: unknown[],
  mapping: ColumnMapping,
  defaultCategory: DonorCategory,
  rowIndex: number
): ParsedDonorRow {
  const get = (col?: number) =>
    col !== undefined ? String(row[col] ?? "").trim() : "";

  let donorName = get(mapping.donorName);
  let contact = get(mapping.contact);

  if (!donorName || isDateValue(donorName) || isReferenceCode(donorName)) {
    for (let col = 0; col < row.length; col++) {
      const val = String(row[col] ?? "").trim();
      if (isLikelyNameValue(val)) {
        donorName = val;
        break;
      }
    }
  }

  if (!contact || isReferenceCode(contact) || isDateValue(contact)) {
    for (let col = 0; col < row.length; col++) {
      const val = String(row[col] ?? "").trim();
      if (isPhoneValue(val)) {
        contact = val;
        break;
      }
    }
  }

  let referenceName = get(mapping.referenceName);
  if (!referenceName) {
    for (let col = 0; col < row.length; col++) {
      const val = String(row[col] ?? "").trim();
      if (isReferenceCode(val)) {
        referenceName = val;
        break;
      }
    }
  }

  const donor: ParsedDonorRow = {
    donorName,
    referenceName,
    amount: parseAmount(get(mapping.amount)),
    contact,
    address: get(mapping.address),
    message: get(mapping.message),
    paymentReceived: parsePaymentStatus(get(mapping.paymentReceived)),
    category: defaultCategory,
    rowIndex,
    valid: true,
  };

  if (!donor.donorName || isDateValue(donor.donorName)) {
    donor.valid = false;
    donor.error = "Missing donor name";
  } else if (donor.amount <= 0) {
    donor.valid = false;
    donor.error = "Invalid amount";
  } else if (defaultCategory === "reference" && !donor.referenceName) {
    donor.valid = false;
    donor.error = "Reference name required for reference category";
  }

  return donor;
}

const CATEGORY_ALIASES: Record<string, DonorCategory> = {
  monthly: "monthly",
  month: "monthly",
  yearly: "yearly",
  year: "yearly",
  annual: "yearly",
  ramzan: "ramzan",
  ramadan: "ramzan",
  rashan: "ramzan",
  "ramzan rashan": "ramzan",
  qurbani: "qurbani",
  eid: "qurbani",
  reference: "reference",
  "reference member": "reference",
  referred: "reference",
  member: "reference",
};

function normalizeHeader(header: string): string {
  return header
    .toString()
    .trim()
    .toLowerCase()
    .replace(/[_\-]+/g, " ")
    .replace(/\s+/g, " ");
}

function mapHeader(header: string): FieldKey | null {
  const normalized = normalizeHeader(header);
  if (HEADER_SKIP_FIELDS.has(normalized)) return null;
  return COLUMN_ALIASES[normalized] ?? null;
}

export function detectCategoryFromText(text: string): DonorCategory | null {
  const lower = text.toLowerCase();
  for (const [alias, category] of Object.entries(CATEGORY_ALIASES)) {
    if (lower.includes(alias)) return category;
  }
  return null;
}

function parseCategory(value: unknown): DonorCategory | null {
  if (!value) return null;
  const str = String(value).trim().toLowerCase();
  return CATEGORY_ALIASES[str] ?? detectCategoryFromText(str);
}

function parseAmount(value: unknown): number {
  if (typeof value === "number") return value;
  const str = String(value ?? "")
    .replace(/[rs.,\s]/gi, "")
    .trim();
  const num = parseFloat(str);
  return isNaN(num) ? 0 : num;
}

function parsePaymentStatus(value: unknown): boolean {
  if (typeof value === "boolean") return value;
  const str = String(value ?? "")
    .trim()
    .toLowerCase();
  return ["yes", "y", "true", "1", "paid", "received", "done", "✓", "✔"].includes(
    str
  );
}

function isEmptyRow(values: unknown[]): boolean {
  return values.every(
    (v) => v === null || v === undefined || String(v).trim() === ""
  );
}

function rowToDonor(
  rawRow: Record<string, unknown>,
  headerMap: Map<number, FieldKey>,
  columnMapping: ColumnMapping,
  defaultCategory: DonorCategory,
  rowIndex: number
): ParsedDonorRow {
  const row: unknown[] = [];
  const maxCol = Math.max(
    ...Object.keys(rawRow).map(Number),
    columnMapping.donorName ?? 0,
    columnMapping.amount ?? 0,
    columnMapping.contact ?? 0
  );
  for (let i = 0; i <= maxCol; i++) {
    row[i] = rawRow[String(i)] ?? "";
  }

  return extractRowWithMapping(row, columnMapping, defaultCategory, rowIndex);
}

function buildHeaderMap(headers: unknown[]): Map<number, FieldKey> {
  const map = new Map<number, FieldKey>();
  headers.forEach((header, index) => {
    const field = mapHeader(String(header ?? ""));
    if (field) map.set(index, field);
  });
  return map;
}

function sheetRowsToDonors(
  sheetData: unknown[][],
  defaultCategory: DonorCategory,
  startRowIndex = 1
): ParsedDonorRow[] {
  if (sheetData.length < 1) return [];

  let headerRowIndex = 0;
  let headers = sheetData[0];
  let headerMap = buildHeaderMap(headers);

  if (headerMap.size === 0 && sheetData.length > 1) {
    headerMap = buildHeaderMap(sheetData[1]);
    if (headerMap.size > 0) {
      headerRowIndex = 1;
      headers = sheetData[1];
    }
  }

  const dataRows = sheetData.slice(headerRowIndex + 1);
  const columnMapping = inferColumnMapping(dataRows, headerMap);

  if (
    columnMapping.donorName === undefined &&
    columnMapping.amount === undefined &&
    headerMap.size === 0
  ) {
    return parseUnstructuredRows(sheetData, defaultCategory, startRowIndex, columnMapping);
  }

  const rows: ParsedDonorRow[] = [];
  for (let i = 0; i < dataRows.length; i++) {
    const row = dataRows[i];
    if (!row || isEmptyRow(row)) continue;

    const rawRow: Record<string, unknown> = {};
    row.forEach((cell, colIndex) => {
      rawRow[String(colIndex)] = cell;
    });

    rows.push(
      rowToDonor(rawRow, headerMap, columnMapping, defaultCategory, startRowIndex + headerRowIndex + i + 1)
    );
  }

  return rows;
}

function parseUnstructuredRows(
  sheetData: unknown[][],
  defaultCategory: DonorCategory,
  startRowIndex = 1,
  existingMapping?: ColumnMapping
): ParsedDonorRow[] {
  const dataRows = sheetData.filter((row) => row && !isEmptyRow(row));
  const columnMapping =
    existingMapping ?? inferColumnMapping(dataRows.slice(1));

  const rows: ParsedDonorRow[] = [];

  for (let i = 0; i < sheetData.length; i++) {
    const row = sheetData[i];
    if (!row || isEmptyRow(row)) continue;

    const cells = row.map((c) => String(c ?? "").trim());
    if (cells.filter(Boolean).length < 2) continue;

    const firstCell = cells.find((c) => c)?.toLowerCase() ?? "";
    if (
      mapHeader(firstCell) ||
      HEADER_SKIP_FIELDS.has(firstCell) ||
      ["s.no", "sno", "sr", "sr.", "#", "no", "no."].includes(firstCell)
    ) {
      continue;
    }

    rows.push(
      extractRowWithMapping(cells, columnMapping, defaultCategory, startRowIndex + i)
    );
  }

  return rows;
}

export async function parseExcelFile(
  file: File,
  defaultCategory: DonorCategory
): Promise<ImportPreview> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: "array" });
  const allRows: ParsedDonorRow[] = [];
  const sheetInfo: string[] = [];

  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName];
    const data = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
      header: 1,
      defval: "",
    }) as unknown[][];

    const rows = sheetRowsToDonors(data, defaultCategory, 1);
    allRows.push(...rows);
    sheetInfo.push(
      `${sheetName} → ${CATEGORY_LABELS[defaultCategory]} (${rows.length} rows)`
    );
  }

  return {
    fileName: file.name,
    fileType: "excel",
    rows: allRows,
    sheetInfo,
  };
}

function parseHtmlTables(html: string, defaultCategory: DonorCategory): ParsedDonorRow[] {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, "text/html");
  const tables = doc.querySelectorAll("table");
  const allRows: ParsedDonorRow[] = [];

  tables.forEach((table, tableIndex) => {
    const rows = table.querySelectorAll("tr");
    const sheetData: unknown[][] = [];

    rows.forEach((tr) => {
      const cells = Array.from(tr.querySelectorAll("td, th")).map((cell) =>
        cell.textContent?.trim() ?? ""
      );
      if (cells.length > 0) sheetData.push(cells);
    });

    if (sheetData.length > 0) {
      allRows.push(
        ...sheetRowsToDonors(sheetData, defaultCategory, tableIndex * 1000 + 1)
      );
    }
  });

  return allRows;
}

function parseTextLines(text: string, defaultCategory: DonorCategory): ParsedDonorRow[] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const sheetData: unknown[][] = lines.map((line) => {
    if (line.includes("\t")) return line.split("\t");
    if (line.includes("|")) return line.split("|").map((c) => c.trim());
    const parts = line.split(/\s{2,}/);
    if (parts.length >= 2) return parts;
    return line.split(",").map((c) => c.trim());
  });

  return sheetRowsToDonors(sheetData, defaultCategory, 1);
}

export async function parseWordFile(
  file: File,
  defaultCategory: DonorCategory
): Promise<ImportPreview> {
  const buffer = await file.arrayBuffer();
  const htmlResult = await mammoth.convertToHtml({ arrayBuffer: buffer });
  let rows = parseHtmlTables(htmlResult.value, defaultCategory);

  if (rows.length === 0) {
    const textResult = await mammoth.extractRawText({ arrayBuffer: buffer });
    rows = parseTextLines(textResult.value, defaultCategory);
  }

  return {
    fileName: file.name,
    fileType: "word",
    rows,
  };
}

async function extractPdfText(buffer: ArrayBuffer): Promise<string> {
  const pdfjs = await import("pdfjs-dist");

  if (typeof window !== "undefined") {
    pdfjs.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.mjs`;
  }

  const pdf = await pdfjs.getDocument({ data: buffer }).promise;
  const pages: string[] = [];

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const pageText = content.items
      .map((item) => ("str" in item ? item.str : ""))
      .join(" ");
    pages.push(pageText);
  }

  return pages.join("\n");
}

export async function parsePdfFile(
  file: File,
  defaultCategory: DonorCategory
): Promise<ImportPreview> {
  const buffer = await file.arrayBuffer();
  const text = await extractPdfText(buffer);
  const rows = parseTextLines(text, defaultCategory);

  return {
    fileName: file.name,
    fileType: "pdf",
    rows,
  };
}

export function getFileType(file: File): "excel" | "word" | "pdf" | null {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (["xlsx", "xls", "csv"].includes(ext)) return "excel";
  if (["docx", "doc"].includes(ext)) return "word";
  if (ext === "pdf") return "pdf";

  const mime = file.type.toLowerCase();
  if (
    mime.includes("spreadsheet") ||
    mime.includes("excel") ||
    mime === "text/csv"
  )
    return "excel";
  if (mime.includes("word") || mime.includes("document")) return "word";
  if (mime === "application/pdf") return "pdf";

  return null;
}

export function markDuplicateRows(
  rows: ParsedDonorRow[],
  existingNames: Set<string>
): ParsedDonorRow[] {
  const seenInFile = new Set<string>();

  return rows.map((row) => {
    if (!row.valid) return row;

    const key = normalizeDonorName(row.donorName);
    const isDuplicate = existingNames.has(key) || seenInFile.has(key);
    seenInFile.add(key);

    return { ...row, isDuplicate };
  });
}

export async function parseDonorFile(
  file: File,
  defaultCategory: DonorCategory
): Promise<ImportPreview> {
  const fileType = getFileType(file);
  if (!fileType) {
    throw new Error(
      "Unsupported file type. Please upload an Excel (.xlsx, .xls), Word (.docx), or PDF file."
    );
  }

  switch (fileType) {
    case "excel":
      return parseExcelFile(file, defaultCategory);
    case "word":
      return parseWordFile(file, defaultCategory);
    case "pdf":
      return parsePdfFile(file, defaultCategory);
  }
}
