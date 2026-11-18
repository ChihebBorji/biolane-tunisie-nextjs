"use client";

import { FormEvent, useState } from "react";

type FormState = "idle" | "sending" | "success" | "error";

export default function Partenaire() {
  const [status, setStatus] = useState<FormState>("idle");
  const [feedback, setFeedback] = useState("");

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    if (!form.reportValidity()) return;
    setStatus("sending");
    setFeedback("");
    const data = Object.fromEntries(new FormData(form).entries());
    // BIOLANE_PARTENARIAT_VALIDATION_V2: vérifier avant l'appel réseau.
    const telephone = String(data.telephone || "").replace(/[\s.()-]/g, "");
    const numeroNational = telephone.startsWith("+216") ? telephone.slice(4) :
      telephone.startsWith("00216") ? telephone.slice(5) : telephone;
    if (!/^\d{8}$/.test(numeroNational)) {
      setStatus("error");
      setFeedback("Téléphone tunisien invalide : 8 chiffres ou +216 suivi de 8 chiffres.");
      return;
    }
    try {

      const response = await fetch("/api/partenariat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Envoi impossible.");
      setStatus("success");
      setFeedback("Votre demande a été transmise à notre équipe commerciale.");
      form.reset();
    } catch (error) {
      setStatus("error");
      setFeedback(error instanceof Error ? error.message : "Une erreur est survenue.");
    }
  }

  return (
    <main className="container section partner-page">
      <p className="eyebrow">PARTENARIAT PROFESSIONNEL</p>
      <h1>Devenons partenaires</h1>
      <p className="lead">Vous êtes pharmacien ou parapharmacien en Tunisie ? Contactez l'équipe commerciale Biolane.</p>
      <div className="partnership">
        <div className="partner-intro">
          <h2>Un accompagnement pour votre établissement</h2>
          <p>Présentez-nous votre activité et vos besoins. Notre équipe pourra étudier votre demande de partenariat.</p>
          <div className="partner-benefits">
            <p><strong>01.</strong> Découvrir les gammes Biolane</p>
            <p><strong>02.</strong> Échanger avec le service commercial</p>
            <p><strong>03.</strong> Obtenir des informations adaptées à votre activité</p>
          </div>
          <p className="muted">Les informations commerciales et les produits disponibles restent à confirmer auprès de l'équipe Biolane Tunisie.</p>
        </div>
        <form className="partner-form" onSubmit={submit} noValidate={false}>
          <h2>Demande de partenariat</h2>
          <p>Les champs marqués * sont obligatoires.</p>
          <div className="partner-row">
            <label>Type d'établissement *
              <select name="type" required defaultValue="">
                <option value="" disabled>Choisir</option>
                <option value="Pharmacie">Pharmacie</option>
                <option value="Parapharmacie">Parapharmacie</option>
                <option value="Autre établissement">Autre établissement</option>
              </select>
            </label>
            <label>Gouvernorat *
              <select name="gouvernorat" required defaultValue="">
                <option value="" disabled>Sélectionner</option>
                {[
                  "Ariana","Béja","Ben Arous","Bizerte","Gabès","Gafsa","Jendouba","Kairouan","Kasserine","Kébili","Le Kef","Mahdia","La Manouba","Médenine","Monastir","Nabeul","Sfax","Sidi Bouzid","Siliana","Sousse","Tataouine","Tozeur","Tunis","Zaghouan"
                ].map((g) => <option key={g} value={g}>{g}</option>)}
              </select>
            </label>
          </div>
          <label>Nom de l'établissement *
            <input name="etablissement" required maxLength={120} autoComplete="organization" placeholder="Nom de votre pharmacie ou parapharmacie" />
          </label>
          <div className="partner-row">
            <label>Nom du responsable *
              <input name="responsable" required maxLength={120} autoComplete="name" placeholder="Nom et prénom" />
            </label>
            <label>Ville *
              <input name="ville" required maxLength={100} autoComplete="address-level2" placeholder="Ville" />
            </label>
          </div>
          <div className="partner-row">
            <label>Téléphone *
              <input name="telephone" required minLength={8} maxLength={20} inputMode="tel" autoComplete="tel" placeholder="Ex. 20123456 ou +21620123456" />
            </label>
            <label>E-mail professionnel *
              <input name="email" required type="email" maxLength={160} autoComplete="email" placeholder="nom@etablissement.tn" />
            </label>
          </div>
          <label>Votre message
            <textarea name="message" maxLength={2000} rows={4} placeholder="Présentez-nous votre besoin (facultatif)" />
          </label>
          <label className="partner-consent">
            <input type="checkbox" name="consentement" value="oui" required />
            <span>J'accepte que mes informations soient utilisées pour donner suite à cette demande professionnelle. *</span>
          </label>
          <div className="partner-honeypot" aria-hidden="true">
            <label>Ne pas remplir ce champ <input name="site_web" tabIndex={-1} autoComplete="off" /></label>
          </div>
          <button type="submit" className="button partner-submit" disabled={status === "sending"}>
            {status === "sending" ? "Envoi en cours…" : "Envoyer ma demande →"}
          </button>
          {feedback && <p role="status" aria-live="polite" className={status === "success" ? "partner-message ok" : "partner-message error"}>{feedback}</p>}
          <small>Vos données ne sont destinées qu'au traitement de votre demande. Une politique de confidentialité complète devra être validée avant la publication.</small>
        </form>
      </div>
    </main>
  );
}
