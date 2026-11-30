"use client";

import { useState, type FormEvent } from "react";
import { signIn } from "next-auth/react";

export default function AdminLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      const result = await signIn("credentials", {
        email,
        password,
        rememberMe: rememberMe ? "true" : "false",
        redirect: false,
      });

      if (!result || result.error) {
        setError("E-mail ou mot de passe incorrect.");
        return;
      }

      window.location.assign("/admin");
    } catch {
      setError("Connexion impossible. Réessayez.");
    } finally {
      setLoading(false);
    }
  }

  const inputStyle = {
    padding: 13,
    borderRadius: 9,
    border: "1px solid #cbd5e1",
    background: "#fff",
    color: "#173653",
    width: "100%",
    boxSizing: "border-box" as const,
  };

  return (
    <main style={{
      minHeight: "100vh",
      display: "grid",
      placeItems: "center",
      background: "#f3f7fa",
      padding: 20,
      color: "#173653",
      fontFamily: "Arial, sans-serif",
    }}>
      <form onSubmit={login} style={{
        background: "white",
        border: "1px solid #dce6ee",
        borderRadius: 18,
        padding: 36,
        width: "100%",
        maxWidth: 420,
        display: "grid",
        gap: 16,
      }}>
        <h1 style={{ margin: 0, color: "#135b9e" }}>
          BIOLANE ADMIN
        </h1>

        <p>Connexion à l'administration</p>

        <label htmlFor="admin-email">E-mail</label>
        <input
          id="admin-email"
          type="email"
          autoComplete="username"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          style={inputStyle}
        />

        <label htmlFor="admin-password">Mot de passe</label>
        <div style={{ position: "relative" }}>
          <input
            id="admin-password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={{ ...inputStyle, paddingRight: 54 }}
          />
          <button
            type="button"
            aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
            aria-pressed={showPassword}
            onClick={() => setShowPassword((current) => !current)}
            style={{
              position: "absolute",
              right: 8,
              top: "50%",
              transform: "translateY(-50%)",
              border: 0,
              background: "transparent",
              color: "#135b9e",
              cursor: "pointer",
              padding: 8,
              fontSize: 19,
            }}
          >
            {showPassword ? "◉" : "◎"}
          </button>
        </div>

        <label
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            color: "#64748b",
            fontSize: 13,
          }}
        >
          <input
            type="checkbox"
            checked={rememberMe}
            onChange={(event) => setRememberMe(event.target.checked)}
            disabled={loading}
            aria-label="Se souvenir de moi"
          />
          Se souvenir de moi
        </label>

        {error && (
          <p role="alert" style={{ color: "#b91c1c" }}>
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          style={{
            padding: 14,
            background: "#135b9e",
            color: "white",
            border: 0,
            borderRadius: 10,
            cursor: loading ? "wait" : "pointer",
          }}
        >
          {loading ? "Connexion..." : "Se connecter"}
        </button>

        <p style={{ color: "#64748b", fontSize: 12 }}>
          Accès réservé aux utilisateurs autorisés de Biolane.
        </p>
      </form>
    </main>
  );
}
