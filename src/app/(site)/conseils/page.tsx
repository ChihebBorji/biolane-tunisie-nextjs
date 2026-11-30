import Link from "next/link";

export const metadata = {
  title: "Conseils & Expertise | Biolane Tunisie",
  description: "Les thématiques de conseil et d'expertise de Biolane Tunisie pour les professionnels de santé."
};

const sujets = [
  { titre: "Comprendre la peau du nourrisson", univers: "Conseils professionnels" },
  { titre: "Peaux à tendance atopique : comprendre et accompagner", univers: "Expertise" },
  { titre: "La naturalité au cœur de notre démarche", univers: "Naturalité" }
];

export default function ConseilsPage() {
  return (
    <main>
      <section className="universe-hero" style={{background:"linear-gradient(120deg,#eaf7fc,#fff)"}}>
        <div className="container">
          <p className="eyebrow">BIOLANE TUNISIE · RESSOURCES ÉDITORIALES</p>
          <h1>Conseils &amp; Expertise</h1>
          <p className="lead">Des thématiques utiles pour les professionnels de santé. Les articles détaillés seront publiés après validation éditoriale et réglementaire.</p>
        </div>
      </section>
      <section className="container section">
        <h2>Sujets à découvrir</h2>
        <div className="biolane-advice-grid">
          {sujets.map((s) => (
            <article key={s.titre} className="biolane-advice-card">
              <div className="biolane-advice-content">
                <span className="biolane-advice-tag">{s.univers}</span>
                <h3>{s.titre}</h3>
                <p>Contenu en préparation. Aucune publication définitive pour le moment.</p>
              </div>
            </article>
          ))}
        </div>
        <p className="muted" style={{marginTop:32}}>Vous souhaitez en savoir davantage sur les gammes Biolane ?</p>
        <Link className="button" href="/catalogue">Voir notre catalogue →</Link>
      </section>
    </main>
  );
}