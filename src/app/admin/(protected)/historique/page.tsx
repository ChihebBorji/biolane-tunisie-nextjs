import { requireAdminAccess } from "@/lib/admin-access";
import { getBiolaneAdminPrisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

// BIOLANE_HISTORY_DETAILS_V24_39B
// Ne jamais afficher directement les donnees JSON brutes de l'audit.

const roleNames: Record<string, string> = {
  ADMIN: "Super Admin",
  EDITEUR: "Superviseur",
  CONSULTATION: "Utilisateur",
};

const accountRoles: Record<string, string> = {
  ADMIN: "Super Admin",
  EDITEUR: "Superviseur",
  CONSULTATION: "Utilisateur",
};

const actionNames: Record<string, string> = {
  ADMIN_USER_CREATED: "Compte créé",
  ADMIN_USER_UPDATED: "Compte modifié",
  ADMIN_USER_PASSWORD_RESET: "Mot de passe réinitialisé",
  ADMIN_USER_REMOVED: "Compte retiré",
  ADMIN_USER_DELETED: "Compte supprimé",
  ADMIN_USER_ACTIVATED: "Compte activé",
  ADMIN_USER_DEACTIVATED: "Compte désactivé",
  PRODUCT_CREATED: "Produit créé",
  PRODUCT_UPDATED: "Produit modifié",
  PRODUCT_STATUS_CHANGED: "Statut du produit modifié",
  PRODUCT_DELETED: "Produit supprimé",
  PROFILE_NAME_UPDATED: "Nom du profil modifié",
  PROFILE_AVATAR_UPDATED: "Photo de profil modifiée",
  PROFILE_PASSWORD_CHANGED: "Mot de passe du profil modifié",
  ADMIN_BRAND_ASSET_UPDATED: "Visuel de marque modifié",
  ADMIN_OFFICIAL_BRANDING_PREPARED: "Branding Admin officiel préparé",
  ADMIN_BRAND_ICON_GENERATED: "Icône générée depuis un logo",
  ADMIN_SETTINGS_UPDATED: "Paramètres modifiés",
  PARTNER_REQUEST_UPDATED: "Demande de partenariat modifiée",
  ADVICE_DELETED: "Conseil supprimé",
  ADVICE_UPDATED: "Conseil modifié",
  ADVICE_CREATED: "Conseil créé",
  ANNOUNCEMENT_DELETED: "Annonce supprimée",
  ANNOUNCEMENT_UPDATED: "Annonce modifiée",
  ANNOUNCEMENT_CREATED: "Annonce créée",
  BANNER_DELETED: "Bannière supprimée",
  BANNER_UPDATED: "Bannière modifiée",
  BANNER_CREATED: "Bannière créée",
  UNIVERSE_DELETED: "Univers supprimé",
  UNIVERSE_UPDATED: "Univers modifié",
  UNIVERSE_CREATED: "Univers créé",
};

const entityNames: Record<string, string> = {
  AdminUser: "Compte utilisateur",
  Product: "Produit",
  Universe: "Univers",
  Banner: "Bannière",
  Announcement: "Annonce",
  Advice: "Conseil",
  Partner: "Partenaire B2B",
  AdminSettings: "Paramètres",
  AdminProfile: "Profil personnel",
  PartnerRequest: "Demande de partenariat",
};

const fieldNames: Record<string, string> = {
  displayName: "Nom affiché",
  contactPhone: "Téléphone de contact",
  contactEmail: "E-mail de contact",
  companyName: "Nom de l'entreprise",
  internalNotes: "Notes internes",
  coverImagePath: "Image de couverture",
  category: "Catégorie",
  content: "Contenu",
  excerpt: "Extrait",
  summary: "Résumé",
  name: "Nom",
  email: "Adresse e-mail",
  role: "Rôle",
  isActive: "Activation du compte",
  description: "Description",
  format: "Format",
  source: "Source",
  barcode: "Code-barres",
  universeId: "Univers",
  status: "Statut",
  title: "Titre",
  slug: "Identifiant URL",
  imageUrl: "Image",
  imagePath: "Image",
  alt: "Description de l'image",
  position: "Position",
  placement: "Emplacement",
  targetUrl: "Lien de destination",
  altText: "Texte alternatif",
};

const statusNames: Record<string, string> = {
  A_VALIDER: "À valider",
  BROUILLON: "Inactif",
  PUBLIE: "Actif",
};

type AuditDetails = Record<string, unknown>;

function readDetails(value: unknown): AuditDetails {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }
  return value as AuditDetails;
}

function changedFields(value: unknown): string[] {
  if (!Array.isArray(value)) return [];

  return value
    .filter((item): item is string =>
      typeof item === "string" &&
      Object.prototype.hasOwnProperty.call(fieldNames, item)
    )
    .map((field) => fieldNames[field]);
}

function getDescription(action: string, details: AuditDetails): string {
  const fields = changedFields(details.changedFields);

  switch (action) {
    case "ADMIN_USER_CREATED": {
      const role = typeof details.role === "string"
        ? accountRoles[details.role]
        : undefined;

      return role
        ? `Un compte ${role} a été créé.`
        : "Un nouveau compte utilisateur a été créé.";
    }

    case "ADMIN_USER_UPDATED":
      return fields.length > 0
        ? `Informations du compte modifiées : ${fields.join(", ")}.`
        : "Les informations du compte ont été modifiées.";

    case "ADMIN_USER_PASSWORD_RESET":
      return "Le mot de passe du compte a été réinitialisé. Sa valeur n'est pas conservée dans l'historique.";

    case "ADMIN_USER_ACTIVATED":
      return "Le compte utilisateur a été activé.";

    case "ADMIN_USER_DEACTIVATED":
      return "Le compte utilisateur a été désactivé.";

    case "ADMIN_USER_DELETED":
    case "ADMIN_USER_REMOVED":
      return "Un compte utilisateur a été supprimé ou retiré.";

    case "UNIVERSE_CREATED":
      return "Un nouvel univers a été créé.";

    case "UNIVERSE_UPDATED":
      return fields.length > 0
        ? `Champs de l'univers modifiés : ${fields.join(", ")}.`
        : "Un univers a été modifié.";

    case "UNIVERSE_DELETED":
      return "Un univers a été supprimé.";
    case "BANNER_CREATED":
      return "Une nouvelle bannière a été créée.";

    case "BANNER_UPDATED":
      return fields.length > 0
        ? `Champs de la bannière modifiés : ${fields.join(", ")}.`
        : "Une bannière a été modifiée.";

    case "BANNER_DELETED":
      return "Une bannière a été supprimée.";
    case "ANNOUNCEMENT_CREATED":
      return "Une nouvelle annonce a été créée.";

    case "ANNOUNCEMENT_UPDATED":
      return fields.length > 0
        ? `Champs de l'annonce modifiés : ${fields.join(", ")}.`
        : "Une annonce a été modifiée.";

    case "ANNOUNCEMENT_DELETED":
      return "Une annonce a été supprimée.";

    case "ADVICE_CREATED":
      return "Un nouveau conseil a été créé.";

    case "ADVICE_UPDATED":
      return fields.length > 0
        ? `Champs du conseil modifiés : ${fields.join(", ")}.`
        : "Un conseil a été modifié.";

    case "ADVICE_DELETED":
      return "Un conseil a été supprimé.";
    case "PARTNER_REQUEST_UPDATED":
      return fields.length > 0
        ? `Demande de partenariat modifiée : ${fields.join(", ")}.`
        : "Une demande de partenariat a été modifiée.";
    case "ADMIN_SETTINGS_UPDATED":
      return fields.length > 0
        ? `Paramètres modifiés : ${fields.join(", ")}.`
        : "Les paramètres généraux ont été enregistrés.";
    case "ADMIN_BRAND_ASSET_UPDATED":
      return "Un logo ou une icône de l'identité visuelle a été enregistré.";
    case "ADMIN_BRAND_ICON_GENERATED":
      return "Une icône a été générée depuis un logo existant.";

    case "ADMIN_OFFICIAL_BRANDING_PREPARED":
      return "Le logo et l'icône Admin officiels ont été générés.";
    case "PROFILE_NAME_UPDATED":
      return "Le nom affiché du profil personnel a été modifié.";
    case "PROFILE_AVATAR_UPDATED":
      return "La photo du profil personnel a été enregistrée.";
    case "PROFILE_PASSWORD_CHANGED":
      return "Le mot de passe du compte personnel a été modifié.";
    case "PRODUCT_CREATED":
      return "Une nouvelle fiche produit a été créée.";

    case "PRODUCT_UPDATED":
      return fields.length > 0
        ? `Champs du produit modifiés : ${fields.join(", ")}.`
        : "La fiche produit a été modifiée.";

    case "PRODUCT_STATUS_CHANGED":
      return "Le statut de visibilité du produit a été modifié.";

    case "PRODUCT_DELETED":
      return "Une fiche produit a été supprimée.";

    default:
      return "Une opération a été enregistrée dans le CMS.";
  }
}

const brandSlotNames: Record<string, string> = {
  b2bLogo: "Logo B2B",
  b2bIcon: "Icône B2B",
  adminLogo: "Logo Admin",
  adminIcon: "Icône Admin",
};
function getAdditionalDetails(
  action: string,
  details: AuditDetails
): string[] {
  const result: string[] = [];

  if (action === "ADMIN_USER_CREATED") {
    const role = typeof details.role === "string"
      ? accountRoles[details.role]
      : undefined;

    if (role) result.push(`Rôle initial : ${role}`);

    if (typeof details.isActive === "boolean") {
      result.push(
        `État initial : ${details.isActive ? "Actif" : "Inactif"}`
      );
    }
  }

  const fields = changedFields(details.changedFields);

  if (fields.length > 0) {
    result.push(`Champs concernés : ${fields.join(", ")}`);
  }

  if (
    action === "PRODUCT_UPDATED" &&
    typeof details.status === "string"
  ) {
    const status = statusNames[details.status];

    if (status) result.push(`Statut au moment de l'action : ${status}`);
  }

  if (action === "PRODUCT_STATUS_CHANGED") {
    // Ces valeurs ne sont affichees que si elles sont connues.
    for (const [key, label] of [
      ["before", "Ancien statut"],
      ["after", "Nouveau statut"],
      ["previousStatus", "Ancien statut"],
      ["newStatus", "Nouveau statut"],
    ]) {
      const value = details[key];

      if (typeof value === "string" && statusNames[value]) {
        result.push(`${label} : ${statusNames[value]}`);
      }
    }
  }

  result.push(...getBeforeAfter(details));

  if (action.startsWith("BANNER_")) {
    if (typeof details.title === "string") {
      result.push(`Titre : ${details.title}`);
    }

    if (typeof details.placement === "string") {
      result.push(`Emplacement : ${details.placement}`);
    }

    if (details.imageChanged === true) {
      result.push("Image de la bannière remplacée");
    }

    if (details.imageAdded === true) {
      result.push("Image ajoutée à la création");
    }
  }
  if (
    action.startsWith("ANNOUNCEMENT_") ||
    action.startsWith("ADVICE_")
  ) {
    if (typeof details.title === "string") {
      result.push(`Titre : ${details.title}`);
    }

    if (typeof details.slug === "string") {
      result.push(`Identifiant URL : ${details.slug}`);
    }

    if (typeof details.category === "string") {
      result.push(`Catégorie : ${details.category}`);
    }

    if (details.imageAdded === true) {
      result.push("Image de couverture ajoutée");
    }

    if (details.imageChanged === true) {
      result.push("Image de couverture remplacée");
    }
  }
  if (action === "PARTNER_REQUEST_UPDATED") {
    if (details.notesChanged === true) {
      result.push("Notes internes : modifiées (contenu confidentiel masqué)");
    }
  }
  if (action === "ADMIN_SETTINGS_UPDATED") {
    if (details.initialized === true) {
      result.push("Configuration générale initialisée");
    }

    if (details.notesChanged === true) {
      result.push("Notes internes modifiées (contenu masqué)");
    }
  }
  if (action === "ADMIN_BRAND_ASSET_UPDATED") {
    const slot = typeof details.slot === "string"
      ? brandSlotNames[details.slot]
      : undefined;

    if (slot) {
      result.push(`Visuel concerné : ${slot}`);
    }

    result.push(
      details.replacedExisting === true
        ? "Ancien visuel remplacé"
        : "Premier visuel ajouté"
    );
  }
  if (action === "ADMIN_BRAND_ICON_GENERATED") {
    const slot = typeof details.slot === "string"
      ? brandSlotNames[details.slot]
      : undefined;

    if (slot) {
      result.push(`Icône concernée : ${slot}`);
    }

    result.push(
      details.replacedExisting === true
        ? "Icône précédente remplacée"
        : "Première icône générée"
    );
  }

  if (action === "ADMIN_OFFICIAL_BRANDING_PREPARED") {
    result.push("Logo Admin officiel généré");
    result.push("Icône Admin officielle générée");
  }
  if (action === "PROFILE_AVATAR_UPDATED") {
    result.push(
      details.replacedExisting === true
        ? "Photo personnelle remplacée"
        : "Première photo personnelle ajoutée"
    );
  }
  return [...new Set(result)];
}

// BIOLANE_AUDIT_BEFORE_AFTER_V24_39C
// Affichage limite aux champs explicitement autorises.
const comparableFields = [
  "displayName",
  "contactPhone",
  "contactEmail",
  "companyName",
  "status",
  "category",
  "content",
  "excerpt",
  "summary",
  "position",
  "placement",
  "targetUrl",
  "altText",
  "title",
  "name",
  "slug",
  "role",
  "description",
  "format",
  "source",
  "barcode",
  "universeId",
] as const;

const partnerStatusNames: Record<string, string> = {
  NOUVELLE: "Nouvelle",
  EN_COURS: "En cours",
  ACCEPTEE: "Acceptée",
  REFUSEE: "Refusée",
};
function formatAuditValue(
  field: string,
  value: string | null
): string {
  if (value === null || value === "") {
    return "Non renseigné";
  }

  const displayValue = field === "role"
    ? accountRoles[value] ?? value
    : field === "status"
      ? partnerStatusNames[value] ?? value
      : value;

  // Evite les cellules trop longues dans le tableau.
  return displayValue.length > 180
    ? `${displayValue.slice(0, 180)}… (valeur abrégée)`
    : displayValue;
}

function getBeforeAfter(details: AuditDetails): string[] {
  const raw = details.changes;

  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return [];
  }

  const changes = raw as Record<string, unknown>;
  const result: string[] = [];

  for (const field of comparableFields) {
    const rawChange = changes[field];

    if (
      !rawChange ||
      typeof rawChange !== "object" ||
      Array.isArray(rawChange)
    ) {
      continue;
    }

    const change = rawChange as Record<string, unknown>;
    const before = change.before;
    const after = change.after;

    if (
      !(typeof before === "string" || before === null) ||
      !(typeof after === "string" || after === null)
    ) {
      continue;
    }

    const label = fieldNames[field] ?? field;

    result.push(
      `${label} : ${formatAuditValue(field, before)} → ${formatAuditValue(field, after)}`
    );
  }

  return result;
}
const cellStyle = {
  padding: "15px 13px",
  textAlign: "left",
  verticalAlign: "top",
  borderBottom: "1px solid #e2e8f0",
} as const;

export default async function AdminHistoryPage() {
  await requireAdminAccess("viewAudit");

  const events = await getBiolaneAdminPrisma()
    .adminAuditLog.findMany({
      // BIOLANE_AUDIT_HIDE_PASSWORD_V24_40O
      // Ne pas afficher les changements de mot de passe.
      where: {
        action: {
          not: "PROFILE_PASSWORD_CHANGED",
        },
      },
      orderBy: [
        { createdAt: "desc" },
        { id: "desc" },
      ],
      take: 100,
      select: {
        id: true,
        actorEmail: true,
        actorRole: true,
        action: true,
        entityType: true,
        entityId: true,
        details: true,
        createdAt: true,
      },
    });

  // BIOLANE_AUDIT_ENTITY_NAMES_V24_40P_B
  // Les noms sont resolus uniquement pour les evenements visibles.
  const productIds = [
    ...new Set(
      events
        .filter((event) => event.entityType === "Product")
        .map((event) => event.entityId)
        .filter((id): id is string => Boolean(id))
    ),
  ];

  const userIds = [
    ...new Set(
      events
        .filter((event) => event.entityType === "AdminUser")
        .map((event) => event.entityId)
        .filter((id): id is string => Boolean(id))
    ),
  ];

  const prisma = getBiolaneAdminPrisma();

  const products = productIds.length
    ? await prisma.product.findMany({
        where: { id: { in: productIds } },
        select: { id: true, name: true },
      })
    : [];

  const users = userIds.length
    ? await prisma.adminUser.findMany({
        where: { id: { in: userIds } },
        select: { id: true, name: true },
      })
    : [];

  const entityDisplayNames = new Map<string, string>();

  for (const product of products) {
    if (product.name.trim()) {
      entityDisplayNames.set(
        `Product:${product.id}`,
        product.name
      );
    }
  }

  for (const user of users) {
    if (user.name.trim()) {
      entityDisplayNames.set(
        `AdminUser:${user.id}`,
        user.name
      );
    }
  }

  return (
    <main
      style={{
        maxWidth: 1350,
        margin: "0 auto",
        padding: "28px 22px 80px",
        color: "#172033",
      }}
    >
      <header style={{ marginBottom: 26 }}>
        <h1 style={{ margin: "0 0 10px", fontSize: 30 }}>
          Historique des activités
        </h1>

        <p style={{ color: "#64748b", lineHeight: 1.7 }}>
          Consultez les opérations effectuées dans le CMS Biolane
          Tunisie et les informations disponibles sur chaque changement.
        </p>
      </header>

      <section
        style={{
          background: "#fff",
          border: "1px solid #e2e8f0",
          borderRadius: 15,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            padding: "18px 20px",
            borderBottom: "1px solid #e2e8f0",
          }}
        >
          <strong>Derniers événements ({events.length})</strong>
          <p
            style={{
              color: "#64748b",
              fontSize: 13,
              margin: "6px 0 0",
            }}
          >
            Affichage des 100 opérations les plus récentes.
            Les détails disponibles dépendent de chaque opération.
          </p>
        </div>

        {events.length === 0 ? (
          <div style={{ padding: 30, color: "#64748b" }}>
            Aucun événement enregistré pour le moment.
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                fontSize: 13,
                minWidth: 900,
              }}
            >
              <thead style={{ background: "#f8fafc" }}>
                <tr>
                  <th style={cellStyle}>Date</th>
                  <th style={cellStyle}>Auteur</th>
                  <th style={cellStyle}>Action et explication</th>
                  <th style={cellStyle}>Élément concerné</th>
                </tr>
              </thead>

              <tbody>
                {events.map((event) => {
                  const details = readDetails(event.details);
                  const additional = getAdditionalDetails(
                    event.action,
                    details
                  );

                  const date = event.createdAt.toLocaleString(
                    "fr-FR",
                    {
                      timeZone: "Africa/Tunis",
                      day: "2-digit",
                      month: "2-digit",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                      second: "2-digit",
                      hour12: false,
                    }
                  );

                  return (
                    <tr key={event.id}>
                      <td
                        style={{
                          ...cellStyle,
                          whiteSpace: "nowrap",
                        }}
                      >
                        {date}
                        <div style={{ color: "#64748b", fontSize: 11 }}>
                          Heure de Tunis
                        </div>
                      </td>

                      <td style={cellStyle}>
                        <strong>
                          {roleNames[event.actorRole] ??
                            event.actorRole}
                        </strong>
                        <div
                          style={{
                            color: "#64748b",
                            marginTop: 5,
                            overflowWrap: "anywhere",
                          }}
                        >
                          {event.actorEmail}
                        </div>
                      </td>

                      <td style={{ ...cellStyle, minWidth: 300 }}>
                        <strong style={{ color: "#103b5d" }}>
                          {actionNames[event.action] ??
                            "Opération enregistrée"}
                        </strong>

                        <p
                          style={{
                            margin: "7px 0",
                            color: "#475569",
                            lineHeight: 1.6,
                          }}
                        >
                          {getDescription(event.action, details)}
                        </p>

                        {additional.length > 0 && (
                          <details
                            style={{
                              marginTop: 10,
                              borderTop: "1px solid #edf2f7",
                              paddingTop: 9,
                            }}
                          >
                            <summary
                              style={{
                                cursor: "pointer",
                                color: "#1464a0",
                                fontWeight: 600,
                              }}
                            >
                              Voir les détails
                            </summary>

                            <ul
                              style={{
                                margin: "10px 0 0",
                                paddingLeft: 20,
                                lineHeight: 1.8,
                                color: "#475569",
                              }}
                            >
                              {additional.map((item) => (
                                <li key={item}>{item}</li>
                              ))}
                            </ul>
                          </details>
                        )}
                      </td>

                      <td style={cellStyle}>
                        <strong>
                          {entityNames[event.entityType] ??
                            "Élément du CMS"}
                        </strong>

                        {event.entityId && (
                          <div
                            style={{
                              color: "#64748b",
                              marginTop: 6,
                              overflowWrap: "anywhere",
                              fontSize: 12,
                            }}
                          >
                            {entityDisplayNames.get(`${event.entityType}:${event.entityId}`) && (
                              <>
                                <strong>
                                  {entityDisplayNames.get(
                                    `${event.entityType}:${event.entityId}`
                                  )}
                                </strong>
                                {" · "}
                              </>
                            )}
                            Référence : {event.entityId}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <p
        style={{
          marginTop: 18,
          color: "#64748b",
          fontSize: 13,
          lineHeight: 1.7,
        }}
      >
        Les valeurs précédentes non enregistrées ne peuvent pas
        être reconstituées. Les informations sensibles,
        notamment les mots de passe, ne sont jamais affichées.
      </p>
    </main>
  );
}