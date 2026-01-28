"use client";

import { useState, useEffect } from "react";
import Image from "next/image";

interface TreflePlant {
  id: number;
  common_name: string | null;
  slug: string;
  scientific_name: string;
  year: number | null;
  bibliography: string | null;
  author: string | null;
  status: string;
  rank: string;
  family_common_name: string | null;
  genus_id: number | null;
  image_url: string | null;
  synonyms: string[];
  genus: string;
  family: string;
  links: {
    self: string;
    plant: string;
    genus: string;
  };
}

interface TrefleResponse {
  data: TreflePlant[];
  links: {
    self: string;
    first: string;
    next: string | null;
    last: string;
  };
  meta: {
    total: number;
  };
}

export default function TreflePlantsPage() {
  const [page, setPage] = useState(1);
  const [trefleData, setTrefleData] = useState<TrefleResponse | null>(null);
  const [loading, setLoading] = useState("Loading...");
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState({
    q: "",
  });

  // Réinitialiser la page à 1 quand la recherche change
  useEffect(() => {
    setPage(1);
  }, [filters.q]);

  // Charger les données
  useEffect(() => {
    const loadData = async () => {
      setLoading("Loading...");
      setError(null);

      const params = new URLSearchParams({
        page: page.toString(),
      });

      if (filters.q) {
        params.append("q", filters.q);
      }

      try {
        const response = await fetch(`/api/trefle?${params.toString()}`);
        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(
            errorData.error || `Erreur HTTP : ${response.status}`
          );
        }
        const data = await response.json();
        setTrefleData(data);
        setLoading("Loaded!");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Erreur inconnue");
        setLoading("Loaded!");
      }
    };
    loadData();
  }, [page, filters.q]);

  const plants = trefleData?.data || [];

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] py-4 sm:py-8 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6 sm:mb-8">
          <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-[var(--text-primary)] mb-1 sm:mb-2">
            Plantes de l&apos;API Trefle
          </h1>
          {trefleData?.meta && (
            <p className="text-sm sm:text-base text-[var(--text-secondary)]">
              Total: {trefleData.meta.total.toLocaleString()} plantes
            </p>
          )}
        </div>

        {/* Filtres */}
        <div className="mb-4 sm:mb-6 bg-[var(--bg-gradient)] rounded-lg shadow-md p-4 sm:p-6">
          <h2 className="text-base sm:text-lg font-semibold text-[var(--text-primary)] mb-3 sm:mb-4">
            Recherche
          </h2>
          <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
            <div className="flex-1 min-w-0">
              <label
                htmlFor="search"
                className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2"
              >
                Recherche (nom commun ou scientifique)
              </label>
              <input
                id="search"
                type="text"
                value={filters.q}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, q: e.target.value }))
                }
                placeholder="Ex: coconut, oak, quercus..."
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-black shadow-sm focus:border-[var(--btn-primary2)] focus:outline-none focus:ring-[var(--btn-primary2)] dark:bg-zinc-800 dark:text-white dark:border-zinc-600"
              />
            </div>
            {filters.q && (
              <div className="flex items-end">
                <button
                  type="button"
                  onClick={() => setFilters({ q: "" })}
                  className="min-h-[44px] w-full sm:w-auto px-4 py-2 rounded-md bg-[var(--bg-secondary)] text-[var(--text-primary)] border border-gray-300 hover:bg-gray-200 dark:bg-zinc-700 dark:text-gray-300 dark:hover:bg-zinc-600"
                >
                  Réinitialiser
                </button>
              </div>
            )}
          </div>
        </div>

        {loading === "Loading..." && (
          <div className="text-center py-12">
            <p className="text-gray-600 dark:text-gray-400">Chargement...</p>
          </div>
        )}

        {error && (
          <div className="rounded-md bg-[var(--alert)]/20 p-4 text-sm text-[var(--text-primary)] border border-[var(--alert)] mb-6">
            <strong>Erreur:</strong> {String(error)}
          </div>
        )}

        {plants.length === 0 && loading !== "Loading..." && !error && (
          <div className="text-center py-12">
            <p className="text-gray-600 dark:text-gray-400">
              Aucune plante trouvée.
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {plants.map((plant: TreflePlant) => (
            <div
              key={plant.id}
              className="bg-white dark:bg-zinc-900 rounded-lg shadow-lg overflow-hidden hover:shadow-xl transition-shadow"
            >
              {plant.image_url && (
                <div className="relative h-48 w-full overflow-hidden">
                  <Image
                    src={plant.image_url}
                    alt={plant.common_name || plant.scientific_name}
                    fill
                    className="object-cover"
                    unoptimized
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = "none";
                    }}
                  />
                </div>
              )}
              <div className="p-6">
                <h2 className="text-xl font-bold text-black dark:text-white mb-2">
                  {plant.common_name || plant.scientific_name}
                </h2>
                {plant.common_name && (
                  <p className="text-sm text-gray-600 dark:text-gray-400 italic mb-2">
                    {plant.scientific_name}
                  </p>
                )}
                <div className="space-y-2 text-sm">
                  <div>
                    <span className="font-semibold text-gray-700 dark:text-gray-300">
                      Famille:
                    </span>{" "}
                    <span className="text-gray-600 dark:text-gray-400">
                      {plant.family}
                    </span>
                  </div>
                  <div>
                    <span className="font-semibold text-gray-700 dark:text-gray-300">
                      Genre:
                    </span>{" "}
                    <span className="text-gray-600 dark:text-gray-400">
                      {plant.genus}
                    </span>
                  </div>
                  {plant.year && (
                    <div>
                      <span className="font-semibold text-gray-700 dark:text-gray-300">
                        Année:
                      </span>{" "}
                      <span className="text-gray-600 dark:text-gray-400">
                        {plant.year}
                      </span>
                    </div>
                  )}
                  {plant.author && (
                    <div>
                      <span className="font-semibold text-gray-700 dark:text-gray-300">
                        Auteur:
                      </span>{" "}
                      <span className="text-gray-600 dark:text-gray-400">
                        {plant.author}
                      </span>
                    </div>
                  )}
                  <div>
                    <span className="font-semibold text-gray-700 dark:text-gray-300">
                      Statut:
                    </span>{" "}
                    <span
                      className={`inline-block px-2 py-1 rounded text-xs ${
                        plant.status === "accepted"
                          ? "bg-[var(--success)]/20 text-[var(--text-primary)] border border-[var(--success)]"
                          : "bg-[var(--warning)]/20 text-[var(--text-primary)] border border-[var(--warning)]"
                      }`}
                    >
                      {plant.status}
                    </span>
                  </div>
                  {plant.synonyms && plant.synonyms.length > 0 && (
                    <div>
                      <span className="font-semibold text-gray-700 dark:text-gray-300">
                        Synonymes:
                      </span>{" "}
                      <span className="text-gray-600 dark:text-gray-400 text-xs">
                        {plant.synonyms.slice(0, 3).join(", ")}
                        {plant.synonyms.length > 3 && "..."}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        {trefleData?.links && !filters.q && (
          <div className="mt-6 sm:mt-8 flex flex-wrap justify-center items-center gap-2 sm:gap-4">
            <button
              type="button"
              onClick={() => setPage(1)}
              disabled={page === 1}
              className="min-h-[44px] px-3 sm:px-4 py-2 rounded-md bg-[var(--btn-primary2)] text-white text-sm sm:text-base hover:bg-[var(--btn-hover)] disabled:bg-gray-300 disabled:cursor-not-allowed disabled:text-gray-500"
            >
              Première
            </button>
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="min-h-[44px] px-3 sm:px-4 py-2 rounded-md bg-[var(--btn-primary2)] text-white text-sm sm:text-base hover:bg-[var(--btn-hover)] disabled:bg-gray-300 disabled:cursor-not-allowed disabled:text-gray-500"
            >
              Précédent
            </button>
            <span className="text-sm sm:text-base text-[var(--text-secondary)] px-2">
              Page {page}
            </span>
            <button
              type="button"
              onClick={() => setPage((p) => p + 1)}
              disabled={!trefleData.links.next}
              className="min-h-[44px] px-3 sm:px-4 py-2 rounded-md bg-[var(--btn-primary2)] text-white text-sm sm:text-base hover:bg-[var(--btn-hover)] disabled:bg-gray-300 disabled:cursor-not-allowed disabled:text-gray-500"
            >
              Suivant
            </button>
          </div>
        )}
        {filters.q && trefleData && (
          <div className="mt-8 text-center">
            <p className="text-gray-600 dark:text-gray-400">
              {trefleData.data.length} résultat(s) trouvé(s) pour &quot;
              {filters.q}&quot;
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
