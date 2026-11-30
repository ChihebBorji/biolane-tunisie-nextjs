"use client";

import { signOut } from "next-auth/react";
import { useState } from "react";

export default function LogoutButton() {
  const [loading, setLoading] = useState(false);

  async function logout() {
    setLoading(true);

    try {
      await signOut({ callbackUrl: "/admin/login" });
    } catch {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={logout}
      disabled={loading}
      style={{
        padding: "10px 16px",
        borderRadius: 9,
        background: "#ffffff",
        color: "#135b9e",
        border: "1px solid #cbd5e1",
        cursor: loading ? "wait" : "pointer",
        fontWeight: 600,
      }}
    >
      {loading ? "Déconnexion..." : "Se déconnecter"}
    </button>
  );
}
