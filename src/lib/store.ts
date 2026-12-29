import { useSyncExternalStore } from "react";
import { dummyPassports } from "@/data/dummy";
import type { WarrantyPassport } from "@/data/types";

const KEY = "notachain:passports:v1";

function load(): WarrantyPassport[] {
  if (typeof window === "undefined") return dummyPassports;
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as WarrantyPassport[]) : dummyPassports;
  } catch {
    return dummyPassports;
  }
}

function save(next: WarrantyPassport[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch (e) {
    console.warn("Gagal simpan ke localStorage:", e);
  }
}

let state: WarrantyPassport[] = load();

const listeners = new Set<() => void>();

export const passportStore = {
  get: () => state,
  set(next: WarrantyPassport[]) {
    state = next;
    save(next);
    listeners.forEach((l) => l());
  },
  update(id: string, patch: Partial<WarrantyPassport>) {
    passportStore.set(state.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  },
  add(p: WarrantyPassport) {
    passportStore.set([p, ...state]);
  },
  subscribe(l: () => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
};

export function usePassports() {
  return useSyncExternalStore(passportStore.subscribe, passportStore.get, () => dummyPassports);
}

export function usePassport(id: string) {
  return usePassports().find((p) => p.id === id);
}
