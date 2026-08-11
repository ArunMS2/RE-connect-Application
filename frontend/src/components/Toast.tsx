import { createContext, useCallback, useContext, useEffect, useState, ReactNode } from 'react';
import { Snackbar, Alert } from '@mui/material';
import { setGlobalErrorHandler } from '../api/client';

interface ToastState {
  open: boolean;
  message: string;
  severity: 'success' | 'error' | 'info';
}

interface ToastApi {
  showSaved: (message?: string) => void;
  showError: (message?: string) => void;
  showInfo: (message: string) => void;
}

const ToastContext = createContext<ToastApi | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<ToastState>({ open: false, message: '', severity: 'success' });

  const show = useCallback((message: string, severity: ToastState['severity']) => {
    setState({ open: true, message, severity });
  }, []);

  const api: ToastApi = {
    showSaved: (message = 'Saved') => show(message, 'success'),
    showError: (message = "Couldn't save — check your connection and try again") => show(message, 'error'),
    showInfo: (message) => show(message, 'info'),
  };

  // Any failed API call anywhere in the app surfaces here automatically —
  // a BDM standing in a low-signal store finds out immediately rather than
  // discovering a step never saved when they get back to the office.
  useEffect(() => {
    setGlobalErrorHandler((message) => show(message, 'error'));
  }, []);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <Snackbar
        open={state.open}
        autoHideDuration={2200}
        onClose={() => setState((s) => ({ ...s, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        sx={{ bottom: { xs: 78, sm: 24 } }}
      >
        <Alert severity={state.severity} variant="filled" sx={{ borderRadius: 2 }} onClose={() => setState((s) => ({ ...s, open: false }))}>
          {state.message}
        </Alert>
      </Snackbar>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
