"use client";

// BIOLANE_PASSWORD_TOAST_V24_40M

import {
  useActionState,
  useEffect,
  useRef,
  useState,
} from "react";

import type { FormEvent } from "react";

import {
  changeMyPasswordState,
  type PasswordChangeState,
} from "@/lib/admin-profile-actions";

type Notice = {
  kind: "success" | "error";
  message: string;
};

const initialState: PasswordChangeState = {
  status: "idle",
  message: "",
  nonce: 0,
};

export default function PasswordSecurityPanel({
  success: _success,
}: {
  success?: boolean;
}) {
  const [opened, setOpened] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  const formRef = useRef<HTMLFormElement>(null);

  const [state, formAction, pending] = useActionState(
    changeMyPasswordState,
    initialState
  );

  useEffect(() => {
    if (state.nonce === 0 || state.status === "idle") {
      return;
    }

    if (state.status === "success") {
      formRef.current?.reset();
      setOpened(false);
    } else {
      setOpened(true);
    }

    setNotice({
      kind: state.status,
      message: state.message,
    });
  }, [state]);

  useEffect(() => {
    if (!notice) return;

    const timer = window.setTimeout(() => {
      setNotice(null);
    }, 4500);

    return () => window.clearTimeout(timer);
  }, [notice]);

  function validate(event: FormEvent<HTMLFormElement>) {
    const form = event.currentTarget;

    const oldPassword = form.elements.namedItem(
      "oldPassword"
    ) as HTMLInputElement | null;

    const newPassword = form.elements.namedItem(
      "newPassword"
    ) as HTMLInputElement | null;

    const confirmation = form.elements.namedItem(
      "confirmPassword"
    ) as HTMLInputElement | null;

    if (!oldPassword || !newPassword || !confirmation) {
      event.preventDefault();

      setNotice({
        kind: "error",
        message: "Veuillez compléter tous les champs.",
      });

      return;
    }

    if (newPassword.value !== confirmation.value) {
      event.preventDefault();

      setNotice({
        kind: "error",
        message: "Les nouveaux mots de passe ne correspondent pas.",
      });

      return;
    }

    if (newPassword.value === oldPassword.value) {
      event.preventDefault();

      setNotice({
        kind: "error",
        message: "Le nouveau mot de passe doit être différent.",
      });

      return;
    }

    if (
      newPassword.value.length < 8 ||
      new TextEncoder().encode(newPassword.value).length > 72
    ) {
      event.preventDefault();

      setNotice({
        kind: "error",
        message:
          "Utilisez au moins 8 caractères et au maximum " +
          "72 octets UTF-8.",
      });
    }
  }

  return (
    <div className="biolane-password-panel">
      <div className="biolane-password-panel-heading">
        <div>
          <h2>Sécurité du compte</h2>
          <p>Gérez votre mot de passe administrateur.</p>
        </div>

        <button
          type="button"
          className="biolane-password-toggle"
          aria-expanded={opened}
          aria-controls="biolane-password-fields"
          disabled={pending}
          onClick={() => setOpened((value) => !value)}
        >
          {opened ? "Fermer" : "Changer mon mot de passe"}
        </button>
      </div>

      {opened && (
        <div
          id="biolane-password-fields"
          className="biolane-password-expanded"
        >
          <p className="biolane-password-help">
            Le nouveau mot de passe doit contenir au moins
            8 caractères.
          </p>

          <form
            ref={formRef}
            action={formAction}
            onSubmit={validate}
            className="biolane-password-form"
          >
            <label htmlFor="profile-old-password">
              Ancien mot de passe
            </label>

            <input
              id="profile-old-password"
              name="oldPassword"
              type="password"
              autoComplete="current-password"
              disabled={pending}
              required
            />

            <label htmlFor="profile-new-password">
              Nouveau mot de passe
            </label>

            <input
              id="profile-new-password"
              name="newPassword"
              type="password"
              autoComplete="new-password"
              minLength={8}
              disabled={pending}
              required
            />

            <label htmlFor="profile-confirm-password">
              Confirmer le nouveau mot de passe
            </label>

            <input
              id="profile-confirm-password"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              minLength={8}
              disabled={pending}
              required
            />

            <div className="biolane-password-form-actions">
              <button
                type="submit"
                className="biolane-password-save"
                disabled={pending}
                aria-busy={pending}
              >
                {pending ? "Enregistrement…" : "Enregistrer"}
              </button>

              <button
                type="button"
                className="biolane-password-cancel"
                disabled={pending}
                onClick={() => {
                  formRef.current?.reset();
                  setOpened(false);
                }}
              >
                Annuler
              </button>
            </div>
          </form>
        </div>
      )}

      {notice && (
        <div
          className={
            "biolane-profile-toast biolane-profile-toast-" +
            notice.kind
          }
          role={notice.kind === "error" ? "alert" : "status"}
          aria-live={notice.kind === "error" ? "assertive" : "polite"}
        >
          <span aria-hidden="true">
            {notice.kind === "success" ? "✓" : "!"}
          </span>

          <span>{notice.message}</span>

          <button
            type="button"
            aria-label="Fermer la notification"
            onClick={() => setNotice(null)}
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
}