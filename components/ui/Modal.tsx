"use client";

import { useEffect } from "react";

interface ModalProps {
  children: React.ReactNode;
  onClose: () => void;
  title?: string;
  /** Contrôle l'affichage de la modale */
  isOpen?: boolean;
  /** Cliquer sur l'overlay ferme la modale */
  closeOnOverlayClick?: boolean;
}

function CloseIcon() {
  return (
    <svg
      className="h-6 w-6"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      aria-hidden
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M6 18L18 6M6 6l12 12"
      />
    </svg>
  );
}

export default function Modal({
  children,
  onClose,
  title,
  isOpen = true,
  closeOnOverlayClick = true,
}: ModalProps) {
  // Bloquer le scroll du body quand la modal est ouverte
  useEffect(() => {
    if (isOpen) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = originalOverflow;
      };
    }
  }, [isOpen]);

  // Ne pas afficher si isOpen est false
  if (!isOpen) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/20 backdrop-blur-lg p-4 sm:p-6"
      onClick={closeOnOverlayClick ? (e) => e.target === e.currentTarget && onClose() : undefined}
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? "modal-title" : undefined}
    >
      <div className="relative w-full max-w-md rounded-lg bg-[var(--bg-gradient)] p-4 sm:p-6 shadow-xl overflow-y-auto max-h-[90vh]">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 text-gray-400 hover:text-gray-600"
          aria-label="Fermer"
        >
          <CloseIcon />
        </button>
        {title && (
          <h2 id="modal-title" className="mb-4 text-xl font-semibold text-gray-900 pr-8">
            {title}
          </h2>
        )}
        {children}
      </div>
    </div>
  );
}
