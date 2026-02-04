"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Button, Alert } from "../../components/ui";
import AuthGuard from "../../components/AuthGuard";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

interface User {
  id: number;
  email: string;
  pseudo: string;
  roles: string[];
}

export default function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  
  const [formData, setFormData] = useState({
    email: "",
    pseudo: "",
    password: "",
    confirmPassword: "",
  });

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const token = localStorage.getItem("token");
        if (!token) {
          router.push("/login");
          return;
        }

        const response = await fetch(`${API_URL}/api/user`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          if (response.status === 401) {
            router.push("/login");
            return;
          }
          throw new Error("Erreur lors du chargement du profil");
        }

        const data = await response.json();
        setUser(data.user);
        setFormData({
          email: data.user.email || "",
          pseudo: data.user.pseudo || "",
          password: "",
          confirmPassword: "",
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : "Erreur inconnue");
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setSaving(true);

    if (formData.password && formData.password !== formData.confirmPassword) {
      setError("Les mots de passe ne correspondent pas");
      setSaving(false);
      return;
    }

    try {
      const token = localStorage.getItem("token");
      if (!token) {
        router.push("/login");
        return;
      }

      const updateData: Record<string, string> = {};
      if (formData.pseudo !== user?.pseudo) {
        updateData.pseudo = formData.pseudo;
      }
      if (formData.password) {
        updateData.password = formData.password;
      }

      if (Object.keys(updateData).length === 0) {
        setSuccess("Aucune modification à enregistrer");
        setSaving(false);
        return;
      }

      const response = await fetch(`${API_URL}/api/user`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(updateData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Erreur lors de la mise à jour du profil");
      }

      setUser(data.user);
      setFormData({
        email: data.user.email || "",
        pseudo: data.user.pseudo || "",
        password: "",
        confirmPassword: "",
      });
      setSuccess("Profil mis à jour avec succès !");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur inconnue");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <AuthGuard>
        <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg-secondary)] px-4 py-6 sm:py-8">
          <div className="text-[var(--text-primary)]">Chargement...</div>
        </div>
      </AuthGuard>
    );
  }

  return (
    <AuthGuard>
      <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg-secondary)] px-4 py-6 sm:py-8">
        {/* Header avec icône et titre */}
        <div className="flex items-center justify-center mb-2 sm:mb-4">
          <Image
            src="/logo_mygarden.png"
            alt="MyGarden"
            width={150}
            height={150}
            className="object-contain w-20 h-20 sm:w-28 sm:h-28 md:w-[150px] md:h-[150px]"
          />
        </div>

        {/* Carte principale */}
        <div className="w-full max-w-md rounded-2xl border border-[var(--btn-primary2)]/30 bg-[var(--bg-primary)] p-4 sm:p-6 md:p-8 shadow-lg">
          {/* Titre de la carte */}
          <div className="mb-6 sm:mb-8 text-center space-y-1 sm:space-y-2">
            <h2 className="font-pacifico text-xl sm:text-2xl md:text-3xl text-[#0F4026]">
              Mon Profil
            </h2>
            <p className="font-pacifico text-base sm:text-lg md:text-xl text-[#0F4026]">
              Gérez vos informations personnelles
            </p>
          </div>

          {/* Formulaire */}
          <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-[#0F4026] mb-1">
                Adresse email
              </label>
              <input
                id="email"
                type="email"
                value={formData.email}
                readOnly
                disabled
                placeholder="Adresse mail"
                className="w-full rounded-lg border border-gray-300 bg-gray-100 px-4 py-3 min-h-[44px] text-base text-gray-600 cursor-not-allowed"
              />
            </div>

            <div>
              <label htmlFor="pseudo" className="block text-sm font-medium text-[#0F4026] mb-1">
                Pseudo
              </label>
              <input
                id="pseudo"
                type="text"
                value={formData.pseudo}
                onChange={(e) => setFormData({ ...formData, pseudo: e.target.value })}
                placeholder="Pseudo"
                required
                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 min-h-[44px] text-base text-gray-700 placeholder-gray-400 focus:border-[var(--btn-primary2)] focus:outline-none focus:ring-2 focus:ring-[var(--btn-primary2)]/30"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-[#0F4026] mb-1">
                Nouveau mot de passe (laisser vide pour ne pas changer)
              </label>
              <input
                id="password"
                type="password"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                placeholder="Nouveau mot de passe"
                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 min-h-[44px] text-base text-gray-700 placeholder-gray-400 focus:border-[var(--btn-primary2)] focus:outline-none focus:ring-2 focus:ring-[var(--btn-primary2)]/30"
              />
            </div>

            {formData.password && (
              <div>
                <label htmlFor="confirmPassword" className="block text-sm font-medium text-[#0F4026] mb-1">
                  Confirmer le nouveau mot de passe
                </label>
                <input
                  id="confirmPassword"
                  type="password"
                  value={formData.confirmPassword}
                  onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                  placeholder="Confirmer le mot de passe"
                  className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 min-h-[44px] text-base text-gray-700 placeholder-gray-400 focus:border-[var(--btn-primary2)] focus:outline-none focus:ring-2 focus:ring-[var(--btn-primary2)]/30"
                />
              </div>
            )}

            {error && (
              <Alert variant="error" title="Erreur">
                {error}
              </Alert>
            )}

            {success && (
              <Alert variant="success" title="Succès">
                {success}
              </Alert>
            )}

            <Button
              type="submit"
              disabled={saving}
              className="w-full rounded-lg min-h-[44px] text-base bg-[#81A354] hover:bg-[#6B8A45] focus:ring-[#81A354]"
            >
              {saving ? "Enregistrement..." : "Enregistrer les modifications"}
            </Button>
          </form>
        </div>
      </div>
    </AuthGuard>
  );
}
