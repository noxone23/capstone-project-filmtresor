import { useState } from "react";
import { Route, Routes } from "react-router";
import type { User } from "./api";
import Collection from "./Collection";
import Footer from "./Footer";
import Header from "./Header";
import Home from "./Home";
import MobileNav from "./MobileNav";
import Placeholder from "./Placeholder";
import Sidebar from "./Sidebar";
import useIsDesktop from "./useIsDesktop";

type Props = { user: User; onLogout: () => void };

const COLLAPSED_KEY = "sidebar-collapsed";

// the setting only belongs to this browser, it can be blocked, then the sidebar starts expanded
function readCollapsed() {
  try {
    return localStorage.getItem(COLLAPSED_KEY) === "true";
  } catch {
    return false;
  }
}

function saveCollapsed(value: boolean) {
  try {
    localStorage.setItem(COLLAPSED_KEY, String(value));
  } catch {
    // not saved, nothing else to do
  }
}

export default function Layout({ user, onLogout }: Props) {
  const isDesktop = useIsDesktop();
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const toggleCollapsed = () => {
    saveCollapsed(!collapsed);
    setCollapsed(!collapsed);
  };
  let layoutClass = "layout narrow";
  if (isDesktop) {
    layoutClass = collapsed ? "layout wide collapsed" : "layout wide";
  }
  return (
    <div className={layoutClass}>
      <Header
        user={user}
        isDesktop={isDesktop}
        collapsed={collapsed}
        onLogout={onLogout}
      />
      {isDesktop && (
        <Sidebar collapsed={collapsed} onToggle={toggleCollapsed} />
      )}
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/sammlung" element={<Collection />} />
          <Route path="/tagebuch" element={<Placeholder title="Tagebuch" />} />
          <Route
            path="/wunschliste"
            element={<Placeholder title="Wunschliste" />}
          />
          <Route path="/zufall" element={<Placeholder title="Zufall" />} />
          <Route
            path="/statistiken"
            element={<Placeholder title="Statistiken" />}
          />
          <Route path="/optionen" element={<Placeholder title="Optionen" />} />
        </Routes>
      </main>
      {!isDesktop && <MobileNav onLogout={onLogout} />}
      <Footer legal />
    </div>
  );
}
