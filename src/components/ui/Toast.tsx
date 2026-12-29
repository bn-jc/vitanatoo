"use client";
import React, { useState, createContext, useContext, useCallback } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

type ToastType = 'success' | 'error' | 'info' | 'warning';

interface Toast {
  id: string;
  message: string;
  type: ToastType;
}

interface ToastContextType {
  toast: (message: string, type?: ToastType) => void;
  success: (message: string) => void;
  error: (message: string) => void;
  info: (message: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback((message: string, type: ToastType = 'info') => {
    const id = Math.random().toString(36).slice(2);
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      removeToast(id);
    }, type === 'error' ? 9000 : 4000); // why it failed takes longer to read, and to notice
  }, [removeToast]);

  const toast = (m: string, t: ToastType = 'info') => addToast(m, t);
  const success = (m: string) => addToast(m, 'success');
  const error = (m: string) => addToast(m, 'error');
  const info = (m: string) => addToast(m, 'info');

  return (
    <ToastContext.Provider value={{ toast, success, error, info }}>
      {children}
      {/* Always in the page, so screen readers announce each toast as it lands.
          Touches go through to what a toast covers (a photo to drag, a button), but for its own ✕. */}
      <div role="status" aria-live="polite" className="toasts" style={{ position: "fixed", bottom: "2rem", right: "2rem", zIndex: 9999, display: "flex", flexDirection: "column", gap: "0.75rem", pointerEvents: "none" }}>
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 20, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
            >
              <div className="glass" style={{ 
                display: "flex", 
                alignItems: "center", 
                gap: "1rem", 
                padding: "1rem 1.5rem", 
                borderRadius: "1.25rem", 
                minWidth: "280px",
                maxWidth: "400px",
                background: "rgba(255, 255, 255, 0.95)",
                boxShadow: "0 20px 40px rgba(0,0,0,0.1)",
                border: `1.5px solid ${t.type === 'success' ? '#10B98120' : t.type === 'error' ? '#EF444420' : '#3B82F620'}`
              }}>
                <div style={{ color: t.type === 'success' ? '#10B981' : t.type === 'error' ? '#EF4444' : '#3B82F6', display: "flex" }}>
                  {t.type === 'success' && <CheckCircle2 size={20} />}
                  {t.type === 'error' && <AlertCircle size={20} />}
                  {t.type === 'info' && <Info size={20} />}
                </div>
                <div style={{ flex: 1, fontSize: "0.9rem", fontWeight: 600, color: "#1F2937" }}>
                  {t.message}
                </div>
                <button type="button" aria-label="Fechar aviso" onClick={() => removeToast(t.id)} style={{ pointerEvents: "auto", background: "none", border: "none", color: "#9CA3AF", cursor: "pointer", display: "flex", padding: "0.25rem" }}>
                  <X size={16} />
                </button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used within ToastProvider');
  return context;
}
