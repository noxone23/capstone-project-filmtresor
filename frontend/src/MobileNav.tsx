import { useState } from "react";
import { NavLink } from "react-router";
import Icon from "./icons";
import { BAR_ITEMS, MORE_ITEMS } from "./navItems";

export default function MobileNav({ onLogout }: { onLogout: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <nav aria-label="Hauptnavigation" className="bottom-bar">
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
      <button onClick={() => setOpen(!open)} aria-expanded={open}>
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
