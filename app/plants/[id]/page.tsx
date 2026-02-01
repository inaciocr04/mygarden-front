"use client";

import { use } from "react";
import useFetch from "../../../services/useEffect";
import LoadingPlant from "../../../components/LoadingPlant";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

interface Plants {
  id: number;
  name: string;
  type_id: {
    id: number;
    name: string;
  } | null;
  get_time_plant: number;
  created_at: string;
  updated_at: string;
  width: number;
  height: number;
  spacing: number;
}

interface PlantsResponse {
  plant: Plants;
}

export default function PlantsIdPage({
  params,
}: {
  params: Promise<{ id: number }>;
}) {
  const { id } = use(params);
  const { data, loading, error } = useFetch(API_URL + "/api/plant/" + id);
  const plantData = data as PlantsResponse | null;
  const plant = plantData?.plant || null;

  return (
    <div className="min-h-screen py-4 sm:py-8 px-4">
      <div className="mx-auto max-w-2xl">
        <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-[var(--text-primary)] mb-4 sm:mb-6">
          Détails de la plante {plant?.name ?? "…"}
        </h1>
        {loading === "Loading..." && (
          <LoadingPlant message="Chargement de la plante..." size={140} />
        )}
        {error && (
          <div className="rounded-lg bg-[var(--alert)]/20 p-4 text-[var(--text-primary)] border border-[var(--alert)] mb-4">
            <p>Erreur : {String(error)}</p>
            {String(error).includes("Non authentifié") && (
              <a
                href="/login"
                className="inline-block mt-2 text-[var(--btn-primary2)] underline"
              >
                Se connecter
              </a>
            )}
          </div>
        )}
        {plant === null && loading !== "Loading..." && !error && (
          <p className="text-[var(--text-secondary)] py-4">Aucune plante trouvée.</p>
        )}
        {plant && (
          <div className="rounded-lg bg-[var(--bg-gradient)] p-4 sm:p-6 shadow-md border border-gray-200/50 space-y-4">
            <div>
              <strong className="text-[var(--text-primary)]">{plant.name}</strong>
              {plant.type_id && (
                <span className="text-[var(--text-secondary)] ml-1">
                  – {plant.type_id.name}
                </span>
              )}
            </div>
            <p className="text-sm text-[var(--text-secondary)]">
              Dimensions: {plant.width} × {plant.height} cm | Espacement:{" "}
              {plant.spacing} cm | Temps de croissance: {plant.get_time_plant} jours
            </p>
            <a
              href="/plants"
              className="inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded-md bg-[var(--btn-primary2)] text-white text-sm font-medium hover:opacity-90"
            >
              Retour à la liste des plantes
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
