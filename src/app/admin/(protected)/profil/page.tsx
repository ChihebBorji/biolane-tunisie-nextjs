import LogoutButton from "@/components/admin/LogoutButton";
import { requireAdminAccess } from "@/lib/admin-access";
import { getBiolaneAdminPrisma } from "@/lib/prisma";
import { saveMyDisplayName, uploadMyAvatar } from "@/lib/admin-profile-actions";

import PasswordSecurityPanel from "./password-security-panel";

export const dynamic = "force-dynamic";

export default async function AdminProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ password?: string }>;
}) {
  const params = await searchParams;
  const actor = await requireAdminAccess("view");
  const db = getBiolaneAdminPrisma();

  const profile = await db.adminProfile.findUnique({
    where: { actorId: actor.id },
    select: {
      displayName: true,
      avatarFilename: true,
    },
  });

  const account = actor.isLegacyOwner
    ? null
    : await db.adminUser.findUnique({
        where: { id: actor.id },
        select: { name: true },
      });

  const displayName =
    profile?.displayName ||
    account?.name ||
    "Administrateur Biolane";

  const roleLabels = {
    ADMIN: "Super Admin",
    EDITEUR: "Superviseur",
    CONSULTATION: "Utilisateur",
  };

  return (
    <main className="biolane-profile-compact" style={{ maxWidth: 920, margin: "0 auto" }}>
      <header style={{ marginBottom: 30 }}>
        <p style={{ opacity: 0.7, marginBottom: 8 }}>
          Compte personnel
        </p>
        <h1 style={{ fontSize: 30, fontWeight: 750 }}>
          Mon profil
        </h1>
        <p style={{ opacity: 0.75, marginTop: 8 }}>
          Gérez vos informations personnelles et la sécurité
          de votre compte.
        </p>
      </header>

      <section
        style={{
          background: "var(--biolane-admin-surface, #fff)",
          color: "var(--biolane-admin-text, #24352d)",
          padding: 28,
          borderRadius: 20,
          border: "1px solid #dce7df",
          marginBottom: 20,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 20,
            flexWrap: "wrap",
          }}
        >
          <div
            style={{
              width: 80,
              height: 80,
              borderRadius: "50%",
              background: "#e4f2eb",
              color: "#20593a",
              display: "grid",
              placeItems: "center",
              fontSize: 30,
              fontWeight: 700,
              overflow: "hidden",
              flexShrink: 0,
            }}
          >
            {profile?.avatarFilename ? (
              <img
                src={
                  "/api/admin/avatar/" +
                  encodeURIComponent(profile.avatarFilename)
                }
                alt={`Photo de profil de ${displayName}`}
                width={80}
                height={80}
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                }}
              />
            ) : (
              <span aria-hidden="true">
                {displayName.charAt(0).toUpperCase()}
              </span>
            )}
          </div>

          <div>
            <h2 style={{ fontSize: 23, fontWeight: 700 }}>
              {displayName}
            </h2>
            <p style={{ opacity: 0.75 }}>{actor.email}</p>
            <p style={{ marginTop: 6, fontSize: 13 }}>
              {roleLabels[actor.role]}
            </p>
          </div>
        </div>
      <div className="biolane-profile-logout">
  <LogoutButton />
</div>
</section>

      <section
        style={{
          background: "var(--biolane-admin-surface, #fff)",
          color: "var(--biolane-admin-text, #24352d)",
          padding: 28,
          borderRadius: 20,
          border: "1px solid #dce7df",
          marginBottom: 20,
        }}
      >
        <h2 style={{ fontSize: 20, marginBottom: 8 }}>
          Informations personnelles
        </h2>

        <p style={{ opacity: 0.7, marginBottom: 24 }}>
          Personnalisez le nom affiché dans votre espace.
        </p>

        <form action={saveMyDisplayName}>
          <label
            htmlFor="profile-display-name"
            style={{ display: "block", fontWeight: 600 }}
          >
            Nom affiché
          </label>

          <input
            id="profile-display-name"
            name="displayName"
            type="text"
            defaultValue={displayName}
            required
            minLength={2}
            maxLength={100}
            autoComplete="name"
            style={{
              display: "block",
              marginTop: 9,
              padding: 13,
              width: "100%",
              maxWidth: 480,
              borderRadius: 10,
              border: "1px solid #cdd9d0",
              background: "#fff",
              color: "#24352d",
            }}
          />

          <p style={{ marginTop: 18, opacity: 0.75 }}>
            E-mail du compte : {actor.email}
          </p>

          <button
            type="submit"
            style={{
              marginTop: 22,
              background: "#20593a",
              color: "#fff",
              padding: "12px 22px",
              borderRadius: 10,
              border: 0,
              fontWeight: 650,
              cursor: "pointer",
            }}
          >
            Enregistrer mon nom
          </button>
        </form>
      </section>

      <section
        style={{
          padding: 24,
          borderRadius: 20,
          border: "1px solid #dce7df",
        }}
      >
        <h2 style={{ fontSize: 19 }}>
          Photo de profil
        </h2>

        <p style={{ marginTop: 10, opacity: 0.75 }}>
          Choisissez une photo personnelle au format PNG,
          JPEG ou WebP (maximum 3 Mo).
        </p>

        <form
          action={uploadMyAvatar}
          style={{ marginTop: 20 }}
        >
          <label
            htmlFor="profile-avatar"
            style={{ display: "block", fontWeight: 600 }}
          >
            Choisir une photo
          </label>

          <input
            id="profile-avatar"
            name="avatar"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            required
            style={{
              display: "block",
              marginTop: 10,
            }}
          />

          <button
            type="submit"
            style={{
              marginTop: 18,
              background: "#20593a",
              color: "#fff",
              padding: "12px 22px",
              borderRadius: 10,
              border: 0,
              fontWeight: 650,
              cursor: "pointer",
            }}
          >
            Enregistrer ma photo
          </button>
        </form>

        <PasswordSecurityPanel success={params.password === "updated"} />
      </section>
    </main>
  );
}