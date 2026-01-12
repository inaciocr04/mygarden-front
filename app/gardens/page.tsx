"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import useFetch from "../../services/useEffect";
import Link from "next/link";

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
  plant_count: number;
  status: boolean;
  is_default: boolean;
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

  const handleDeleteGarden = async (gardenId: number) => {
    if (!confirm("Êtes-vous sûr de vouloir supprimer ce jardin ?")) {
      return;
    }
    try {
      const response = await fetch(`${API_URL}/api/garden/${gardenId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        alert(errorData.error || "Erreur lors de la suppression");
        return;
      }
      window.location.reload();
    } catch {
      alert("Erreur lors de la suppression du jardin");
    }
  };
  return (
    <div className="min-h-screen py-8 px-4">
      <div className="mx-auto max-w-6xl">
        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-3xl font-bold text-black">Mes Jardins</h1>
          <Link
            href="/gardens/create"
            className="rounded-md bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
          >
            + Créer un jardin
          </Link>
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
            <Link
              href="/gardens/create"
              className="inline-block rounded-md bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
            >
              Créer votre premier jardin
            </Link>
          </div>
        )}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {gardens.map((garden: Gardens) => (
            <div
              key={garden.id}
              className="rounded-lg border border-gray-200 bg-[var(--bg-tertiary)] p-4 shadow-md"
            >
              <div className="flex items-center justify-between">
                <h2 className="mb-2 text-xl font-semibold text-black dark:text-white">
                  {garden.name}
                </h2>
                <button
                  onClick={() => handleDeleteGarden(garden.id)}
                  className="rounded-md bg-[var(--bg-primary)] p-2 text-red-600 hover:bg-red-50 dark:text-red-400 dark:border-red-600 dark:hover:bg-red-900/20"
                  title="Supprimer le jardin"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={1.5}
                    stroke="currentColor"
                    className="h-5 w-5"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0"
                    />
                  </svg>
                </button>
              </div>
              <div className="flex items-start gap-6 text-black">
              <p className="mb-4 text-sm">
                Dimensions: {garden.width} × {garden.height} m
              </p>
              <p className="mb-4 text-sm">
                Plantes: {garden.plant_count || 0}
              </p>
              </div>
              <div className="flex items-start gap-6 text-black">
              <p className="mb-4 text-sm">
                Statut: {garden.status ? "Actif" : "Inactif"}
              </p>
              <p className="mb-4 text-sm">
                Default: {garden.is_default ? "Oui" : "Non"}
              </p>
              </div>
              <div className="flex gap-2">
                <Link
                  href={`/gardens/${garden.id}`}
                  className="rounded-md bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700"
                >
                  Voir le jardin
                </Link>
                <Link
                  href={`/gardens/${garden.id}/add-plant`}
                  className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 dark:bg-zinc-800 dark:text-white dark:border-zinc-600"
                >
                  Ajouter une plante
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
