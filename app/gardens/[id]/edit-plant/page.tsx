"use client";

import { useState, useEffect } from "react";
import useFetch from "../../../../services/useEffect";
import Link from "next/link";
import GardenCanvas from "../../../../components/GardenCanvas";
import { useNotification } from "../../../../contexts/NotificationContext";
import LoadingPlant from "../../../../components/LoadingPlant";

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

export default function EditGardenPage({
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

  const { data: plantsData } = useFetch(
    gardenId ? `${API_URL}/api/garden/${gardenId}/plants` : null
  );
  const plantsResponse = plantsData as GardenPlantsResponse | null;
  const serverPlants = plantsResponse?.garden_plants || [];
  const [localPlants, setLocalPlants] = useState<GardenPlant[] | null>(null);

  // État pour la plante sélectionnée
  const [selectedPlant, setSelectedPlant] = useState<GardenPlant | null>(null);
  const [editFormData, setEditFormData] = useState<{
    pos_x: number;
    pos_y: number;
    planted_on: string;
    notes: string;
    status_id: number;
    length: number | "";
    width: number | "";
    spacing: number | "";
    height: number | "";
  } | null>(null);

  const { showNotification } = useNotification();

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
          setLocalPlants(null);
        }
      }
    } catch (error) {
      console.error("Erreur lors du rechargement des plantes:", error);
      setLocalPlants(null);
    }
  };

  // Gérer la sélection d'une plante
  const handlePlantSelect = (plant: GardenPlant) => {
    setSelectedPlant(plant);
    setEditFormData({
      pos_x: plant.pos_x,
      pos_y: plant.pos_y,
      planted_on: plant.planted_on.split("T")[0], // Format YYYY-MM-DD
      notes: plant.notes || "",
      status_id: plant.status_id?.id || 0,
      length: plant.length ?? "",
      width: plant.width ?? "",
      spacing: plant.spacing ?? "",
      height: plant.height ?? "",
    });
  };

  // Gérer le déplacement d'une plante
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

    // Mettre à jour la plante sélectionnée si c'est elle qui est déplacée
    if (selectedPlant && selectedPlant.id === plantId) {
      setSelectedPlant({ ...selectedPlant, pos_x: newX, pos_y: newY });
      if (editFormData) {
        setEditFormData({ ...editFormData, pos_x: newX, pos_y: newY });
      }
    }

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
        const errorData = await response.json().catch(() => ({}));
        const errorMessage =
          errorData.message ||
          errorData.error ||
          "Erreur lors du déplacement de la plante";
        showNotification("error", errorMessage);
        await reloadPlants();
        return;
      }

      await reloadPlants();
      showNotification("success", "Plante déplacée avec succès");
    } catch {
      showNotification("error", "Erreur lors du déplacement de la plante");
      await reloadPlants();
    }
  };

  // Sauvegarder les modifications de la plante sélectionnée
  const handleSavePlant = async () => {
    if (!selectedPlant || !editFormData || !gardenId) return;

    try {
      const response = await fetch(
        `${API_URL}/api/garden/${gardenId}/plants/${selectedPlant.id}`,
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
            spacing: editFormData.spacing !== "" ? editFormData.spacing : null,
            height: editFormData.height !== "" ? editFormData.height : null,
          }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        showNotification(
          "error",
          errorData.message ||
            errorData.error ||
            "Erreur lors de la modification"
        );
        return;
      }

      // Recharger les plantes et mettre à jour la sélection
      const responseData = await response.json();
      if (responseData.garden_plant) {
        const updatedPlant = responseData.garden_plant;
        setSelectedPlant(updatedPlant);
        setEditFormData({
          pos_x: updatedPlant.pos_x,
          pos_y: updatedPlant.pos_y,
          planted_on: updatedPlant.planted_on.split("T")[0],
          notes: updatedPlant.notes || "",
          status_id: updatedPlant.status_id?.id || 0,
          length: updatedPlant.length ?? "",
          width: updatedPlant.width ?? "",
          spacing: updatedPlant.spacing ?? "",
          height: updatedPlant.height ?? "",
        });
      }
      await reloadPlants();

      // Afficher un message de succès
      showNotification("success", "Modifications enregistrées avec succès !");
    } catch (error) {
      console.error("Erreur lors de la sauvegarde:", error);
      showNotification(
        "error",
        "Erreur lors de la sauvegarde des modifications"
      );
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

  return (
    <div className="mx-4 sm:mx-6 md:mx-16 min-h-screen py-4">
      <div className="mb-4 sm:mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-[var(--text-primary)] truncate">
            Édition : {garden.name}
          </h1>
          <p className="mt-1 sm:mt-2 text-sm text-[var(--text-secondary)]">
            Dimensions: {garden.width}m × {garden.height}m
          </p>
        </div>
        <div className="flex gap-2 flex-shrink-0">
          <Link
            href={`/gardens/${gardenId}`}
            className="rounded-md border border-gray-300 bg-[var(--bg-secondary)] px-3 py-2 sm:px-4 text-sm sm:text-base text-[var(--text-primary)] hover:bg-gray-100 min-h-[44px] flex items-center"
          >
            Retour au jardin
          </Link>
        </div>
      </div>

      {/* Vue d'édition : canvas et panneau empilés sur mobile, côte à côte sur desktop */}
      <div className="mb-6 flex flex-col lg:flex-row gap-4">
        {/* Canvas */}
        <div className="flex-1 min-w-0 rounded-lg bg-[var(--bg-gradient)] p-3 sm:p-4 shadow-lg order-2 lg:order-1">
          <h2 className="mb-2 text-lg sm:text-xl font-semibold text-[var(--text-primary)]">
            Plan du jardin
          </h2>
          <p className="mb-2 text-xs sm:text-sm text-[var(--text-secondary)]">
            Cliquez sur une plante ou sur le bouton &quot;+&quot; d&apos;une
            plante pour la sélectionner et la modifier
          </p>
          {gardenPlants.length > 0 && (
            <p className="mb-2 text-xs text-[var(--text-secondary)]">
              {gardenPlants.length} plante{gardenPlants.length > 1 ? "s" : ""}{" "}
              dans ce jardin
            </p>
          )}
          {garden && (
            <div
              className="-mx-1 px-1 min-w-0 lg:overflow-auto lg:max-h-[calc(100vh-220px)]"
            >
              <GardenCanvas
                width={garden.width}
                height={garden.height}
                plants={gardenPlants}
                onPlantMove={handlePlantMove}
                onPlantClick={handlePlantSelect}
                editable={true}
              />
            </div>
          )}
          {gardenPlants.length === 0 && (
            <div className="mt-4 rounded-md bg-[var(--bg-secondary)] p-4 text-center text-sm text-[var(--text-secondary)]">
              <p>Aucune plante dans ce jardin pour le moment.</p>
              <Link
                href={`/gardens/${gardenId}/add-plant`}
                className="mt-2 inline-block text-[var(--btn-primary2)] hover:underline"
              >
                Ajouter une plante
              </Link>
            </div>
          )}
        </div>

        {/* Panneau d'édition : au-dessus sur mobile, à droite sur desktop */}
        <div
          className="w-full lg:w-80 xl:w-96 flex-shrink-0 lg:overflow-y-auto rounded-lg bg-[var(--bg-gradient)] p-3 sm:p-4 shadow-lg order-1 lg:order-2 lg:max-h-[calc(100vh-180px)]"
        >
          <h2 className="mb-4 text-xl font-semibold text-[var(--text-primary)]">
            Informations de la plante
          </h2>
          {selectedPlant && editFormData ? (
            <div className="space-y-4 rounded-lg bg-[var(--bg-primary)] p-4">
              <div>
                <h3 className="text-lg font-semibold text-[var(--text-primary)]">
                  {selectedPlant.plant_id.name}
                </h3>
                {selectedPlant.plant_id.type_id && (
                  <p className="text-sm text-[var(--text-secondary)]">
                    Type: {selectedPlant.plant_id.type_id.name}
                  </p>
                )}
              </div>

              {/* Position */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[var(--text-secondary)]">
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
                    className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--text-secondary)]">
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
                    className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 bg-white"
                  />
                </div>
              </div>

              {/* Dimensions */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[var(--text-secondary)]">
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
                    className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 bg-white"
                    placeholder="Valeur par défaut"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--text-secondary)]">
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
                    className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 bg-white"
                    placeholder="Valeur par défaut"
                  />
                </div>
              </div>

              {/* Espacement et Hauteur */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[var(--text-secondary)]">
                    Espacement (mètres)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={editFormData.spacing}
                    onChange={(e) =>
                      setEditFormData({
                        ...editFormData,
                        spacing:
                          e.target.value === ""
                            ? ""
                            : parseFloat(e.target.value) || 0,
                      })
                    }
                    className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 bg-white"
                    placeholder="Valeur par défaut"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--text-secondary)]">
                    Hauteur (mètres)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={editFormData.height}
                    onChange={(e) =>
                      setEditFormData({
                        ...editFormData,
                        height:
                          e.target.value === ""
                            ? ""
                            : parseFloat(e.target.value) || 0,
                      })
                    }
                    className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 bg-white"
                    placeholder="Valeur par défaut"
                  />
                  <p className="mt-1 text-xs text-gray-500">
                    Hauteur pour la vue 3D
                  </p>
                </div>
              </div>

              {/* Date de plantation */}
              <div>
                <label className="block text-sm font-medium text-[var(--text-secondary)]">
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
                  className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 bg-white"
                />
              </div>

              {/* Statut */}
              <div>
                <label className="block text-sm font-medium text-[var(--text-secondary)]">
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
                  className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 bg-white"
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
                <label className="block text-sm font-medium text-[var(--text-secondary)]">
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
                  className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 bg-white"
                  placeholder="Ajoutez des notes sur cette plante..."
                />
              </div>

              {/* Boutons */}
              <div className="flex gap-3">
                <button
                  onClick={handleSavePlant}
                  className="flex-1 rounded-md bg-[var(--btn-primary2)] px-4 py-2 text-white hover:bg-[var(--btn-hover)]"
                >
                  Enregistrer
                </button>
                <button
                  onClick={() => {
                    setSelectedPlant(null);
                    setEditFormData(null);
                  }}
                  className="rounded-md bg-[var(--bg-gradient)] px-4 py-2 text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)] hover:text-white transition-colors"
                >
                  Annuler
                </button>
              </div>
            </div>
          ) : (
            <div className="text-center text-[var(--text-secondary)]">
              <p>
                Sélectionnez une plante sur le plan pour voir et modifier ses
                informations
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
