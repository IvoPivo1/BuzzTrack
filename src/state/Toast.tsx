import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type PropsWithChildren } from 'react';

export interface ToastMessage {
  text: string;
  detail?: string;
  action?: { label: string; onPress: () => void };
}

interface ToastApi {
  toast: (ToastMessage & { id: number }) | null;
  showToast: (message: ToastMessage) => void;
  hideToast: () => void;
}

const Context = createContext<ToastApi | null>(null);
const VISIBLE_MS = 5000;

export function useToast(): ToastApi {
  const value = use(Context);
  if (!value) throw new Error('useToast must be used inside ToastProvider');
  return value;
}

export function ToastProvider({ children }: PropsWithChildren) {
  const [toast, setToast] = useState<ToastApi['toast']>(null);
  const nextId = useRef(1);

  const hideToast = useCallback(() => setToast(null), []);
  const showToast = useCallback((message: ToastMessage) => setToast({ ...message, id: nextId.current++ }), []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(hideToast, VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [toast, hideToast]);

  const value = useMemo(() => ({ toast, showToast, hideToast }), [toast, showToast, hideToast]);
  return <Context value={value}>{children}</Context>;
}
