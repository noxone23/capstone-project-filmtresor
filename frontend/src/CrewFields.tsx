import type { Crew } from "./api";

// key and label of the five crew texts, in the order of the wireframe
const CREW_FIELDS = [
  { key: "director", label: "Regie" },
  { key: "cinematography", label: "Kamera" },
  { key: "writer", label: "Drehbuch" },
  { key: "editor", label: "Schnitt" },
  { key: "productionDesign", label: "Szenenbild" },
] as const;

type Props = {
  crew: Crew;
  cast: string;
  onCrewChange: (key: keyof Crew, value: string) => void;
  onCastChange: (value: string) => void;
};

export default function CrewFields({
  crew,
  cast,
  onCrewChange,
  onCastChange,
}: Props) {
  return (
    // <details> is plain HTML: the browser opens and closes it by itself when the summary is clicked, no state needed. It starts closed, because there is no "open" on the tag.
    <details>
      <summary>
        Mehr Details <span className="details-hint">Crew &amp; Besetzung</span>
      </summary>
      <div className="form-grid">
        {CREW_FIELDS.map(({ key, label }) => (
          <p key={key}>
            <label>
              {label}{" "}
              <input
                value={crew[key] ?? ""}
                maxLength={500}
                onChange={(e) => onCrewChange(key, e.target.value)}
              />
            </label>
          </p>
        ))}
        <p>
          <label>
            Besetzung{" "}
            <input
              value={cast}
              placeholder="Jack Nicholson, Michael Keaton"
              onChange={(e) => onCastChange(e.target.value)}
            />
          </label>
        </p>
      </div>
    </details>
  );
}
