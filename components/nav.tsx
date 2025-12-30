"use client";

import { useState, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import Image from "next/image";

export default function Nav() {
  const router = useRouter();
  const pathname = usePathname();
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // Sur les pages de login et register, la nav est fixe et ne prend pas d'espace
  const isAuthPage = pathname === "/login" || pathname === "/register";

  useEffect(() => {
    // Vérifier l'authentification uniquement côté client
    const checkAuth = () => {
      if (typeof window !== "undefined") {
        setIsAuthenticated(!!localStorage.getItem("token"));
      }
    };

    checkAuth();

    // Écouter les changements de localStorage (si le token change ailleurs)
    const handleStorageChange = () => {
      checkAuth();
    };

    // Écouter les événements personnalisés pour les changements dans le même onglet
    const handleAuthChange = () => {
      checkAuth();
    };

    window.addEventListener("storage", handleStorageChange);
    window.addEventListener("authChange", handleAuthChange);

    // Vérifier périodiquement (pour les cas où l'événement ne fonctionne pas)
    const interval = setInterval(checkAuth, 1000);

    return () => {
      window.removeEventListener("storage", handleStorageChange);
      window.removeEventListener("authChange", handleAuthChange);
      clearInterval(interval);
    };
  }, []);

  const handleLogout = () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("token");
      // Déclencher un événement pour mettre à jour la navigation
      window.dispatchEvent(new Event("authChange"));
    }
    setIsAuthenticated(false);
    router.push("/login");
  };

  return (
    <nav
      className={`flex align-center items-center justify-between mx-16 z-20 shadow-lg px-4 rounded-lg border border-gray-200 before:content-[''] before:absolute before:inset-0 before:bg-[var(--bg-primary)] before:opacity-80 before:rounded-lg before:-z-10 ${
        isAuthPage ? "fixed top-2 left-0 right-0" : "relative sticky top-2 mt-4"
      }`}
    >
      <div className="relative z-10">
        <Image
          src="/logo_mygarden.png"
          alt="MyGarden"
          width={130}
          height={130}
        />
      </div>
      {isAuthenticated ? (
        <ul className="flex align-center items-center gap-8 relative z-10">
          <li>
            <Link
              href="/plants"
              style={{
                backgroundColor: "var(--btn-primary3)",
              }}
              className="text-white px-4 py-2 rounded-lg text-lg"
            >
              Plantes
            </Link>
          </li>
          <li>
            <button
              onClick={handleLogout}
              style={{
                backgroundColor: "var(--btn-primary3)",
              }}
              className="text-white px-4 py-2 rounded-lg text-lg"
            >
              Déconnexion
            </button>
          </li>
        </ul>
      ) : (
        <ul className="flex align-center gap-8 relative z-10">
          <li>
            <Link
              style={{
                backgroundColor: "var(--btn-primary3)",
              }}
              className="text-white px-4 py-2 rounded-lg text-lg"
              href="/login"
            >
              Connexion
            </Link>
          </li>
          <li>
            <Link
              style={{
                backgroundColor: "var(--btn-primary3)",
              }}
              className="text-white px-4 py-2 rounded-lg text-lg"
              href="/register"
            >
              Inscription
            </Link>
          </li>
        </ul>
      )}
    </nav>
  );
}
