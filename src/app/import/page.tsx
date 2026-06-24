"use client";

import { useState, useRef } from "react";
import {
  DonorCategory,
  CATEGORY_LABELS,
} from "@/types/donor";
import {
  parseDonorFile,
  ParsedDonorRow,
  ImportPreview,
  markDuplicateRows,
} from "@/lib/import";
import { bulkImportDonors, normalizeDonorName } from "@/lib/storage";
import { useDonors } from "@/hooks/useDonors";
import { cn, formatCurrency } from "@/lib/utils";
import {
  Upload,
  FileSpreadsheet,
  FileText,
  FileType,
  CheckCircle,
  AlertCircle,
  Loader2,
  X,
} from "lucide-react";

const categories: DonorCategory[] = [
  "monthly",
  "yearly",
  "ramzan",
  "qurbani",
  "reference",
];

export default function ImportPage() {
  const { refresh, donors } = useDonors();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedCategory, setSelectedCategory] =
    useState<DonorCategory>("monthly");
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    added: number;
    updated: number;
    errors: string[];
  } | null>(null);

  const getExistingNames = (category: DonorCategory) => {
    return new Set(
      donors
        .filter((d) => d.category === category)
        .map((d) => normalizeDonorName(d.donorName))
    );
  };

  const applyCategoryToPreview = (
    parsed: ImportPreview,
    category: DonorCategory
  ): ImportPreview => {
    const existingNames = getExistingNames(category);
    const rows = markDuplicateRows(
      parsed.rows.map((row) => ({ ...row, category })),
      existingNames
    );
    return { ...parsed, rows };
  };

  const handleCategoryChange = (category: DonorCategory) => {
    setSelectedCategory(category);
    if (preview) {
      setPreview(applyCategoryToPreview(preview, category));
    }
  };

  const handleFileSelect = async (file: File) => {
    setError(null);
    setResult(null);
    setLoading(true);

    try {
      const parsed = await parseDonorFile(file, selectedCategory);
      if (parsed.rows.length === 0) {
        setError(
          "No donor data found in the file. Make sure your file has columns like Name, Amount, Contact, etc."
        );
        setPreview(null);
      } else {
        setPreview(applyCategoryToPreview(parsed, selectedCategory));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to parse file");
      setPreview(null);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFileSelect(file);
    e.target.value = "";
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) handleFileSelect(file);
  };

  const handleImport = () => {
    if (!preview) return;

    const validRows = preview.rows.filter((r) => r.valid);
    if (validRows.length === 0) {
      setError("No valid rows to import. Please fix the errors shown below.");
      return;
    }

    setImporting(true);
    setError(null);

    const items = validRows.map((row) => ({
      category: selectedCategory,
      data: {
        donorName: row.donorName,
        referenceName: row.referenceName,
        amount: row.amount,
        contact: row.contact,
        address: row.address,
        message: row.message,
        paymentReceived: row.paymentReceived,
      },
    }));

    const importResult = bulkImportDonors(items);
    refresh();
    setResult(importResult);
    setImporting(false);

    if (importResult.added > 0 || importResult.updated > 0) {
      setPreview(null);
    }
  };

  const clearPreview = () => {
    setPreview(null);
    setError(null);
    setResult(null);
  };

  const validCount = preview?.rows.filter((r) => r.valid).length ?? 0;
  const invalidCount = preview ? preview.rows.length - validCount : 0;
  const newCount = preview?.rows.filter((r) => r.valid && !r.isDuplicate).length ?? 0;
  const updateCount = preview?.rows.filter((r) => r.valid && r.isDuplicate).length ?? 0;

  const fileTypeIcon = {
    excel: FileSpreadsheet,
    word: FileType,
    pdf: FileText,
  };

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Import Donors</h1>
        <p className="mt-1 text-sm text-gray-500">
          Upload Excel, Word, or PDF files to extract donor data and import into
          the selected category
        </p>
      </div>

      {result && (
        <div
          className={cn(
            "mb-6 rounded-xl border p-4",
            result.added > 0 || result.updated > 0
              ? "border-green-200 bg-green-50"
              : "border-red-200 bg-red-50"
          )}
        >
          <div className="flex items-start gap-3">
            {result.added > 0 || result.updated > 0 ? (
              <CheckCircle className="mt-0.5 h-5 w-5 shrink-0 text-green-600" />
            ) : (
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
            )}
            <div>
              <p
                className={cn(
                  "font-medium",
                  result.added > 0 || result.updated > 0
                    ? "text-green-800"
                    : "text-red-800"
                )}
              >
                {result.added > 0 || result.updated > 0
                  ? `Import complete: ${result.added} new donor${result.added !== 1 ? "s" : ""}, ${result.updated} updated (duplicate merged into same row)`
                  : "Import failed"}
              </p>
              {result.errors.length > 0 && (
                <ul className="mt-2 space-y-1 text-sm text-red-700">
                  {result.errors.map((err, i) => (
                    <li key={i}>• {err}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-1">
          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold text-gray-900">
              Select Category
            </h2>
            <p className="mb-4 text-sm text-gray-500">
              All donors from this file will be saved in the category you select
              below.
            </p>
            <div className="space-y-2">
              {categories.map((cat) => (
                <label
                  key={cat}
                  className={cn(
                    "flex cursor-pointer items-center gap-3 rounded-lg border-2 px-4 py-3 transition-all",
                    selectedCategory === cat
                      ? "border-emerald-500 bg-emerald-50"
                      : "border-gray-200 hover:border-emerald-300"
                  )}
                >
                  <input
                    type="radio"
                    name="category"
                    value={cat}
                    checked={selectedCategory === cat}
                    onChange={() => handleCategoryChange(cat)}
                    className="h-4 w-4 text-emerald-600 focus:ring-emerald-500"
                  />
                  <span className="text-sm font-medium text-gray-900">
                    {CATEGORY_LABELS[cat]}
                  </span>
                </label>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="mb-2 text-lg font-semibold text-gray-900">
              Supported Formats
            </h2>
            <ul className="space-y-2 text-sm text-gray-600">
              <li className="flex items-center gap-2">
                <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
                Excel (.xlsx, .xls, .csv)
              </li>
              <li className="flex items-center gap-2">
                <FileType className="h-4 w-4 text-blue-600" />
                Word (.docx)
              </li>
              <li className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-red-600" />
                PDF (.pdf)
              </li>
            </ul>
            <p className="mt-4 text-xs text-gray-500">
              Expected columns: Name, Amount, Contact, Address, Reference (for
              reference donors), Payment Status. Column names are flexible.
            </p>
            <p className="mt-2 text-xs text-amber-700">
              If a donor already exists in this category, a new payment column
              will be added to the same row instead of creating a duplicate.
            </p>
          </div>
        </div>

        <div className="lg:col-span-2">
          {!preview ? (
            <div
              onDrop={handleDrop}
              onDragOver={(e) => e.preventDefault()}
              className={cn(
                "flex min-h-[300px] flex-col items-center justify-center rounded-xl border-2 border-dashed bg-white p-8 transition-colors",
                loading
                  ? "border-emerald-300 bg-emerald-50"
                  : "border-gray-300 hover:border-emerald-400 hover:bg-gray-50"
              )}
            >
              {loading ? (
                <>
                  <Loader2 className="h-12 w-12 animate-spin text-emerald-600" />
                  <p className="mt-4 text-sm font-medium text-gray-700">
                    Extracting data from file...
                  </p>
                </>
              ) : (
                <>
                  <Upload className="h-12 w-12 text-gray-400" />
                  <p className="mt-4 text-lg font-medium text-gray-700">
                    Drop your file here
                  </p>
                  <p className="mt-1 text-sm text-gray-500">
                    Importing into{" "}
                    <span className="font-medium text-emerald-700">
                      {CATEGORY_LABELS[selectedCategory]}
                    </span>
                  </p>
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="mt-6 rounded-lg bg-emerald-600 px-6 py-2.5 text-sm font-medium text-white hover:bg-emerald-700"
                  >
                    Choose File
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".xlsx,.xls,.csv,.docx,.doc,.pdf"
                    onChange={handleInputChange}
                    className="hidden"
                  />
                </>
              )}
            </div>
          ) : (
            <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
                <div className="flex items-center gap-3">
                  {(() => {
                    const Icon = fileTypeIcon[preview.fileType];
                    return <Icon className="h-5 w-5 text-emerald-600" />;
                  })()}
                  <div>
                    <p className="font-medium text-gray-900">
                      {preview.fileName}
                    </p>
                    <p className="text-sm text-gray-500">
                      → {CATEGORY_LABELS[selectedCategory]} • {newCount} new •{" "}
                      {updateCount} updates • {invalidCount} errors
                    </p>
                  </div>
                </div>
                <button
                  onClick={clearPreview}
                  className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {preview.sheetInfo && preview.sheetInfo.length > 0 && (
                <div className="border-b border-gray-100 bg-gray-50 px-6 py-3">
                  <p className="text-xs font-medium text-gray-500">Sheets detected:</p>
                  <ul className="mt-1 space-y-0.5">
                    {preview.sheetInfo.map((info, i) => (
                      <li key={i} className="text-sm text-gray-700">
                        {info}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="max-h-[400px] overflow-auto">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left font-medium text-gray-600">
                        #
                      </th>
                      <th className="px-4 py-3 text-left font-medium text-gray-600">
                        Name
                      </th>
                      <th className="px-4 py-3 text-left font-medium text-gray-600">
                        Category
                      </th>
                      <th className="px-4 py-3 text-left font-medium text-gray-600">
                        Amount
                      </th>
                      <th className="px-4 py-3 text-left font-medium text-gray-600">
                        Contact
                      </th>
                      <th className="px-4 py-3 text-left font-medium text-gray-600">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {preview.rows.map((row, i) => (
                      <PreviewRow key={i} row={row} />
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex items-center justify-between border-t border-gray-200 px-6 py-4">
                <p className="text-sm text-gray-500">
                  {newCount} new + {updateCount} update
                  {updateCount !== 1 ? "s" : ""} in{" "}
                  {CATEGORY_LABELS[selectedCategory]}
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={clearPreview}
                    className="rounded-lg px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleImport}
                    disabled={importing || validCount === 0}
                    className="flex items-center gap-2 rounded-lg bg-emerald-600 px-6 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {importing ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Importing...
                      </>
                    ) : (
                      <>
                        <Upload className="h-4 w-4" />
                        Import {validCount} Row{validCount !== 1 ? "s" : ""}
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}

          {error && (
            <div className="mt-4 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
              <p className="text-sm text-red-800">{error}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function PreviewRow({ row }: { row: ParsedDonorRow }) {
  return (
    <tr className={cn(!row.valid && "bg-red-50", row.isDuplicate && row.valid && "bg-amber-50")}>
      <td className="px-4 py-3 text-gray-500">{row.rowIndex}</td>
      <td className="px-4 py-3">
        <p className="font-medium text-gray-900">{row.donorName || "—"}</p>
        {row.referenceName && (
          <p className="text-xs text-gray-500">Ref: {row.referenceName}</p>
        )}
        {row.error && (
          <p className="text-xs text-red-600">{row.error}</p>
        )}
      </td>
      <td className="px-4 py-3">
        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800">
          {CATEGORY_LABELS[row.category]}
        </span>
      </td>
      <td className="px-4 py-3 text-gray-700">
        {row.amount > 0 ? formatCurrency(row.amount) : "—"}
      </td>
      <td className="px-4 py-3 text-gray-700">{row.contact || "—"}</td>
      <td className="px-4 py-3">
        {!row.valid ? (
          <span className="text-xs font-medium text-red-600">Error</span>
        ) : row.isDuplicate ? (
          <span className="text-xs font-medium text-amber-700">Update row</span>
        ) : (
          <span className="text-xs font-medium text-green-600">New</span>
        )}
      </td>
    </tr>
  );
}
