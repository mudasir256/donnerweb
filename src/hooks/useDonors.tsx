"use client";

import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from "react";
import { Donor } from "@/types/donor";
import { getAllDonors } from "@/lib/storage";

interface DonorsContextType {
  donors: Donor[];
  refresh: () => void;
}

const DonorsContext = createContext<DonorsContextType>({
  donors: [],
  refresh: () => {},
});

export function DonorsProvider({ children }: { children: ReactNode }) {
  const [donors, setDonors] = useState<Donor[]>([]);

  const refresh = useCallback(() => {
    setDonors(getAllDonors());
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return (
    <DonorsContext.Provider value={{ donors, refresh }}>
      {children}
    </DonorsContext.Provider>
  );
}

export function useDonors() {
  return useContext(DonorsContext);
}
