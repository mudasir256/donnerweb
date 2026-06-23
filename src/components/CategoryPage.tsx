"use client";

import { DonorCategory, CATEGORY_LABELS } from "@/types/donor";
import { useDonors } from "@/hooks/useDonors";
import { exportCategoryPDF } from "@/lib/pdf";
import DonorTable from "./DonorTable";
import { FileDown } from "lucide-react";

interface CategoryPageProps {
  category: DonorCategory;
  showReference?: boolean;
}

export default function CategoryPage({
  category,
  showReference = false,
}: CategoryPageProps) {
  const { donors } = useDonors();
  const categoryDonors = donors.filter((d) => d.category === category);
  const paidCount = categoryDonors.filter((d) => d.paymentReceived).length;
  const pendingCount = categoryDonors.length - paidCount;
  const totalCollection = categoryDonors
    .filter((d) => d.paymentReceived)
    .reduce((s, d) => s + d.amount, 0);

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {CATEGORY_LABELS[category]} Donors
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            {categoryDonors.length} donors • {paidCount} paid • {pendingCount}{" "}
            pending • Rs. {totalCollection.toLocaleString("en-PK")} collected
          </p>
        </div>
        <button
          onClick={() => exportCategoryPDF(donors, category)}
          disabled={categoryDonors.length === 0}
          className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <FileDown className="h-4 w-4" />
          Export PDF
        </button>
      </div>

      <DonorTable
        donors={categoryDonors}
        category={category}
        showReference={showReference}
      />
    </div>
  );
}
