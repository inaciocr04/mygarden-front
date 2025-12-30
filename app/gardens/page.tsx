"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import useFetch from "../../services/useEffect";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

interface Gardens {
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

interface GardensResponse {
  gardens: Gardens[];
}

export default function GardensPage() {
  const router = useRouter();
  const { data, loading, error } = useFetch(API_URL + "/api/garden");
  const GardensData = data as GardensResponse | null;
  const gardens = GardensData?.gardens || [];

  useEffect(() => {
    if (error && String(error).includes("Non authentifié")) {
      router.push("/login");
    }
  }, [error, router]);

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-black py-8 px-4">
      <div className="mx-auto max-w-6xl">
        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-3xl font-bold text-black dark:text-white">
            Mes Jardins
          </h1>
          <a
            href="/gardens/create"
            className="rounded-md bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
          >
            + Créer un jardin
          </a>
        </div>
        {loading === "Loading..." && (
          <p className="text-gray-600 dark:text-gray-400">Chargement...</p>
        )}
        {error && (
          <div className="rounded-md bg-red-50 p-4 text-red-800 dark:bg-red-900 dark:text-red-200">
            <p>Erreur : {String(error)}</p>
            {String(error).includes("Non authentifié") && (
              <a
                href="/login"
                className="mt-2 inline-block text-blue-600 hover:underline dark:text-blue-400"
              >
                Se connecter
              </a>
            )}
          </div>
        )}
        {gardens.length === 0 && loading !== "Loading..." && !error && (
          <div className="rounded-lg bg-white p-8 text-center shadow-md dark:bg-zinc-900">
            <p className="mb-4 text-gray-600 dark:text-gray-400">
              Aucun jardin trouvé.
            </p>
            <a
              href="/gardens/create"
              className="inline-block rounded-md bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
            >
              Créer votre premier jardin
            </a>
          </div>
        )}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {gardens.map((garden: Gardens) => (
            <div
              key={garden.id}
              className="rounded-lg border border-gray-200 bg-white p-4 shadow-md dark:border-zinc-700 dark:bg-zinc-900"
            >
              <h2 className="mb-2 text-xl font-semibold text-black dark:text-white">
                {garden.name}
              </h2>
              <p className="mb-4 text-sm text-gray-600 dark:text-gray-400">
                Dimensions: {garden.width} × {garden.height} m
              </p>
              <div className="flex gap-2">
                <a
                  href={`/gardens/${garden.id}`}
                  className="rounded-md bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700"
                >
                  Voir le jardin
                </a>
                <a
                  href={`/gardens/${garden.id}/add-plant`}
                  className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 dark:bg-zinc-800 dark:text-white dark:border-zinc-600"
                >
                  Ajouter une plante
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
