import {
  createAdminUser,
  updateAdminUser,
  resetAdminUserPassword,
  removeAdminUser,
} from "@/lib/admin-user-actions";
import { requireAdminAccess, roleCan } from "@/lib/admin-access";
import { getBiolaneAdminPrisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const fieldStyle = {
  width: "100%",
  minWidth: 0,
  padding: "11px 12px",
  border: "1px solid #cbd5e1",
  borderRadius: 9,
  background: "white",
  color: "#172033",
} as const;

const buttonStyle = {
  border: 0,
  borderRadius: 9,
  padding: "12px 16px",
  background: "#155e95",
  color: "white",
  fontWeight: 700,
  cursor: "pointer",
} as const;

const roleNames = {
  ADMIN: "Super Admin",
  EDITEUR: "Superviseur",
  CONSULTATION: "Utilisateur",
} as const;

function RoleSelect({
  value,
  supervisor = false,
}: {
  value: keyof typeof roleNames;
  supervisor?: boolean;
}) {
  return (
    <select name="role" defaultValue={value} style={fieldStyle}>
      {Object.entries(roleNames)
        .filter(([key]) => !supervisor || key === "CONSULTATION")
        .map(([key, label]) => (
        <option key={key} value={key}>
          {label}
        </option>
      ))}
    </select>
  );
}

export default async function AdminUsersPage() {
  const actor = await requireAdminAccess("view");

  if (!roleCan(actor.role, "manageBasicUsers")) {
    throw new Error("Acces aux utilisateurs non autorise.");
  }

  const isSupervisor = actor.role === "EDITEUR";
  const users = await getBiolaneAdminPrisma().adminUser.findMany({
    where: isSupervisor ? { role: "CONSULTATION" } : {},
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      isActive: true,
      createdAt: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <main style={{
      maxWidth: 1200,
      margin: "0 auto",
      padding: "24px 22px 70px",
      color: "#172033",
    }}>
      <header style={{ marginBottom: 26 }}>
        <h1 style={{ fontSize: 30, marginBottom: 8 }}>
          Utilisateurs
        </h1>
        <p style={{ color: "#64748b" }}>
          Préparation des accès au CMS Biolane Tunisie.
          Les nouveaux comptes restent inactifs jusqu'à
          l'activation du système de permissions.
        </p>
      </header>

      <div style={{
        display: "grid",
        gridTemplateColumns:
          "repeat(auto-fit, minmax(min(100%, 380px), 1fr))",
        gap: 20,
        alignItems: "start",
      }}>
        <section style={{
          padding: 24,
          background: "#fff",
          border: "1px solid #e2e8f0",
          borderRadius: 15,
        }}>
          <h2 style={{ marginTop: 0 }}>Préparer un compte</h2>

          <form
            action={createAdminUser}
            style={{ display: "grid", gap: 15 }}
          >
            <label style={{ display: "grid", gap: 6 }}>
              Nom complet *
              <input
                name="name"
                required
                minLength={2}
                maxLength={100}
                style={fieldStyle}
                autoComplete="off"
              />
            </label>

            <label style={{ display: "grid", gap: 6 }}>
              E-mail professionnel *
              <input
                name="email"
                type="email"
                required
                maxLength={254}
                style={fieldStyle}
                autoComplete="off"
              />
            </label>

            <label style={{ display: "grid", gap: 6 }}>
              Rôle
              <RoleSelect value="CONSULTATION" supervisor={isSupervisor} />
            </label>

            <label style={{ display: "grid", gap: 6 }}>
              Mot de passe initial *
              <input
                name="password"
                type="password"
                required
                minLength={12}
                maxLength={128}
                autoComplete="new-password"
                style={fieldStyle}
              />
              <small style={{ color: "#64748b" }}>
                12 caractères minimum. Stockage haché avec bcrypt.
              </small>
            </label>

            <button type="submit" style={buttonStyle}>
              Créer le compte inactif
            </button>
          </form>
        </section>

        <section>
          <h2 style={{ margin: "0 0 16px" }}>
            Comptes préparés ({users.length})
          </h2>

          <div style={{ display: "grid", gap: 14 }}>
            {users.map((user) => (
              <article key={user.id} style={{
                padding: 20,
                background: "#fff",
                border: "1px solid #e2e8f0",
                borderRadius: 15,
              }}>
                <div style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 12,
                  flexWrap: "wrap",
                }}>
                  <strong>{user.name}</strong>
                  <span style={{
                    padding: "5px 9px",
                    fontSize: 12,
                    borderRadius: 99,
                    background: "#f1f5f9",
                    color: "#475569",
                  }}>
                    {user.isActive ? "Actif" : "Inactif"}
                  </span>
                </div>

                <p style={{
                  fontSize: 13,
                  color: "#64748b",
                  overflowWrap: "anywhere",
                }}>
                  {user.email} · {roleNames[user.role]}
                </p>

                {!user.isActive && (
                  <>
                    <details style={{ marginTop: 12 }}>
                      <summary style={{
                        cursor: "pointer",
                        fontWeight: 600,
                      }}>
                        Modifier le compte
                      </summary>

                      <form
                        action={updateAdminUser}
                        style={{
                          display: "grid",
                          gap: 12,
                          paddingTop: 14,
                        }}
                      >
                        <input
                          type="hidden"
                          name="id"
                          value={user.id}
                        />
                        <label style={{ display: "grid", gap: 5 }}>
                          Nom
                          <input
                            name="name"
                            defaultValue={user.name}
                            required
                            maxLength={100}
                            style={fieldStyle}
                          />
                        </label>
                        <label style={{ display: "grid", gap: 5 }}>
                          Rôle
                          <RoleSelect value={user.role} supervisor={isSupervisor} />
                        </label>
                        <button type="submit" style={buttonStyle}>
                          Enregistrer
                        </button>
                      </form>
                    </details>

                    <details style={{ marginTop: 14 }}>
                      <summary style={{
                        cursor: "pointer",
                        fontWeight: 600,
                      }}>
                        Changer le mot de passe
                      </summary>
                      <form
                        action={resetAdminUserPassword}
                        style={{
                          display: "grid",
                          gap: 12,
                          marginTop: 12,
                        }}
                      >
                        <input
                          type="hidden"
                          name="id"
                          value={user.id}
                        />
                        <input
                          type="password"
                          name="password"
                          minLength={12}
                          maxLength={128}
                          required
                          autoComplete="new-password"
                          placeholder="Nouveau mot de passe"
                          style={fieldStyle}
                        />
                        <button type="submit" style={buttonStyle}>
                          Enregistrer le mot de passe
                        </button>
                      </form>
                    </details>

                    <form
                      action={removeAdminUser}
                      style={{
                        display: "grid",
                        gap: 10,
                        marginTop: 18,
                        paddingTop: 14,
                        borderTop: "1px solid #fee2e2",
                      }}
                    >
                      <input
                        type="hidden"
                        name="id"
                        value={user.id}
                      />
                      <label style={{ fontSize: 13 }}>
                        <input
                          type="checkbox"
                          name="confirmRemoval"
                          value="yes"
                          required
                        />
                        {" "}Confirmer le retrait de ce compte
                      </label>
                      <button type="submit" style={{
                        ...buttonStyle,
                        background: "#fff1f2",
                        color: "#9f1239",
                        border: "1px solid #fecaca",
                      }}>
                        Retirer ce compte inactif
                      </button>
                    </form>
                  </>
                )}
              </article>
            ))}

            {users.length === 0 && (
              <div style={{
                padding: 24,
                border: "1px dashed #cbd5e1",
                borderRadius: 12,
                color: "#64748b",
              }}>
                Aucun compte préparé.
                L'administrateur historique reste géré
                par la connexion sécurisée existante.
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}