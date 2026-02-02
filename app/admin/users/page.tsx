"use client";

import { useEffect, useState } from "react";
import { Button, Modal } from "@/components/ui";
import { AdminPageHeader, AdminTable, AdminMobileCard, AdminMobileCardList } from "@/components/admin";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

interface User {
  id: number;
  email: string;
  pseudo: string;
  roles: string[];
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  
  // Form states
  const [formData, setFormData] = useState({
    email: "",
    pseudo: "",
    password: "",
    roles: ["ROLE_USER"] as string[],
  });
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const fetchUsers = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/api/admin/users`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error("Erreur lors du chargement");
      const data = await response.json();
      setUsers(data.users);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur inconnue");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormLoading(true);
    setFormError(null);
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/api/admin/users`, {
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
      setFormData({ email: "", pseudo: "", password: "", roles: ["ROLE_USER"] });
      fetchUsers();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Erreur inconnue");
    } finally {
      setFormLoading(false);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;
    setFormLoading(true);
    setFormError(null);
    try {
      const token = localStorage.getItem("token");
      const updateData: Record<string, unknown> = {
        email: formData.email,
        pseudo: formData.pseudo,
        roles: formData.roles,
      };
      if (formData.password) {
        updateData.password = formData.password;
      }
      const response = await fetch(`${API_URL}/api/admin/users/${selectedUser.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(updateData),
      });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Erreur lors de la modification");
      }
      setShowEditModal(false);
      setSelectedUser(null);
      fetchUsers();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Erreur inconnue");
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedUser) return;
    setFormLoading(true);
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/api/admin/users/${selectedUser.id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Erreur lors de la suppression");
      }
      setShowDeleteModal(false);
      setSelectedUser(null);
      fetchUsers();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Erreur inconnue");
    } finally {
      setFormLoading(false);
    }
  };

  const openEditModal = (user: User) => {
    setSelectedUser(user);
    setFormData({
      email: user.email,
      pseudo: user.pseudo,
      password: "",
      roles: user.roles,
    });
    setFormError(null);
    setShowEditModal(true);
  };

  const openDeleteModal = (user: User) => {
    setSelectedUser(user);
    setFormError(null);
    setShowDeleteModal(true);
  };

  const toggleRole = (role: string) => {
    setFormData((prev) => ({
      ...prev,
      roles: prev.roles.includes(role)
        ? prev.roles.filter((r) => r !== role)
        : [...prev.roles, role],
    }));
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
      <AdminPageHeader title="Utilisateurs">
        <Button onClick={() => {
          setFormData({ email: "", pseudo: "", password: "", roles: ["ROLE_USER"] });
          setFormError(null);
          setShowCreateModal(true);
        }}>
          + Ajouter
        </Button>
      </AdminPageHeader>

      <AdminTable>
        <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Pseudo</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Rôles</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {users.map((user) => (
                <tr key={user.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{user.pseudo}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{user.email}</td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex gap-1 flex-wrap">
                      {user.roles.map((role) => (
                        <span
                          key={role}
                          className={`px-2 py-1 text-xs rounded-full ${
                            role === "ROLE_ADMIN"
                              ? "bg-red-100 text-red-800"
                              : "bg-green-100 text-green-800"
                          }`}
                        >
                          {role.replace("ROLE_", "")}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <button
                      onClick={() => openEditModal(user)}
                      className="text-blue-600 hover:text-blue-900 mr-4"
                    >
                      Modifier
                    </button>
                    <button
                      onClick={() => openDeleteModal(user)}
                      className="text-red-600 hover:text-red-900"
                    >
                      Supprimer
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
      </AdminTable>

      <AdminMobileCardList>
        {users.map((user) => (
          <AdminMobileCard key={user.id}>
            <h3 className="font-semibold text-gray-900">{user.pseudo}</h3>
            <p className="text-sm text-gray-500 break-all">{user.email}</p>
            <div className="flex gap-1 flex-wrap my-2">
              {user.roles.map((role) => (
                <span
                  key={role}
                  className={`px-2 py-1 text-xs rounded-full ${
                    role === "ROLE_ADMIN"
                      ? "bg-red-100 text-red-800"
                      : "bg-green-100 text-green-800"
                  }`}
                >
                  {role.replace("ROLE_", "")}
                </span>
              ))}
            </div>
            <div className="flex gap-3 text-sm pt-2">
              <button
                onClick={() => openEditModal(user)}
                className="text-blue-600 hover:text-blue-900"
              >
                Modifier
              </button>
              <button
                onClick={() => openDeleteModal(user)}
                className="text-red-600 hover:text-red-900"
              >
                Supprimer
              </button>
            </div>
          </AdminMobileCard>
        ))}
      </AdminMobileCardList>

      {/* Create Modal */}
      <Modal isOpen={showCreateModal} onClose={() => setShowCreateModal(false)} title="Créer un utilisateur">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Pseudo</label>
            <input
              type="text"
              value={formData.pseudo}
              onChange={(e) => setFormData({ ...formData, pseudo: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-[var(--bg-primary)] focus:ring-2 focus:ring-[#0F4026] focus:border-transparent"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-[var(--bg-primary)] focus:ring-2 focus:ring-[#0F4026] focus:border-transparent"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Mot de passe</label>
            <input
              type="password"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-[var(--bg-primary)] focus:ring-2 focus:ring-[#0F4026] focus:border-transparent"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Rôles</label>
            <div className="flex gap-4">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={formData.roles.includes("ROLE_USER")}
                  onChange={() => toggleRole("ROLE_USER")}
                  className="rounded"
                />
                <span className="text-sm">USER</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={formData.roles.includes("ROLE_ADMIN")}
                  onChange={() => toggleRole("ROLE_ADMIN")}
                  className="rounded"
                />
                <span className="text-sm">ADMIN</span>
              </label>
            </div>
          </div>
          {formError && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-3 py-2 rounded text-sm">
              {formError}
            </div>
          )}
          <div className="flex justify-end gap-3 pt-4">
            <Button type="button" onClick={() => setShowCreateModal(false)} className="bg-gray-500 hover:bg-gray-600">
              Annuler
            </Button>
            <Button type="submit" disabled={formLoading}>
              {formLoading ? "Création..." : "Créer"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit Modal */}
      <Modal isOpen={showEditModal} onClose={() => setShowEditModal(false)} title="Modifier l'utilisateur">
        <form onSubmit={handleEdit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Pseudo</label>
            <input
              type="text"
              value={formData.pseudo}
              onChange={(e) => setFormData({ ...formData, pseudo: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-[var(--bg-primary)] focus:ring-2 focus:ring-[#0F4026] focus:border-transparent"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-[var(--bg-primary)] focus:ring-2 focus:ring-[#0F4026] focus:border-transparent"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Nouveau mot de passe <span className="text-gray-400">(laisser vide pour ne pas changer)</span>
            </label>
            <input
              type="password"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-[var(--bg-primary)] focus:ring-2 focus:ring-[#0F4026] focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Rôles</label>
            <div className="flex gap-4">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={formData.roles.includes("ROLE_USER")}
                  onChange={() => toggleRole("ROLE_USER")}
                  className="rounded"
                />
                <span className="text-sm">USER</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={formData.roles.includes("ROLE_ADMIN")}
                  onChange={() => toggleRole("ROLE_ADMIN")}
                  className="rounded"
                />
                <span className="text-sm">ADMIN</span>
              </label>
            </div>
          </div>
          {formError && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-3 py-2 rounded text-sm">
              {formError}
            </div>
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
            Êtes-vous sûr de vouloir supprimer l&apos;utilisateur <strong>{selectedUser?.pseudo}</strong> ?
          </p>
          <p className="text-sm text-red-600">Cette action est irréversible.</p>
          {formError && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-3 py-2 rounded text-sm">
              {formError}
            </div>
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
