import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { useNotifications, type AlertType } from '../context/NotificationContext';

const typeStyles: Record<AlertType, { indicator: string; iconColor: string; Icon: React.FC<{ className?: string }> }> =
  {
    error: { indicator: 'bg-[var(--status-danger)]', iconColor: 'text-[var(--status-danger)]', Icon: AlertCircle },
    warning: { indicator: 'bg-[var(--status-warn)]', iconColor: 'text-[var(--status-warn)]', Icon: AlertTriangle },
    success: { indicator: 'bg-[var(--status-ok)]', iconColor: 'text-[var(--status-ok)]', Icon: CheckCircle2 },
    info: { indicator: 'bg-[var(--brand-accent)]', iconColor: 'text-[var(--brand-accent)]', Icon: Info },
  };

const GlobalToasts: React.FC = () => {
  const { alerts, removeAlert } = useNotifications();
  const navigate = useNavigate();

  return (
    <div
      aria-live="polite"
      aria-label="System notifications"
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-3 max-w-sm w-[calc(100vw-2.5rem)] pointer-events-none"
    >
      <AnimatePresence>
        {alerts.map((alert) => {
          const { indicator, iconColor, Icon } = typeStyles[alert.type];
          return (
            <motion.div
              key={alert.id}
              role={alert.type === 'error' ? 'alert' : 'status'}
              initial={{ opacity: 0, y: 16, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.16 } }}
              transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
              className="pointer-events-auto ops-panel p-4 shadow-xl flex flex-col gap-2.5 text-left relative overflow-hidden"
            >
              <div className={`absolute top-0 left-0 bottom-0 w-1 ${indicator}`} />

              <div className="flex justify-between items-start gap-3 pl-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Icon className={`w-4 h-4 shrink-0 ${iconColor}`} />
                  <h4 className="text-sm font-medium text-[var(--text-primary)] truncate">{alert.title}</h4>
                </div>
                <button
                  type="button"
                  onClick={() => removeAlert(alert.id)}
                  aria-label="Dismiss notification"
                  className="p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-1.5 text-xs pl-2 text-[var(--text-secondary)]">
                <p className="leading-relaxed">{alert.cause}</p>
                {alert.nextStep && <p className="text-[var(--text-muted)] leading-relaxed">{alert.nextStep}</p>}
              </div>

              {alert.link && (
                <div className="pl-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      navigate(alert.link!);
                      removeAlert(alert.id);
                    }}
                    className="btn-press text-xs font-medium text-[var(--brand-accent)] hover:underline cursor-pointer"
                  >
                    {alert.linkText || 'Open view'} →
                  </button>
                </div>
              )}
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
};

export default GlobalToasts;
