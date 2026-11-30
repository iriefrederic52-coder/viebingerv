"use client";

import { useEffect, useState } from "react";

export default function InstallPrompt() {
  const [promptEvent, setPromptEvent] = useState(null);
  const [visible, setVisible] = useState(false);
  const [isIos, setIsIos] = useState(false);

  useEffect(() => {
    try {
      if (localStorage.getItem("cra-install-dismissed") === "1") return;
    } catch {
      // Stockage local indisponible (navigation privée) : on continue sans mémoriser.
    }
    const handler = (event) => {
      event.preventDefault();
      setPromptEvent(event);
      setVisible(true);
    };
    window.addEventListener("beforeinstallprompt", handler);
    const ios =
      /iphone|ipad|ipod/i.test(navigator.userAgent) &&
      !window.matchMedia("(display-mode: standalone)").matches;
    // Différé après le premier rendu pour éviter les rendus en cascade.
    const frame = requestAnimationFrame(() => {
      setIsIos(ios);
      if (ios) setVisible(true);
    });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("beforeinstallprompt", handler);
    };
  }, []);

  if (!visible) return null;

  const dismiss = () => {
    localStorage.setItem("cra-install-dismissed", "1");
    setVisible(false);
  };

  return (
    <aside className="install-prompt" aria-label="Installer l’application">
      <div>
        <strong>Installer la CRA sur votre téléphone</strong>
        <p>
          {isIos && !promptEvent
            ? "Dans Safari, touchez Partager puis « Sur l’écran d’accueil »."
            : "Accédez rapidement à vos désignations, même en déplacement."}
        </p>
      </div>
      <div className="install-actions">
        {promptEvent ? (
          <button
            className="button button-primary button-small"
            onClick={async () => {
              promptEvent.prompt();
              await promptEvent.userChoice;
              setVisible(false);
            }}
          >
            Installer
          </button>
        ) : null}
        <button className="button button-ghost button-small" onClick={dismiss}>
          Plus tard
        </button>
      </div>
    </aside>
  );
}
