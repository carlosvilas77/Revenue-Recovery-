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
import { CreateOrganization } from "./components/CreateOrganization";
import { OrganizationList } from "./components/OrganizationList";
import {
  Dashboard,
  Leads,
  Pipeline,
  Tasks,
  Proposals,
  Analytics,
} from "./pages/main";
import { Integrations, LeadDetail, Settings } from "./pages/extra";
import { api, ApiError, isMock } from "./services/api";
import type { CurrentOrganization, Store, User } from "./types";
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
function Login({ onLogin, notice }: { onLogin: (user: User) => void; notice: string }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [showAccessInfo, setShowAccessInfo] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault();
    try {
      const user = await api.login(email, password);
      if (isMock) sessionStorage.setItem("rr-auth", "true");
      onLogin(user);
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
        {(error || notice) && <p className="error" role="alert">{error || notice}</p>}
        <button className="btn primary">Entrar</button>
        <button type="button" className="access-link" onClick={() => setShowAccessInfo(!showAccessInfo)} aria-expanded={showAccessInfo}>
          Criar conta ou aceitar convite
        </button>
        {showAccessInfo && <div className="access-info" role="status">
          <strong>Acesso à sua organização</strong>
          <p>Após entrar com sua conta, você poderá criar sua primeira organização caso necessário. Convites ainda não estão disponíveis.</p>
        </div>}
      </form>
    </div>
  );
}
function Shell({ logout, user }: { logout: () => void; user: User }) {
  const [data, setData] = useState<Store | null>(null);
  const [organization, setOrganization] = useState<CurrentOrganization | null>(null);
  const [organizationError, setOrganizationError] = useState("");
  const [organizationLoading, setOrganizationLoading] = useState(true);
  const [showOrganizations, setShowOrganizations] = useState(false);
  async function loadOrganization() { setOrganizationLoading(true); setOrganizationError(""); try { setOrganization(await api.currentOrganization()); } catch (e) { setOrganization(null); setOrganizationError(e instanceof Error ? e.message : "Erro ao carregar a organiza\u00e7\u00e3o."); } finally { setOrganizationLoading(false); } }
  const [error, setError] = useState("");
  const [errorStatus, setErrorStatus] = useState<number | null>(null);
  const [showCreateOrganization, setShowCreateOrganization] = useState(false);
  const [createdOrganizationName, setCreatedOrganizationName] = useState("");
  const [toast, setToast] = useState("");
  const [menu, setMenu] = useState(false);
  const [query, setQuery] = useState("");
  const navigate = useNavigate();
  async function refresh() {
    try {
      setData(await api.load());
      setError("");
      setErrorStatus(null);
    } catch (e) {
      setErrorStatus(e instanceof ApiError ? e.status : null);
      setError(e instanceof Error ? e.message : "Erro ao carregar dados");
      throw e;
    }
  }
  useEffect(() => {
    void refresh().catch(() => {});
    void loadOrganization();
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
          <div className="workspace-icon">{isMock ? "D" : "O"}</div>
          <span>
            <b>{organization?.name || "Organização"}</b>
            <small>{organizationLoading ? "Carregando..." : organizationError ? "Não disponível" : isMock ? "Dados de demonstração" : "Organização atual"}</small>
          </span>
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
              navigate(`/leads?q=${encodeURIComponent(query.trim())}`);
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
            <span className="profile-avatar">{isMock ? "D" : "U"}</span>
            <span>
              <b>{user.name}</b>
              <small>{user.email}</small>
            </span>
            <ChevronDown size={14} />
          </div>
        </header>
        <div className="content">
          {createdOrganizationName && <div className="organization-created" role="status">Organização <strong>{createdOrganizationName}</strong> criada. Sua conta foi vinculada como proprietária.</div>}
          {error ? (
            <div className="panel error-panel">
              <h2>Não foi possível carregar os dados</h2>
              <p role="alert">{error}</p>
              <div className="organization-error-actions"><button className="btn" onClick={() => void refresh().catch(() => {})}>Tentar novamente</button>
              {errorStatus === 403 && !showCreateOrganization && !createdOrganizationName && <button className="btn primary" onClick={() => setShowCreateOrganization(true)}>Criar primeira organização</button>}</div>
              {errorStatus === 403 && !createdOrganizationName && <p>Se você ainda não possui uma organização, pode criá-la. O acesso também pode estar bloqueado por outras razões.</p>}
              <button className="btn" onClick={() => setShowOrganizations(!showOrganizations)}>{showOrganizations ? "Ocultar organizações" : "Ver organizações vinculadas"}</button>
              {showOrganizations && <OrganizationList />}
              {showCreateOrganization && <CreateOrganization onCancel={() => setShowCreateOrganization(false)} onRetry={() => { setShowCreateOrganization(false); void refresh().catch(() => {}); }} onCreated={async (organization) => { setCreatedOrganizationName(organization.name); setShowCreateOrganization(false); void loadOrganization(); try { await refresh(); navigate("/"); } catch { /* A organizacao foi criada; a mensagem de carregamento permanece visivel. */ } }} />}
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
                <Route path="/settings" element={<Settings organization={organization} organizationLoading={organizationLoading} organizationError={organizationError} retryOrganization={() => void loadOrganization()} />} />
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
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(true);
  const [sessionError, setSessionError] = useState("");
  const [notice, setNotice] = useState("");
  async function checkSession() {
    setChecking(true); setSessionError("");
    try {
      if (isMock && sessionStorage.getItem("rr-auth") !== "true") { setUser(null); return; }
      setUser(await api.me());
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) setUser(null);
      else setSessionError(error instanceof Error ? error.message : "Não foi possível verificar a sessão.");
    } finally { setChecking(false); }
  }
  useEffect(() => { void checkSession(); }, []);
  useEffect(() => {
    const expire = () => { setUser(null); setNotice("Sua sessão expirou. Entre novamente."); };
    window.addEventListener("rr-session-expired", expire);
    return () => window.removeEventListener("rr-session-expired", expire);
  }, []);
  if (checking) return <div className="empty">Verificando sessão...</div>;
  if (sessionError) return <div className="login-page"><div className="login-card"><h2>Não foi possível verificar a sessão</h2><p role="alert">{sessionError}</p><button className="btn primary" onClick={() => void checkSession()}>Tentar novamente</button></div></div>;
  return <BrowserRouter>{user ? <Shell user={user} logout={() => {
    void api.logout().then(() => { if (isMock) sessionStorage.removeItem("rr-auth"); setUser(null); setNotice(""); }).catch((error: unknown) => { if (!(error instanceof ApiError && error.status === 401)) alert(error instanceof Error ? error.message : "Não foi possível sair."); });
  }} /> : <Login notice={notice} onLogin={(nextUser) => {setNotice(""); setUser(nextUser);}} />}</BrowserRouter>;
}
export default App;
