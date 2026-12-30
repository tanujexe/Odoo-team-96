import React from 'react';
import { cn } from '../../lib/utils';

export function Card({ className, children, ...props }) {
  return (
    <div
      className={cn(
        'bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ className, title, subtitle, action, children, ...props }) {
  return (
    <div
      className={cn(
        'px-4 py-4 sm:px-6 sm:py-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3',
        className
      )}
      {...props}
    >
      <div className="min-w-0">
        {title && <h3 className="text-base font-semibold text-slate-900 break-words">{title}</h3>}
        {subtitle && <p className="text-sm text-slate-500 mt-0.5 break-words">{subtitle}</p>}
        {children}
      </div>
      {action && <div className="shrink-0 flex flex-wrap items-center gap-2">{action}</div>}
    </div>
  );
}

export function CardContent({ className, children, ...props }) {
  return (
    <div className={cn('p-4 sm:p-6', className)} {...props}>
      {children}
    </div>
  );
}

export function CardFooter({ className, children, ...props }) {
  return (
    <div
      className={cn(
        'px-4 py-3 sm:px-6 sm:py-4 bg-slate-50/70 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
