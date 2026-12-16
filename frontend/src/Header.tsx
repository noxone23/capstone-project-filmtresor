import { useEffect, useRef } from "react";
import type { User } from "./api";
import Counters from "./Counters";
import Icon from "./icons";

type Props = {
  user: User;
  isDesktop: boolean;
  collapsed: boolean;
  onLogout: () => void;
};

export default function Header({
  user,
  isDesktop,
  collapsed,
  onLogout,
}: Props) {
  const avatar = user.image && (
    <img
      src={user.image}
      alt={`Avatar von ${user.name}`}
      width={32}
      height={32}
    />
  );
  const menuRef = useRef<HTMLDetailsElement>(null);

  // while the menu is open, Esc and a click beside it close it
  useEffect(() => {
    const menu = menuRef.current;
    if (!menu) return;
    const closeOnEscape = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || !menu.open) return;
      menu.open = false;
      menu.querySelector("summary")?.focus();
    };
    const closeOnClickOutside = (e: MouseEvent) => {
      if (!menu.contains(e.target as Node)) menu.open = false;
    };
    document.addEventListener("keydown", closeOnEscape);
    document.addEventListener("click", closeOnClickOutside);
    return () => {
      document.removeEventListener("keydown", closeOnEscape);
      document.removeEventListener("click", closeOnClickOutside);
    };
  }, [isDesktop]);
  return (
    <header>
      <div className="brand">
        {isDesktop && <Icon name="reel" />}
        <h1 className={isDesktop && collapsed ? "visually-hidden" : undefined}>
          FilmTresor
        </h1>
      </div>
      {!isDesktop && <Counters />}
      {isDesktop ? (
        <details ref={menuRef} className="user-menu">
          <summary>
            {avatar}
            <span>{user.name}</span>
            <Icon name="chevron" />
          </summary>
          <button onClick={onLogout}>
            <Icon name="logout" />
            Abmelden
          </button>
        </details>
      ) : (
        <div className="user">
          {avatar}
          <span>{user.name}</span>
        </div>
      )}
    </header>
  );
}
