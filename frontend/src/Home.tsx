import MovieForm from "./MovieForm";
import MovieList from "./MovieList";

export default function Home() {
  return (
    <>
      <MovieForm />
      <h2>Meine Sammlung</h2>
      <MovieList />
    </>
  );
}
