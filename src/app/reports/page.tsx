"use client";

import { useDonors } from "@/hooks/useDonors";
import { exportAllDonorsPDF, exportCategoryPDF } from "@/lib/pdf";
import { CATEGORY_LABELS, DonorCategory } from "@/types/donor";
import { FileDown, FileText } from "lucide-react";

const categories: DonorCategory[] = [
  "monthly",
  "yearly",
  "ramzan",
  "qurbani",
  "reference",
];

export default function ReportsPage() {
  const { donors } = useDonors();

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Reports</h1>
        <p className="mt-1 text-sm text-gray-500">
          Export donor data as PDF reports
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-100">
              <FileText className="h-6 w-6 text-emerald-600" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900">
                Export All Donors
              </h2>
              <p className="text-sm text-gray-500">
                Complete report with category-wise summary
              </p>
            </div>
          </div>
          <ul className="mb-4 space-y-1 text-sm text-gray-600">
            <li>• NGO name and date</li>
            <li>• Total donors and collection</li>
            <li>• Category-wise summary table</li>
            <li>• All donors list</li>
          </ul>
          <button
            onClick={() => exportAllDonorsPDF(donors)}
            disabled={donors.length === 0}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <FileDown className="h-4 w-4" />
            Download All Donors PDF
          </button>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-lg font-semibold text-gray-900">
            Category-wise Reports
          </h2>
          <div className="space-y-2">
            {categories.map((cat) => {
              const count = donors.filter((d) => d.category === cat).length;
              return (
                <button
                  key={cat}
                  onClick={() => exportCategoryPDF(donors, cat)}
                  disabled={count === 0}
                  className="flex w-full items-center justify-between rounded-lg border border-gray-200 px-4 py-3 text-sm hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span className="font-medium text-gray-700">
                    {CATEGORY_LABELS[cat]}
                  </span>
                  <span className="flex items-center gap-2 text-gray-500">
                    {count} donors
                    <FileDown className="h-4 w-4" />
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="mt-6 rounded-xl border border-blue-200 bg-blue-50 p-4">
        <p className="text-sm text-blue-800">
          <strong>Tip:</strong> Individual donor PDFs can be exported from any
          category table using the download icon next to each donor.
        </p>
      </div>
    </div>
  );
}
