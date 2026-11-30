import { getBiolaneAdminPrisma } from "@/lib/prisma";
import { requireAdminAccess, roleCan, type AdminCapability } from "@/lib/admin-access";
import AdminNavigationClient from "./admin-navigation-client";

export default async function AdminNavigation() {
  const actor = await requireAdminAccess("view");

  const sections: { href: string; permission: AdminCapability }[] = [
    { href: "/admin", permission: "view" },
    { href: "/admin/produits", permission: "view" },
    { href: "/admin/univers", permission: "manageContent" },
    { href: "/admin/bannieres", permission: "manageContent" },
    { href: "/admin/annonces", permission: "manageContent" },
    { href: "/admin/conseils", permission: "manageContent" },
    { href: "/admin/partenaires", permission: "managePartners" },
    { href: "/admin/utilisateurs", permission: "manageBasicUsers" },
    { href: "/admin/parametres", permission: "manageSettings" },
    { href: "/admin/historique", permission: "viewAudit" },
  ];

  const allowedHrefs = sections
    .filter((section) => roleCan(actor.role, section.permission))
    .map((section) => section.href);

  const settings = await getBiolaneAdminPrisma()
    .adminSettings.findUnique({
      where: { id: "main" },
      select: {
        companyName: true,
        adminLogoPath: true,
      },
    });

  const logoUrl = settings?.adminLogoPath
    ? "/api/admin/branding/" +
      encodeURIComponent(settings.adminLogoPath)
    : "/images/Brand/biolane-horizontal.png";

  return (
    <AdminNavigationClient
      allowedHrefs={allowedHrefs}
      logoUrl={logoUrl}
      companyName={
        settings?.companyName || "Biolane Tunisie"
      }
    />
  );
}