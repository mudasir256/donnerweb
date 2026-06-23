"use client";

import { useForm } from "react-hook-form";
import { Donor, DonorFormData } from "@/types/donor";
import { updateDonor } from "@/lib/storage";
import { useDonors } from "@/hooks/useDonors";
import { X } from "lucide-react";

interface EditDonorModalProps {
  donor: Donor;
  onClose: () => void;
}

export default function EditDonorModal({ donor, onClose }: EditDonorModalProps) {
  const { refresh } = useDonors();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<DonorFormData>({
    defaultValues: {
      donorName: donor.donorName,
      referenceName: donor.referenceName,
      amount: donor.amount,
      contact: donor.contact,
      address: donor.address,
      message: donor.message,
      paymentReceived: donor.paymentReceived,
    },
  });

  const onSubmit = (data: DonorFormData) => {
    updateDonor(donor.id, {
      ...data,
      amount: Number(data.amount),
    });
    refresh();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-lg rounded-xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
          <h2 className="text-lg font-semibold text-gray-900">Edit Donor</h2>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-gray-500 hover:bg-gray-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 p-6">
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Donor Name
            </label>
            <input
              {...register("donorName", { required: "Name is required" })}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
            {errors.donorName && (
              <p className="mt-1 text-xs text-red-600">
                {errors.donorName.message}
              </p>
            )}
          </div>

          {donor.category === "reference" && (
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Reference Person
              </label>
              <input
                {...register("referenceName")}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Donation Amount (Rs.)
            </label>
            <input
              type="number"
              {...register("amount", {
                required: "Amount is required",
                min: { value: 1, message: "Amount must be positive" },
              })}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
            {errors.amount && (
              <p className="mt-1 text-xs text-red-600">
                {errors.amount.message}
              </p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Contact Number
            </label>
            <input
              {...register("contact", { required: "Contact is required" })}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
            {errors.contact && (
              <p className="mt-1 text-xs text-red-600">
                {errors.contact.message}
              </p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Address
            </label>
            <input
              {...register("address")}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Message
            </label>
            <textarea
              {...register("message")}
              rows={2}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="paymentReceived"
              {...register("paymentReceived")}
              className="h-4 w-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
            />
            <label
              htmlFor="paymentReceived"
              className="text-sm font-medium text-gray-700"
            >
              Payment Received
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
            >
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
