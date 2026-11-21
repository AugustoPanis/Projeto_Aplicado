import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { ActivityIcon, AlertIcon, EyeIcon, EyeOffIcon, ShieldIcon, SparklesIcon, WifiIcon,} from "../../components/icons";
import { login, isAuthenticated } from "../../services/authService";
import "./Login.css";

export default function Login() {
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isAuthenticated()) {
      navigate("/dashboard", { replace: true });
    }
  }, [navigate]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      await login(identifier, password);
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro inesperado. Tente novamente.");
      setLoading(false);
    }
  }

  function handleChange(setter: (value: string) => void) {
    return (event: ChangeEvent<HTMLInputElement>) => {
      setter(event.target.value);
      if (error) setError("");
    };
  }

  return (
    <div className="login">
      <div className="login__glow login__glow--mint" />
      <div className="login__glow login__glow--blue" />
      <div className="login__grid" />

      <section className="login__brand">
        <div className="login__logo">
          <span>ACS</span>
        </div>

        <div className="login__pitch">
          <span className="login__eyebrow">
            <SparklesIcon width={14} height={14} />
            Console de gestão de rede
          </span>
          <h1>
            Controle cada teste.
            <br />
            <span>Entenda cada conexão.</span>
          </h1>
          <p>
            Centralize clientes, acompanhe diagnósticos em tempo real e mantenha a
            qualidade da rede sob controle em um só lugar.
          </p>

          <ul className="login__features">
            <li>
              <span className="login__feature-icon login__feature-icon--mint">
                <ActivityIcon width={17} height={17} />
              </span>
              <div>
                <strong>Diagnósticos em tempo real</strong>
                <small>Speed test, ping, traceroute e Wi-Fi</small>
              </div>
            </li>
            <li>
              <span className="login__feature-icon login__feature-icon--blue">
                <ShieldIcon width={17} height={17} />
              </span>
              <div>
                <strong>Gestão de acessos</strong>
                <small>Clientes e administradores com controle total</small>
              </div>
            </li>
            <li>
              <span className="login__feature-icon login__feature-icon--pink">
                <WifiIcon width={17} height={17} />
              </span>
              <div>
                <strong>Visão consolidada</strong>
                <small>Indicadores da operação em um único painel</small>
              </div>
            </li>
          </ul>
        </div>

        <p className="login__copyright">
          © {new Date().getFullYear()} ACS Console · Projeto Aplicado
        </p>
      </section>

      <section className="login__panel">
        <form className="login__form" onSubmit={handleSubmit} noValidate>
          <header>
            <h2>Bem-vindo de volta</h2>
            <p>Acesse o painel administrativo para continuar.</p>
          </header>

          <div className="field">
            <label htmlFor="identifier">CPF ou e-mail</label>
            <input
              id="identifier"
              name="identifier"
              autoComplete="username"
              placeholder="000.000.000-00 ou admin@acs.com"
              value={identifier}
              onChange={handleChange(setIdentifier)}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="password">Senha</label>
            <div className="login__password">
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Digite sua senha"
                value={password}
                onChange={handleChange(setPassword)}
                required
              />
              <button
                type="button"
                className="login__eye"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
              >
                {showPassword ? <EyeOffIcon width={18} height={18} /> : <EyeIcon width={18} height={18} />}
              </button>
            </div>
          </div>

          {error && (
            <div className="login__error" role="alert">
              <AlertIcon width={16} height={16} />
              <span>{error}</span>
            </div>
          )}

          <button type="submit" className="login__submit" disabled={loading}>
            {loading ? (
              <>
                <span className="login__spinner" />
                Autenticando...
              </>
            ) : (
              "Entrar na plataforma"
            )}
          </button>

          <p className="login__security">
            <ShieldIcon width={14} height={14} />
            Acesso restrito a administradores autorizados.
          </p>
        </form>
      </section>
    </div>
  );
}
