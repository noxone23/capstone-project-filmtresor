import { NavLink } from "react-router";
import Counters from "./Counters";
import Icon from "./icons";
import { NAV_ITEMS } from "./navItems";

type Props = { collapsed: boolean; onToggle: () => void };

export default function Sidebar({ collapsed, onToggle }: Props) {
  return (
    <aside className={collapsed ? "sidebar collapsed" : "sidebar"}>
      <button
        onClick={onToggle}
        aria-label={
          collapsed ? "Seitenleiste ausklappen" : "Seitenleiste einklappen"
        }
      >
        <Icon name={collapsed ? "expand" : "collapse"} />
      </button>
      <nav aria-label="Hauptnavigation">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === "/"}
            aria-label={item.label}
          >
            <Icon name={item.icon} />
            {!collapsed && <span>{item.label}</span>}
          </NavLink>
        ))}
      </nav>
      <Counters compact={collapsed} />
    </aside>
  );
}
