"use client";

import { useState, useEffect, useLayoutEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import Image from "next/image";

// Fonction pour décoder le payload JWT
function decodeJwtPayload(token: string): { roles?: string[] } | null {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
}

// Fonction pour vérifier si l'utilisateur est admin
function checkIsAdmin(): boolean {
  if (typeof window === "undefined") return false;
  const token = localStorage.getItem("token");
  if (!token) return false;
  const payload = decodeJwtPayload(token);
  return payload?.roles?.includes("ROLE_ADMIN") ?? false;
}

export default function Nav() {
  const router = useRouter();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  // Initialiser l'état en vérifiant immédiatement si on est côté client
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    if (typeof window !== "undefined") {
      return !!localStorage.getItem("token");
    }
    return false;
  });

  const [isAdmin, setIsAdmin] = useState(() => checkIsAdmin());

  // Fermer le menu mobile au changement de route
  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  // Sur les pages de login et register, la nav est fixe et ne prend pas d'espace
  const isAuthPage = pathname === "/login" || pathname === "/register";

  // Vérifier immédiatement avant le rendu pour éviter les flashes
  // Note: setState dans useLayoutEffect est nécessaire ici pour synchroniser l'état avant le rendu
  useLayoutEffect(() => {
    if (typeof window !== "undefined") {
      const hasToken = !!localStorage.getItem("token");
      // eslint-disable-next-line react-hooks/exhaustive-deps
      setIsAuthenticated(hasToken);
      setIsAdmin(checkIsAdmin());
    }
  }, [pathname]);

  useEffect(() => {
    // Vérifier l'authentification uniquement côté client
    const checkAuth = () => {
      if (typeof window !== "undefined") {
        const hasToken = !!localStorage.getItem("token");
        setIsAuthenticated(hasToken);
        setIsAdmin(checkIsAdmin());
      }
    };

    // Vérifier immédiatement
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
    const interval = setInterval(checkAuth, 500);

    return () => {
      window.removeEventListener("storage", handleStorageChange);
      window.removeEventListener("authChange", handleAuthChange);
      clearInterval(interval);
    };
  }, [pathname]); // Ajouter pathname pour vérifier à chaque changement de route

  const handleLogout = () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("token");
      // Déclencher un événement pour mettre à jour la navigation
      window.dispatchEvent(new Event("authChange"));
    }
    setIsAuthenticated(false);
    router.push("/login");
  };

  const linkStyle = "text-white px-4 py-2.5 rounded-lg text-base sm:text-lg min-h-[44px] min-w-[44px] flex items-center justify-center";
  const btnBg = { backgroundColor: "var(--btn-primary3)" };

  return (
    <nav
      className={`flex items-center justify-between mx-4 sm:mx-6 md:mx-16 z-20 shadow-lg px-3 py-2 sm:px-4 rounded-lg border border-gray-200 before:content-[''] before:absolute before:inset-0 before:bg-[var(--bg-primary)] before:opacity-80 before:rounded-lg before:-z-10 ${
        isAuthPage ? "fixed top-2 left-0 right-0" : "relative sticky top-2 mt-2 md:mt-4"
      }`}
    >
      <Link href="/" className="relative z-10 flex-shrink-0">
        <Image
          src="/logo_mygarden.png"
          alt="MyGarden"
          width={130}
          height={130}
          className="w-16 h-16 sm:w-24 sm:h-24 md:w-[130px] md:h-[130px] object-contain"
        />
      </Link>

      {/* Bouton hamburger mobile */}
      <button
        type="button"
        onClick={() => setMenuOpen((o) => !o)}
        className="md:hidden relative z-20 p-2 rounded-lg text-[var(--text-primary)] hover:bg-white/10 min-h-[44px] min-w-[44px] flex items-center justify-center"
        aria-label={menuOpen ? "Fermer le menu" : "Ouvrir le menu"}
        aria-expanded={menuOpen}
      >
        {menuOpen ? (
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        ) : (
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        )}
      </button>

      {/* Menu desktop */}
      <div className="hidden md:flex items-center gap-4 lg:gap-8 relative z-10">
        {isAuthenticated ? (
          <>
            <Link href="/gardens" style={btnBg} className={linkStyle}>
              Jardins
            </Link>
            <Link href="/plants" style={btnBg} className={linkStyle}>
              Plantes
            </Link>
            {isAdmin && (
              <Link href="/admin" style={{ backgroundColor: "var(--btn-primary)" }} className={linkStyle}>
                Admin
              </Link>
            )}
            <button onClick={handleLogout} style={btnBg} className={linkStyle}>
              Déconnexion
            </button>
          </>
        ) : (
          <>
            <Link href="/login" style={btnBg} className={linkStyle}>
              Connexion
            </Link>
            <Link href="/register" style={btnBg} className={linkStyle}>
              Inscription
            </Link>
          </>
        )}
      </div>

      {/* Menu mobile overlay */}
      {menuOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-[18] md:hidden"
          onClick={() => setMenuOpen(false)}
          aria-hidden="true"
        />
      )}
      <div
        className={`fixed top-0 right-0 h-full w-full max-w-[280px] sm:max-w-[320px] bg-[var(--bg-primary)] border-l border-gray-200 shadow-xl z-[19] md:hidden transform transition-transform duration-200 ease-out ${
          menuOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="pt-24 px-4 pb-6 flex flex-col gap-3">
          {isAuthenticated ? (
            <>
              <Link
                href="/gardens"
                style={btnBg}
                className={`${linkStyle} w-full justify-center`}
                onClick={() => setMenuOpen(false)}
              >
                Jardins
              </Link>
              <Link
                href="/plants"
                style={btnBg}
                className={`${linkStyle} w-full justify-center`}
                onClick={() => setMenuOpen(false)}
              >
                Plantes
              </Link>
              {isAdmin && (
                <Link
                  href="/admin"
                  style={{ backgroundColor: "var(--btn-primary)" }}
                  className={`${linkStyle} w-full justify-center`}
                  onClick={() => setMenuOpen(false)}
                >
                  Admin
                </Link>
              )}
              <button
                onClick={() => {
                  setMenuOpen(false);
                  handleLogout();
                }}
                style={btnBg}
                className={`${linkStyle} w-full justify-center`}
              >
                Déconnexion
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                style={btnBg}
                className={`${linkStyle} w-full justify-center`}
                onClick={() => setMenuOpen(false)}
              >
                Connexion
              </Link>
              <Link
                href="/register"
                style={btnBg}
                className={`${linkStyle} w-full justify-center`}
                onClick={() => setMenuOpen(false)}
              >
                Inscription
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
