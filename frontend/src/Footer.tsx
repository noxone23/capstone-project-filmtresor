type Props = { legal?: boolean };

export default function Footer({ legal = false }: Props) {
  return (
    <footer>
      <img src="/tmdb-logo.svg" alt="TMDB" height={16} />
      <p>
        This product uses the TMDB API but is not endorsed or certified by TMDB.
      </p>
      {legal && <p className="footer-legal">Impressum | Datenschutz</p>}
    </footer>
  );
}
