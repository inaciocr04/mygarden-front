"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import AdminGuard from "@/components/AdminGuard";

const adminLinks = [
  { href: "/admin", label: "Dashboard", icon: "📊" },
  { href: "/admin/users", label: "Utilisateurs", icon: "👥" },
  { href: "/admin/gardens", label: "Jardins", icon: "🌿" },
  { href: "/admin/plants", label: "Plantes", icon: "🌱" },
  { href: "/admin/plant-types", label: "Types de plantes", icon: "🏷️" },
  { href: "/admin/statuses", label: "Statuts", icon: "📋" },
];

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <AdminGuard>
      <div className="flex min-h-screen bg-gray-100">
        {/* Sidebar */}
        <aside className="relative w-64 bg-[#0F4026] text-white shadow-lg hidden md:block">
          <div className="p-6">
            <h1 className="text-2xl font-bold">Admin Panel</h1>
            <p className="text-sm text-green-200 mt-1">MyGarden</p>
          </div>
          <nav className="mt-4">
            {adminLinks.map((link) => {
              const isActive = pathname === link.href || 
                (link.href !== "/admin" && pathname.startsWith(link.href));
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`flex items-center gap-3 px-6 py-3 text-sm transition-colors ${
                    isActive
                      ? "bg-white/20 border-r-4 border-white"
                      : "hover:bg-white/10"
                  }`}
                >
                  <span className="text-lg">{link.icon}</span>
                  <span>{link.label}</span>
                </Link>
              );
            })}
          </nav>
          <div className="absolute bottom-4 left-0 right-0 px-6">
            <Link
              href="/gardens"
              className="flex items-center gap-2 text-sm text-green-200 hover:text-white transition-colors"
            >
              ← Retour au site
            </Link>
          </div>
        </aside>

        {/* Mobile navigation */}
        <div className="md:hidden fixed bottom-0 left-0 right-0 bg-[#0F4026] text-white z-50">
          <div className="flex justify-around">
            {adminLinks.slice(0, 5).map((link) => {
              const isActive = pathname === link.href || 
                (link.href !== "/admin" && pathname.startsWith(link.href));
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`flex flex-col items-center gap-1 py-2 px-1 flex-1 text-[10px] ${
                    isActive ? "bg-white/20" : ""
                  }`}
                >
                  <span className="text-base">{link.icon}</span>
                  <span className="truncate max-w-full text-center">{link.label.split(' ')[0]}</span>
                </Link>
              );
            })}
          </div>
          {/* Deuxième ligne pour les liens supplémentaires si nécessaire */}
          {adminLinks.length > 5 && (
            <div className="flex justify-center border-t border-white/20">
              {adminLinks.slice(5).map((link) => {
                const isActive = pathname === link.href || 
                  (link.href !== "/admin" && pathname.startsWith(link.href));
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`flex flex-col items-center gap-1 py-2 px-3 text-[10px] ${
                      isActive ? "bg-white/20" : ""
                    }`}
                  >
                    <span className="text-base">{link.icon}</span>
                    <span className="truncate">{link.label.split(' ')[0]}</span>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Main content */}
        <main className="flex-1 md:p-8 p-4 pt-4 pb-32 md:pt-8 md:pb-8">
          {/* Lien Retour visible uniquement sur mobile (barre supérieure supprimée) */}
          <div className="md:hidden mb-3">
            <Link href="/gardens" className="text-sm text-[#0F4026] hover:underline">
              ← Retour au site
            </Link>
          </div>
          {children}
        </main>
      </div>
    </AdminGuard>
  );
}
