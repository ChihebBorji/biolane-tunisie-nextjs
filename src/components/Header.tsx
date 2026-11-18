import Link from "next/link";

export default function Header() {
  return (
    <header className="header">
      <div className="container nav">
        <Link href="/" className="brand">
          <img
            src="/images/Brand/biolane-horizontal.png"
            alt="Biolane Tunisie"
            className="brand-logo"
          />
        </Link>
        <details className="biolane-mobile-menu">
          <summary aria-label="Ouvrir la navigation">Menu</summary>
          <nav className="biolane-mobile-links" aria-label="Navigation mobile">
            <Link href="/">Accueil</Link>
            <Link href="/#univers">Nos gammes</Link>
            <Link href="/catalogue">Catalogue</Link>
            <Link href="/evenements">&Eacute;v&eacute;nements</Link>
            <Link href="/conseils">Conseils &amp; expertise</Link>
            <Link href="/ressources-pro">Ressources Pro</Link>
            <Link href="/devenir-partenaire" className="biolane-mobile-cta">Devenir partenaire</Link>
          </nav>
        </details>
        <nav className="navlinks">
          <Link href="/">Accueil</Link>
          <Link href="/#univers">Nos gammes</Link>
          <Link href="/catalogue">Catalogue</Link>
          <Link href="/devenir-partenaire">
            Devenir partenaire
          </Link>
        </nav>

        <Link className="navcta" href="/devenir-partenaire">
          Contact commercial ↗
        </Link>
      </div>
    </header>
  );
}
