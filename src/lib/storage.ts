import {
  Donor,
  DonorCategory,
  DonorFormData,
  AppSettings,
  DonationHistoryEntry,
} from "@/types/donor";
import { generateId, getCurrentMonth } from "./utils";

const DONORS_KEY = "hwt_donors";
const SETTINGS_KEY = "hwt_settings";

const DEFAULT_SETTINGS: AppSettings = {
  ngoName: "Helpline Welfare Trust",
  ngoAddress: "Lahore, Pakistan",
  ngoPhone: "",
};

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

export function getSettings(): AppSettings {
  if (!isBrowser()) return DEFAULT_SETTINGS;
  const stored = localStorage.getItem(SETTINGS_KEY);
  if (!stored) return DEFAULT_SETTINGS;
  try {
    return { ...DEFAULT_SETTINGS, ...JSON.parse(stored) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  if (!isBrowser()) return;
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

export function getAllDonors(): Donor[] {
  if (!isBrowser()) return [];
  const stored = localStorage.getItem(DONORS_KEY);
  if (!stored) return [];
  try {
    const donors: Donor[] = JSON.parse(stored);
    return applyMonthlyReset(donors);
  } catch {
    return [];
  }
}

export function getDonorsByCategory(category: DonorCategory): Donor[] {
  return getAllDonors().filter((d) => d.category === category);
}

export function getDonorById(id: string): Donor | undefined {
  return getAllDonors().find((d) => d.id === id);
}

function saveDonors(donors: Donor[]): void {
  if (!isBrowser()) return;
  localStorage.setItem(DONORS_KEY, JSON.stringify(donors));
}

function applyMonthlyReset(donors: Donor[]): Donor[] {
  const currentMonth = getCurrentMonth();
  let changed = false;

  const updated = donors.map((donor) => {
    if (donor.category !== "monthly") return donor;
    if (donor.lastPaidMonth === currentMonth) return donor;

    const existingEntry = donor.history.find((h) => h.month === currentMonth);
    if (existingEntry) {
      if (donor.paymentReceived !== existingEntry.status) {
        changed = true;
        return {
          ...donor,
          paymentReceived: existingEntry.status,
        };
      }
      return donor;
    }

    changed = true;
    const newEntry: DonationHistoryEntry = {
      month: currentMonth,
      amount: donor.amount,
      status: false,
    };
    return {
      ...donor,
      paymentReceived: false,
      history: [...donor.history, newEntry],
      updatedAt: new Date().toISOString(),
    };
  });

  if (changed) {
    saveDonors(updated);
  }
  return updated;
}

export function addDonor(
  category: DonorCategory,
  data: DonorFormData
): Donor {
  const currentMonth = getCurrentMonth();
  const now = new Date().toISOString();

  const historyEntry: DonationHistoryEntry = {
    month: currentMonth,
    amount: data.amount,
    status: data.paymentReceived,
  };

  const donor: Donor = {
    id: generateId(),
    category,
    donorName: data.donorName,
    referenceName: data.referenceName || "",
    amount: data.amount,
    contact: data.contact,
    address: data.address,
    message: data.message,
    paymentReceived: data.paymentReceived,
    lastPaidMonth: data.paymentReceived ? currentMonth : "",
    history: [historyEntry],
    createdAt: now,
    updatedAt: now,
  };

  const donors = getAllDonors();
  donors.push(donor);
  saveDonors(donors);
  return donor;
}

export function updateDonor(
  id: string,
  updates: Partial<DonorFormData>
): Donor | null {
  const donors = getAllDonors();
  const index = donors.findIndex((d) => d.id === id);
  if (index === -1) return null;

  const donor = donors[index];
  const currentMonth = getCurrentMonth();
  const now = new Date().toISOString();

  const updated: Donor = {
    ...donor,
    ...updates,
    referenceName: updates.referenceName ?? donor.referenceName,
    updatedAt: now,
  };

  if (updates.paymentReceived !== undefined || updates.amount !== undefined) {
    const historyIndex = updated.history.findIndex(
      (h) => h.month === currentMonth
    );
    const entry: DonationHistoryEntry = {
      month: currentMonth,
      amount: updates.amount ?? updated.amount,
      status: updates.paymentReceived ?? updated.paymentReceived,
    };

    if (historyIndex >= 0) {
      updated.history = [...updated.history];
      updated.history[historyIndex] = entry;
    } else {
      updated.history = [...updated.history, entry];
    }

    if (updates.paymentReceived) {
      updated.lastPaidMonth = currentMonth;
    }
  }

  donors[index] = updated;
  saveDonors(donors);
  return updated;
}

export function togglePaymentStatus(id: string): Donor | null {
  const donor = getDonorById(id);
  if (!donor) return null;
  return updateDonor(id, { paymentReceived: !donor.paymentReceived });
}

export function deleteDonor(id: string): boolean {
  const donors = getAllDonors();
  const filtered = donors.filter((d) => d.id !== id);
  if (filtered.length === donors.length) return false;
  saveDonors(filtered);
  return true;
}

export function exportData(): string {
  return JSON.stringify(
    { donors: getAllDonors(), settings: getSettings() },
    null,
    2
  );
}

export function importData(json: string): boolean {
  try {
    const data = JSON.parse(json);
    if (data.donors && Array.isArray(data.donors)) {
      saveDonors(data.donors);
    }
    if (data.settings) {
      saveSettings({ ...DEFAULT_SETTINGS, ...data.settings });
    }
    return true;
  } catch {
    return false;
  }
}

export function normalizeDonorName(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, " ");
}

export function findDonorByNameAndCategory(
  donorName: string,
  category: DonorCategory
): Donor | undefined {
  const normalized = normalizeDonorName(donorName);
  return getAllDonors().find(
    (d) =>
      d.category === category && normalizeDonorName(d.donorName) === normalized
  );
}

export function mergeImportDonor(
  category: DonorCategory,
  data: DonorFormData
): { action: "added" | "updated"; donor: Donor } {
  const existing = findDonorByNameAndCategory(data.donorName, category);
  const currentMonth = getCurrentMonth();
  const now = new Date().toISOString();

  if (!existing) {
    return { action: "added", donor: addDonor(category, data) };
  }

  const donors = getAllDonors();
  const index = donors.findIndex((d) => d.id === existing.id);

  const historyEntry: DonationHistoryEntry = {
    month: currentMonth,
    amount: data.amount,
    status: data.paymentReceived,
  };

  const historyIndex = existing.history.findIndex(
    (h) => h.month === currentMonth
  );
  const newHistory = [...existing.history];
  if (historyIndex >= 0) {
    newHistory[historyIndex] = historyEntry;
  } else {
    newHistory.push(historyEntry);
  }

  const updated: Donor = {
    ...existing,
    amount: data.amount,
    contact: data.contact || existing.contact,
    address: data.address || existing.address,
    message: data.message ? `${existing.message ? existing.message + " | " : ""}${data.message}` : existing.message,
    referenceName: data.referenceName || existing.referenceName,
    paymentReceived: data.paymentReceived,
    lastPaidMonth: data.paymentReceived ? currentMonth : existing.lastPaidMonth,
    history: newHistory,
    updatedAt: now,
  };

  donors[index] = updated;
  saveDonors(donors);
  return { action: "updated", donor: updated };
}

export function bulkImportDonors(
  items: { category: DonorCategory; data: DonorFormData }[]
): { added: number; updated: number; errors: string[] } {
  const errors: string[] = [];
  let added = 0;
  let updated = 0;

  for (const item of items) {
    try {
      if (!item.data.donorName?.trim()) {
        errors.push("Skipped row with missing donor name");
        continue;
      }
      if (!item.data.amount || item.data.amount <= 0) {
        errors.push(`Skipped "${item.data.donorName}": invalid amount`);
        continue;
      }
      if (item.category === "reference" && !item.data.referenceName?.trim()) {
        errors.push(`Skipped "${item.data.donorName}": reference name required`);
        continue;
      }
      const result = mergeImportDonor(item.category, item.data);
      if (result.action === "added") added++;
      else updated++;
    } catch {
      errors.push(`Failed to import "${item.data.donorName}"`);
    }
  }

  return { added, updated, errors };
}

export function getDashboardStats() {
  const donors = getAllDonors();
  const categories = ["monthly", "yearly", "ramzan", "qurbani", "reference"] as const;

  const categoryCounts = categories.reduce(
    (acc, cat) => {
      acc[cat] = donors.filter((d) => d.category === cat).length;
      return acc;
    },
    {} as Record<string, number>
  );

  const totalDonations = donors
    .filter((d) => d.paymentReceived)
    .reduce((sum, d) => sum + d.amount, 0);

  const pendingPayments = donors.filter((d) => !d.paymentReceived).length;

  return {
    totalDonors: donors.length,
    ...categoryCounts,
    totalDonations,
    pendingPayments,
  };
}
