export type DonorCategory =
  | "monthly"
  | "yearly"
  | "ramzan"
  | "qurbani"
  | "reference";

export interface DonationHistoryEntry {
  month: string;
  amount: number;
  status: boolean;
}

export interface Donor {
  id: string;
  category: DonorCategory;
  donorName: string;
  referenceName: string;
  amount: number;
  contact: string;
  address: string;
  message: string;
  paymentReceived: boolean;
  lastPaidMonth: string;
  history: DonationHistoryEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface DonorFormData {
  donorName: string;
  referenceName?: string;
  amount: number;
  contact: string;
  address: string;
  message: string;
  paymentReceived: boolean;
}

export interface AppSettings {
  ngoName: string;
  ngoAddress: string;
  ngoPhone: string;
}

export const CATEGORY_LABELS: Record<DonorCategory, string> = {
  monthly: "Monthly",
  yearly: "Yearly",
  ramzan: "Ramzan Rashan",
  qurbani: "Qurbani",
  reference: "Reference Member",
};

export const CATEGORY_ROUTES: Record<DonorCategory, string> = {
  monthly: "/monthly",
  yearly: "/yearly",
  ramzan: "/ramzan",
  qurbani: "/qurbani",
  reference: "/reference",
};
