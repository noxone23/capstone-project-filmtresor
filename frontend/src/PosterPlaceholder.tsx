import type { CSSProperties } from "react";

// first letters of the first two words that start with a letter or digit
function initialsOf(title: string) {
  return title
    .split(/\s+/)
    .filter((word) => /^[\p{L}\p{N}]/u.test(word))
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("");
}

// the same title always gets the same color
function hueOf(title: string) {
  let sum = 0;
  for (const char of title) sum += char.charCodeAt(0);
  return sum % 360;
}

// stands in for the poster of a movie that has none
export default function PosterPlaceholder({ title }: { title: string }) {
  return (
    <div
      className="poster-placeholder"
      aria-hidden="true"
      style={{ "--hue": hueOf(title) } as CSSProperties}
    >
      {initialsOf(title)}
    </div>
  );
}
