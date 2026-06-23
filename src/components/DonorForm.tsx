"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { DonorCategory, DonorFormData, CATEGORY_LABELS } from "@/types/donor";
import { addDonor } from "@/lib/storage";
import { useDonors } from "@/hooks/useDonors";
import { cn } from "@/lib/utils";
import {
  Calendar,
  CalendarDays,
  Moon,
  Beef,
  Users,
  CheckCircle,
} from "lucide-react";

const categories: {
  value: DonorCategory;
  label: string;
  icon: typeof Calendar;
  description: string;
}[] = [
  {
    value: "monthly",
    label: "Monthly",
    icon: Calendar,
    description: "Regular monthly donors",
  },
  {
    value: "yearly",
    label: "Yearly",
    icon: CalendarDays,
    description: "Annual donation donors",
  },
  {
    value: "ramzan",
    label: "Ramzan Rashan",
    icon: Moon,
    description: "Ramzan ration donors",
  },
  {
    value: "qurbani",
    label: "Qurbani",
    icon: Beef,
    description: "Qurbani donation donors",
  },
  {
    value: "reference",
    label: "Reference Member",
    icon: Users,
    description: "Referred by a member",
  },
];

export default function DonorForm() {
  const router = useRouter();
  const { refresh } = useDonors();
  const [step, setStep] = useState<1 | 2>(1);
  const [selectedCategory, setSelectedCategory] =
    useState<DonorCategory | null>(null);
  const [saved, setSaved] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<DonorFormData>({
    defaultValues: {
      donorName: "",
      referenceName: "",
      amount: 0,
      contact: "",
      address: "",
      message: "",
      paymentReceived: false,
    },
  });

  const onSubmit = (data: DonorFormData) => {
    if (!selectedCategory) return;
    addDonor(selectedCategory, {
      ...data,
      amount: Number(data.amount),
    });
    refresh();
    setSaved(true);
    setTimeout(() => {
      setSaved(false);
      reset();
      setStep(1);
      setSelectedCategory(null);
      router.push(`/${selectedCategory === "reference" ? "reference" : selectedCategory}`);
    }, 1500);
  };

  if (saved) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <CheckCircle className="h-16 w-16 text-emerald-500" />
        <h2 className="mt-4 text-xl font-semibold text-gray-900">
          Donor Added Successfully!
        </h2>
        <p className="mt-1 text-gray-500">Redirecting to category page...</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-8 flex items-center gap-4">
        <div
          className={cn(
            "flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold",
            step >= 1
              ? "bg-emerald-600 text-white"
              : "bg-gray-200 text-gray-500"
          )}
        >
          1
        </div>
        <div className="h-0.5 flex-1 bg-gray-200">
          <div
            className={cn(
              "h-full bg-emerald-600 transition-all",
              step >= 2 ? "w-full" : "w-0"
            )}
          />
        </div>
        <div
          className={cn(
            "flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold",
            step >= 2
              ? "bg-emerald-600 text-white"
              : "bg-gray-200 text-gray-500"
          )}
        >
          2
        </div>
      </div>

      {step === 1 && (
        <div>
          <h2 className="mb-2 text-lg font-semibold text-gray-900">
            Select Donor Category
          </h2>
          <p className="mb-6 text-sm text-gray-500">
            Choose the type of donor you want to add.
          </p>

          <div className="grid gap-3 sm:grid-cols-2">
            {categories.map((cat) => {
              const Icon = cat.icon;
              const isSelected = selectedCategory === cat.value;
              return (
                <button
                  key={cat.value}
                  type="button"
                  onClick={() => setSelectedCategory(cat.value)}
                  className={cn(
                    "flex items-start gap-3 rounded-xl border-2 p-4 text-left transition-all",
                    isSelected
                      ? "border-emerald-500 bg-emerald-50"
                      : "border-gray-200 hover:border-emerald-300 hover:bg-gray-50"
                  )}
                >
                  <div
                    className={cn(
                      "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg",
                      isSelected
                        ? "bg-emerald-600 text-white"
                        : "bg-gray-100 text-gray-600"
                    )}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">{cat.label}</p>
                    <p className="text-xs text-gray-500">{cat.description}</p>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-6 flex justify-end">
            <button
              disabled={!selectedCategory}
              onClick={() => setStep(2)}
              className="rounded-lg bg-emerald-600 px-6 py-2.5 text-sm font-medium text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Continue
            </button>
          </div>
        </div>
      )}

      {step === 2 && selectedCategory && (
        <div>
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">
                Add {CATEGORY_LABELS[selectedCategory]} Donor
              </h2>
              <p className="text-sm text-gray-500">
                Fill in the donor details below.
              </p>
            </div>
            <button
              onClick={() => setStep(1)}
              className="text-sm text-emerald-600 hover:text-emerald-700"
            >
              Change Category
            </button>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Donor Name *
              </label>
              <input
                {...register("donorName", { required: "Name is required" })}
                placeholder="e.g. Ali Hassan"
                className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
              {errors.donorName && (
                <p className="mt-1 text-xs text-red-600">
                  {errors.donorName.message}
                </p>
              )}
            </div>

            {selectedCategory === "reference" && (
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Reference Person Name *
                </label>
                <input
                  {...register("referenceName", {
                    required: "Reference person is required",
                  })}
                  placeholder="e.g. Muhammad Ahmad"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
                {errors.referenceName && (
                  <p className="mt-1 text-xs text-red-600">
                    {errors.referenceName.message}
                  </p>
                )}
              </div>
            )}

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Category
              </label>
              <input
                value={CATEGORY_LABELS[selectedCategory]}
                disabled
                className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm text-gray-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Donation Amount (Rs.) *
              </label>
              <input
                type="number"
                {...register("amount", {
                  required: "Amount is required",
                  min: { value: 1, message: "Amount must be positive" },
                })}
                placeholder="1000"
                className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
              {errors.amount && (
                <p className="mt-1 text-xs text-red-600">
                  {errors.amount.message}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Contact Number *
              </label>
              <input
                {...register("contact", { required: "Contact is required" })}
                placeholder="03001234567"
                className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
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
                placeholder="Lahore"
                className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Message
              </label>
              <textarea
                {...register("message")}
                rows={2}
                placeholder="Regular donor, etc."
                className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>

            <div className="flex items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 p-3">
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

            <div className="flex justify-between pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="rounded-lg px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-100"
              >
                Back
              </button>
              <button
                type="submit"
                className="rounded-lg bg-emerald-600 px-6 py-2.5 text-sm font-medium text-white hover:bg-emerald-700"
              >
                Save Donor
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
