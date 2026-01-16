"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import useFetch from "../../services/useEffect";
import Link from "next/link";
import { useNotification } from "../../contexts/NotificationContext";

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
  const { showNotification } = useNotification();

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
        showNotification(
          "error",
          errorData.error || "Erreur lors de la suppression"
        );
        return;
      }
      // Stocker la notification dans sessionStorage avant le reload
      showNotification("success", "Jardin supprimé avec succès", true);
      window.location.reload();
    } catch {
      showNotification("error", "Erreur lors de la suppression du jardin");
    }
  };
  return (
    <div className="min-h-screen py-8 px-4">
      <div className="mx-auto max-w-6xl">
        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-3xl font-bold text-black">Mes Jardins</h1>
          <Link
            href="/gardens/create"
            className="rounded-md bg-[var(--btn-primary2)] px-4 py-2 text-white hover:bg-[var(--btn-hover)]"
          >
            + Créer un jardin
          </Link>
        </div>
        {loading === "Loading..." && (
          <p className="text-[var(--text-secondary)]">Chargement...</p>
        )}
        {error && (
          <div className="rounded-md bg-[var(--alert)]/20 p-4 text-[var(--text-primary)] border border-[var(--alert)]">
            <p>Erreur : {String(error)}</p>
            {String(error).includes("Non authentifié") && (
              <a
                href="/login"
                className="mt-2 inline-block text-[var(--btn-primary2)] hover:underline"
              >
                Se connecter
              </a>
            )}
          </div>
        )}
        {gardens.length === 0 && loading !== "Loading..." && !error && (
          <div className="rounded-lg bg-[var(--bg-gradient)] p-8 text-center shadow-md">
            <p className="mb-4 text-[var(--text-secondary)]">
              Aucun jardin trouvé.
            </p>
            <Link
              href="/gardens/create"
              className="inline-block rounded-md bg-[var(--btn-primary2)] px-4 py-2 text-white hover:bg-[var(--btn-hover)]"
            >
              Créer votre premier jardin
            </Link>
          </div>
        )}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {gardens.map((garden: Gardens) => (
            <div
              key={garden.id}
              className="rounded-lg bg-[var(--bg-secondary)] p-4 shadow-md"
            >
              <div className="flex items-center justify-between">
                <h2 className="mb-2 text-xl font-semibold text-[var(--text-primary)]">
                  {garden.name}
                </h2>
                <button
                  onClick={() => handleDeleteGarden(garden.id)}
                  className="rounded-md bg-[var(--bg-gradient)] p-2 text-[var(--alert)] hover:bg-[var(--alert)]/20"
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
                  className="rounded-md bg-[var(--btn-primary2)] px-4 py-2 text-sm text-white hover:bg-[var(--btn-hover)]"
                >
                  Voir le jardin
                </Link>
                <Link
                  href={`/gardens/${garden.id}/add-plant`}
                  className="rounded-md bg-[var(--bg-gradient)] px-4 py-2 text-sm text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)] hover:text-white transition-colors"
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
