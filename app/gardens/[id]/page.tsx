"use client";

import { useState, useEffect } from "react";
import useFetch from "../../../services/useEffect";
import Link from "next/link";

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
  };
  pos_x: number;
  pos_y: number;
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

      // Vérifier le Content-Type avant de parser le JSON
      const contentType = response.headers.get("content-type");
      if (!contentType || !contentType.includes("application/json")) {
        await response.text(); // Lire le texte pour éviter les warnings
        alert(
          `Erreur serveur: Le serveur a retourné une réponse non-JSON. ${response.status} ${response.statusText}. Vérifiez que l'API est correctement configurée et que le serveur backend est démarré.`
        );
        return;
      }

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        alert(errorData.error || "Erreur lors de la suppression");
        return;
      }

      // Recharger la page pour afficher les changements
      window.location.reload();
    } catch {
      alert("Erreur lors de la suppression de la plante");
    }
  };

  if (gardenLoading === "Loading...") {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p>Chargement...</p>
      </div>
    );
  }

  if (gardenError) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <p className="text-red-600">Erreur : {String(gardenError)}</p>
          <Link href="/gardens" className="mt-4 text-blue-600 hover:underline">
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
          <Link href="/gardens" className="mt-4 text-blue-600 hover:underline">
            Retour aux jardins
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-black py-8 px-4">
      <div className="mx-auto max-w-4xl">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-black dark:text-white">
              {garden.name}
            </h1>
            <p className="mt-2 text-gray-600 dark:text-gray-400">
              Dimensions: {garden.width}m × {garden.height}m
            </p>
          </div>
          <div className="flex gap-2">
            <Link
              href={`/gardens/${gardenId}/add-plant`}
              className="rounded-md bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
            >
              + Ajouter une plante
            </Link>
            <Link
              href="/gardens"
              className="rounded-md border border-gray-300 bg-white px-4 py-2 text-gray-700 hover:bg-gray-50 dark:bg-zinc-800 dark:text-white dark:border-zinc-600"
            >
              Retour
            </Link>
          </div>
        </div>

        <div className="rounded-lg bg-white p-6 shadow-lg dark:bg-zinc-900">
          <h2 className="mb-4 text-xl font-semibold text-black dark:text-white">
            Plantes dans ce jardin ({gardenPlants.length})
          </h2>

          {plantsLoading === "Loading..." ? (
            <p className="text-gray-600 dark:text-gray-400">
              Chargement des plantes...
            </p>
          ) : gardenPlants.length === 0 ? (
            <div className="rounded-md bg-gray-50 p-4 text-center text-gray-600 dark:bg-zinc-800 dark:text-gray-400">
              <p>Aucune plante dans ce jardin pour le moment.</p>
              <Link
                href={`/gardens/${gardenId}/add-plant`}
                className="mt-2 inline-block text-blue-600 hover:underline dark:text-blue-400"
              >
                Ajouter votre première plante
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {gardenPlants.map((gardenPlant: GardenPlant) => (
                <div
                  key={gardenPlant.id}
                  className="rounded-md border border-gray-200 p-4 dark:border-zinc-700"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-black dark:text-white">
                        {gardenPlant.plant_id.name}
                      </h3>
                      {gardenPlant.plant_id.type_id && (
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          Type: {gardenPlant.plant_id.type_id.name}
                        </p>
                      )}
                      <div className="mt-2 grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <span className="font-medium text-gray-700 dark:text-gray-300">
                            Position:
                          </span>{" "}
                          <span className="text-gray-600 dark:text-gray-400">
                            ({gardenPlant.pos_x}m, {gardenPlant.pos_y}m)
                          </span>
                        </div>
                        <div>
                          <span className="font-medium text-gray-700 dark:text-gray-300">
                            Planté le:
                          </span>{" "}
                          <span className="text-gray-600 dark:text-gray-400">
                            {new Date(
                              gardenPlant.planted_on
                            ).toLocaleDateString("fr-FR")}
                          </span>
                        </div>
                        <div>
                          <span className="font-medium text-gray-700 dark:text-gray-300">
                            Récolte prévue:
                          </span>{" "}
                          <span className="text-gray-600 dark:text-gray-400">
                            {new Date(
                              gardenPlant.expected_harvest
                            ).toLocaleDateString("fr-FR")}
                          </span>
                        </div>
                        {gardenPlant.status_id && (
                          <div>
                            <span className="font-medium text-gray-700 dark:text-gray-300">
                              Statut:
                            </span>{" "}
                            <span className="text-gray-600 dark:text-gray-400">
                              {gardenPlant.status_id.name}
                            </span>
                          </div>
                        )}
                      </div>
                      {gardenPlant.notes && (
                        <div className="mt-2">
                          <span className="font-medium text-gray-700 dark:text-gray-300">
                            Notes:
                          </span>{" "}
                          <span className="text-gray-600 dark:text-gray-400">
                            {gardenPlant.notes}
                          </span>
                        </div>
                      )}
                    </div>
                    <button
                      onClick={() => handleDeletePlant(gardenPlant.id)}
                      className="ml-4 rounded-md bg-red-600 px-3 py-1 text-sm text-white hover:bg-red-700"
                    >
                      Retirer
                    </button>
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
