import { cn } from "@/lib/utils";

interface PaymentBadgeProps {
  paid: boolean;
}

export default function PaymentBadge({ paid }: PaymentBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold",
        paid
          ? "bg-green-100 text-green-800"
          : "bg-red-100 text-red-800"
      )}
    >
      {paid ? "Paid" : "Pending"}
    </span>
  );
}
