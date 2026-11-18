import Link from "next/link";
import ProductCard from "@/components/ProductCard";
import {getProducts,univers} from "@/lib/catalogue";
export default async function Home(){const products=(await getProducts()).slice(0,5);const universeProducts = await getProducts(); return <main>
<section className="hero"><div className="container hero-inner"><div><p className="eyebrow">PARTENAIRE DES PROFESSIONNELS DE SANTÉ</p><h1>L’expertise <b>Biolane</b><br/>au service des <em>professionnels</em></h1><p className="lead">L’univers de la douceur et du soin pour les tout-petits, pensé pour les pharmacies et parapharmacies en Tunisie.</p><div className="actions"><Link className="button" href="/#univers">Découvrir nos gammes →</Link><Link className="button outline" href="/catalogue">Accéder au catalogue</Link></div></div><div className="hero-photo"><img src="/images/Brand/hero-biolane.png" alt="Une maman avec son bébé" /></div></div></section>
<section className="container pillars"><div><b>♡ Douceur</b><p>Des soins pour accompagner les familles.</p></div><div><b>✧ Naturalité</b><p>Des formules et des gestes respectueux.</p></div><div><b>✚ Expertise</b><p>La confiance au cœur de la relation professionnelle.</p></div></section>
<section id="univers" className="container section">
  <p className="eyebrow center">NOS GAMMES</p>
  <h2 className="center">Des solutions adaptees a chaque besoin des tout-petits</h2>
  <div className="universe-grid">
    {univers.map((u) => {
      const preview = universeProducts.find((p) => p.univers === u.slug && p.images?.[0]?.url);
      return (
        <Link href={`/univers/${u.slug}`} key={u.slug} className="universe-card" style={{ background: u.fond, borderColor: u.couleur }}>
          <span className="universe-round" style={{ background: u.couleur }} aria-hidden="true" />
          <div className="universe-packshot">
            {preview?.images?.[0]?.url ? (
              <img src={preview.images[0].url} alt={`Produit Biolane - ${u.nom}`} loading="lazy" />
            ) : (
              <span className="universe-no-image">Visuel a venir</span>
            )}
          </div>
          <div className="universe-info">
            <h3>{u.nom}</h3>
            <p>Decouvrir les soins de cet univers</p>
            <span className="universe-cta">Decouvrir la gamme →</span>
          </div>
        </Link>
      );
    })}
  </div>
</section>
{/* BIOLANE_EVENT_HOME_V1 */}
<section className="biolane-events" aria-labelledby="events-title">
  <div className="container biolane-events-layout">
    <div className="biolane-events-intro">
      <span className="biolane-events-kicker">NOS ÉVÉNEMENTS</span>
      <h2 id="events-title">Biolane au plus près des professionnels en Tunisie</h2>
      <p>Congrès, salons et rencontres autour de la santé et du bien-être des tout-petits. Retrouvez ici les prochains rendez-vous confirmés.</p>
      <div className="biolane-events-actions">
        <Link href="/evenements" className="biolane-events-button">Découvrir les événements <span aria-hidden="true">→</span></Link>
        <Link href="/devenir-partenaire" className="biolane-events-textlink">Contacter notre équipe <span aria-hidden="true">â†—</span></Link>
      </div>
    </div>
    <div className="biolane-events-display" aria-label="Illustration graphique d'un espace de rencontre Biolane">
      <div className="biolane-events-halo" aria-hidden="true" />
      <div className="biolane-events-stage" aria-hidden="true">
        <div className="biolane-events-stagehead"><span className="biolane-events-leaf">âœ¦</span> Biolane</div>
        <div className="biolane-events-stagebody">
          <div className="biolane-events-booth-card"><span>PARTAGE</span><b>Expertise</b></div>
          <div className="biolane-events-booth-card"><span>ÉCHANGES</span><b>Partenariat</b></div>
        </div>
        <div className="biolane-events-people"><i /><i /><i /><i /></div>
      </div>
      <span className="biolane-events-artnote">Visuel illustratif Â· événements à confirmer</span>
    </div>
    <div className="biolane-events-types">
      <div><span className="biolane-events-icon" aria-hidden="true">▣</span><strong>Congrès et salons</strong><small>Échanger avec les professionnels</small></div>
      <div><span className="biolane-events-icon" aria-hidden="true">â—Ž</span><strong>Rencontres experts</strong><small>Partager les bonnes pratiques</small></div>
      <div><span className="biolane-events-icon" aria-hidden="true">✧</span><strong>Formations</strong><small>Découvrir et approfondir</small></div>
    </div>
  </div>
</section>
<section className="container section"><div className="heading-row"><div><p className="eyebrow">NOS RÉFÉRENCES</p><h2>Découvrir les produits Biolane</h2></div><Link href="/catalogue">Voir tout le catalogue →</Link></div><div className="products-grid">{products.map(p=><ProductCard key={p.id} product={p}/>)}</div></section>

{/* BIOLANE_CONSEILS_HOME_V1 */}
<section className="biolane-advice" aria-labelledby="biolane-advice-title">
  <div className="container">
    <div className="biolane-advice-heading">
      <div>
        <p className="eyebrow">CONSEILS &amp; EXPERTISE</p>
        <h2 id="biolane-advice-title">Nos conseils pour accompagner les tout-petits</h2>
        <p className="biolane-advice-subtitle">Des sujets utiles aux professionnels de santé. Les contenus détaillés seront publiés après validation.</p>
      </div>
      <Link className="biolane-advice-all" href="/conseils">Voir les sujets <span aria-hidden="true">→</span></Link>
    </div>
    <div className="biolane-advice-grid">
      <Link className="biolane-advice-card" href="/conseils">
        <div className="biolane-advice-visual biolane-advice-blue" aria-hidden="true">
          <span className="biolane-advice-shape shape-a" />
          <span className="biolane-advice-shape shape-b" />
          <span className="biolane-advice-symbol">♡</span>
        </div>
        <div className="biolane-advice-content">
          <span className="biolane-advice-tag">CONSEILS PRO</span>
          <h3>Comprendre la peau du nourrisson</h3>
          <p>Un thème essentiel pour accompagner les familles au quotidien.</p>
          <span className="biolane-advice-read">Sujet en préparation <span aria-hidden="true">→</span></span>
        </div>
      </Link>
      <Link className="biolane-advice-card" href="/conseils">
        <div className="biolane-advice-visual biolane-advice-navy" aria-hidden="true">
          <span className="biolane-advice-shape shape-a" />
          <span className="biolane-advice-shape shape-b" />
          <span className="biolane-advice-symbol">✦</span>
        </div>
        <div className="biolane-advice-content">
          <span className="biolane-advice-tag">EXPERTISE</span>
          <h3>Peaux à tendance atopique : comprendre et accompagner</h3>
          <p>Une thématique dédiée aux besoins des peaux fragiles.</p>
          <span className="biolane-advice-read">Sujet en préparation <span aria-hidden="true">→</span></span>
        </div>
      </Link>
      <Link className="biolane-advice-card" href="/conseils">
        <div className="biolane-advice-visual biolane-advice-mint" aria-hidden="true">
          <span className="biolane-advice-shape shape-a" />
          <span className="biolane-advice-shape shape-b" />
          <span className="biolane-advice-symbol">✿</span>
        </div>
        <div className="biolane-advice-content">
          <span className="biolane-advice-tag">NATURALITÉ</span>
          <h3>La naturalité au cœur de notre démarche</h3>
          <p>Une rubrique pour présenter les engagements officiellement validés.</p>
          <span className="biolane-advice-read">Sujet en préparation <span aria-hidden="true">→</span></span>
        </div>
      </Link>
    </div>
  </div>
</section>

{/* BIOLANE_RESSOURCES_HOME_V1 */}
<section className="biolane-pro" id="ressources-pro" aria-labelledby="biolane-pro-title">
  <div className="container biolane-pro-layout">
    <div className="biolane-pro-intro">
      <p className="eyebrow">ESPACE PROFESSIONNEL</p>
      <h2 id="biolane-pro-title">Des ressources d&eacute;di&eacute;es pour vous accompagner</h2>
      <p>Retrouvez les informations utiles &agrave; votre activit&eacute; et les outils mis &agrave; disposition des professionnels.</p>
      <Link href="/ressources-pro" className="biolane-pro-textlink">Explorer les ressources <span aria-hidden="true">&rarr;</span></Link>
    </div>
    <div className="biolane-pro-grid">
      <Link href="/catalogue" className="biolane-pro-card">
        <span className="biolane-pro-icon" aria-hidden="true">▤</span>
        <strong>Catalogue produits</strong>
        <small>D&eacute;couvrir nos r&eacute;f&eacute;rences et univers</small>
        <span className="biolane-pro-cta">Consulter <span aria-hidden="true">&rarr;</span></span>
      </Link>
      <Link href="/ressources-pro" className="biolane-pro-card">
        <span className="biolane-pro-icon" aria-hidden="true">◇</span>
        <strong>Documents professionnels</strong>
        <small>Argumentaires et fiches &agrave; venir</small>
        <span className="biolane-pro-cta">En savoir plus <span aria-hidden="true">&rarr;</span></span>
      </Link>
      <Link href="/conseils" className="biolane-pro-card">
        <span className="biolane-pro-icon" aria-hidden="true">✧</span>
        <strong>Conseils &amp; expertise</strong>
        <small>Th&eacute;matiques pour les professionnels</small>
        <span className="biolane-pro-cta">D&eacute;couvrir <span aria-hidden="true">&rarr;</span></span>
      </Link>
      <Link href="/devenir-partenaire" className="biolane-pro-card">
        <span className="biolane-pro-icon" aria-hidden="true">☏</span>
        <strong>Service commercial</strong>
        <small>Un accompagnement pour votre &eacute;tablissement</small>
        <span className="biolane-pro-cta">Nous contacter <span aria-hidden="true">&rarr;</span></span>
      </Link>
    </div>
  </div>
</section>
<section className="biolane-partner-home" aria-labelledby="biolane-partner-title">
  <div className="container biolane-partner-inner">
    <div className="biolane-partner-copy">
      <p>BIOLANE TUNISIE &middot; PARTENARIAT</p>
      <h2 id="biolane-partner-title">Devenons partenaires pour le bien-&ecirc;tre des tout-petits</h2>
      <span>Vous &ecirc;tes pharmacien ou parapharmacien ? &Eacute;changeons sur vos besoins.</span>
    </div>
    <Link href="/devenir-partenaire" className="biolane-partner-button">Contacter notre &eacute;quipe <span aria-hidden="true">&rarr;</span></Link>
  </div>
</section>
</main>}

