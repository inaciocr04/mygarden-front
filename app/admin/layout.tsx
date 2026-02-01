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
        <aside className="w-64 bg-[#0F4026] text-white shadow-lg hidden md:block">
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

        {/* Mobile header */}
        <div className="md:hidden fixed top-0 left-0 right-0 bg-[#0F4026] text-white p-4 z-50 flex items-center justify-between">
          <h1 className="text-lg font-bold">Admin Panel</h1>
          <Link href="/gardens" className="text-sm text-green-200">
            ← Retour
          </Link>
        </div>

        {/* Mobile navigation */}
        <div className="md:hidden fixed bottom-0 left-0 right-0 bg-[#0F4026] text-white z-50 overflow-x-auto">
          <div className="flex">
            {adminLinks.map((link) => {
              const isActive = pathname === link.href || 
                (link.href !== "/admin" && pathname.startsWith(link.href));
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`flex flex-col items-center gap-1 px-4 py-3 text-xs min-w-[70px] ${
                    isActive ? "bg-white/20" : ""
                  }`}
                >
                  <span className="text-lg">{link.icon}</span>
                  <span className="truncate">{link.label.split(' ')[0]}</span>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Main content */}
        <main className="flex-1 md:p-8 p-4 pt-20 pb-24 md:pt-8 md:pb-8">
          {children}
        </main>
      </div>
    </AdminGuard>
  );
}
