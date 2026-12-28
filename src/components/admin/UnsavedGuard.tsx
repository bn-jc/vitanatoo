"use client";
import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from "react";
import { PencilOff } from "lucide-react";
import ConfirmModal from "@/components/ui/ConfirmModal";
import Portal from "@/components/ui/Portal";

interface Unsaved {
  report: (key: string, dirty: boolean) => void;
  /** Runs `go`, asking first when something typed under `scope` (a customer's id, or "" for anything) would be lost. */
  leave: (scope: string, go: () => void) => void;
}

const UnsavedContext = createContext<Unsaved>({ report: () => {}, leave: (_, go) => go() });

/** Knows which of /admin's forms hold something typed and not saved, so closing what they're in asks first. */
export default function UnsavedGuard({ children }: { children: React.ReactNode }) {
  const dirtyKeys = useRef(new Set<string>());
  const [asking, setAsking] = useState<{ go: () => void } | null>(null);
  const report = useCallback((key: string, dirty: boolean) => {
    if (dirty) dirtyKeys.current.add(key);
    else dirtyKeys.current.delete(key);
  }, []);
  const leave = useCallback((scope: string, go: () => void) => {
    if ([...dirtyKeys.current].some((key) => key.startsWith(scope))) setAsking({ go });
    else go();
  }, []);
  const value = useMemo(() => ({ report, leave }), [report, leave]);
  return (
    <UnsavedContext.Provider value={value}>
      {children}
      <Portal>
        <ConfirmModal onCancel={() => setAsking(null)} confirmModal={asking && {
          show: true,
          icon: PencilOff,
          title: "Sair sem guardar?",
          description: "O que escreveu ainda não foi guardado e perde-se.",
          confirmText: "Sair sem guardar",
          onConfirm: asking.go,
        }} />
      </Portal>
    </UnsavedContext.Provider>
  );
}

export const useLeave = () => useContext(UnsavedContext).leave;

/** Says a form under `scope` has something typed and not saved, while `dirty`. */
export function useUnsaved(scope: string, dirty: boolean) {
  const { report } = useContext(UnsavedContext);
  const key = `${scope}:${useId()}`;
  useEffect(() => {
    report(key, dirty);
    return () => report(key, false);
  }, [report, key, dirty]);
}
