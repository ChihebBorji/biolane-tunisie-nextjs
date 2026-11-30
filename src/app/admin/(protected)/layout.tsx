import "./admin-theme.css";
import Link from "next/link";

import AdminNavigation from "./admin-navigation";
import { requireAdminAccess } from "@/lib/admin-access";


export default async function ProtectedAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireAdminAccess("view");

  return (
    <div className="biolane-admin-workspace">
      <AdminNavigation />

      <div className="biolane-admin-area">
        <div className="biolane-admin-topbar">
          <div>
            <strong className="biolane-topbar-title">
  <span className="biolane-topbar-chemistry" aria-hidden="true">
    <svg
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M9 3h6" />
      <path d="M10 3v7l-5.5 8.5A2 2 0 0 0 6.2 21h11.6a2 2 0 0 0 1.7-2.5L14 10V3" />
      <path d="M7 16h10" />
      <path d="M10 18h.01M14 19h.01" />
    </svg>
  </span>
  Espace de gestion
</strong>
            <span>Biolane Tunisie · Administration locale</span>
          </div>
          <div className="biolane-admin-top-actions">
            <span className="biolane-admin-private-pill">
              Catalogue non publié
            </span>
            <Link
  href="/admin/profil"
  className="biolane-topbar-profile-link"
  aria-label="Accéder à mon profil"
>
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <circle cx="12" cy="8" r="4" />
    <path d="M5 21v-2a7 7 0 0 1 14 0v2" />
  </svg>
  <span>Mon profil</span>
</Link>

          </div>
        </div>

        <div className="biolane-admin-content">
          {children}
        </div>
      </div>
    </div>
  );
}