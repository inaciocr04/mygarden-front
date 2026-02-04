"use client";

import Image from "next/image";

interface LoadingPlantProps {
  /** Message sous le logo */
  message?: string;
  /** Taille max du logo en pixels */
  size?: number;
  /** Classe CSS additionnelle pour le conteneur */
  className?: string;
}

export default function LoadingPlant({
  message = "Chargement...",
  size = 180,
  className = "",
}: LoadingPlantProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-6 py-8 ${className}`}
      aria-label="Chargement en cours"
      role="status"
    >
      {/* Conteneur : pousse puis respiration */}
      <div className="loading-plant-wrapper" style={{ width: size, height: size }}>
        <div className="loading-plant-breathe">
          <Image
            src="/logo_mygarden.png"
            alt="MyGarden"
            width={size}
            height={size}
            className="loading-plant-logo"
            priority
            unoptimized
          />
        </div>
      </div>

      {/* Barre de progression type "sol qui se remplit" */}
      <div className="loading-plant-progress-track">
        <div className="loading-plant-progress-fill" />
      </div>

      {message && (
        <p className="text-[var(--text-secondary)] text-sm font-medium animate-pulse">
          {message}
        </p>
      )}
    </div>
  );
}
