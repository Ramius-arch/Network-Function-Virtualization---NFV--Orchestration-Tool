import React, { createContext, useState, useContext, useCallback, useRef, useEffect, useMemo } from 'react';

export type AlertType = 'error' | 'warning' | 'info' | 'success';

export interface AlertMessage {
  id: string;
  title: string;
  type: AlertType;
  cause: string;
  nextStep: string;
  link?: string;
  linkText?: string;
}

interface NotificationContextType {
  alerts: AlertMessage[];
  addAlert: (alert: Omit<AlertMessage, 'id'>) => void;
  removeAlert: (id: string) => void;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [alerts, setAlerts] = useState<AlertMessage[]>([]);
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
    };
  }, []);

  const removeAlert = useCallback((id: string) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setAlerts((prev) => prev.filter((alert) => alert.id !== id));
  }, []);

  const addAlert = useCallback(
    (alert: Omit<AlertMessage, 'id'>) => {
      const id = `alert-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const newAlert: AlertMessage = { ...alert, id };

      setAlerts((prev) => [...prev.slice(-3), newAlert]);

      const timer = setTimeout(() => {
        removeAlert(id);
      }, 8000);
      timersRef.current.set(id, timer);
    },
    [removeAlert],
  );

  const value = useMemo(() => ({ alerts, addAlert, removeAlert }), [alerts, addAlert, removeAlert]);

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
};

export const useNotifications = (): NotificationContextType => {
  const context = useContext(NotificationContext);
  if (context === undefined) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
};
