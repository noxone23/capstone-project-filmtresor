import useSWR from "swr";
import { fetchMe, NotLoggedInError } from "./api";
import { authClient } from "./auth";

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
        <p>
          {user.image && (
            <img
              src={user.image}
              alt={`Avatar von ${user.name}`}
              width={32}
              height={32}
            />
          )}{" "}
          Angemeldet als {user.name} <button onClick={logOut}>Abmelden</button>
        </p>
      )}
      {!isLoading && !user && error instanceof NotLoggedInError && (
        <button onClick={logIn}>Mit GitHub anmelden</button>
      )}
    </main>
  );
}
