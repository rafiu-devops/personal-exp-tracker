"use client";

import { useEffect, useState } from "react";
import { Illustration } from "@/components/illustrations";
import { Button, Card } from "@/components/ui";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function InstallApp() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    setInstalled(window.matchMedia("(display-mode: standalone)").matches);
    setIsIOS(/iPad|iPhone|iPod/.test(navigator.userAgent));

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setDeferred(null);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (installed) {
    return (
      <Card className="settings-install-card">
        <span className="settings-install-icon"><Illustration name="installed" size={24} /></span>
        <div className="settings-install-copy">
          <p className="settings-install-title">App installed</p>
          <p className="text-sm text-foreground/55">
            Expenza is running as an installed app.
          </p>
        </div>
      </Card>
    );
  }

  return (
      <Card className="settings-install-card">
        <span className="settings-install-icon"><Illustration name="install" size={24} /></span>
        <div className="settings-install-copy">
          <p className="settings-install-title">Install on your phone</p>
        </div>
      {deferred ? (
        <Button
          className="settings-install-button"
          onClick={async () => {
            await deferred.prompt();
            await deferred.userChoice;
            setDeferred(null);
          }}
        >
          Install
        </Button>
      ) : isIOS ? (
        <p className="settings-install-hint">
          Tap the <strong>Share</strong> button in Safari, then choose{" "}
          <strong>Add to Home Screen</strong>.
        </p>
      ) : (
        <p className="settings-install-hint">
          Open your browser menu and choose <strong>Install app</strong> /{" "}
          <strong>Add to Home Screen</strong>.
        </p>
      )}
    </Card>
  );
}

