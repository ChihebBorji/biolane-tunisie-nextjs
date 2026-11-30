import { requireAdminAccess } from "@/lib/admin-access";
import { getBiolaneAdminPrisma } from "@/lib/prisma";
import { updatePartnerRequest } from "@/lib/admin-partner-actions";

export const dynamic = "force-dynamic";

const statusLabels = {
  NOUVELLE: "Nouvelle",
  EN_COURS: "En cours",
  ACCEPTEE: "Acceptée",
  REFUSEE: "Refusée",
} as const;

const statuses = [
  "NOUVELLE",
  "EN_COURS",
  "ACCEPTEE",
  "REFUSEE",
] as const;

type Props = {
  searchParams: Promise<{
    q?: string;
    status?: string;
  }>;
};

const fieldStyle = {
  width: "100%",
  minWidth: 0,
  padding: "10px 12px",
  border: "1px solid #cbd5e1",
  borderRadius: 8,
  background: "#fff",
  color: "#172033",
} as const;

export default async function AdminPartnersPage({
  searchParams,
}: Props) {
  await requireAdminAccess("managePartners");
  const params = await searchParams;

  const query =
    typeof params.q === "string"
      ? params.q.trim().slice(0, 100)
      : "";

  const selectedStatus =
    typeof params.status === "string" &&
    statuses.some((item) => item === params.status)
      ? (params.status as (typeof statuses)[number])
      : null;

  const db = getBiolaneAdminPrisma();

  const [total, newCount, requests] = await Promise.all([
    db.partnerRequest.count(),
    db.partnerRequest.count({
      where: { status: "NOUVELLE" },
    }),
    db.partnerRequest.findMany({
      where: {
        ...(selectedStatus
          ? { status: selectedStatus }
          : {}),
        ...(query
          ? {
              OR: [
                {
                  etablissement: {
                    contains: query,
                    mode: "insensitive" as const,
                  },
                },
                {
                  responsable: {
                    contains: query,
                    mode: "insensitive" as const,
                  },
                },
                {
                  email: {
                    contains: query,
                    mode: "insensitive" as const,
                  },
                },
                {
                  ville: {
                    contains: query,
                    mode: "insensitive" as const,
                  },
                },
              ],
            }
          : {}),
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
  ]);

  return (
    <main style={{
      maxWidth: 1240,
      margin: "0 auto",
      padding: "24px 22px 70px",
      color: "#172033",
    }}>
      <h1 style={{ fontSize: 30, marginBottom: 8 }}>
        Partenaires B2B
      </h1>

      <p style={{ color: "#64748b", marginBottom: 24 }}>
        Suivi interne des demandes professionnelles.
        Informations réservées aux administrateurs.
      </p>

      <div style={{
        display: "flex",
        flexWrap: "wrap",
        gap: 12,
        marginBottom: 24,
      }}>
        {[
          ["Total des demandes", total],
          ["Nouvelles demandes", newCount],
        ].map(([label, value]) => (
          <div key={label} style={{
            padding: 18,
            border: "1px solid #e2e8f0",
            borderRadius: 12,
            background: "#fff",
            minWidth: 180,
          }}>
            <div style={{ color: "#64748b", fontSize: 13 }}>
              {label}
            </div>
            <strong style={{ fontSize: 28 }}>{value}</strong>
          </div>
        ))}
      </div>

      <form
        method="get"
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 12,
          padding: 18,
          background: "#fff",
          border: "1px solid #e2e8f0",
          borderRadius: 12,
          marginBottom: 22,
        }}
      >
        <input
          name="q"
          defaultValue={query}
          placeholder="Établissement, responsable, ville ou e-mail"
          maxLength={100}
          aria-label="Rechercher une demande"
          style={{ ...fieldStyle, flex: "1 1 280px" }}
        />

        <select
          name="status"
          defaultValue={selectedStatus || ""}
          aria-label="Filtrer par statut"
          style={{ ...fieldStyle, width: 180 }}
        >
          <option value="">Tous les statuts</option>
          {statuses.map((status) => (
            <option key={status} value={status}>
              {statusLabels[status]}
            </option>
          ))}
        </select>

        <button type="submit" style={{
          padding: "10px 18px",
          background: "#155e95",
          color: "#fff",
          border: 0,
          borderRadius: 8,
          cursor: "pointer",
          fontWeight: 700,
        }}>
          Rechercher
        </button>
      </form>

      <section style={{ display: "grid", gap: 16 }}>
        <h2 style={{ fontSize: 20, margin: "0 0 4px" }}>
          Demandes affichées ({requests.length})
        </h2>

        {requests.length === 0 && (
          <div style={{
            padding: 26,
            background: "#fff",
            border: "1px dashed #cbd5e1",
            borderRadius: 12,
            color: "#64748b",
          }}>
            Aucune demande trouvée. Le formulaire public
            n'est pas encore connecté à cette table PostgreSQL.
          </div>
        )}

        {requests.map((request) => (
          <article key={request.id} style={{
            padding: 22,
            border: "1px solid #e2e8f0",
            background: "#fff",
            borderRadius: 14,
            display: "grid",
            gap: 16,
          }}>
            <div style={{
              display: "flex",
              justifyContent: "space-between",
              gap: 14,
              flexWrap: "wrap",
            }}>
              <div>
                <h3 style={{ margin: "0 0 6px" }}>
                  {request.etablissement}
                </h3>
                <div style={{ color: "#64748b", fontSize: 13 }}>
                  {request.type} · {request.ville},
                  {" "}{request.gouvernorat}
                </div>
              </div>
              <span style={{
                padding: "7px 12px",
                alignSelf: "start",
                background: "#eff6ff",
                color: "#155e95",
                borderRadius: 30,
                fontSize: 13,
              }}>
                {statusLabels[request.status]}
              </span>
            </div>

            <div style={{
              display: "grid",
              gridTemplateColumns:
                "repeat(auto-fit, minmax(190px, 1fr))",
              gap: 14,
              fontSize: 14,
            }}>
              <div>
                <strong>Responsable</strong>
                <div>{request.responsable}</div>
              </div>
              <div>
                <strong>Téléphone</strong>
                <div>{request.telephone}</div>
              </div>
              <div>
                <strong>E-mail</strong>
                <div style={{ overflowWrap: "anywhere" }}>
                  {request.email}
                </div>
              </div>
              <div>
                <strong>Reçue le</strong>
                <div>
                  {new Intl.DateTimeFormat("fr-TN", {
                    dateStyle: "medium",
                    timeStyle: "short",
                    timeZone: "Africa/Tunis",
                  }).format(request.createdAt)}
                </div>
              </div>
            </div>

            {request.message && (
              <div style={{
                padding: 14,
                borderRadius: 9,
                background: "#f8fafc",
                whiteSpace: "pre-wrap",
                overflowWrap: "anywhere",
              }}>
                <strong>Message</strong>
                <p style={{ marginBottom: 0 }}>{request.message}</p>
              </div>
            )}

            <details>
              <summary style={{
                cursor: "pointer",
                fontWeight: 700,
                color: "#155e95",
              }}>
                Suivi interne de la demande
              </summary>

              <form
                action={updatePartnerRequest}
                style={{
                  display: "grid",
                  gap: 14,
                  marginTop: 16,
                  maxWidth: 650,
                }}
              >
                <input
                  type="hidden"
                  name="id"
                  value={request.id}
                />

                <label style={{ display: "grid", gap: 6 }}>
                  Statut
                  <select
                    name="status"
                    defaultValue={request.status}
                    style={fieldStyle}
                  >
                    {statuses.map((status) => (
                      <option key={status} value={status}>
                        {statusLabels[status]}
                      </option>
                    ))}
                  </select>
                </label>

                <label style={{ display: "grid", gap: 6 }}>
                  Notes internes
                  <textarea
                    name="internalNotes"
                    rows={5}
                    maxLength={5000}
                    defaultValue={request.internalNotes || ""}
                    style={fieldStyle}
                  />
                </label>

                <button type="submit" style={{
                  padding: 12,
                  border: 0,
                  borderRadius: 9,
                  color: "#fff",
                  background: "#155e95",
                  fontWeight: 700,
                  cursor: "pointer",
                }}>
                  Enregistrer le suivi
                </button>
              </form>
            </details>
          </article>
        ))}
      </section>

      <p style={{
        color: "#64748b",
        fontSize: 12,
        marginTop: 20,
      }}>
        Affichage limité aux 100 demandes les plus récentes
        correspondant aux filtres. Aucun e-mail n'est envoyé
        depuis cette page.
      </p>
    </main>
  );
}