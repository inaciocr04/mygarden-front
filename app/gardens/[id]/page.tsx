"use client";

import { useState, useEffect } from "react";
import useFetch from "../../../services/useEffect";
import Link from "next/link";
import GardenCanvas from "../../../components/GardenCanvas";
import Garden3D from "../../../components/Garden3D";
import { useNotification } from "../../../contexts/NotificationContext";
import LoadingPlant from "../../../components/LoadingPlant";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

interface Garden {
  id: number;
  name: string;
  width: number;
  height: number;
  status: boolean;
  is_default: boolean;
  created_at: string;
  updated_at: string;
  gardenPlants: GardenPlant[];
}

interface GardenPlant {
  id: number;
  plant_id: {
    id: number;
    name: string;
    type_id: {
      id: number;
      name: string;
    } | null;
    width?: number;
    height?: number;
    spacing?: number;
  };
  pos_x: number;
  pos_y: number;
  length?: number | null;
  width?: number | null;
  spacing?: number | null;
  height?: number | null;
  planted_on: string;
  expected_harvest: string;
  notes: string;
  status_id: {
    id: number;
    name: string;
  } | null;
}

interface GardenResponse {
  garden: Garden;
}

interface GardenPlantsResponse {
  garden_plants: GardenPlant[];
}

export default function GardenDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [gardenId, setGardenId] = useState<string>("");
  const [viewMode, setViewMode] = useState<"2D" | "3D">("2D");

  useEffect(() => {
    const loadGardenId = async () => {
      const resolvedParams = await params;
      setGardenId(resolvedParams.id);
    };
    loadGardenId();
  }, [params]);

  const {
    data: gardenData,
    loading: gardenLoading,
    error: gardenError,
  } = useFetch(gardenId ? `${API_URL}/api/garden/${gardenId}` : null);
  const gardenResponse = gardenData as GardenResponse | null;
  const garden = gardenResponse?.garden;

  const { data: plantsData, loading: plantsLoading } = useFetch(
    gardenId ? `${API_URL}/api/garden/${gardenId}/plants` : null
  );
  const plantsResponse = plantsData as GardenPlantsResponse | null;
  const gardenPlants = plantsResponse?.garden_plants || [];

  const { showNotification } = useNotification();

  const handleDeletePlant = async (plantId: number) => {
    if (!confirm("Êtes-vous sûr de vouloir retirer cette plante du jardin ?")) {
      return;
    }

    try {
      const response = await fetch(
        `${API_URL}/api/garden/${gardenId}/plants/${plantId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );

      const contentType = response.headers.get("content-type");
      if (!contentType || !contentType.includes("application/json")) {
        await response.text(); // Lire le texte pour éviter les warnings
        showNotification(
          "error",
          `Erreur serveur: Le serveur a retourné une réponse non-JSON. ${response.status} ${response.statusText}. Vérifiez que l'API est correctement configurée et que le serveur backend est démarré.`
        );
        return;
      }

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        showNotification(
          "error",
          errorData.error || "Erreur lors de la suppression"
        );
        return;
      }

      showNotification("success", "Plante retirée du jardin avec succès", true);
      window.location.reload();
    } catch {
      showNotification("error", "Erreur lors de la suppression de la plante");
    }
  };

  if (gardenLoading === "Loading...") {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <LoadingPlant message="Chargement du jardin..." />
      </div>
    );
  }

  if (gardenError) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <p className="text-[var(--alert)]">Erreur : {String(gardenError)}</p>
          <Link
            href="/gardens"
            className="mt-4 text-[var(--btn-primary2)] hover:underline"
          >
            Retour aux jardins
          </Link>
        </div>
      </div>
    );
  }

  if (!garden) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <p>Jardin introuvable</p>
          <Link
            href="/gardens"
            className="mt-4 text-[var(--btn-primary2)] hover:underline"
          >
            Retour aux jardins
          </Link>
        </div>
      </div>
    );
  }

  const btnClass =
    "rounded-md min-h-[44px] px-3 py-2 sm:px-4 text-sm sm:text-base whitespace-nowrap flex items-center justify-center";

  return (
    <div className="min-h-screen py-4 sm:py-8 px-4">
      <div className="mx-auto max-w-7xl">
        <div className="mb-4 sm:mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-[var(--text-primary)] truncate">
              {garden.name}
            </h1>
            <p className="mt-1 sm:mt-2 text-sm text-[var(--text-secondary)]">
              Dimensions: {garden.width}m × {garden.height}m
            </p>
            <Link
              href={`/gardens/edit?id=${gardenId}`}
              className="mt-1 inline-block text-sm text-[var(--btn-primary2)] hover:underline"
            >
              Modifier le jardin
            </Link>
          </div>
          <div className="flex flex-wrap gap-2 flex-shrink-0">
            <Link
              href={`/productions?gardenId=${gardenId}`}
              className={`${btnClass} bg-[var(--btn-primary2)] text-white hover:bg-[var(--btn-hover)]`}
            >
              Récoltes
            </Link>
            <Link
              href={`/gardens/${gardenId}/add-plant`}
              className={`${btnClass} bg-[var(--btn-primary2)] text-white hover:bg-[var(--btn-hover)]`}
            >
              + Plante
            </Link>
            <Link
              href={`/gardens/${gardenId}/edit-plant`}
              className={`${btnClass} bg-[var(--btn-primary2)] text-white hover:bg-[var(--btn-hover)]`}
            >
              Modifier les plantes
            </Link>
            <Link
              href="/gardens"
              className={`${btnClass} border border-gray-300 bg-[var(--bg-secondary)] text-[var(--text-primary)] hover:bg-gray-100`}
            >
              Retour
            </Link>
          </div>
        </div>

        {/* Vue du jardin (2D ou 3D) — responsive mobile/desktop */}
        {garden && gardenPlants.length > 0 && (
          <div className="mb-4 sm:mb-6 rounded-lg bg-[var(--bg-secondary)] p-3 sm:p-6 shadow-lg overflow-hidden overflow-x-auto min-w-0">
            {/* Onglets pour basculer entre 2D et 3D */}
            <div className="mb-3 sm:mb-4 flex gap-1 sm:gap-2 border-b border-gray-200 overflow-x-auto -mx-1 px-1">
              <button
                type="button"
                onClick={() => setViewMode("2D")}
                className={`min-h-[44px] px-3 sm:px-4 py-2 font-semibold transition-colors text-sm sm:text-base flex-shrink-0 ${
                  viewMode === "2D"
                    ? "border-b-2 border-[var(--btn-primary2)] text-[var(--btn-primary2)]"
                    : "text-gray-600 hover:text-gray-800"
                }`}
              >
                Vue 2D
              </button>
              <button
                type="button"
                onClick={() => setViewMode("3D")}
                className={`min-h-[44px] px-3 sm:px-4 py-2 font-semibold transition-colors text-sm sm:text-base flex-shrink-0 ${
                  viewMode === "3D"
                    ? "border-b-2 border-[var(--btn-primary2)] text-[var(--btn-primary2)]"
                    : "text-gray-600 hover:text-gray-800"
                }`}
              >
                Vue 3D
              </button>
            </div>

            {/* Contenu selon le mode sélectionné */}
            {viewMode === "2D" ? (
              <GardenCanvas
                width={garden.width}
                height={garden.height}
                plants={gardenPlants}
              />
            ) : (
              <Garden3D
                width={garden.width}
                height={garden.height}
                plants={gardenPlants}
              />
            )}
          </div>
        )}

        <div className="rounded-lg bg-[var(--bg-gradient)] p-6 shadow-lg">
          <h2 className="mb-4 text-xl font-semibold text-[var(--text-primary)]">
            Plantes dans ce jardin ({gardenPlants.length})
          </h2>

          {plantsLoading === "Loading..." ? (
            <p className="text-gray-600">Chargement des plantes...</p>
          ) : gardenPlants.length === 0 ? (
            <div className="rounded-md bg-[var(--bg-primary)] p-4 text-center text-[var(--text-secondary)]">
              <p>Aucune plante dans ce jardin pour le moment.</p>
              <Link
                href={`/gardens/${gardenId}/add-plant`}
                className="mt-2 inline-block text-[var(--btn-primary2)] hover:underline"
              >
                Ajouter votre première plante
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {gardenPlants.map((gardenPlant: GardenPlant) => (
                <div
                  key={gardenPlant.id}
                  className="rounded-md bg-[var(--bg-secondary)] p-4 shadow-sm"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-black">
                        {gardenPlant.plant_id.name}
                      </h3>
                      {gardenPlant.plant_id.type_id && (
                        <p className="text-sm text-gray-600">
                          Type: {gardenPlant.plant_id.type_id.name}
                        </p>
                      )}
                      <div className="mt-2 grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <span className="font-medium text-gray-700">
                            Position:
                          </span>{" "}
                          <span className="text-gray-600">
                            ({Math.round(gardenPlant.pos_x)}m,{" "}
                            {Math.round(gardenPlant.pos_y)}m)
                          </span>
                        </div>
                        <div>
                          <span className="font-medium text-gray-700">
                            Planté le:
                          </span>{" "}
                          <span className="text-gray-600">
                            {new Date(
                              gardenPlant.planted_on
                            ).toLocaleDateString("fr-FR")}
                          </span>
                        </div>
                        <div>
                          <span className="font-medium text-gray-700">
                            Récolte prévue:
                          </span>{" "}
                          <span className="text-gray-600">
                            {new Date(
                              gardenPlant.expected_harvest
                            ).toLocaleDateString("fr-FR")}
                          </span>
                        </div>
                        {gardenPlant.status_id && (
                          <div>
                            <span className="font-medium text-gray-700">
                              Statut:
                            </span>{" "}
                            <span className="text-gray-600">
                              {gardenPlant.status_id.name}
                            </span>
                          </div>
                        )}
                      </div>
                      {gardenPlant.notes && (
                        <div className="mt-2">
                          <span className="font-medium text-gray-700">
                            Notes:
                          </span>{" "}
                          <span className="text-gray-600">
                            {gardenPlant.notes}
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleDeletePlant(gardenPlant.id)}
                        className="rounded-md bg-[var(--alert)] px-3 py-1 text-sm text-white hover:bg-[var(--alert)]/80"
                      >
                        Retirer
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
