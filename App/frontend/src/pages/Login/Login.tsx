import { useState, type ChangeEvent, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { login } from "../../services/authService";
import "./Login.css";

interface LoginForm {
  cpf: string;
  senha: string;
}

export default function Login() {
  const navigate = useNavigate();
  const [form, setForm] = useState<LoginForm>({ cpf: "", senha: "" });
  const [error, setError] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [showPassword, setShowPassword] = useState<boolean>(false);

  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await login(form.cpf, form.senha);
      navigate("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha na autenticação do operador.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-wrapper">
      <aside className="login-hero">
        <div className="hero-content">
          <div className="status-badge">
            <span className="status-dot"></span>
            Operação de Rede
          </div>
          <h2 className="hero-title">Diagnóstico & Monitoramento</h2>
          <p className="hero-description">
            Plataforma interna de homologação e testes de conectividade do cliente em tempo real.
          </p>
        </div>
        <div className="hero-footer">
          <span>&copy; {new Date().getFullYear()} ADS2025 ° Augusto, Ighor & Andrei</span>
        </div>
      </aside>

      <main className="login-form-container">
        <div className="form-box">
          <header className="form-header">
            <span className="sub-title">Acesso Restrito</span>
            <h1>Log In</h1>
          </header>

          {error && (
            <div className="error-banner">
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="custom-form">
            <div className="input-field">
              <input
                id="cpf"
                name="cpf"
                type="text"
                placeholder=" "
                value={form.cpf}
                onChange={handleChange}
                required
                autoComplete="username"
              />
              <label htmlFor="cpf">CPF do Operador</label>
            </div>

            <div className="input-field">
              <input
                id="senha"
                name="senha"
                type={showPassword ? "text" : "password"}
                placeholder=" "
                value={form.senha}
                onChange={handleChange}
                required
                autoComplete="current-password"
              />
              <label htmlFor="senha">Senha</label>
              <button
                type="button"
                className="btn-toggle-pass"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? "Ocultar" : "Mostrar"}
              </button>
            </div>

            <div className="form-actions">
              <button type="submit" className="btn-action" disabled={loading}>
                {loading ? "Entrando..." : "Acessar Painel →"}
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}