import { useEffect, useState, type FormEvent } from "react";
import {
  BrowserRouter,
  Link,
  NavLink,
  Navigate,
  Route,
  Routes,
  useNavigate,
} from "react-router-dom";
import {
  Activity,
  BarChart3,
  Bell,
  BriefcaseBusiness,
  CheckSquare,
  ChevronDown,
  CircleHelp,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  PlugZap,
  Search,
  Settings as SettingsIcon,
  Users,
  X,
} from "lucide-react";
import { DataContext } from "./components/context";
import {
  Dashboard,
  Leads,
  Pipeline,
  Tasks,
  Proposals,
  Analytics,
} from "./pages/main";
import { Integrations, LeadDetail, Settings } from "./pages/extra";
import { api, isMock } from "./services/api";
import type { Store } from "./types";
const nav = [
  ["/", "Visão geral", LayoutDashboard],
  ["/leads", "Leads", Users],
  ["/opportunities", "Oportunidades", BriefcaseBusiness],
  ["/tasks", "Tarefas", CheckSquare],
  ["/proposals", "Propostas", FileText],
  ["/analytics", "Relatórios", BarChart3],
  ["/integrations", "Integrações", PlugZap],
  ["/settings", "Configurações", SettingsIcon],
] as const;
function Login({ onLogin }: { onLogin: () => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  async function submit(e: FormEvent) {
    e.preventDefault();
    try {
      await api.login(email, password);
      sessionStorage.setItem("rr-auth", "true");
      onLogin();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Falha ao entrar");
    }
  }
  return (
    <div className="login-page">
      <form className="login-card" onSubmit={submit}>
        <div className="brand dark">
          <span className="brand-icon">
            <Activity size={20} />
          </span>
          <span>
            revenue<span>recovery</span>
          </span>
        </div>
        <h1>Bem-vindo de volta</h1>
        <p>Acesse sua operação comercial.</p>
        {isMock && (
          <div className="demo-note">
            Modo demonstração: use qualquer e-mail e senha.
          </div>
        )}
        <label>
          E-mail
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label>
          Senha
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        {error && <p className="error">{error}</p>}
        <button className="btn primary">Entrar</button>
      </form>
    </div>
  );
}
function Shell({ logout }: { logout: () => void }) {
  const [data, setData] = useState<Store | null>(null);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [menu, setMenu] = useState(false);
  const [query, setQuery] = useState("");
  const navigate = useNavigate();
  async function refresh() {
    try {
      setData(await api.load());
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erro ao carregar dados");
    }
  }
  useEffect(() => {
    void refresh();
  }, []);
  function notify(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(""), 3500);
  }
  return (
    <div className="app-shell">
      <aside className={`sidebar ${menu ? "open" : ""}`}>
        <Link to="/" className="brand" onClick={() => setMenu(false)}>
          <span className="brand-icon">
            <Activity size={19} />
          </span>
          <span>
            revenue<span>recovery</span>
            <small>INTELIGÊNCIA COMERCIAL</small>
          </span>
        </Link>
        <div className="workspace">
          <div className="workspace-icon">R</div>
          <span>
            <b>Minha empresa</b>
            <small>Workspace</small>
          </span>
          <ChevronDown size={15} />
        </div>
        <div className="nav-caption">PRINCIPAL</div>
        <nav>
          {nav.map(([path, label, Icon], i) => (
            <div key={path}>
              {i === 6 && (
                <div className="nav-caption section-caption">GERENCIAMENTO</div>
              )}
              <NavLink
                end={path === "/"}
                to={path}
                onClick={() => setMenu(false)}
              >
                <Icon size={18} />
                {label}
              </NavLink>
            </div>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="help-card">
            <CircleHelp size={17} />
            <div>
              <b>Precisa de ajuda?</b>
              <small>Central de ajuda em breve</small>
            </div>
          </div>
          <button className="logout" onClick={logout}>
            <LogOut size={17} /> Sair da conta
          </button>
        </div>
      </aside>
      <main className="main">
        <header className="topbar">
          <button
            className="icon-button mobile-menu"
            onClick={() => setMenu(!menu)}
            aria-label="Abrir menu"
          >
            {menu ? <X /> : <Menu />}
          </button>
          <div className="breadcrumb">
            Workspace <span>/</span> <b>Revenue Recovery</b>
          </div>
          <form
            className="top-search"
            onSubmit={(e) => {
              e.preventDefault();
              navigate("/leads");
              if (query) notify(`Busque por “${query}” na página de leads.`);
            }}
          >
            <Search size={17} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Pesquisar leads..."
              aria-label="Pesquisar leads"
            />
            <kbd>↵</kbd>
          </form>
          {isMock && (
            <span className="demo-badge">
              <span />
              Modo demonstração
            </span>
          )}
          <button
            className="icon-button"
            aria-label="Notificações"
            onClick={() =>
              notify("Notificações estarão disponíveis futuramente.")
            }
          >
            <Bell size={19} />
          </button>
          <div className="profile">
            <span className="profile-avatar">AC</span>
            <span>
              <b>Minha conta</b>
              <small>Perfil</small>
            </span>
            <ChevronDown size={14} />
          </div>
        </header>
        <div className="content">
          {error ? (
            <div className="panel error-panel">
              <h2>Não foi possível carregar os dados</h2>
              <p>{error}</p>
              <button className="btn" onClick={() => void refresh()}>
                Tentar novamente
              </button>
            </div>
          ) : !data ? (
            <div className="empty">Carregando dados...</div>
          ) : (
            <DataContext.Provider value={{ data, refresh, notify }}>
              <Routes>
                <Route path="/" element={<Dashboard />} />
                <Route path="/leads" element={<Leads />} />
                <Route path="/leads/:id" element={<LeadDetail />} />
                <Route path="/opportunities" element={<Pipeline />} />
                <Route path="/tasks" element={<Tasks />} />
                <Route path="/proposals" element={<Proposals />} />
                <Route path="/analytics" element={<Analytics />} />
                <Route path="/integrations" element={<Integrations />} />
                <Route path="/settings" element={<Settings />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </DataContext.Provider>
          )}
        </div>
        <footer>
          Revenue Recovery <span>·</span> Inteligência para seu processo
          comercial
        </footer>
      </main>
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}
function App() {
  const [authenticated, setAuthenticated] = useState(
    isMock ? sessionStorage.getItem("rr-auth") === "true" : false,
  );
  const [checking, setChecking] = useState(!isMock);
  useEffect(() => {
    if (!isMock)
      api
        .me()
        .then(() => setAuthenticated(true))
        .catch(() => setAuthenticated(false))
        .finally(() => setChecking(false));
  }, []);
  if (checking) return <div className="empty">Verificando sessão...</div>;
  return (
    <BrowserRouter>
      {authenticated ? (
        <Shell
          logout={() => {
            void api
              .logout()
              .then(() => {
                sessionStorage.removeItem("rr-auth");
                setAuthenticated(false);
              })
              .catch(() => alert("Não foi possível sair."));
          }}
        />
      ) : (
        <Login onLogin={() => setAuthenticated(true)} />
      )}
    </BrowserRouter>
  );
}
export default App;
