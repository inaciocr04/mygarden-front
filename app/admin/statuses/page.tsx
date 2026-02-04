"use client";

import { useEffect, useState } from "react";
import { Button, Modal } from "@/components/ui";
import { AdminPageHeader, AdminTable, AdminMobileCard, AdminMobileCardList } from "@/components/admin";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

interface Status {
  id: number;
  name: string;
}

export default function AdminStatusesPage() {
  const [statuses, setStatuses] = useState<Status[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState<Status | null>(null);
  
  const [formData, setFormData] = useState({ name: "" });
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const fetchData = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/api/admin/statuses`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error("Erreur lors du chargement");
      const data = await response.json();
      setStatuses(data.statuses);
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
    setFormLoading(true);
    setFormError(null);
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/api/admin/statuses`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(formData),
      });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Erreur lors de la création");
      }
      setShowCreateModal(false);
      setFormData({ name: "" });
      fetchData();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Erreur inconnue");
    } finally {
      setFormLoading(false);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStatus) return;
    setFormLoading(true);
    setFormError(null);
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/api/admin/statuses/${selectedStatus.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(formData),
      });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Erreur lors de la modification");
      }
      setShowEditModal(false);
      setSelectedStatus(null);
      fetchData();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Erreur inconnue");
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedStatus) return;
    setFormLoading(true);
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/api/admin/statuses/${selectedStatus.id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Erreur lors de la suppression");
      }
      setShowDeleteModal(false);
      setSelectedStatus(null);
      fetchData();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Erreur inconnue");
    } finally {
      setFormLoading(false);
    }
  };

  const openEditModal = (status: Status) => {
    setSelectedStatus(status);
    setFormData({ name: status.name });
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
      <AdminPageHeader title="Statuts">
        <Button onClick={() => { setFormData({ name: "" }); setFormError(null); setShowCreateModal(true); }}>
          + Ajouter
        </Button>
      </AdminPageHeader>

      <AdminTable>
        <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Nom</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {statuses.map((status) => (
                <tr key={status.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{status.name}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <button onClick={() => openEditModal(status)} className="text-blue-600 hover:text-blue-900 mr-4">
                      Modifier
                    </button>
                    <button onClick={() => { setSelectedStatus(status); setFormError(null); setShowDeleteModal(true); }} className="text-red-600 hover:text-red-900">
                      Supprimer
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
      </AdminTable>

      <AdminMobileCardList>
        {statuses.map((status) => (
          <AdminMobileCard key={status.id}>
            <h3 className="font-semibold text-gray-900">{status.name}</h3>
            <div className="flex gap-3 text-sm mt-3">
              <button onClick={() => openEditModal(status)} className="text-blue-600 hover:text-blue-900">
                Modifier
              </button>
              <button
                onClick={() => { setSelectedStatus(status); setFormError(null); setShowDeleteModal(true); }}
                className="text-red-600 hover:text-red-900"
              >
                Supprimer
              </button>
            </div>
          </AdminMobileCard>
        ))}
      </AdminMobileCardList>

      {/* Create Modal */}
      <Modal isOpen={showCreateModal} onClose={() => setShowCreateModal(false)} title="Créer un statut">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Nom</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ name: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-[var(--bg-primary)] focus:ring-2 focus:ring-[#0F4026]"
              required
            />
          </div>
          {formError && <div className="bg-red-100 border border-red-400 text-red-700 px-3 py-2 rounded text-sm">{formError}</div>}
          <div className="flex justify-end gap-3 pt-4">
            <Button type="button" onClick={() => setShowCreateModal(false)} className="bg-gray-500 hover:bg-gray-600">Annuler</Button>
            <Button type="submit" disabled={formLoading}>{formLoading ? "Création..." : "Créer"}</Button>
          </div>
        </form>
      </Modal>

      {/* Edit Modal */}
      <Modal isOpen={showEditModal} onClose={() => setShowEditModal(false)} title="Modifier le statut">
        <form onSubmit={handleEdit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Nom</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ name: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-[var(--bg-primary)] focus:ring-2 focus:ring-[#0F4026]"
              required
            />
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
          <p className="text-gray-600">Êtes-vous sûr de vouloir supprimer le statut <strong>{selectedStatus?.name}</strong> ?</p>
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
