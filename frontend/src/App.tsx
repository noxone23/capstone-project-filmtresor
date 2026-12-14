import { useState, type ReactNode } from "react";
import useSWR, { SWRConfig } from "swr";
import { fetcher, NotLoggedInError } from "./api";
import type { User } from "./api";
import { authClient } from "./auth";
import Footer from "./Footer";
import Layout from "./Layout";
import Icon from "./icons";

const ME_KEY = "/api/me";

type ScreenProps = {
  children: ReactNode;
  withFooter?: boolean;
  card?: boolean;
};

// the screen without a logged in user: title, message or button, footer
// while loading there is no footer, so it is not replaced a moment later by the one of the layout
function Screen({ children, withFooter = true, card = false }: ScreenProps) {
  return (
    <div className="screen">
      {card && (
        <div className="screen-bar">
          <Icon name="reel" />
          <span>FilmTresor</span>
        </div>
      )}
      <main className={card ? "login-card" : undefined}>
        <h1>
          <Icon name="reel" />
          FilmTresor
        </h1>
        {children}
      </main>
      {card && (
        <div className="login-legal">
          <p>Impressum | Datenschutz</p>
          <p>
            <Icon name="lock" />
            Daten nur für dich sichtbar
          </p>
        </div>
      )}
      {withFooter && <Footer />}
    </div>
  );
}

function AppContent({ sessionExpired }: { sessionExpired: boolean }) {
  const {
    data: user,
    error,
    isLoading,
    mutate,
  } = useSWR<User>(ME_KEY, fetcher, { shouldRetryOnError: false });

  const logIn = () =>
    authClient.signIn.social({ provider: "github", callbackURL: "/" });

  const logOut = async () => {
    await authClient.signOut();
    await mutate(undefined);
  };

  if (user && !sessionExpired) return <Layout user={user} onLogout={logOut} />;

  if (isLoading) {
    return (
      <Screen withFooter={false}>
        <p>Lädt …</p>
      </Screen>
    );
  }

  if (error && !(error instanceof NotLoggedInError)) {
    return (
      <Screen card>
        <p role="alert">
          Das Backend ist nicht erreichbar. Bitte versuche es später erneut.
        </p>
        <button onClick={() => mutate()}>Erneut versuchen</button>
      </Screen>
    );
  }

  return (
    <Screen card>
      <p className="login-tagline">Deine persönliche Filmsammlung</p>
      {sessionExpired && (
        <p role="alert">
          Deine Sitzung ist abgelaufen. Bitte melde dich erneut an.
        </p>
      )}
      <button className="login-button" onClick={logIn}>
        <Icon name="github" />
        Mit GitHub anmelden
        <Icon name="arrow" />
      </button>
      <p className="login-hint">
        Kein Passwort nötig – sicherer Login über dein GitHub-Konto
      </p>
    </Screen>
  );
}

export default function App() {
  const [sessionExpired, setSessionExpired] = useState(false);
  return (
    <SWRConfig
      value={{
        // a 401 from a movie route means the session ended, 401 from /api/me just means "logged out"
        onError: (error, key) => {
          if (error instanceof NotLoggedInError && key !== ME_KEY) {
            setSessionExpired(true);
          }
        },
      }}
    >
      <AppContent sessionExpired={sessionExpired} />
    </SWRConfig>
  );
}
