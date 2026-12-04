"use client";

import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from "react";
import { useAuth } from "@/components/auth-provider";

export type CompanyFilter = "curex" | "morrocel" | "mantenimiento";

interface CompanyContextType {
  selectedCompany: CompanyFilter;
  setSelectedCompany: (company: CompanyFilter) => void;
  isAdmin: boolean;
  /** Returns the empresa_id to pass to API calls. 2 = CUREX, 1 = MORROCEL, 3 = MANTENIMIENTO */
  getEmpresaId: () => number;
  /** Returns the API prefix for Morrocel routes: "" for curex/mantenimiento, "morrocel/" for morrocel */
  getApiPrefix: (company?: CompanyFilter) => string;
}

const CompanyContext = createContext<CompanyContextType | undefined>(undefined);

const COMPANY_IDS: Record<CompanyFilter, number> = {
  curex: 2,
  morrocel: 1,
  mantenimiento: 3,
};

export const COMPANY_FILTERS: CompanyFilter[] = ["curex", "morrocel", "mantenimiento"];

function getStoredCompany(companyName: string | undefined): CompanyFilter {
  if (!companyName) return "curex";
  const lower = companyName.toLowerCase();
  if (lower.includes("morrocel")) return "morrocel";
  if (lower.includes("mantenimiento")) return "mantenimiento";
  return "curex";
}

export function CompanyProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const isAdmin = user?.rol === "admin";

  const [selectedCompany, setSelectedCompanyState] = useState<CompanyFilter>("curex");

  // Initialize from localStorage or user's company
  useEffect(() => {
    if (isAdmin) {
      const stored = localStorage.getItem("admin_selected_company") as CompanyFilter | null;
      if (stored && COMPANY_FILTERS.includes(stored)) {
        setSelectedCompanyState(stored);
      } else {
        setSelectedCompanyState("curex");
      }
    } else {
      setSelectedCompanyState(getStoredCompany(user?.empresa));
    }
  }, [isAdmin, user?.empresa]);

  const setSelectedCompany = useCallback((company: CompanyFilter) => {
    if (!isAdmin) return;
    setSelectedCompanyState(company);
    localStorage.setItem("admin_selected_company", company);
  }, [isAdmin]);

  const getEmpresaId = useCallback((): number => {
    return COMPANY_IDS[selectedCompany] ?? 2;
  }, [selectedCompany]);

  const getApiPrefix = useCallback((company?: CompanyFilter): string => {
    const target = company ?? selectedCompany;
    return target === "morrocel" ? "morrocel/" : "";
  }, [selectedCompany]);

  return (
    <CompanyContext.Provider value={{ selectedCompany, setSelectedCompany, isAdmin, getEmpresaId, getApiPrefix }}>
      {children}
    </CompanyContext.Provider>
  );
}

export function useCompany() {
  const context = useContext(CompanyContext);
  if (!context) throw new Error("useCompany must be used within CompanyProvider");
  return context;
}
