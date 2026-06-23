"use client";

import {
  Users,
  Calendar,
  CalendarDays,
  Moon,
  Beef,
  UserCheck,
  Banknote,
  AlertCircle,
} from "lucide-react";
import { useDonors } from "@/hooks/useDonors";
import { formatCurrency } from "@/lib/utils";
import StatCard from "@/components/StatCard";
import PaymentBadge from "@/components/PaymentBadge";
import Link from "next/link";
import { CATEGORY_LABELS, CATEGORY_ROUTES } from "@/types/donor";

export default function DashboardPage() {
  const { donors } = useDonors();

  const stats = {
    totalDonors: donors.length,
    monthly: donors.filter((d) => d.category === "monthly").length,
    yearly: donors.filter((d) => d.category === "yearly").length,
    ramzan: donors.filter((d) => d.category === "ramzan").length,
    qurbani: donors.filter((d) => d.category === "qurbani").length,
    reference: donors.filter((d) => d.category === "reference").length,
    totalDonations: donors
      .filter((d) => d.paymentReceived)
      .reduce((s, d) => s + d.amount, 0),
    pendingPayments: donors.filter((d) => !d.paymentReceived).length,
  };

  const recentDonors = [...donors]
    .sort(
      (a, b) =>
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    )
    .slice(0, 8);

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="mt-1 text-sm text-gray-500">
          Overview of all donor activities
        </p>
      </div>

      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Donors"
          value={stats.totalDonors}
          icon={Users}
          color="green"
        />
        <StatCard
          title="Total Donations"
          value={formatCurrency(stats.totalDonations)}
          icon={Banknote}
          color="blue"
        />
        <StatCard
          title="Pending Payments"
          value={stats.pendingPayments}
          icon={AlertCircle}
          color="red"
        />
        <StatCard
          title="Reference Members"
          value={stats.reference}
          icon={UserCheck}
          color="purple"
        />
      </div>

      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard
          title="Monthly Donors"
          value={stats.monthly}
          icon={Calendar}
          color="teal"
        />
        <StatCard
          title="Yearly Donors"
          value={stats.yearly}
          icon={CalendarDays}
          color="amber"
        />
        <StatCard
          title="Ramzan Rashan"
          value={stats.ramzan}
          icon={Moon}
          color="green"
        />
        <StatCard
          title="Qurbani Donors"
          value={stats.qurbani}
          icon={Beef}
          color="blue"
        />
        <StatCard
          title="Reference Members"
          value={stats.reference}
          icon={UserCheck}
          color="purple"
        />
      </div>

      <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-200 px-6 py-4">
          <h2 className="text-lg font-semibold text-gray-900">
            Recent Donors
          </h2>
        </div>
        {recentDonors.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            <p>No donors yet.</p>
            <Link
              href="/add-donor"
              className="mt-2 inline-block text-sm text-emerald-600 hover:text-emerald-700"
            >
              Add your first donor →
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-gray-100 bg-gray-50">
                <tr>
                  <th className="px-6 py-3 font-semibold text-gray-700">
                    Name
                  </th>
                  <th className="px-6 py-3 font-semibold text-gray-700">
                    Category
                  </th>
                  <th className="px-6 py-3 font-semibold text-gray-700">
                    Amount
                  </th>
                  <th className="px-6 py-3 font-semibold text-gray-700">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {recentDonors.map((donor) => (
                  <tr key={donor.id} className="hover:bg-gray-50">
                    <td className="px-6 py-3 font-medium text-gray-900">
                      <Link
                        href={CATEGORY_ROUTES[donor.category]}
                        className="hover:text-emerald-600"
                      >
                        {donor.donorName}
                      </Link>
                    </td>
                    <td className="px-6 py-3 text-gray-600">
                      {CATEGORY_LABELS[donor.category]}
                    </td>
                    <td className="px-6 py-3 text-gray-700">
                      {formatCurrency(donor.amount)}
                    </td>
                    <td className="px-6 py-3">
                      <PaymentBadge paid={donor.paymentReceived} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
