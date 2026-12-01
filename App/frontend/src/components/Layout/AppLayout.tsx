import { useEffect, useRef, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  BellIcon,
  ChevronDownIcon,
  HomeIcon,
  LogOutIcon,
  SettingsIcon,
  SparklesIcon,
  UsersIcon,
  WifiIcon,
} from "../icons";
import { getCurrentUser, logout } from "../../services/authService";
import { initials, firstName } from "../../utils/format";
import { useToast } from "../Toast/ToastProvider";
import "./AppLayout.css";

const navItems = [
  { to: "/dashboard", label: "Dashboard", icon: HomeIcon },
  { to: "/usuarios", label: "Usuários", icon: UsersIcon },
  { to: "/testes", label: "Testes", icon: WifiIcon },
];

const pageTitles: Record<string, { title: string; subtitle: string }> = {
  "/dashboard": { title: "Dashboard", subtitle: "Visão geral da rede e dos testes" },
  "/usuarios": { title: "Usuários", subtitle: "Gerencie clientes e administradores" },
  "/testes": { title: "Testes de rede", subtitle: "Histórico de diagnósticos executados" },
};

export default function AppLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { notify } = useToast();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const user = getCurrentUser();

  const page =
    location.pathname.startsWith("/testes/cliente/")
      ? { title: "Perfil do cliente", subtitle: "Histórico de diagnósticos e desempenho" }
      : pageTitles[location.pathname] ?? pageTitles["/dashboard"];

  useEffect(() => {
    function handleClick(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    if (menuOpen) document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [menuOpen]);

  function handleLogout() {
    logout();
    navigate("/login", { replace: true });
  }

  return (
    <div className="shell">
      <aside className="rail">
        <div className="rail__brand" title="ACS Console">
          <span>ACS</span>
        </div>

        <nav className="rail__nav" aria-label="Navegação principal">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) => `rail__link${isActive ? " is-active" : ""}`}
                data-tooltip={item.label}
              >
                <Icon width={21} height={21} />
                <span className="sr-only">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="rail__bottom">
          <button
            type="button"
            className="rail__link"
            data-tooltip="Configurações"
            onClick={() => notify("Configurações estarão disponíveis em breve.", "info")}
          >
            <SettingsIcon width={21} height={21} />
            <span className="sr-only">Configurações</span>
          </button>
          <button
            type="button"
            className="rail__link rail__link--danger"
            data-tooltip="Sair"
            onClick={handleLogout}
          >
            <LogOutIcon width={20} height={20} />
            <span className="sr-only">Sair</span>
          </button>
        </div>
      </aside>

      <div className="shell__main">
        <header className="topbar">
          <div className="topbar__heading">
            <div className="topbar__crumbs">
              <span>ACS</span>
              <span className="topbar__sep">/</span>
              <span className="topbar__current">{page.title}</span>
            </div>
            <h1>{page.title}</h1>
            <p>{page.subtitle}</p>
          </div>

          <div className="topbar__actions">
            <button
              type="button"
              className="assistant-pill"
              onClick={() => notify("Assistente ACS em breve.", "info")}
            >
              <SparklesIcon width={16} height={16} />
              <span>Assistente</span>
            </button>

            <button
              type="button"
              className="icon-button"
              aria-label="Notificações"
              onClick={() => notify("Você não tem novas notificações.", "info")}
            >
              <BellIcon width={19} height={19} />
              <span className="icon-button__dot" />
            </button>

            <div className="account" ref={menuRef}>
              <button
                type="button"
                className="account__trigger"
                onClick={() => setMenuOpen((open) => !open)}
                aria-expanded={menuOpen}
              >
                <span className="account__avatar">{user ? initials(user.nome) : "?"}</span>
                <span className="account__meta">
                  <strong>{user ? firstName(user.nome) : "Visitante"}</strong>
                  <small>{user?.role === "operador" ? "Administrador" : "Usuário"}</small>
                </span>
                <ChevronDownIcon width={16} height={16} className="account__chevron" />
              </button>

              {menuOpen && (
                <div className="account__menu">
                  <div className="account__summary">
                    <span className="account__avatar account__avatar--sm">
                      {user ? initials(user.nome) : "?"}
                    </span>
                    <div>
                      <strong>{user?.nome ?? "Visitante"}</strong>
                      <small>{user?.email ?? "—"}</small>
                    </div>
                  </div>
                  <button type="button" className="account__item" onClick={handleLogout}>
                    <LogOutIcon width={16} height={16} />
                    Encerrar sessão
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
