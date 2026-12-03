"use client";

/**
 * The account menu's Reload row (GM, 2026-12-03, same standard as HR). A full reload, not a router
 * refresh, so a phone that has kept the site open picks up a newer build as well as fresh figures.
 */
export function ReloadRow() {
  return (
    <button type="button" className="um-item" onClick={() => window.location.reload()}>
      <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M21 12a9 9 0 1 1-2.64-6.36" /><path d="M21 3v6h-6" />
      </svg>
      Reload
    </button>
  );
}
