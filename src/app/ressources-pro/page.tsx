import Link from "next/link";

export const metadata = {
  title: "Ressources professionnelles | Biolane Tunisie",
  description: "Catalogue, conseils et informations destinés aux professionnels partenaires de Biolane Tunisie."
};

export default function RessourcesProPage() {
  return (
    <main>
      <section className="universe-hero" style={{background:"linear-gradient(115deg,#e8f6fc,#fff)"}}>
        <div className="container">
          <p className="eyebrow">BIOLANE TUNISIE · ESPACE PROFESSIONNEL</p>
          <h1>Ressources Pro</h1>
          <p className="lead">Des informations pour accompagner votre activité en pharmacie et en parapharmacie.</p>
        </div>
      </section>
      <section className="container section">
        <h2>Vos accès rapides</h2>
        <div className="biolane-pro-grid" style={{marginTop:24}}>
          <Link href="/catalogue" className="biolane-pro-card"><span className="biolane-pro-icon">▤</span><strong>Catalogue produits</strong><small>Parcourir les références et les univers Biolane.</small><span className="biolane-pro-cta">Voir le catalogue →</span></Link>
          <article className="biolane-pro-card"><span className="biolane-pro-icon">◇</span><strong>Documents professionnels</strong><small>Fiches techniques, argumentaires et supports officiels à intégrer après validation.</small><span className="biolane-pro-cta">Documents à venir</span></article>
          <Link href="/conseils" className="biolane-pro-card"><span className="biolane-pro-icon">✧</span><strong>Conseils &amp; expertise</strong><small>Découvrir les thématiques éditoriales en préparation.</small><span className="biolane-pro-cta">Voir les sujets →</span></Link>
          <Link href="/devenir-partenaire" className="biolane-pro-card"><span className="biolane-pro-icon">☏</span><strong>Service commercial</strong><small>Prendre contact avec l'équipe Biolane Tunisie.</small><span className="biolane-pro-cta">Contacter l'équipe →</span></Link>
        </div>
        <p className="muted" style={{marginTop:30}}>Les documents et supports professionnels ne sont pas encore disponibles au téléchargement. Leur publication dépendra de la validation de l'équipe Biolane.</p>
      </section>
    </main>
  );
}