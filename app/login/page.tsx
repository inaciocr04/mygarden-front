"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          password,
        }),
      });

      // Vérifier le Content-Type avant de parser le JSON
      const contentType = response.headers.get("content-type");
      if (!contentType || !contentType.includes("application/json")) {
        const text = await response.text();
        setError(
          `Erreur serveur: Le serveur a retourné une réponse non-JSON. ${response.status} ${response.statusText} ${text}`
        );
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        const errorMessage =
          data.message || data.error || "Erreur lors de la connexion";
        setError(errorMessage);
        return;
      }

      const token = data.token || data.access_token;

      if (token) {
        localStorage.setItem("token", token);
        // Déclencher un événement pour mettre à jour la navigation
        window.dispatchEvent(new Event("authChange"));
        router.push("/gardens");
      } else {
        setError("Token non reçu dans la réponse");
      }
    } catch (err) {
      if (err instanceof TypeError && err.message.includes("fetch")) {
        setError("Erreur réseau: Impossible de contacter le serveur");
      } else if (err instanceof SyntaxError && err.message.includes("JSON")) {
        setError(
          "Erreur: Le serveur a retourné une réponse invalide. Vérifiez que l'API est correctement configurée."
        );
      } else {
        setError(
          err instanceof Error ? err.message : "Erreur de connexion inconnue"
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg-secondary)] px-4 py-8">
      {/* Header avec icône et titre */}
      <div className=" flex items-center gap-4">
        <div className="relative h-full w-full">
          <Image
            src="/logo_mygarden.png"
            alt="Potager"
            width={150}
            height={150}
            className="object-contain"
          />
        </div>
      </div>

      {/* Carte principale */}
      <div className="w-full max-w-md rounded-2xl border border-[var(--btn-primary2)]/30 bg-[var(--bg-primary)] p-8 shadow-lg">
        {/* Titre de la carte */}
        <div className="mb-8 text-center space-y-2">
          <h2 className="font-pacifico text-3xl text-[#0F4026]">
            Connecte-toi
          </h2>
          <p className="font-pacifico text-xl text-[#0F4026]">
            Votre potager, simplifié
          </p>
        </div>

        {/* Formulaire */}
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Adresse mail"
              required
              className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-gray-700 placeholder-gray-400 focus:border-[var(--btn-primary2)] focus:outline-none focus:ring-2 focus:ring-[var(--btn-primary2)]/30"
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
              className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-gray-700 placeholder-gray-400 focus:border-[var(--btn-primary2)] focus:outline-none focus:ring-2 focus:ring-[var(--btn-primary2)]/30"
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
            className="w-full rounded-lg bg-[#81A354] px-4 py-3 text-white transition-colors hover:bg-[#6B8A45] focus:outline-none focus:ring-2 focus:ring-[#81A354] focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Connexion..." : "Se connecter"}
          </button>
        </form>
      </div>
    </div>
  );
}
