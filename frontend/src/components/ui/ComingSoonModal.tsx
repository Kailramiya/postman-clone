"use client";

import { Modal } from "./Modal";

/**
 * Placeholder dialog for the mocked sections called out in the spec
 * (team workspaces, mock servers, monitors, API docs, settings).
 */
export function ComingSoonModal({
  feature,
  onClose,
}: {
  feature: string | null;
  onClose: () => void;
}) {
  return (
    <Modal open={feature !== null} title={feature ?? ""} onClose={onClose}>
      <div className="flex flex-col items-center gap-3 py-6 text-center">
        <span className="text-4xl">🚧</span>
        <p className="font-medium text-pm-text">{feature} — Coming Soon</p>
        <p className="max-w-sm text-xs text-pm-muted">
          This is a placeholder section. The core API client (collections,
          environments, history, and the request runner) is fully functional.
        </p>
      </div>
    </Modal>
  );
}
