"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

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

export default function AdminGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [isAuthorized, setIsAuthorized] = useState<boolean | null>(() => {
    // Initialiser l'état de manière synchrone uniquement côté client
    if (typeof window === "undefined") return null;
    return checkIsAdmin() ? true : null;
  });

  useEffect(() => {
    if (typeof window === "undefined") return;

    const token = localStorage.getItem("token");
    
    if (!token) {
      router.push("/login");
      return;
    }

    if (!checkIsAdmin()) {
      router.push("/403");
      return;
    }

    requestAnimationFrame(() => {
      setIsAuthorized(true);
    });
  }, [router]);

  if (isAuthorized === null) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[var(--btn-primary)]"></div>
      </div>
    );
  }

  if (isAuthorized === false) {
    return null;
  }

  return <>{children}</>;
}
