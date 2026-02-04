"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

// Routes publiques qui ne nécessitent pas d'authentification
const PUBLIC_ROUTES = ["/", "/login", "/register"];

export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [isAuthorized, setIsAuthorized] = useState<boolean | null>(null);

  // Vérifier si la route est publique (seulement /, /login, /register)
  const isPublicRoute = PUBLIC_ROUTES.includes(pathname);

  useEffect(() => {
    // Si c'est une route publique, autoriser l'affichage
    if (isPublicRoute) {
      // eslint-disable-next-line react-hooks/exhaustive-deps
      setIsAuthorized(true);
      return;
    }

    // Pour TOUTES les autres routes, vérifier l'authentification
    if (typeof window === "undefined") {
      return;
    }

    const token = localStorage.getItem("token");

    // Si pas de token sur une route protégée, rediriger vers login
    if (!token) {
      // eslint-disable-next-line react-hooks/exhaustive-deps
      setIsAuthorized(false);
      // Redirection immédiate et synchrone
      if (window.location.pathname !== "/login") {
        window.location.href = "/login";
      }
      return;
    }

    // Token présent, autoriser l'affichage
    // eslint-disable-next-line react-hooks/exhaustive-deps
    setIsAuthorized(true);
  }, [pathname, isPublicRoute]);

  // Vérification immédiate côté client pour bloquer le rendu AVANT le useEffect
  // Cette vérification empêche tout affichage de contenu non autorisé
  if (typeof window !== "undefined" && !isPublicRoute) {
    const token = localStorage.getItem("token");
    if (!token) {
      // Ne rien afficher, la redirection sera gérée par le useEffect
      return null;
    }
  }

  // Pendant la vérification initiale (côté serveur ou avant le montage), ne rien afficher
  if (isAuthorized === null) {
    // Si on est côté client et que ce n'est pas une route publique, vérifier immédiatement
    if (typeof window !== "undefined" && !isPublicRoute) {
      const token = localStorage.getItem("token");
      if (!token) {
        return null; // Pas de token, ne rien afficher
      }
    }
    return null; // En attente de vérification
  }

  // Si non autorisé (pas de token sur route protégée), ne rien afficher
  if (isAuthorized === false) {
    return null;
  }

  // Autorisé (route publique OU token présent), afficher le contenu
  return <>{children}</>;
}
