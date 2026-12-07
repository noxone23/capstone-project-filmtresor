import { useState, type SyntheticEvent } from "react";
import { useSWRConfig } from "swr";
import { createMovie, MOVIES_KEY } from "./api";

export default function MovieForm() {
  const [title, setTitle] = useState("");
  const [format, setFormat] = useState("");
  const [packaging, setPackaging] = useState("");
  const [edition, setEdition] = useState("");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const { mutate } = useSWRConfig();

  const handleSubmit = async (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSaved(false);
    setSaving(true);
    try {
      await createMovie({
        status: "collection",
        title,
        format,
        packaging,
        edition,
      });
      setTitle("");
      setFormat("");
      setPackaging("");
      setEdition("");
      setSaved(true);
      await mutate(MOVIES_KEY);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unbekannter Fehler.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <h2>Film hinzufügen</h2>
      <p>
        <label>
          Titel{" "}
          <input value={title} onChange={(e) => setTitle(e.target.value)} />
        </label>
      </p>
      <p>
        <label>
          Medium{" "}
          <select value={format} onChange={(e) => setFormat(e.target.value)}>
            <option value="">Bitte wählen</option>
            <option value="dvd">DVD</option>
            <option value="bluray">Blu-ray</option>
            <option value="uhd">4K Ultra HD</option>
            <option value="vhs">VHS</option>
            <option value="digital">Digital</option>
            <option value="other">Anderes</option>
          </select>
        </label>
      </p>
      <p>
        <label>
          Verpackung{" "}
          <select
            value={packaging}
            onChange={(e) => setPackaging(e.target.value)}
          >
            <option value="">keine Angabe</option>
            <option value="standard">Standard</option>
            <option value="steelbook">Steelbook</option>
            <option value="mediabook">Mediabook</option>
            <option value="slipcase">Schuber</option>
            <option value="other">Andere</option>
          </select>
        </label>
      </p>
      <p>
        <label>
          Edition{" "}
          <input value={edition} onChange={(e) => setEdition(e.target.value)} />
        </label>
      </p>
      {error && <p role="alert">{error}</p>}
      {saved && <p role="status">Film gespeichert</p>}
      <button type="submit" disabled={saving}>
        Speichern
      </button>
    </form>
  );
}
