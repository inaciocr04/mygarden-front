"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import useFetch from "../../services/useEffect";
import LoadingPlant from "../../components/LoadingPlant";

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
  plants: Plants[];
}

export default function PlantsPage() {
  const router = useRouter();
  const { data, loading, error } = useFetch(API_URL + "/api/plant");
  const plantsData = data as PlantsResponse | null;
  const plants = plantsData?.plants || [];

  useEffect(() => {
    if (error && String(error).includes("Non authentifié")) {
      router.push("/login");
    }
  }, [error, router]);

  return (
    <div className="min-h-screen py-4 sm:py-8 px-4">
      <div className="mx-auto max-w-4xl">
        <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-[var(--text-primary)] mb-4 sm:mb-6">
          Plantes
        </h1>
        {loading === "Loading..." && (
          <LoadingPlant message="Chargement des plantes..." />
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
        {plants.length === 0 && loading !== "Loading..." && !error && (
          <p className="text-[var(--text-secondary)] py-4">Aucune plante trouvée.</p>
        )}
        <ul className="space-y-4">
          {plants.map((plant: Plants) => (
            <li
              key={plant.id}
              className="rounded-lg bg-[var(--bg-gradient)] p-4 sm:p-5 shadow-md border border-gray-200/50"
            >
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <strong className="text-[var(--text-primary)]">{plant.name}</strong>
                  {plant.type_id && (
                    <span className="text-[var(--text-secondary)] ml-1">
                      – {plant.type_id.name}
                    </span>
                  )}
                  <p className="text-sm text-[var(--text-secondary)] mt-1">
                    Dimensions: {plant.width} × {plant.height} cm | Espacement:{" "}
                    {plant.spacing} cm | Croissance: {plant.get_time_plant} jours
                  </p>
                </div>
                <a
                  href={`/plants/${plant.id}`}
                  className="self-start sm:self-center min-h-[44px] inline-flex items-center justify-center px-4 py-2 rounded-md bg-[var(--btn-primary2)] text-white text-sm font-medium hover:opacity-90"
                >
                  Voir les détails
                </a>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
