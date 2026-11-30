import { NextRequest, NextResponse } from "next/server";
import {
  partnerDatabaseIntakeEnabled,
  saveValidatedPartnerRequest,
} from "@/lib/partner-request-intake";

export const runtime = "nodejs";

const MAX_REQUEST_BYTES = 12_000;
const limit = new Map<string, { count: number; reset: number }>();
const required = ["type", "etablissement", "responsable", "ville", "gouvernorat", "telephone", "email"] as const;
const allowedTypes = new Set(["Pharmacie", "Parapharmacie", "Autre établissement"]);
const allowedGovernorates = new Set([
  "Ariana","Béja","Ben Arous","Bizerte","Gabès","Gafsa","Jendouba","Kairouan","Kasserine","Kébili","Le Kef","Mahdia","La Manouba","Médenine","Monastir","Nabeul","Sfax","Sidi Bouzid","Siliana","Sousse","Tataouine","Tozeur","Tunis","Zaghouan"
]);

function clean(value: unknown, max: number) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (origin && origin !== request.nextUrl.origin) {
    return NextResponse.json({ message: "Origine non autorisée." }, { status: 403 });
  }

  const contentType = request.headers.get("content-type") || "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return NextResponse.json({ message: "Format non autorisé." }, { status: 415 });
  }
  if (Number(request.headers.get("content-length") || 0) > MAX_REQUEST_BYTES) {
    return NextResponse.json({ message: "Demande trop volumineuse." }, { status: 413 });
  }
  let payload: Record<string, unknown>;
  try {
    const raw = await request.text();
    if (raw.length > MAX_REQUEST_BYTES) return NextResponse.json({ message: "Demande trop volumineuse." }, { status: 413 });
    payload = JSON.parse(raw);
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) throw new Error("invalid");
  } catch {
    return NextResponse.json({ message: "Données invalides." }, { status: 400 });
  }

  if (clean(payload.site_web, 100)) {
    return NextResponse.json({ message: "Votre demande ne peut pas être traitée." }, { status: 400 });
  }
  if (payload.consentement !== "oui") {
    return NextResponse.json({ message: "Veuillez accepter le traitement des données pour cette demande." }, { status: 400 });
  }
  const data = {
    type: clean(payload.type, 50),
    etablissement: clean(payload.etablissement, 120),
    responsable: clean(payload.responsable, 120),
    ville: clean(payload.ville, 100),
    gouvernorat: clean(payload.gouvernorat, 50),
    telephone: clean(payload.telephone, 20),
    email: clean(payload.email, 160),
    message: clean(payload.message, 2000),
  };
  if (required.some((field) => !data[field]) || !allowedTypes.has(data.type) || !allowedGovernorates.has(data.gouvernorat)) {
    return NextResponse.json({ message: "Veuillez compléter correctement les champs obligatoires." }, { status: 400 });
  }
  // BIOLANE_PARTENARIAT_VALIDATION_V2
  const numero = data.telephone.replace(/[\s.()-]/g, "");
  const national = numero.startsWith("+216") ? numero.slice(4) :
    numero.startsWith("00216") ? numero.slice(5) : numero;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
    return NextResponse.json({ message: "Adresse e-mail invalide." }, { status: 400 });
  }
  if (!/^\d{8}$/.test(national)) {
    return NextResponse.json({ message: "Téléphone tunisien invalide : saisissez 8 chiffres ou +216 suivi de 8 chiffres." }, { status: 400 });
  }
  data.telephone = "+216" + national;

  // Mode PostgreSQL explicitement active uniquement.
  // Ce chemin n'envoie aucun e-mail Resend.
  if (partnerDatabaseIntakeEnabled()) {
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      "local";

    const now = Date.now();
    const rate = limit.get(ip);

    if (rate && rate.reset > now && rate.count >= 3) {
      return NextResponse.json(
        { message: "Trop de demandes. Réessayez plus tard." },
        { status: 429 }
      );
    }

    if (!rate || rate.reset <= now) {
      limit.set(ip, {
        count: 1,
        reset: now + 60 * 60 * 1000,
      });
    } else {
      rate.count += 1;
    }

    try {
      await saveValidatedPartnerRequest(data);

      return NextResponse.json(
        { ok: true },
        { status: 200 }
      );
    } catch {
      console.error("Enregistrement partenaire indisponible.");

      return NextResponse.json(
        {
          message:
            "La demande n'a pas pu être enregistrée. Réessayez plus tard.",
        },
        { status: 503 }
      );
    }
  }
  // Aucun envoi avant la configuration d'une adresse professionnelle approuvée.
  const key = process.env.RESEND_API_KEY;
  const destination = process.env.PARTNERSHIP_TO_EMAIL;
  const sender = process.env.PARTNERSHIP_FROM_EMAIL;
  if (!key || !destination || !sender) {
    return NextResponse.json({ message: "Le formulaire n'est pas encore activé. Aucune demande n'a été envoyée." }, { status: 503 });
  }
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const now = Date.now();
  const rate = limit.get(ip);
  if (rate && rate.reset > now && rate.count >= 3) {
    return NextResponse.json({ message: "Trop de demandes. Réessayez plus tard." }, { status: 429 });
  }
  if (!rate || rate.reset <= now) limit.set(ip, { count: 1, reset: now + 60 * 60 * 1000 });
  else rate.count += 1;

  const body = [
    "Nouvelle demande de partenariat Biolane Tunisie", "",
    `Type : ${data.type}`, `Établissement : ${data.etablissement}`,
    `Responsable : ${data.responsable}`, `Ville : ${data.ville}`,
    `Gouvernorat : ${data.gouvernorat}`, `Téléphone : ${data.telephone}`,
    `E-mail : ${data.email}`, `Message : ${data.message || "Non précisé"}`,
    "", "Consentement au traitement de la demande : oui"
  ].join("\n");

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: sender,
        to: [destination],
        reply_to: [data.email],
        subject: "Nouvelle demande de partenariat - Biolane Tunisie",
        text: body,
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) {
      console.error("Partnership mail provider error, status:", response.status);
      return NextResponse.json({ message: "L'envoi n'a pas abouti. Veuillez réessayer plus tard." }, { status: 502 });
    }
    return NextResponse.json({ ok: true }, { status: 200 });
  } catch {
    return NextResponse.json({ message: "Le service d'envoi est momentanément indisponible." }, { status: 502 });
  }
}
