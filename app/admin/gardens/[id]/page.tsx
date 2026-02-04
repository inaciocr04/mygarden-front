"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Button, Modal } from "@/components/ui";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

interface User {
  id: number;
  email: string;
  pseudo: string;
}

interface Plant {
  id: number;
  name: string;
}

interface Status {
  id: number;
  name: string;
}

interface GardenPlant {
  id: number;
  plant_id: Plant | null;
  pos_x: number;
  pos_y: number;
  planted_on: string | null;
  expected_harvest: string | null;
  status_id: Status | null;
  notes: string | null;
  length: number | null;
  width: number | null;
  spacing: number;
  height: number;
}

interface Garden {
  id: number;
  name: string;
  width: number;
  height: number;
  status: boolean;
  is_default: boolean;
  user_id: User | null;
  created_at: string;
  updated_at: string;
}

interface TreflePlant {
  id: number;
  common_name: string | null;
  scientific_name: string;
  family: string | null;
  genus: string | null;
  image_url: string | null;
}

interface TrefleResponse {
  data: TreflePlant[];
  links: {
    next: string | null;
  };
  meta: {
    total: number;
  };
}

export default function AdminGardenDetailPage() {
  const params = useParams();
  const gardenId = params.id as string;

  const [garden, setGarden] = useState<Garden | null>(null);
  const [plants, setPlants] = useState<GardenPlant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modale ajout plante
  const [showAddPlantModal, setShowAddPlantModal] = useState(false);
  const [trefleSearch, setTrefleSearch] = useState("");
  const [trefleData, setTrefleData] = useState<TrefleResponse | null>(null);
  const [trefleLoading, setTrefleLoading] = useState(false);
  const [trefleError, setTrefleError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [selectedTreflePlant, setSelectedTreflePlant] = useState<TreflePlant | null>(null);
  const [statuses, setStatuses] = useState<Status[]>([]);
  const [plantFormData, setPlantFormData] = useState({
    pos_x: 0,
    pos_y: 0,
    length: 1,
    width: 1,
    height: 1,
    spacing: 0.5,
    status_id: null as number | null,
    planted_on: new Date().toISOString().split("T")[0],
  });
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const fetchGarden = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/api/admin/gardens/${gardenId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error("Erreur lors du chargement");
      const data = await response.json();
      setGarden(data.garden);
      setPlants(data.plants || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur inconnue");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (gardenId) {
      fetchGarden();
    }
  }, [gardenId]);

  // Charger les statuts quand la modale s'ouvre
  useEffect(() => {
    if (!showAddPlantModal) return;
    
    const fetchStatuses = async () => {
      try {
        const token = localStorage.getItem("token");
        const response = await fetch(`${API_URL}/api/admin/statuses`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (response.ok) {
          const data = await response.json();
          setStatuses(data.statuses || []);
        }
      } catch (err) {
        console.error("Erreur lors du chargement des statuts:", err);
      }
    };
    fetchStatuses();
  }, [showAddPlantModal]);

  // Recherche Trefle avec debounce
  useEffect(() => {
    if (!showAddPlantModal) return;

    const timeoutId = setTimeout(() => {
      const loadTreflePlants = async () => {
        setTrefleLoading(true);
        setTrefleError(null);
        try {
          const params = new URLSearchParams();
          if (trefleSearch) {
            params.append("q", trefleSearch);
          } else {
            params.append("page", page.toString());
          }

          const response = await fetch(`/api/trefle?${params.toString()}`);
          if (response.ok) {
            const data = await response.json();
            setTrefleData(data);
          } else {
            const errorData = await response.json().catch(() => ({}));
            setTrefleError(errorData.error || `Erreur ${response.status}`);
          }
        } catch (err) {
          setTrefleError(err instanceof Error ? err.message : "Erreur de connexion");
        } finally {
          setTrefleLoading(false);
        }
      };
      loadTreflePlants();
    }, trefleSearch ? 500 : 0);

    return () => clearTimeout(timeoutId);
  }, [showAddPlantModal, trefleSearch, page]);

  const treflePlants = trefleData?.data || [];

  const handleAddPlant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTreflePlant) {
      setFormError("Veuillez sélectionner une plante");
      return;
    }
    setFormLoading(true);
    setFormError(null);
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/api/admin/gardens/${gardenId}/plants`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          trefle_plant_id: selectedTreflePlant.id,
          garden_id: parseInt(gardenId),
          pos_x: plantFormData.pos_x,
          pos_y: plantFormData.pos_y,
          length: plantFormData.length,
          width: plantFormData.width,
          height: plantFormData.height,
          spacing: plantFormData.spacing,
          status_id: plantFormData.status_id,
          planted_on: plantFormData.planted_on,
        }),
      });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Erreur lors de l'ajout");
      }
      setShowAddPlantModal(false);
      resetPlantForm();
      fetchGarden();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Erreur inconnue");
    } finally {
      setFormLoading(false);
    }
  };

  const resetPlantForm = () => {
    setTrefleSearch("");
    setTrefleData(null);
    setTrefleError(null);
    setPage(1);
    setSelectedTreflePlant(null);
    setPlantFormData({ pos_x: 0, pos_y: 0, length: 1, width: 1, height: 1, spacing: 0.5, status_id: null, planted_on: new Date().toISOString().split("T")[0] });
    setFormError(null);
  };

  const openAddPlantModal = () => {
    resetPlantForm();
    setShowAddPlantModal(true);
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleDateString("fr-FR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#0F4026]"></div>
      </div>
    );
  }

  if (error || !garden) {
    return (
      <div className="space-y-4">
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
          {error || "Jardin introuvable"}
        </div>
        <Link href="/admin/gardens">
          <Button>← Retour aux jardins</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <Link href="/admin/gardens" className="text-sm text-gray-500 hover:text-gray-700 mb-2 inline-block">
            ← Retour aux jardins
          </Link>
          <h1 className="text-3xl font-bold text-gray-800">{garden.name}</h1>
        </div>
        <span className={`px-3 py-1 text-sm rounded-full ${
          garden.status ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"
        }`}>
          {garden.status ? "Actif" : "Inactif"}
        </span>
      </div>

      {/* Infos du jardin */}
      <div className="bg-white rounded-xl shadow-md p-6">
        <h2 className="text-xl font-semibold text-gray-800 mb-4">Informations</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-gray-50 rounded-lg p-4">
            <p className="text-sm text-gray-500">Propriétaire</p>
            <p className="text-lg font-medium text-gray-800">{garden.user_id?.pseudo || "N/A"}</p>
            <p className="text-sm text-gray-400">{garden.user_id?.email}</p>
          </div>
          <div className="bg-gray-50 rounded-lg p-4">
            <p className="text-sm text-gray-500">Dimensions</p>
            <p className="text-lg font-medium text-gray-800">{garden.width}m × {garden.height}m</p>
            <p className="text-sm text-gray-400">Surface: {(garden.width * garden.height).toFixed(1)} m²</p>
          </div>
          <div className="bg-gray-50 rounded-lg p-4">
            <p className="text-sm text-gray-500">Créé le</p>
            <p className="text-lg font-medium text-gray-800">{formatDate(garden.created_at)}</p>
          </div>
          <div className="bg-gray-50 rounded-lg p-4">
            <p className="text-sm text-gray-500">Nombre de plantes</p>
            <p className="text-lg font-medium text-gray-800">{plants.length}</p>
          </div>
        </div>
      </div>

      {/* Liste des plantes */}
      <div className="bg-white rounded-xl shadow-md overflow-hidden">
        <div className="p-6 border-b border-gray-200 flex justify-between items-center">
          <h2 className="text-xl font-semibold text-gray-800">Plantes du jardin</h2>
          <Button onClick={openAddPlantModal}>+ Ajouter une plante</Button>
        </div>
        
        {plants.length === 0 ? (
          <div className="p-6 text-center text-gray-500">
            Aucune plante dans ce jardin
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Plante</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Position</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Planté le</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Récolte prévue</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Statut</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {plants.map((plant) => (
                  <tr key={plant.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {plant.plant_id?.name || "Plante inconnue"}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      X: {plant.pos_x.toFixed(1)}, Y: {plant.pos_y.toFixed(1)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {formatDate(plant.planted_on)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {formatDate(plant.expected_harvest)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {plant.status_id ? (
                        <span className="px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded-full">
                          {plant.status_id.name}
                        </span>
                      ) : (
                        <span className="text-gray-400 text-sm">N/A</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500 max-w-xs truncate">
                      {plant.notes || "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Ajouter une plante */}
      <Modal isOpen={showAddPlantModal} onClose={() => setShowAddPlantModal(false)} title="Ajouter une plante au jardin">
        <div className="space-y-4 max-h-[80vh] overflow-y-auto">
          {/* Recherche */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Rechercher une plante</label>
            <input
              type="text"
              value={trefleSearch}
              onChange={(e) => { setTrefleSearch(e.target.value); setPage(1); }}
              placeholder="Nom de la plante (ex: tomato, carrot)..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-[var(--bg-primary)] focus:ring-2 focus:ring-[#0F4026]"
            />
            {trefleData?.meta && (
              <p className="mt-1 text-xs text-gray-500">
                {trefleData.meta.total.toLocaleString()} plante(s) trouvée(s)
              </p>
            )}
          </div>

          {/* Chargement */}
          {trefleLoading && (
            <div className="text-center py-4 text-gray-500">
              <span className="animate-spin inline-block mr-2">⏳</span> Chargement des plantes...
            </div>
          )}

          {/* Erreur */}
          {trefleError && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-3 py-2 rounded text-sm">
              {trefleError}
            </div>
          )}

          {/* Grille de plantes */}
          {!trefleLoading && treflePlants.length > 0 && (
            <div className="grid grid-cols-2 gap-3 max-h-60 overflow-y-auto">
              {treflePlants.map((plant) => (
                <div
                  key={plant.id}
                  onClick={() => setSelectedTreflePlant(plant)}
                  className={`border rounded-lg overflow-hidden cursor-pointer transition-all ${
                    selectedTreflePlant?.id === plant.id
                      ? "border-[#0F4026] ring-2 ring-[#0F4026]/30 bg-green-50"
                      : "border-gray-200 hover:border-gray-300 hover:shadow-sm"
                  }`}
                >
                  {plant.image_url && (
                    <div className="relative h-24 w-full overflow-hidden bg-gray-100">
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
                  <div className="p-2">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {plant.common_name || plant.scientific_name}
                    </p>
                    <p className="text-xs text-gray-500 truncate italic">{plant.scientific_name}</p>
                    {plant.family && (
                      <p className="text-xs text-gray-400">{plant.family}</p>
                    )}
                    {selectedTreflePlant?.id === plant.id && (
                      <span className="inline-block mt-1 px-2 py-0.5 bg-green-600 text-white text-xs rounded">
                        ✓ Sélectionnée
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Aucun résultat */}
          {!trefleLoading && !trefleError && treflePlants.length === 0 && trefleSearch && (
            <div className="text-center py-4 text-gray-500">
              Aucune plante trouvée pour &quot;{trefleSearch}&quot;
            </div>
          )}

          {/* Pagination */}
          {trefleData && !trefleSearch && (
            <div className="flex justify-center gap-2">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="px-3 py-1 text-sm bg-gray-200 rounded disabled:opacity-50"
              >
                ← Préc.
              </button>
              <span className="px-3 py-1 text-sm text-gray-600">Page {page}</span>
              <button
                type="button"
                onClick={() => setPage((p) => p + 1)}
                disabled={!trefleData.links?.next}
                className="px-3 py-1 text-sm bg-gray-200 rounded disabled:opacity-50"
              >
                Suiv. →
              </button>
            </div>
          )}

          {/* Formulaire position et dimensions */}
          {selectedTreflePlant && (
            <form onSubmit={handleAddPlant} className="space-y-4 border-t pt-4">
              <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                <p className="text-sm font-medium text-green-800">Plante sélectionnée :</p>
                <p className="text-green-700">{selectedTreflePlant.common_name || selectedTreflePlant.scientific_name}</p>
                <p className="text-xs text-green-600">{selectedTreflePlant.scientific_name} - {selectedTreflePlant.family}</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Position X</label>
                  <input
                    type="number"
                    step="0.1"
                    value={plantFormData.pos_x}
                    onChange={(e) => setPlantFormData({ ...plantFormData, pos_x: parseFloat(e.target.value) })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-[var(--bg-primary)] focus:ring-2 focus:ring-[#0F4026]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Position Y</label>
                  <input
                    type="number"
                    step="0.1"
                    value={plantFormData.pos_y}
                    onChange={(e) => setPlantFormData({ ...plantFormData, pos_y: parseFloat(e.target.value) })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-[var(--bg-primary)] focus:ring-2 focus:ring-[#0F4026]"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Longueur (m)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={plantFormData.length}
                    onChange={(e) => setPlantFormData({ ...plantFormData, length: parseFloat(e.target.value) })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-[var(--bg-primary)] focus:ring-2 focus:ring-[#0F4026]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Largeur (m)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={plantFormData.width}
                    onChange={(e) => setPlantFormData({ ...plantFormData, width: parseFloat(e.target.value) })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-[var(--bg-primary)] focus:ring-2 focus:ring-[#0F4026]"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Hauteur 3D (m)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={plantFormData.height}
                    onChange={(e) => setPlantFormData({ ...plantFormData, height: parseFloat(e.target.value) })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-[var(--bg-primary)] focus:ring-2 focus:ring-[#0F4026]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Espacement (m)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={plantFormData.spacing}
                    onChange={(e) => setPlantFormData({ ...plantFormData, spacing: parseFloat(e.target.value) })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-[var(--bg-primary)] focus:ring-2 focus:ring-[#0F4026]"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Statut *</label>
                  <select
                    value={plantFormData.status_id || ""}
                    onChange={(e) => setPlantFormData({ ...plantFormData, status_id: e.target.value ? parseInt(e.target.value) : null })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-[var(--bg-primary)] focus:ring-2 focus:ring-[#0F4026]"
                    required
                  >
                    <option value="">-- Sélectionner --</option>
                    {statuses.map((status) => (
                      <option key={status.id} value={status.id}>{status.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Date de plantation *</label>
                  <input
                    type="date"
                    value={plantFormData.planted_on}
                    onChange={(e) => setPlantFormData({ ...plantFormData, planted_on: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-[var(--bg-primary)] focus:ring-2 focus:ring-[#0F4026]"
                    required
                  />
                </div>
              </div>

              {formError && (
                <div className="bg-red-100 border border-red-400 text-red-700 px-3 py-2 rounded text-sm">{formError}</div>
              )}

              <div className="flex justify-end gap-3 pt-4">
                <Button type="button" onClick={() => setShowAddPlantModal(false)} className="bg-gray-500 hover:bg-gray-600">
                  Annuler
                </Button>
                <Button type="submit" disabled={formLoading}>
                  {formLoading ? "Ajout..." : "Ajouter au jardin"}
                </Button>
              </div>
            </form>
          )}
        </div>
      </Modal>
    </div>
  );
}
