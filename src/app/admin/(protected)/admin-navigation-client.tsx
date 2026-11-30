"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { label: "Tableau de bord", href: "/admin", icon: "▦" },
  { label: "Produits", href: "/admin/produits", icon: "▣" },
  { label: "Univers", href: "/admin/univers", icon: "▦" },
  { label: "Bannières", href: "/admin/bannieres", icon: "▧" },
  { label: "Annonces", href: "/admin/annonces", icon: "▤" },
  { label: "Conseils", href: "/admin/conseils", icon: "▥" },
  { label: "Partenaires B2B", href: "/admin/partenaires", icon: "▤" },
  { label: "Utilisateurs", href: "/admin/utilisateurs", icon: "▥" },
  { label: "Paramètres", href: "/admin/parametres", icon: "⚙" },
  { label: "Historique", href: "/admin/historique", icon: "▤" },
];

export default function AdminNavigationClient({
  logoUrl,
  companyName,
  allowedHrefs,
}: {
  logoUrl: string;
  companyName: string;
  allowedHrefs: string[];
}) {
  const pathname = usePathname();

  return (
    <aside className="biolane-admin-sidebar">
      <Link
        href="/admin"
        className="biolane-admin-brand"
        aria-label="Accueil de l'administration"
      >
        <span className="biolane-admin-brand-image">
          <img src={logoUrl} alt="Biolane" />
        </span>
        <span className="biolane-admin-brand-copy">
          <strong>{companyName}</strong>
          <small>CMS professionnel</small>
        </span>
      </Link>

      <div className="biolane-admin-nav-heading">
        ESPACE DE GESTION
      </div>

      <nav
        className="biolane-admin-navlinks"
        aria-label="Navigation administration Biolane"
      >
        {items.filter((item) => allowedHrefs.includes(item.href)).map((item) => {
          const active =
            item.href === "/admin"
              ? pathname === "/admin"
              : pathname === item.href ||
                pathname.startsWith(item.href + "/");

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={
                "biolane-admin-navitem" +
                (active ? " is-active" : "")
              }
            >
              <span
                className="biolane-admin-navicon"
                aria-hidden="true"
              >
                {item.icon}
              </span>
              <span>{item.label}</span>
              {active && (
                <span
                  className="biolane-admin-active-dot"
                  aria-hidden="true"
                />
              )}
            </Link>
          );
        })}
      </nav>

      <div className="biolane-admin-sidebar-footer">
        <span className="biolane-admin-status-dot" />
        Environnement local
      </div>
    </aside>
  );
}