import useSWR from "swr";
import { fetcher, MOVIES_KEY } from "./api";
import type { Movie } from "./api";

// number of movies in the collection, 0 while loading
export default function useCounts() {
  const { data: collection } = useSWR<Movie[]>(MOVIES_KEY, fetcher);
  return { films: collection?.length ?? 0 };
}
