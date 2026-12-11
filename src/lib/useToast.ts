"use client";

import { useContext } from 'react';
import { ToastContext } from './ToastContext';

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside <ToastProvider>');
  return {
    ...ctx,
    success: (title: string, description?: string) => ctx.notify({ tone: 'success', title, description }),
    error: (title: string, description?: string) => ctx.notify({ tone: 'error', title, description }),
    info: (title: string, description?: string) => ctx.notify({ tone: 'info', title, description }),
  };
}