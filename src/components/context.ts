import { createContext, useContext } from "react";
import type { Store } from "../types";
export interface AppState {
  data: Store;
  refresh: () => Promise<void>;
  notify: (message: string) => void;
}
export const DataContext = createContext<AppState | null>(null);
export function useData() {
  const context = useContext(DataContext);
  if (!context) throw new Error("Contexto indisponível");
  return context;
}
