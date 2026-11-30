"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

type Product = {
  id: string;
  nom: string;
  slug: string;
  barcode: string;
  univers: string;
  format: string;
  statut: string;
};

type Props = {
  products: Product[];
};

const universeLabels: Record<string, string> = {
  atopique: "Peaux atopiques",
  bain: "Bain",
  soin: "Soin",
  toilette: "Toilette",
  change: "Change",
};

const statusLabels: Record<string, string> = {
  a_valider: "À valider",
  brouillon: "Inactif",
  publie: "Actif",
};

export default function AdminProductsTable({ products }: Props) {
  const [search, setSearch] = useState("");
  const [barcodeSearch, setBarcodeSearch] = useState("");
  const [universe, setUniverse] = useState("tous");
  const [status, setStatus] = useState("tous");

  const universes = useMemo(
    () => Array.from(new Set(products.map((p) => p.univers))).sort(),
    [products]
  );

  const statuses = useMemo(
    () => Array.from(new Set(products.map((p) => p.statut))).sort(),
    [products]
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLocaleLowerCase("fr");
    const barcodeTerm = barcodeSearch.trim();

    return products.filter((product) => {
      const matchesSearch =
        product.nom.toLocaleLowerCase("fr").includes(term) ||
        product.id.toLocaleLowerCase("fr").includes(term) ||
        product.slug.toLocaleLowerCase("fr").includes(term) ||
        product.barcode.includes(term);

      const matchesUniverse =
        universe === "tous" || product.univers === universe;

      const matchesStatus =
        status === "tous" || product.statut === status;

      const matchesBarcode =
        barcodeTerm === "" ||
        product.barcode.includes(barcodeTerm);

      return matchesSearch &&
        matchesUniverse &&
        matchesStatus &&
        matchesBarcode;
    });
  }, [products, search, barcodeSearch, universe, status]);

  const inputStyle = {
    padding: 12,
    border: "1px solid #cbd5e1",
    borderRadius: 9,
    background: "#fff",
    color: "#172033",
  };

  return (
    <main
      style={{
        minHeight: "100vh",
        background: "#f4f7fa",
        color: "#172033",
        padding: "36px clamp(16px, 4vw, 56px)",
        fontFamily: "Arial, sans-serif",
      }}
    >
      <nav style={{ marginBottom: 30 }}>
        <Link href="/admin" style={{ color: "#135b9e" }}>
          ← Tableau de bord
        </Link>
      </nav>

      <header style={{ marginBottom: 28, paddingRight: 155 }}>
        <h1 style={{ fontSize: 30, marginBottom: 8 }}>
          Gestion des produits
        </h1>
        <p style={{ color: "#64748b" }}>
          Catalogue professionnel Biolane Tunisie
        </p>
      </header>

      <section
        style={{
          display: "flex",
          gap: 12,
          flexWrap: "wrap",
          marginBottom: 24,
        }}
      >
        <div style={statCard}>
          <strong style={{ fontSize: 25 }}>{products.length}</strong>
          <span>Références</span>
        </div>

        <div style={statCard}>
          <strong style={{ fontSize: 25 }}>{universes.length}</strong>
          <span>Univers</span>
        </div>

        <div style={statCard}>
          <strong style={{ fontSize: 25 }}>
            {products.filter((p) => p.statut === "a_valider").length}
          </strong>
          <span>À valider</span>
        </div>
      </section>

      <section
        style={{
          background: "white",
          border: "1px solid #e2e8f0",
          borderRadius: 14,
          padding: 24,
        }}
      >
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 12,
            marginBottom: 24,
          }}
        >
          <input
            aria-label="Rechercher un produit"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Nom, référence, slug ou code-barres..."
            style={{ ...inputStyle, flex: "1 1 250px" }}
          />

          <input
            aria-label="Filtrer par code-barres"
            value={barcodeSearch}
            onChange={(e) => setBarcodeSearch(e.target.value)}
            placeholder="Filtrer par code-barres..."
            inputMode="numeric"
            style={{ ...inputStyle, flex: "1 1 210px" }}
          />

          <select
            aria-label="Filtrer par univers"
            value={universe}
            onChange={(e) => setUniverse(e.target.value)}
            style={inputStyle}
          >
            <option value="tous">Tous les univers</option>
            {universes.map((value) => (
              <option key={value} value={value}>
                {universeLabels[value] ?? value}
              </option>
            ))}
          </select>

          <select
            aria-label="Filtrer par statut"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            style={inputStyle}
          >
            <option value="tous">Tous les statuts</option>
            {statuses.map((value) => (
              <option key={value} value={value}>
                {statusLabels[value] ?? value}
              </option>
            ))}
          </select>
        </div>

        <p style={{ color: "#64748b", marginBottom: 18 }}>
          {filtered.length} produit(s) affiché(s) sur {products.length}
        </p>

        <div style={{ overflowX: "auto" }}>
          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              textAlign: "left",
              minWidth: 950,
            }}
          >
            <thead>
              <tr style={{ borderBottom: "2px solid #e2e8f0" }}>
                {["Référence", "Code-barres", "Produit", "Univers", "Format", "Statut"].map(
                  (heading) => (
                    <th key={heading} style={{ padding: 14 }}>
                      {heading}
                    </th>
                  )
                )}
              </tr>
            </thead>

            <tbody>
              {filtered.map((product) => (
                <tr
                  key={product.id}
                  style={{ borderBottom: "1px solid #e2e8f0" }}
                >
                  <td style={{ padding: 14, fontWeight: 600 }}>
                    <Link href={`/admin/produits/${encodeURIComponent(product.id)}`} style={{ color: "#135b9e", textDecoration: "underline" }}>{product.id}</Link>
                  </td>

                  <td style={{ padding: 14 }}>
                    {product.barcode || "—"}
                  </td>

                  <td style={{ padding: 14 }}>
                    {product.nom}
                  </td>

                  <td style={{ padding: 14 }}>
                    {universeLabels[product.univers] ?? product.univers}
                  </td>

                  <td style={{ padding: 14 }}>
                    {product.format || "—"}
                  </td>

                  <td style={{ padding: 14 }}>
                    <span
                      style={{
                        display: "inline-block",
                        background:
                          product.statut === "publie"
                            ? "#dcfce7"
                            : product.statut === "brouillon"
                              ? "#f1f5f9"
                              : "#fff7ed",
                        color:
                          product.statut === "publie"
                            ? "#166534"
                            : product.statut === "brouillon"
                              ? "#475569"
                              : "#9a3412",
                        padding: "6px 10px",
                        borderRadius: 20,
                        fontSize: 12,
                      }}
                    >
                      {statusLabels[product.statut] ?? product.statut}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {filtered.length === 0 && (
            <p style={{ padding: 20, color: "#64748b" }}>
              Aucun produit ne correspond aux filtres.
            </p>
          )}
        </div>
      </section>

      <p style={{ marginTop: 20, color: "#64748b", fontSize: 13 }}>
        Lecture seule de PostgreSQL local. Aucune modification
        ni publication depuis cet écran.
      </p>
    </main>
  );
}

const statCard = {
  display: "flex",
  flexDirection: "column" as const,
  gap: 7,
  background: "#fff",
  border: "1px solid #e2e8f0",
  borderRadius: 12,
  padding: "18px 24px",
  minWidth: 150,
  color: "#334155",
};
