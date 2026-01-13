"use client";

import { useState, useEffect } from "react";
import useFetch from "../../../services/useEffect";
import Link from "next/link";
import GardenCanvas from "../../../components/GardenCanvas";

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
  const serverPlants = plantsResponse?.garden_plants || [];
  const [localPlants, setLocalPlants] = useState<GardenPlant[] | null>(null);

  // État pour le modal d'édition
  const [editingPlant, setEditingPlant] = useState<GardenPlant | null>(null);
  const [editFormData, setEditFormData] = useState<{
    pos_x: number;
    pos_y: number;
    planted_on: string;
    notes: string;
    status_id: number;
    length: number | "";
    width: number | "";
  } | null>(null);

  // Récupérer les statuts pour le formulaire
  const { data: statusesData } = useFetch(`${API_URL}/api/statuses`);
  const statusesResponse = statusesData as {
    statuses: { id: number; name: string }[];
  } | null;
  const statuses = statusesResponse?.statuses || [];

  // Utiliser les données locales si disponibles, sinon les données du serveur
  const gardenPlants = localPlants ?? serverPlants;

  // Fonction pour recharger les plantes depuis le serveur
  const reloadPlants = async () => {
    if (!gardenId) return;
    try {
      const response = await fetch(`${API_URL}/api/garden/${gardenId}/plants`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });
      if (response.ok) {
        const data = await response.json();
        if (data.garden_plants) {
          setLocalPlants(data.garden_plants);
        } else {
          // Réinitialiser pour utiliser les données du serveur
          setLocalPlants(null);
        }
      }
    } catch (error) {
      console.error("Erreur lors du rechargement des plantes:", error);
      // En cas d'erreur, réinitialiser pour utiliser les données du serveur
      setLocalPlants(null);
    }
  };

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

  // Ouvrir le modal d'édition
  const handleEditPlant = (plant: GardenPlant) => {
    setEditingPlant(plant);
    setEditFormData({
      pos_x: plant.pos_x,
      pos_y: plant.pos_y,
      planted_on: plant.planted_on.split("T")[0], // Format YYYY-MM-DD
      notes: plant.notes || "",
      status_id: plant.status_id?.id || 0,
      length: plant.length ?? "",
      width: plant.width ?? "",
    });
  };

  // Sauvegarder les modifications
  const handleSavePlant = async () => {
    if (!editingPlant || !editFormData || !gardenId) return;

    try {
      const response = await fetch(
        `${API_URL}/api/garden/${gardenId}/plants/${editingPlant.id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
          body: JSON.stringify({
            pos_x: editFormData.pos_x,
            pos_y: editFormData.pos_y,
            planted_on: editFormData.planted_on,
            notes: editFormData.notes,
            status_id: editFormData.status_id,
            length: editFormData.length !== "" ? editFormData.length : null,
            width: editFormData.width !== "" ? editFormData.width : null,
          }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        alert(
          errorData.message ||
            errorData.error ||
            "Erreur lors de la modification"
        );
        return;
      }

      // Fermer le modal et recharger les plantes
      setEditingPlant(null);
      setEditFormData(null);
      await reloadPlants();
    } catch (error) {
      console.error("Erreur lors de la sauvegarde:", error);
      alert("Erreur lors de la sauvegarde des modifications");
    }
  };

  const handlePlantMove = async (
    plantId: number,
    newX: number,
    newY: number
  ) => {
    // Mettre à jour l'état local immédiatement pour un feedback visuel instantané
    setLocalPlants((prevPlants: GardenPlant[] | null) => {
      if (!prevPlants) return null;
      return prevPlants.map((plant: GardenPlant) =>
        plant.id === plantId ? { ...plant, pos_x: newX, pos_y: newY } : plant
      );
    });

    try {
      const response = await fetch(
        `${API_URL}/api/garden/${gardenId}/plants/${plantId}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
          body: JSON.stringify({
            pos_x: newX,
            pos_y: newY,
          }),
        }
      );

      if (!response.ok) {
        // En cas d'erreur, recharger les données depuis le serveur
        const errorData = await response.json().catch(() => ({}));
        const errorMessage =
          errorData.message ||
          errorData.error ||
          "Erreur lors du déplacement de la plante";
        alert(`⚠️ ${errorMessage}`);
        // Recharger les plantes depuis le serveur
        await reloadPlants();
        return;
      }

      // Optionnel : recharger les plantes depuis le serveur pour s'assurer de la cohérence
      // Mais sans recharger toute la page
      await reloadPlants();
    } catch {
      alert("Erreur lors du déplacement de la plante");
      // Recharger les plantes depuis le serveur en cas d'erreur
      await reloadPlants();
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
    <div className="min-h-screen py-8 px-4">
      <div className="mx-auto max-w-7xl">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-black">{garden.name}</h1>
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

        {/* Vue 2D du jardin avec Canvas */}
        {garden && gardenPlants.length > 0 && (
          <div className="mb-6 rounded-lg bg-white p-6 shadow-lg dark:bg-zinc-900">
            <GardenCanvas
              width={garden.width}
              height={garden.height}
              plants={gardenPlants}
              onPlantMove={handlePlantMove}
              onPlantDoubleClick={handleEditPlant}
              editable={true}
            />
          </div>
        )}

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
                            ({Math.round(gardenPlant.pos_x)}m,{" "}
                            {Math.round(gardenPlant.pos_y)}m)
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
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleEditPlant(gardenPlant)}
                        className="rounded-md bg-blue-600 px-3 py-1 text-sm text-white hover:bg-blue-700"
                      >
                        Éditer
                      </button>
                      <button
                        onClick={() => handleDeletePlant(gardenPlant.id)}
                        className="rounded-md bg-red-600 px-3 py-1 text-sm text-white hover:bg-red-700"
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

      {/* Modal d'édition */}
      {editingPlant && editFormData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
          <div className="w-full max-w-2xl rounded-lg bg-white p-6 shadow-xl dark:bg-zinc-800">
            <h2 className="mb-4 text-2xl font-bold text-black dark:text-white">
              Éditer {editingPlant.plant_id.name}
            </h2>

            <div className="space-y-4">
              {/* Position */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Position X (mètres)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={editFormData.pos_x}
                    onChange={(e) =>
                      setEditFormData({
                        ...editFormData,
                        pos_x: parseFloat(e.target.value) || 0,
                      })
                    }
                    className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 dark:border-zinc-600 dark:bg-zinc-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Position Y (mètres)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={editFormData.pos_y}
                    onChange={(e) =>
                      setEditFormData({
                        ...editFormData,
                        pos_y: parseFloat(e.target.value) || 0,
                      })
                    }
                    className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 dark:border-zinc-600 dark:bg-zinc-700 dark:text-white"
                  />
                </div>
              </div>

              {/* Dimensions */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Longueur (mètres)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={editFormData.length}
                    onChange={(e) =>
                      setEditFormData({
                        ...editFormData,
                        length:
                          e.target.value === ""
                            ? ""
                            : parseFloat(e.target.value) || 0,
                      })
                    }
                    className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 dark:border-zinc-600 dark:bg-zinc-700 dark:text-white"
                    placeholder="Laisser vide pour utiliser la valeur par défaut"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Largeur (mètres)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={editFormData.width}
                    onChange={(e) =>
                      setEditFormData({
                        ...editFormData,
                        width:
                          e.target.value === ""
                            ? ""
                            : parseFloat(e.target.value) || 0,
                      })
                    }
                    className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 dark:border-zinc-600 dark:bg-zinc-700 dark:text-white"
                    placeholder="Laisser vide pour utiliser la valeur par défaut"
                  />
                </div>
              </div>

              {/* Date de plantation */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Date de plantation
                </label>
                <input
                  type="date"
                  value={editFormData.planted_on}
                  onChange={(e) =>
                    setEditFormData({
                      ...editFormData,
                      planted_on: e.target.value,
                    })
                  }
                  className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 dark:border-zinc-600 dark:bg-zinc-700 dark:text-white"
                />
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  La date de récolte prévue sera recalculée automatiquement
                </p>
              </div>

              {/* Statut */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Statut
                </label>
                <select
                  value={editFormData.status_id}
                  onChange={(e) =>
                    setEditFormData({
                      ...editFormData,
                      status_id: parseInt(e.target.value) || 0,
                    })
                  }
                  className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 dark:border-zinc-600 dark:bg-zinc-700 dark:text-white"
                >
                  <option value={0}>Sélectionner un statut</option>
                  {statuses.map((status) => (
                    <option key={status.id} value={status.id}>
                      {status.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Notes
                </label>
                <textarea
                  value={editFormData.notes}
                  onChange={(e) =>
                    setEditFormData({
                      ...editFormData,
                      notes: e.target.value,
                    })
                  }
                  rows={4}
                  className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 dark:border-zinc-600 dark:bg-zinc-700 dark:text-white"
                  placeholder="Ajoutez des notes sur cette plante..."
                />
              </div>
            </div>

            {/* Boutons */}
            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => {
                  setEditingPlant(null);
                  setEditFormData(null);
                }}
                className="rounded-md border border-gray-300 px-4 py-2 text-gray-700 hover:bg-gray-50 dark:border-zinc-600 dark:text-gray-300 dark:hover:bg-zinc-700"
              >
                Annuler
              </button>
              <button
                onClick={handleSavePlant}
                className="rounded-md bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
              >
                Enregistrer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
