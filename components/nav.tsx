"use client";

import { useState, useEffect, useLayoutEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import Image from "next/image";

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
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [userPseudo, setUserPseudo] = useState<string | null>(null);

  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    if (typeof window !== "undefined") {
      return !!localStorage.getItem("token");
    }
    return false;
  });

  const [isAdmin, setIsAdmin] = useState(() => checkIsAdmin());

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  const isAuthPage = pathname === "/login" || pathname === "/register";

  useLayoutEffect(() => {
    if (typeof window !== "undefined") {
      const hasToken = !!localStorage.getItem("token");
      setIsAuthenticated(hasToken);
      setIsAdmin(checkIsAdmin());
    }
  }, [pathname]);

  useEffect(() => {
    const checkAuth = () => {
      if (typeof window !== "undefined") {
        const hasToken = !!localStorage.getItem("token");
        setIsAuthenticated(hasToken);
        setIsAdmin(checkIsAdmin());
      }
    };

    checkAuth();

    const handleStorageChange = () => {
      checkAuth();
    };

    const handleAuthChange = () => {
      checkAuth();
    };

    window.addEventListener("storage", handleStorageChange);
    window.addEventListener("authChange", handleAuthChange);

    const interval = setInterval(checkAuth, 500);

    return () => {
      window.removeEventListener("storage", handleStorageChange);
      window.removeEventListener("authChange", handleAuthChange);
      clearInterval(interval);
    };
  }, [pathname]);

  useEffect(() => {
    const fetchUserPseudo = async () => {
      if (!isAuthenticated) {
        setUserPseudo(null);
        return;
      }

      try {
        const token = localStorage.getItem("token");
        if (!token) return;

        const API_URL = process.env.NEXT_PUBLIC_API_URL;
        const response = await fetch(`${API_URL}/api/user`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (response.ok) {
          const data = await response.json();
          setUserPseudo(data.user?.pseudo || null);
        }
      } catch (err) {
        console.error("Erreur lors de la récupération du pseudo:", err);
      }
    };

    fetchUserPseudo();
  }, [isAuthenticated, pathname]);

  const handleLogout = () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("token");
      window.dispatchEvent(new Event("authChange"));
    }
    setIsAuthenticated(false);
    setUserPseudo(null);
    setProfileMenuOpen(false);
    router.push("/login");
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (profileMenuOpen && !target.closest('.profile-menu-container')) {
        setProfileMenuOpen(false);
      }
    };

    if (profileMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [profileMenuOpen]);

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
            <div className="relative profile-menu-container">
              <button
                onClick={() => setProfileMenuOpen(!profileMenuOpen)}
                style={btnBg}
                className={`${linkStyle} gap-2`}
                aria-label="Menu profil"
                aria-expanded={profileMenuOpen}
              >
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                  />
                </svg>
                <span>{userPseudo || "Profil"}</span>
                <svg
                  className={`w-4 h-4 transition-transform ${profileMenuOpen ? "rotate-180" : ""}`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>
              {profileMenuOpen && (
                <div className="absolute right-0 mt-2 w-48 rounded-lg shadow-lg bg-[var(--bg-primary)] border border-gray-200 overflow-hidden z-50">
                  <Link
                    href="/profile"
                    onClick={() => setProfileMenuOpen(false)}
                    className="block px-4 py-3 text-sm text-[var(--text-primary)] hover:bg-[var(--btn-primary3)] transition-colors"
                  >
                    Modifier le compte
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="block w-full text-left px-4 py-3 text-sm text-[var(--text-primary)] hover:bg-[var(--btn-primary3)] transition-colors"
                  >
                    Déconnexion
                  </button>
                </div>
              )}
            </div>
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
              <div className="border-t border-gray-300 pt-3 mt-2">
                <div className="flex items-center gap-2 px-4 py-2 mb-2">
                  <svg
                    className="w-5 h-5 text-[var(--text-primary)]"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                    />
                  </svg>
                  <span className="text-[var(--text-primary)] font-medium">{userPseudo || "Profil"}</span>
                </div>
                <Link
                  href="/profile"
                  style={btnBg}
                  className={`${linkStyle} w-full justify-center`}
                  onClick={() => setMenuOpen(false)}
                >
                  Modifier le compte
                </Link>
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
              </div>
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
