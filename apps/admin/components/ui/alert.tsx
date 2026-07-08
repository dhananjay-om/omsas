'use client';

import * as React from 'react';

import { cn } from '@/lib/utils';

export interface AlertProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'destructive';
}

export function Alert({ className, variant = 'default', ...props }: AlertProps) {
  return (
    <div
      role="alert"
      className={cn(
        'rounded-md border p-3 text-sm',
        variant === 'destructive'
          ? 'border-destructive/50 text-destructive bg-destructive/10'
          : 'border-border text-foreground bg-muted/40',
        className,
      )}
      {...props}
    />
  );
}
