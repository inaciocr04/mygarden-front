"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button, Modal } from "@/components/ui";
import { AdminPageHeader, AdminTable, AdminMobileCard, AdminMobileCardList } from "@/components/admin";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

interface User {
  id: number;
  email: string;
  pseudo: string;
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
}

export default function AdminGardensPage() {
  const [gardens, setGardens] = useState<Garden[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedGarden, setSelectedGarden] = useState<Garden | null>(null);
  
  const [formData, setFormData] = useState({
    name: "",
    user_id: null as number | null,
    width: 10,
    height: 10,
    status: true,
    is_default: false,
  });
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const fetchData = async () => {
    try {
      const token = localStorage.getItem("token");
      const [gardensRes, usersRes] = await Promise.all([
        fetch(`${API_URL}/api/admin/gardens`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API_URL}/api/admin/users`, { headers: { Authorization: `Bearer ${token}` } }),
      ]);
      if (!gardensRes.ok || !usersRes.ok) throw new Error("Erreur lors du chargement");
      const [gardensData, usersData] = await Promise.all([gardensRes.json(), usersRes.json()]);
      setGardens(gardensData.gardens);
      setUsers(usersData.users);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur inconnue");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.user_id) {
      setFormError("Veuillez sélectionner un utilisateur");
      return;
    }
    setFormLoading(true);
    setFormError(null);
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/api/admin/gardens`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Erreur lors de la création");
      }
      setShowCreateModal(false);
      resetForm();
      fetchData();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Erreur inconnue");
    } finally {
      setFormLoading(false);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGarden) return;
    setFormLoading(true);
    setFormError(null);
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/api/admin/gardens/${selectedGarden.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Erreur lors de la modification");
      }
      setShowEditModal(false);
      setSelectedGarden(null);
      fetchData();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Erreur inconnue");
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedGarden) return;
    setFormLoading(true);
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/api/admin/gardens/${selectedGarden.id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Erreur lors de la suppression");
      }
      setShowDeleteModal(false);
      setSelectedGarden(null);
      fetchData();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Erreur inconnue");
    } finally {
      setFormLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({ name: "", user_id: null, width: 10, height: 10, status: true, is_default: false });
  };

  const openCreateModal = () => {
    resetForm();
    setFormError(null);
    setShowCreateModal(true);
  };

  const openEditModal = (garden: Garden) => {
    setSelectedGarden(garden);
    setFormData({
      name: garden.name,
      user_id: garden.user_id?.id || null,
      width: garden.width,
      height: garden.height,
      status: garden.status,
      is_default: garden.is_default,
    });
    setFormError(null);
    setShowEditModal(true);
  };

  const openDeleteModal = (garden: Garden) => {
    setSelectedGarden(garden);
    setFormError(null);
    setShowDeleteModal(true);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#0F4026]"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
        {error}
      </div>
    );
  }

  return (
    <div>
      <AdminPageHeader title="Jardins">
        <Button onClick={openCreateModal}>+ Ajouter</Button>
      </AdminPageHeader>

      <AdminTable>
        <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Nom</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Propriétaire</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Dimensions</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Statut</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {gardens.map((garden) => (
                <tr key={garden.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {garden.name}
                    {garden.is_default && (
                      <span className="ml-2 px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded-full">
                        Défaut
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {garden.user_id?.pseudo || "N/A"}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {garden.width}m × {garden.height}m
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 py-1 text-xs rounded-full ${
                      garden.status ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"
                    }`}>
                      {garden.status ? "Actif" : "Inactif"}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <Link href={`/admin/gardens/${garden.id}`} className="text-green-600 hover:text-green-900 mr-4">
                      Voir
                    </Link>
                    <button onClick={() => openEditModal(garden)} className="text-blue-600 hover:text-blue-900 mr-4">
                      Modifier
                    </button>
                    <button onClick={() => openDeleteModal(garden)} className="text-red-600 hover:text-red-900">
                      Supprimer
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
      </AdminTable>

      <AdminMobileCardList>
        {gardens.map((garden) => (
          <AdminMobileCard key={garden.id}>
            <div className="flex justify-between items-start mb-2">
              <div>
                <h3 className="font-semibold text-gray-900">
                  {garden.name}
                  {garden.is_default && (
                    <span className="ml-2 px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded-full">
                      Défaut
                    </span>
                  )}
                </h3>
                <p className="text-sm text-gray-500">{garden.user_id?.pseudo || "N/A"}</p>
              </div>
              <span className={`px-2 py-1 text-xs rounded-full ${
                garden.status ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"
              }`}>
                {garden.status ? "Actif" : "Inactif"}
              </span>
            </div>
            <p className="text-sm text-gray-500 mb-3">
              {garden.width}m × {garden.height}m
            </p>
            <div className="flex gap-3 text-sm">
              <Link href={`/admin/gardens/${garden.id}`} className="text-green-600 hover:text-green-900">
                Voir
              </Link>
              <button onClick={() => openEditModal(garden)} className="text-blue-600 hover:text-blue-900">
                Modifier
              </button>
              <button onClick={() => openDeleteModal(garden)} className="text-red-600 hover:text-red-900">
                Supprimer
              </button>
            </div>
          </AdminMobileCard>
        ))}
      </AdminMobileCardList>

      {/* Create Modal */}
      <Modal isOpen={showCreateModal} onClose={() => setShowCreateModal(false)} title="Créer un jardin">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Utilisateur *</label>
            <select
              value={formData.user_id || ""}
              onChange={(e) => setFormData({ ...formData, user_id: e.target.value ? parseInt(e.target.value) : null })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-[var(--bg-primary)] focus:ring-2 focus:ring-[#0F4026]"
              required
            >
              <option value="">-- Sélectionner un utilisateur --</option>
              {users.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.pseudo} ({user.email})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Nom du jardin *</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-[var(--bg-primary)] focus:ring-2 focus:ring-[#0F4026]"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Largeur (m)</label>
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
              <label className="block text-sm font-medium text-gray-700 mb-1">Longueur (m)</label>
              <input
                type="number"
                step="0.1"
                value={formData.height}
                onChange={(e) => setFormData({ ...formData, height: parseFloat(e.target.value) })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-[var(--bg-primary)] focus:ring-2 focus:ring-[#0F4026]"
                required
              />
            </div>
          </div>
          <div className="flex gap-4">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.checked })}
                className="rounded"
              />
              <span className="text-sm">Actif</span>
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={formData.is_default}
                onChange={(e) => setFormData({ ...formData, is_default: e.target.checked })}
                className="rounded"
              />
              <span className="text-sm">Jardin par défaut</span>
            </label>
          </div>
          {formError && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-3 py-2 rounded text-sm">{formError}</div>
          )}
          <div className="flex justify-end gap-3 pt-4">
            <Button type="button" onClick={() => setShowCreateModal(false)} className="bg-gray-500 hover:bg-gray-600">
              Annuler
            </Button>
            <Button type="submit" disabled={formLoading || !formData.user_id}>
              {formLoading ? "Création..." : "Créer"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit Modal */}
      <Modal isOpen={showEditModal} onClose={() => setShowEditModal(false)} title="Modifier le jardin">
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
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Largeur (m)</label>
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
              <label className="block text-sm font-medium text-gray-700 mb-1">Longueur (m)</label>
              <input
                type="number"
                step="0.1"
                value={formData.height}
                onChange={(e) => setFormData({ ...formData, height: parseFloat(e.target.value) })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-[var(--bg-primary)] focus:ring-2 focus:ring-[#0F4026]"
                required
              />
            </div>
          </div>
          <div className="flex gap-4">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.checked })}
                className="rounded"
              />
              <span className="text-sm">Actif</span>
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={formData.is_default}
                onChange={(e) => setFormData({ ...formData, is_default: e.target.checked })}
                className="rounded"
              />
              <span className="text-sm">Jardin par défaut</span>
            </label>
          </div>
          {formError && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-3 py-2 rounded text-sm">{formError}</div>
          )}
          <div className="flex justify-end gap-3 pt-4">
            <Button type="button" onClick={() => setShowEditModal(false)} className="bg-gray-500 hover:bg-gray-600">
              Annuler
            </Button>
            <Button type="submit" disabled={formLoading}>
              {formLoading ? "Sauvegarde..." : "Sauvegarder"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Modal */}
      <Modal isOpen={showDeleteModal} onClose={() => setShowDeleteModal(false)} title="Confirmer la suppression">
        <div className="space-y-4">
          <p className="text-gray-600">
            Êtes-vous sûr de vouloir supprimer le jardin <strong>{selectedGarden?.name}</strong> ?
          </p>
          <p className="text-sm text-red-600">Cette action est irréversible et supprimera toutes les plantes associées.</p>
          {formError && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-3 py-2 rounded text-sm">{formError}</div>
          )}
          <div className="flex justify-end gap-3 pt-4">
            <Button type="button" onClick={() => setShowDeleteModal(false)} className="bg-gray-500 hover:bg-gray-600">
              Annuler
            </Button>
            <Button type="button" onClick={handleDelete} disabled={formLoading} className="bg-red-600 hover:bg-red-700">
              {formLoading ? "Suppression..." : "Supprimer"}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
