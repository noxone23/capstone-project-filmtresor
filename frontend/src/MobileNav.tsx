import { useEffect, useRef, useState } from "react";
import { NavLink } from "react-router";
import Icon from "./icons";
import { BAR_ITEMS, MORE_ITEMS } from "./navItems";

export default function MobileNav({ onLogout }: { onLogout: () => void }) {
  const [open, setOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const moreRef = useRef<HTMLButtonElement>(null);

  // while the menu is open, Esc and a click beside the bar close it
  useEffect(() => {
    if (!open) return;
    const closeOnEscape = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      moreRef.current?.focus();
    };
    const closeOnClickOutside = (e: MouseEvent) => {
      if (!navRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", closeOnEscape);
    document.addEventListener("click", closeOnClickOutside);
    return () => {
      document.removeEventListener("keydown", closeOnEscape);
      document.removeEventListener("click", closeOnClickOutside);
    };
  }, [open]);
  return (
    <nav ref={navRef} aria-label="Hauptnavigation" className="bottom-bar">
      {BAR_ITEMS.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.to === "/"}
          onClick={() => setOpen(false)}
        >
          <Icon name={item.icon} />
          <span>{item.label}</span>
        </NavLink>
      ))}
      <button ref={moreRef} onClick={() => setOpen(!open)} aria-expanded={open}>
        <Icon name="more" />
        <span>Mehr</span>
      </button>
      {open && (
        <div className="more-menu">
          {MORE_ITEMS.map((item) => (
            <NavLink key={item.to} to={item.to} onClick={() => setOpen(false)}>
              <Icon name={item.icon} />
              <span>{item.label}</span>
            </NavLink>
          ))}
          <button onClick={onLogout}>
            <Icon name="logout" />
            <span>Abmelden</span>
          </button>
        </div>
      )}
    </nav>
  );
}
