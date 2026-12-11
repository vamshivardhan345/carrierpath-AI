import React from "react";

export function Card({ children, className = "" }) {
  return (
    <div
      className={`bg-[#161F2B] border border-[#273444] rounded-xl p-5 ${className}`}
    >
      {children}
    </div>
  );
}

export function ProgressBar({ value = 0, color = "#4F8CFF", height = "h-2" }) {
  const clamped = Math.max(0, Math.min(100, Number(value) || 0));
  return (
    <div className={`w-full bg-[#0D1117] border border-[#273444] rounded-full overflow-hidden ${height}`}>
      <div
        className="h-full rounded-full transition-all duration-300"
        style={{ width: `${clamped}%`, backgroundColor: color }}
      />
    </div>
  );
}

export function Alert({ type = "info", message, onDismiss }) {
  if (!message) return null;
  const styles = {
    error: "bg-[#F59E0B]/10 border-[#F59E0B]/40 text-[#F1F5F9]",
    warning: "bg-[#F59E0B]/10 border-[#F59E0B]/40 text-[#F1F5F9]",
    success: "bg-[#22C55E]/10 border-[#22C55E]/40 text-[#F1F5F9]",
    info: "bg-[#4F8CFF]/10 border-[#4F8CFF]/40 text-[#F1F5F9]",
  };
  return (
    <div className={`border rounded-lg px-4 py-3 text-sm flex items-start justify-between gap-3 ${styles[type] || styles.info}`}>
      <span>{message}</span>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="text-[#94A3B8] hover:text-[#F1F5F9] text-xs font-medium shrink-0"
        >
          Dismiss
        </button>
      )}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="bg-[#161F2B] border border-[#273444] rounded-xl p-8 text-center flex flex-col items-center justify-center">
      {Icon && (
        <div className="w-11 h-11 rounded-lg bg-[#0D1117] border border-[#273444] flex items-center justify-center mb-4">
          <Icon className="w-5 h-5 text-[#4F8CFF]" />
        </div>
      )}
      <h3 className="text-base font-semibold text-[#F1F5F9] mb-1.5">{title}</h3>
      <p className="text-sm text-[#94A3B8] max-w-md mb-5 leading-relaxed">{description}</p>
      {action}
    </div>
  );
}
