import useSWR from "swr";
import { fetchMe, NotLoggedInError } from "./api";
import { authClient } from "./auth";
import MovieForm from "./MovieForm";
import MovieList from "./MovieList";

export default function App() {
  const {
    data: user,
    error,
    isLoading,
    mutate,
  } = useSWR("/api/me", fetchMe, { shouldRetryOnError: false });

  const logIn = () =>
    authClient.signIn.social({ provider: "github", callbackURL: "/" });

  const logOut = async () => {
    await authClient.signOut();
    await mutate(undefined);
  };

  return (
    <main>
      <h1>Filmtresor</h1>
      {isLoading && <p>Lädt …</p>}
      {!isLoading && error && !(error instanceof NotLoggedInError) && (
        <>
          <p role="alert">
            Das Backend ist nicht erreichbar. Bitte versuche es später erneut.
          </p>
          <button onClick={() => mutate()}>Erneut versuchen</button>
        </>
      )}
      {!isLoading && user && (
        <>
          <p>
            {user.image && (
              <img
                src={user.image}
                alt={`Avatar von ${user.name}`}
                width={32}
                height={32}
              />
            )}{" "}
            Angemeldet als {user.name}{" "}
            <button onClick={logOut}>Abmelden</button>
          </p>
          <MovieForm />
          <h2>Meine Sammlung</h2>
          <MovieList />
        </>
      )}
      {!isLoading && !user && error instanceof NotLoggedInError && (
        <button onClick={logIn}>Mit GitHub anmelden</button>
      )}
      <footer>
        <img src="/tmdb-logo.svg" alt="TMDB" height={16} />
        <p>
          This product uses the TMDB API but is not endorsed or certified by
          TMDB.
        </p>
      </footer>
    </main>
  );
}
