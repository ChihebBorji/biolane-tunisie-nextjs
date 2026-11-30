import Header from "@/components/Header";

export default function SiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <Header />
      {children}
<footer className="footer biolane-footer-v1">
  <div className="container">
    <div className="bf-main">
      <div className="bf-intro">
        <a className="bf-logo-link" href="/" aria-label="Biolane Tunisie - Accueil">
          <img className="bf-logo" src="/images/Brand/biolane-horizontal.png" alt="Biolane" />
        </a>
        <p>Et la vie commence bien&hellip;</p>
        <span className="bf-caption">L&apos;univers de la douceur et du soin, au service des professionnels en Tunisie.</span>
      </div>
      <nav className="bf-links" aria-label="Navigation du pied de page">
        <h2>Navigation</h2>
        <a href="/">Accueil</a>
        <a href="/catalogue">Catalogue</a>
        <a href="/evenements">&Eacute;v&eacute;nements</a>
        <a href="/conseils">Conseils &amp; expertise</a>
        <a href="/devenir-partenaire">Devenir partenaire</a>
      </nav>
      <nav className="bf-links" aria-label="Univers Biolane">
        <h2>Nos gammes</h2>
        <a href="/univers/atopique"><i className="bf-dot" style={{background:'#AEC4D1'}} />Peaux &agrave; tendance atopique</a>
        <a href="/univers/bain"><i className="bf-dot" style={{background:'#7BAED1'}} />Le Bain</a>
        <a href="/univers/soin"><i className="bf-dot" style={{background:'#55B7B3'}} />Soin</a>
        <a href="/univers/toilette"><i className="bf-dot" style={{background:'#E99283'}} />Toilette</a>
        <a href="/univers/change"><i className="bf-dot" style={{background:'#F8D950'}} />Le Change</a>
      </nav>
      <div className="bf-links bf-contact">
        <h2>Espace professionnel</h2>
        <a href="/ressources-pro">Ressources Pro</a>
        <a href="/devenir-partenaire">Contact commercial</a>
        <p>Vous &ecirc;tes pharmacien ou parapharmacien ? &Eacute;changeons sur vos besoins.</p>
        <a className="bf-cta" href="/devenir-partenaire">Contacter notre &eacute;quipe <span aria-hidden="true">&rarr;</span></a>
      </div>
    </div>
    <div className="bf-bottom">
      <span>Biolane Tunisie &middot; Site professionnel en pr&eacute;paration</span>
      <span>Informations et r&eacute;f&eacute;rences &agrave; valider avant publication.</span>
    </div>
  </div>
</footer>
    </>
  );
}