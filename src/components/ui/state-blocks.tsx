import React from "react";
import Link from "next/link";
import { AlertCircle, BookOpen } from "lucide-react";

export function LoadingState({ message = "Loading your study workspace…" }: { message?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-[var(--radius-lg)] border border-border bg-surface p-8 text-center shadow-clarity-sm"
    >
      <div className="mx-auto mb-3 h-6 w-6 animate-spin rounded-full border-2 border-border-strong border-t-accent" />
      <p className="text-sm font-medium text-text">{message}</p>
      <p className="mt-1 text-xs text-text-muted">Preparing verified papers and syllabus units.</p>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  nextStepLabel,
  nextStepHref,
  onAction,
}: {
  title: string;
  description: string;
  nextStepLabel?: string;
  nextStepHref?: string;
  onAction?: () => void;
}) {
  return (
    <div className="rounded-[var(--radius-lg)] border border-border bg-surface-tinted p-8 text-center">
      <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-accent-soft text-accent">
        <BookOpen className="h-5 w-5" aria-hidden="true" />
      </div>
      <h2 className="font-heading text-xl font-medium text-text">{title}</h2>
      <p className="mx-auto mt-1.5 max-w-md text-sm text-text-muted">{description}</p>
      {nextStepLabel && nextStepHref && (
        <div className="mt-5">
          <Link
            href={nextStepHref}
            className="inline-flex items-center justify-center rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-accent-text transition-colors hover:bg-accent-hover"
          >
            {nextStepLabel}
          </Link>
        </div>
      )}
      {nextStepLabel && onAction && !nextStepHref && (
        <div className="mt-5">
          <button
            type="button"
            onClick={onAction}
            className="inline-flex items-center justify-center rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-accent-text transition-colors hover:bg-accent-hover"
          >
            {nextStepLabel}
          </button>
        </div>
      )}
    </div>
  );
}

export function ErrorState({
  title = "Something went wrong",
  description,
  fixHint,
  retryHref,
  onRetry,
}: {
  title?: string;
  description: string;
  fixHint: string;
  retryHref?: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="rounded-[var(--radius-lg)] border border-danger/30 bg-danger-soft p-6 text-left"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-danger" aria-hidden="true" />
        <div className="space-y-1.5">
          <h2 className="font-heading text-lg font-medium text-text">{title}</h2>
          <p className="text-sm text-text-muted">{description}</p>
          <p className="text-xs font-medium text-text">How to fix: {fixHint}</p>
          {(retryHref || onRetry) && (
            <div className="pt-2">
              {retryHref ? (
                <Link
                  href={retryHref}
                  className="inline-flex rounded-full border border-border-strong bg-surface px-4 py-1.5 text-xs font-medium text-text hover:bg-surface-tinted"
                >
                  Try again
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={onRetry}
                  className="inline-flex rounded-full border border-border-strong bg-surface px-4 py-1.5 text-xs font-medium text-text hover:bg-surface-tinted"
                >
                  Try again
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
