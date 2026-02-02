"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export default function RegisterPage() {
  const [pseudo, setPseudo] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  // Critères de validation du mot de passe en temps réel
  const passwordCriteria = {
    minLength: password.length >= 8,
    maxLength: password.length <= 128,
    hasUppercase: /[A-Z]/.test(password),
    hasSpecialChar: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password),
  };

  const isPasswordValid =
    passwordCriteria.minLength &&
    passwordCriteria.maxLength &&
    passwordCriteria.hasUppercase &&
    passwordCriteria.hasSpecialChar;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Validation du mot de passe
    if (password.length < 8) {
      setError("Le mot de passe doit contenir au moins 8 caractères");
      return;
    }
    if (password.length > 128) {
      setError("Le mot de passe ne doit pas dépasser 128 caractères");
      return;
    }
    if (!/[A-Z]/.test(password)) {
      setError("Le mot de passe doit contenir au moins une majuscule");
      return;
    }
    if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
      setError("Le mot de passe doit contenir au moins un caractère spécial (!@#$%^&*...)");
      return;
    }

    // Vérifier que les mots de passe correspondent
    if (password !== confirmPassword) {
      setError("Les mots de passe ne correspondent pas");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/api/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          pseudo,
          email,
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        const errorMessage =
          data.message || data.error || "Erreur lors de l'inscription";
        setError(errorMessage);
        setLoading(false);
        return;
      }

      router.push("/login");
    } catch (err) {
      if (err instanceof TypeError && err.message.includes("fetch")) {
        setError("Erreur réseau: Impossible de contacter le serveur");
      } else {
        setError(
          err instanceof Error ? err.message : "Erreur d'inscription inconnue"
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg-secondary)] px-4 py-6 sm:py-8">
      {/* Header avec icône et titre */}
      <div className="flex items-center justify-center mb-2 sm:mb-4">
        <Image
          src="/logo_mygarden.png"
          alt="Potager"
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
            Rejoins My Garden
          </h2>
          <p className="font-pacifico text-base sm:text-lg md:text-xl text-[#0F4026]">
            Votre potager, simplifié
          </p>
        </div>

        {/* Formulaire */}
        <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
          <div>
            <input
              id="pseudo"
              type="text"
              value={pseudo}
              onChange={(e) => setPseudo(e.target.value)}
              placeholder="Pseudo"
              required
              className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 min-h-[44px] text-base text-gray-700 placeholder-gray-400 focus:border-[var(--btn-primary2)] focus:outline-none focus:ring-2 focus:ring-[var(--btn-primary2)]/30"
            />
          </div>

          <div>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Adresse mail"
              required
              className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 min-h-[44px] text-base text-gray-700 placeholder-gray-400 focus:border-[var(--btn-primary2)] focus:outline-none focus:ring-2 focus:ring-[var(--btn-primary2)]/30"
            />
          </div>

          <div>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mot de passe"
              required
              className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 min-h-[44px] text-base text-gray-700 placeholder-gray-400 focus:border-[var(--btn-primary2)] focus:outline-none focus:ring-2 focus:ring-[var(--btn-primary2)]/30"
            />
            {/* Indicateurs de critères du mot de passe */}
            {password.length > 0 && (
              <div className="mt-2 space-y-1 text-sm">
                <div className={`flex items-center gap-2 ${passwordCriteria.minLength ? "text-green-600" : "text-red-500"}`}>
                  <span>{passwordCriteria.minLength ? "✓" : "✗"}</span>
                  <span>Au moins 8 caractères</span>
                </div>
                <div className={`flex items-center gap-2 ${passwordCriteria.maxLength ? "text-green-600" : "text-red-500"}`}>
                  <span>{passwordCriteria.maxLength ? "✓" : "✗"}</span>
                  <span>Maximum 128 caractères</span>
                </div>
                <div className={`flex items-center gap-2 ${passwordCriteria.hasUppercase ? "text-green-600" : "text-red-500"}`}>
                  <span>{passwordCriteria.hasUppercase ? "✓" : "✗"}</span>
                  <span>Au moins une majuscule</span>
                </div>
                <div className={`flex items-center gap-2 ${passwordCriteria.hasSpecialChar ? "text-green-600" : "text-red-500"}`}>
                  <span>{passwordCriteria.hasSpecialChar ? "✓" : "✗"}</span>
                  <span>Au moins un caractère spécial (!@#$%^&*...)</span>
                </div>
              </div>
            )}
          </div>

          <div>
            <input
              id="confirmPassword"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirmation mot de passe"
              required
              className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 min-h-[44px] text-base text-gray-700 placeholder-gray-400 focus:border-[var(--btn-primary2)] focus:outline-none focus:ring-2 focus:ring-[var(--btn-primary2)]/30"
            />
          </div>

          {error && (
            <div className="rounded-lg bg-[var(--alert)]/20 p-3 text-sm text-[var(--text-primary)] border border-[var(--alert)]">
              <strong>Erreur:</strong> {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-[#81A354] px-4 py-3 min-h-[44px] text-base text-white transition-colors hover:bg-[#6B8A45] focus:outline-none focus:ring-2 focus:ring-[#81A354] focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Inscription..." : "S'inscrire"}
          </button>
        </form>
      </div>
    </div>
  );
}
