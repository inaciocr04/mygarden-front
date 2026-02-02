"use client";

import { useEffect, useState } from "react";
import { Button, Modal } from "@/components/ui";
import { AdminPageHeader, AdminTable, AdminMobileCard, AdminMobileCardList } from "@/components/admin";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

interface PlantType {
  id: number;
  name: string;
}

interface Plant {
  id: number;
  name: string;
  type_id: PlantType | null;
  width: number;
  height: number;
  spacing: number;
  get_time_plant: number | null;
  created_at: string;
}

export default function AdminPlantsPage() {
  const [plants, setPlants] = useState<Plant[]>([]);
  const [plantTypes, setPlantTypes] = useState<PlantType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal states
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedPlant, setSelectedPlant] = useState<Plant | null>(null);

  // Form states
  const [formData, setFormData] = useState({
    name: "",
    type_id: null as number | null,
    width: 1,
    height: 1,
    spacing: 0.5,
    get_time_plant: null as number | null,
  });
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const fetchData = async () => {
    try {
      const token = localStorage.getItem("token");
      const [plantsRes, typesRes] = await Promise.all([
        fetch(`${API_URL}/api/admin/plants`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API_URL}/api/admin/plant-types`, { headers: { Authorization: `Bearer ${token}` } }),
      ]);
      if (!plantsRes.ok || !typesRes.ok) throw new Error("Erreur lors du chargement");
      const [plantsData, typesData] = await Promise.all([plantsRes.json(), typesRes.json()]);
      setPlants(plantsData.plants);
      setPlantTypes(typesData.plant_types);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur inconnue");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlant) return;
    setFormLoading(true);
    setFormError(null);
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/api/admin/plants/${selectedPlant.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(formData),
      });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Erreur lors de la modification");
      }
      setShowEditModal(false);
      setSelectedPlant(null);
      fetchData();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Erreur inconnue");
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedPlant) return;
    setFormLoading(true);
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/api/admin/plants/${selectedPlant.id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Erreur lors de la suppression");
      }
      setShowDeleteModal(false);
      setSelectedPlant(null);
      fetchData();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Erreur inconnue");
    } finally {
      setFormLoading(false);
    }
  };

  const openEditModal = (plant: Plant) => {
    setSelectedPlant(plant);
    setFormData({
      name: plant.name,
      type_id: plant.type_id?.id || null,
      width: plant.width,
      height: plant.height,
      spacing: plant.spacing,
      get_time_plant: plant.get_time_plant,
    });
    setFormError(null);
    setShowEditModal(true);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#0F4026]"></div>
      </div>
    );
  }

  if (error) {
    return <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">{error}</div>;
  }

  return (
    <div>
      <AdminPageHeader
        title="Plantes"
        subtitle="Pour ajouter une plante, allez dans le détail d'un jardin."
      />

      <AdminTable>
        <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Nom</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Dimensions</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {plants.map((plant) => (
                <tr key={plant.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{plant.name}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {plant.type_id?.name || "N/A"}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {plant.width} × {plant.height} (esp: {plant.spacing})
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <button onClick={() => openEditModal(plant)} className="text-blue-600 hover:text-blue-900 mr-4">
                      Modifier
                    </button>
                    <button onClick={() => { setSelectedPlant(plant); setFormError(null); setShowDeleteModal(true); }} className="text-red-600 hover:text-red-900">
                      Supprimer
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
      </AdminTable>

      <AdminMobileCardList>
        {plants.map((plant) => (
          <AdminMobileCard key={plant.id}>
            <h3 className="font-semibold text-gray-900">{plant.name}</h3>
            <p className="text-sm text-gray-500">{plant.type_id?.name || "N/A"}</p>
            <p className="text-sm text-gray-500 mb-3">
              {plant.width} × {plant.height} (esp: {plant.spacing})
            </p>
            <div className="flex gap-3 text-sm">
              <button onClick={() => openEditModal(plant)} className="text-blue-600 hover:text-blue-900">
                Modifier
              </button>
              <button
                onClick={() => { setSelectedPlant(plant); setFormError(null); setShowDeleteModal(true); }}
                className="text-red-600 hover:text-red-900"
              >
                Supprimer
              </button>
            </div>
          </AdminMobileCard>
        ))}
      </AdminMobileCardList>

      {/* Edit Modal */}
      <Modal isOpen={showEditModal} onClose={() => setShowEditModal(false)} title="Modifier la plante">
        <form onSubmit={handleEdit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Nom</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-[var(--bg-primary)] focus:ring-2 focus:ring-[#0F4026]"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Type de plante</label>
            <select
              value={formData.type_id || ""}
              onChange={(e) => setFormData({ ...formData, type_id: e.target.value ? parseInt(e.target.value) : null })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-[var(--bg-primary)] focus:ring-2 focus:ring-[#0F4026]"
            >
              <option value="">-- Aucun --</option>
              {plantTypes.map((type) => (
                <option key={type.id} value={type.id}>{type.name}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Largeur</label>
              <input
                type="number"
                step="0.1"
                value={formData.width}
                onChange={(e) => setFormData({ ...formData, width: parseFloat(e.target.value) })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-[var(--bg-primary)] focus:ring-2 focus:ring-[#0F4026]"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Hauteur</label>
              <input
                type="number"
                step="0.1"
                value={formData.height}
                onChange={(e) => setFormData({ ...formData, height: parseFloat(e.target.value) })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-[var(--bg-primary)] focus:ring-2 focus:ring-[#0F4026]"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Espacement</label>
              <input
                type="number"
                step="0.1"
                value={formData.spacing}
                onChange={(e) => setFormData({ ...formData, spacing: parseFloat(e.target.value) })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-[var(--bg-primary)] focus:ring-2 focus:ring-[#0F4026]"
                required
              />
            </div>
          </div>
          {formError && <div className="bg-red-100 border border-red-400 text-red-700 px-3 py-2 rounded text-sm">{formError}</div>}
          <div className="flex justify-end gap-3 pt-4">
            <Button type="button" onClick={() => setShowEditModal(false)} className="bg-gray-500 hover:bg-gray-600">Annuler</Button>
            <Button type="submit" disabled={formLoading}>{formLoading ? "Sauvegarde..." : "Sauvegarder"}</Button>
          </div>
        </form>
      </Modal>

      {/* Delete Modal */}
      <Modal isOpen={showDeleteModal} onClose={() => setShowDeleteModal(false)} title="Confirmer la suppression">
        <div className="space-y-4">
          <p className="text-gray-600">Êtes-vous sûr de vouloir supprimer la plante <strong>{selectedPlant?.name}</strong> ?</p>
          {formError && <div className="bg-red-100 border border-red-400 text-red-700 px-3 py-2 rounded text-sm">{formError}</div>}
          <div className="flex justify-end gap-3 pt-4">
            <Button type="button" onClick={() => setShowDeleteModal(false)} className="bg-gray-500 hover:bg-gray-600">Annuler</Button>
            <Button type="button" onClick={handleDelete} disabled={formLoading} className="bg-red-600 hover:bg-red-700">
              {formLoading ? "Suppression..." : "Supprimer"}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
