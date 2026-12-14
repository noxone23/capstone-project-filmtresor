import Icon from "./icons";
import useCounts from "./useCounts";

type Props = { compact?: boolean };

export default function Counters({ compact = false }: Props) {
  const { films } = useCounts();
  return (
    <div className="counters">
      {compact ? (
        <span aria-label={`${films} Filme`} title={`${films} Filme`}>
          <Icon name="collection" />
          {films}
        </span>
      ) : (
        <span>
          <Icon name="collection" />
          {films} Filme
        </span>
      )}
    </div>
  );
}
