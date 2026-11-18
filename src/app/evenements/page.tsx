import Link from "next/link";

export const metadata = {
  title: "Événements professionnels | Biolane Tunisie",
  description: "Découvrez les rencontres, salons et formations professionnels de Biolane Tunisie."
};

export default function EvenementsPage() {
  return (
    <main>
      <section className="universe-hero" style={{background:"linear-gradient(110deg,#e8f7fc,#ffffff)"}}>
        <div className="container">
          <p className="eyebrow">BIOLANE TUNISIE Â· PROFESSIONNELS</p>
          <h1>Nos événements professionnels</h1>
          <p className="lead">Congrès, salons, rencontres et formations : les prochaines dates seront publiées ici après confirmation par notre équipe.</p>
          <Link href="/devenir-partenaire" className="button">Contacter notre équipe →</Link>
        </div>
      </section>
      <section className="container section">
        <p className="eyebrow">PROGRAMME</p>
        <h2>Prochains événements</h2>
        <div style={{background:"#f0f8fc",borderRadius:20,padding:"30px",color:"#173955"}}>
          Aucun événement confirmé n'est publié pour le moment.
        </div>
        <p className="muted" style={{marginTop:24}}>Vous souhaitez organiser une rencontre avec Biolane Tunisie ?</p>
        <Link href="/devenir-partenaire" className="button">Devenir partenaire →</Link>
      </section>
    </main>
  );
}