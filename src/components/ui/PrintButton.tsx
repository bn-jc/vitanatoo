"use client";
import { Printer } from "lucide-react";

export function PrintButton() {
  return (
    <button 
      onClick={() => window.print()} 
      className="btn btn-primary" 
      style={{ display: "flex", alignItems: "center", gap: "0.5rem", background: "black", color: "white", padding: "0.5rem 1.5rem" }}
    >
      <Printer size={16} /> Imprimir Recibo
    </button>
  );
}
