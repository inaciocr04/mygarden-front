"use client";

import { useEffect } from "react";
import Link from "next/link";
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

  const btnClass =
    "rounded-md min-h-[44px] px-3 py-2 sm:px-4 text-sm sm:text-base inline-flex items-center justify-center font-medium transition-colors";

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] py-4 sm:py-8 px-4">
      <div className="mx-auto max-w-6xl">
        <div className="mb-4 sm:mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-[var(--text-primary)]">
            Plantes
          </h1>
          <Link
            href="/plants/api"
            className={`${btnClass} w-full sm:w-auto border-2 border-[var(--btn-primary2)] text-[var(--btn-primary2)] bg-transparent hover:bg-[var(--btn-primary2)] hover:text-white`}
          >
            Catalogue Trefle
          </Link>
        </div>

        <p className="mb-4 text-sm text-[var(--text-secondary)] bg-gray-100/80 dark:bg-gray-800/50 rounded-lg px-3 py-2 border border-gray-200/50">
          Les données affichées ici sont fictives et servent uniquement à illustrer le catalogue. Elles n&apos;impactent pas votre jardin ni vos plantations.
        </p>

        {loading === "Loading..." && (
          <LoadingPlant message="Chargement des plantes..." />
        )}

        {error && (
          <div className="rounded-lg bg-[var(--alert)]/20 p-4 text-[var(--text-primary)] border border-[var(--alert)] mb-4">
            <p>Erreur : {String(error)}</p>
            {String(error).includes("Non authentifié") && (
              <Link
                href="/login"
                className="inline-block mt-2 text-[var(--btn-primary2)] hover:underline"
              >
                Se connecter
              </Link>
            )}
          </div>
        )}

        {plants.length === 0 && loading !== "Loading..." && !error && (
          <p className="text-[var(--text-secondary)] py-4">Aucune plante trouvée.</p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {plants.map((plant: Plants) => (
            <article
              key={plant.id}
              className="rounded-xl bg-[var(--bg-gradient)] p-4 sm:p-5 shadow-md border border-gray-200/50 hover:shadow-lg hover:border-[var(--btn-primary2)]/30 transition-all duration-200 flex flex-col"
            >
              <div className="flex items-start justify-between gap-2 mb-3">
                <h2 className="text-lg font-bold text-[var(--text-primary)] leading-tight line-clamp-2">
                  {plant.name}
                </h2>
                {plant.type_id && (
                  <span className="shrink-0 px-2 py-0.5 rounded-full text-xs font-medium bg-[var(--btn-primary2)]/15 text-[var(--btn-primary2)] border border-[var(--btn-primary2)]/30">
                    {plant.type_id.name}
                  </span>
                )}
              </div>
              <ul className="space-y-1.5 text-sm text-[var(--text-secondary)] flex-1">
                <li>
                  <span className="text-gray-500">Dimensions</span>{" "}
                  {plant.width} × {plant.height} cm
                </li>
                <li>
                  <span className="text-gray-500">Espacement</span> {plant.spacing} cm
                </li>
                <li>
                  <span className="text-gray-500">Croissance</span>{" "}
                  {plant.get_time_plant} jours
                </li>
              </ul>
              <Link
                href={`/plants/${plant.id}`}
                className={`${btnClass} mt-4 w-full bg-[var(--btn-primary2)] text-white hover:opacity-90`}
              >
                Voir les détails
              </Link>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
