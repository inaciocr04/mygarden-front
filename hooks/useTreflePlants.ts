"use client";

import { useState, useEffect } from "react";
import { fetchTreflePlants, type TrefleResponse } from "../services/trefleService";

interface UseTreflePlantsParams {
  page: number;
  searchQuery: string;
}

/**
 * Hook personnalisé : charge les plantes Trefle (pagination + recherche)
 */
export function useTreflePlants({ page, searchQuery }: UseTreflePlantsParams) {
  const [data, setData] = useState<TrefleResponse | null>(null);
  const [loading, setLoading] = useState("Loading...");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      setLoading("Loading...");
      setError(null);
      try {
        const result = await fetchTreflePlants({
          page,
          q: searchQuery || undefined,
        });
        setData(result);
        setLoading("Loaded!");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Erreur inconnue");
        setLoading("Loaded!");
      }
    };
    load();
  }, [page, searchQuery]);

  return { data, loading, error };
}
