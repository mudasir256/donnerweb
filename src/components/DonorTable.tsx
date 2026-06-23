"use client";

import { Fragment, useState } from "react";
import { Donor, DonorCategory } from "@/types/donor";
import { formatCurrency } from "@/lib/utils";
import { togglePaymentStatus, deleteDonor } from "@/lib/storage";
import { exportIndividualDonorPDF } from "@/lib/pdf";
import { useDonors } from "@/hooks/useDonors";
import PaymentBadge from "./PaymentBadge";
import EditDonorModal from "./EditDonorModal";
import { Pencil, Trash2, FileDown, History, CheckCircle, XCircle } from "lucide-react";

interface DonorTableProps {
  donors: Donor[];
  category: DonorCategory;
  showReference?: boolean;
}

export default function DonorTable({
  donors,
  category,
  showReference = false,
}: DonorTableProps) {
  const { refresh } = useDonors();
  const [editingDonor, setEditingDonor] = useState<Donor | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  const handleTogglePayment = (id: string) => {
    togglePaymentStatus(id);
    refresh();
  };

  const handleDelete = (id: string) => {
    deleteDonor(id);
    setDeleteConfirm(null);
    refresh();
  };

  if (donors.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50 p-12 text-center">
        <p className="text-gray-500">No donors found in this category.</p>
        <p className="mt-1 text-sm text-gray-400">
          Add a new donor to get started.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-gray-200 bg-gray-50">
              <tr>
                <th className="px-4 py-3 font-semibold text-gray-700">Name</th>
                {showReference && (
                  <th className="px-4 py-3 font-semibold text-gray-700">
                    Reference
                  </th>
                )}
                <th className="px-4 py-3 font-semibold text-gray-700">Amount</th>
                <th className="px-4 py-3 font-semibold text-gray-700">Contact</th>
                <th className="px-4 py-3 font-semibold text-gray-700">Status</th>
                <th className="px-4 py-3 font-semibold text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {donors.map((donor) => (
                <Fragment key={donor.id}>
                  <tr className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium text-gray-900">
                      {donor.donorName}
                    </td>
                    {showReference && (
                      <td className="px-4 py-3 text-gray-600">
                        {donor.referenceName || "-"}
                      </td>
                    )}
                    <td className="px-4 py-3 text-gray-700">
                      {formatCurrency(donor.amount)}
                    </td>
                    <td className="px-4 py-3 text-gray-600">{donor.contact}</td>
                    <td className="px-4 py-3">
                      <PaymentBadge paid={donor.paymentReceived} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleTogglePayment(donor.id)}
                          title={
                            donor.paymentReceived
                              ? "Mark as Pending"
                              : "Mark as Paid"
                          }
                          className="rounded p-1.5 text-gray-500 hover:bg-gray-100"
                        >
                          {donor.paymentReceived ? (
                            <XCircle className="h-4 w-4 text-red-500" />
                          ) : (
                            <CheckCircle className="h-4 w-4 text-green-500" />
                          )}
                        </button>
                        <button
                          onClick={() =>
                            setExpandedId(
                              expandedId === donor.id ? null : donor.id
                            )
                          }
                          title="View History"
                          className="rounded p-1.5 text-gray-500 hover:bg-gray-100"
                        >
                          <History className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => setEditingDonor(donor)}
                          title="Edit"
                          className="rounded p-1.5 text-gray-500 hover:bg-gray-100"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => exportIndividualDonorPDF(donor)}
                          title="Export PDF"
                          className="rounded p-1.5 text-gray-500 hover:bg-gray-100"
                        >
                          <FileDown className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => setDeleteConfirm(donor.id)}
                          title="Delete"
                          className="rounded p-1.5 text-gray-500 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                  {expandedId === donor.id && (
                    <tr>
                      <td
                        colSpan={showReference ? 6 : 5}
                        className="bg-gray-50 px-4 py-3"
                      >
                        <div className="text-sm">
                          <p className="mb-2 font-semibold text-gray-700">
                            Donation History — {donor.donorName}
                          </p>
                          {donor.history.length === 0 ? (
                            <p className="text-gray-500">No history yet.</p>
                          ) : (
                            <div className="flex flex-wrap gap-2">
                              {[...donor.history]
                                .reverse()
                                .map((entry) => (
                                  <span
                                    key={entry.month}
                                    className={`rounded-lg px-3 py-1 text-xs font-medium ${
                                      entry.status
                                        ? "bg-green-100 text-green-800"
                                        : "bg-red-100 text-red-800"
                                    }`}
                                  >
                                    {entry.month}: {formatCurrency(entry.amount)}{" "}
                                    {entry.status ? "Paid" : "Pending"}
                                  </span>
                                ))}
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {editingDonor && (
        <EditDonorModal
          donor={editingDonor}
          onClose={() => setEditingDonor(null)}
        />
      )}

      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="mx-4 w-full max-w-sm rounded-xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-gray-900">
              Delete Donor?
            </h3>
            <p className="mt-2 text-sm text-gray-600">
              This action cannot be undone. All donation history will be lost.
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                onClick={() => setDeleteConfirm(null)}
                className="rounded-lg px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDelete(deleteConfirm)}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
