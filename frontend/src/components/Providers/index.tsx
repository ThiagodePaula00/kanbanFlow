"use client";

import type { ReactNode } from "react";
import { Toaster } from "react-hot-toast";
import { AuthProvider } from "@/src/context/AuthContext";
import { BoardsProvider } from "@/src/context/BoardsContext";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <BoardsProvider>
        {children}
        <Toaster
          position="bottom-right"
          toastOptions={{
            style: {
              background: "#302f2c",
              color: "#f8f9fa",
              border: "1px solid rgba(255,255,255,0.1)",
              borderRadius: "10px",
              fontSize: "0.875rem",
              boxShadow: "0 12px 32px rgba(0,0,0,0.45)",
            },
          }}
        />
      </BoardsProvider>
    </AuthProvider>
  );
}
