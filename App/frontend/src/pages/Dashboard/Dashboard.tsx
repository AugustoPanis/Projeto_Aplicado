import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ActivityIcon,
  AlertIcon,
  ClockIcon,
  DownloadIcon,
  RefreshIcon,
  ShieldIcon,
  SparklesIcon,
  UsersIcon,
  WifiIcon,
} from "../../components/icons";
import { getDashboardStats, testTypeLabels } from "../../services/dashboardService";
import { getCurrentUser } from "../../services/authService";
import { firstName, formatNumber, formatRelative, formatSpeed } from "../../utils/format";
import type { DashboardStats, TestStatus } from "../../types";
import { useToast } from "../../components/Toast/ToastProvider";
import "./Dashboard.css";

const statusLabels: Record<TestStatus, string> = {
  concluido: "Concluído",
  falha: "Falha",
  em_andamento: "Em andamento",
};

export default function Dashboard() {
  const navigate = useNavigate();
  const { notify } = useToast();
  const user = getCurrentUser();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updatedAt, setUpdatedAt] = useState(new Date());

  const load = useCallback(
    async (silent = false) => {
      if (silent) setRefreshing(true);
      else setLoading(true);

      try {
        const data = await getDashboardStats();
        setStats(data);
        setUpdatedAt(new Date());
      } catch {
        notify("Não foi possível carregar os indicadores.", "error");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [notify]
  );

  useEffect(() => {
    load();
  }, [load]);

  if (loading || !stats) {
    return <DashboardSkeleton />;
  }

  const max24h = Math.max(...stats.last24h.map((point) => point.value), 1);
  const inativos = stats.totalUsuarios - stats.usuariosAtivos;
  const totalTipos = stats.porTipo.reduce((acc, item) => acc + item.total, 0) || 1;
  const deltaPositive = stats.testesHojeVariacao >= 0;

  return (
    <div className="page dashboard">
      <div className="dash-toolbar">
        <div className="dash-toolbar__greeting">
          <h2>Olá, {user ? firstName(user.nome) : "administrador"}</h2>
          <p>
            Aqui está o resumo da operação · atualizado às{" "}
            {updatedAt.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
          </p>
        </div>
        <button
          type="button"
          className="app-button app-button--ghost dash-refresh"
          onClick={() => load(true)}
          disabled={refreshing}
        >
          <RefreshIcon
            width={16}
            height={16}
            className={refreshing ? "is-spinning" : undefined}
          />
          {refreshing ? "Atualizando" : "Atualizar"}
        </button>
      </div>

      <section className="kpi-grid">
        <article className="kpi">
          <div className="kpi__top">
            <span className="kpi__icon kpi__icon--mint">
              <ActivityIcon width={19} height={19} />
            </span>
            <span className={`kpi__delta ${deltaPositive ? "is-up" : "is-down"}`}>
              {deltaPositive ? "▲" : "▼"} {Math.abs(stats.testesHojeVariacao).toFixed(1)}%
            </span>
          </div>
          <strong className="kpi__value">{formatNumber(stats.testesHoje)}</strong>
          <span className="kpi__label">Testes hoje</span>
          <div className="kpi__spark">
            {stats.semana.map((day) => (
              <span
                key={day.label}
                className="kpi__spark-bar"
                style={{
                  height: `${Math.max(14, (day.value / Math.max(...stats.semana.map((d) => d.value), 1)) * 100)}%`,
                }}
                title={`${day.label}: ${day.value} testes`}
              />
            ))}
          </div>
        </article>

        <article className="kpi">
          <div className="kpi__top">
            <span className="kpi__icon kpi__icon--blue">
              <UsersIcon width={19} height={19} />
            </span>
            <span className="kpi__tag">{stats.totalUsuarios} cadastrados</span>
          </div>
          <strong className="kpi__value">{formatNumber(stats.usuariosAtivos)}</strong>
          <span className="kpi__label">Usuários ativos</span>
          <div className="kpi__progress">
            <span style={{ width: `${stats.onlinePercent}%` }} />
          </div>
          <span className="kpi__hint">{stats.onlinePercent.toFixed(0)}% da base está ativa</span>
        </article>

        <article className="kpi">
          <div className="kpi__top">
            <span className="kpi__icon kpi__icon--mint">
              <ShieldIcon width={19} height={19} />
            </span>
            <span className="kpi__tag">últimos 7 dias</span>
          </div>
          <strong className="kpi__value">{stats.taxaSucesso.toFixed(1)}%</strong>
          <span className="kpi__label">Taxa de sucesso</span>
          <div className="kpi__progress kpi__progress--mint">
            <span style={{ width: `${stats.taxaSucesso}%` }} />
          </div>
          <span className="kpi__hint">Testes concluídos sem falha</span>
        </article>

        <article className="kpi">
          <div className="kpi__top">
            <span className="kpi__icon kpi__icon--amber">
              <ClockIcon width={19} height={19} />
            </span>
            <span className="kpi__tag">média geral</span>
          </div>
          <strong className="kpi__value">
            {stats.latenciaMedia.toFixed(0)}
            <small>ms</small>
          </strong>
          <span className="kpi__label">Latência média</span>
          <div className="kpi__quality">
            <span className="kpi__quality-dot" />
            Qualidade da rede estável
          </div>
        </article>
      </section>

      <section className="dash-grid">
        <article className="panel panel--chart">
          <header className="panel__header">
            <div>
              <h3>Testes nas últimas 24 horas</h3>
              <p>Volume de diagnósticos executados pelos clientes por hora.</p>
            </div>
            <span className="panel__badge panel__badge--mint">
              {formatNumber(stats.last24h.reduce((acc, p) => acc + p.value, 0))} testes
            </span>
          </header>

          <div className="chart24">
            <div className="chart24__grid">
              <span />
              <span />
              <span />
              <span />
            </div>
            <div className="chart24__bars">
              {stats.last24h.map((point, index) => (
                <div key={`${point.label}-${index}`} className="chart24__col">
                  <div
                    className="chart24__bar"
                    style={{ height: `${Math.max(3, (point.value / max24h) * 100)}%` }}
                    title={`${point.label} · ${point.value} testes`}
                  >
                    <span className="chart24__tooltip">{point.value}</span>
                  </div>
                  {index % 3 === 0 && <span className="chart24__label">{point.label}</span>}
                </div>
              ))}
            </div>
          </div>

          <footer className="chart24__footer">
            <span>
              <i className="dot dot--mint" /> Testes processados
            </span>
            <span>Pico de {formatNumber(max24h)} testes/hora</span>
          </footer>
        </article>

        <article className="panel panel--health">
          <header className="panel__header">
            <div>
              <h3>Saúde da base</h3>
              <p>Usuários com acesso liberado.</p>
            </div>
            <WifiIcon width={18} height={18} className="panel__muted-icon" />
          </header>

          <div className="health">
            <div
              className="health__donut"
              style={{
                background: `conic-gradient(var(--mint) 0% ${stats.onlinePercent}%, rgba(255,255,255,0.07) ${stats.onlinePercent}% 100%)`,
              }}
            >
              <div className="health__donut-inner">
                <strong>{stats.onlinePercent.toFixed(0)}%</strong>
                <small>ativos</small>
              </div>
            </div>
            <div className="health__legend">
              <div>
                <span className="dot dot--mint" />
                <p>Ativos</p>
                <strong>{stats.usuariosAtivos}</strong>
              </div>
              <div>
                <span className="dot dot--muted" />
                <p>Inativos</p>
                <strong>{inativos}</strong>
              </div>
              <div>
                <span className="dot dot--blue" />
                <p>Total</p>
                <strong>{stats.totalUsuarios}</strong>
              </div>
            </div>
          </div>

          <div className="health__note">
            <ShieldIcon width={15} height={15} />
            {stats.onlinePercent >= 70
              ? "Base saudável, acima da meta de 70%."
              : "Atenção: base abaixo da meta de 70% de usuários ativos."}
          </div>
        </article>

        <article className="panel panel--recent">
          <header className="panel__header">
            <div>
              <h3>Últimos testes</h3>
              <p>Diagnósticos mais recentes enviados pelos usuários.</p>
            </div>
            <button
              type="button"
              className="panel__link"
              onClick={() => navigate("/testes")}
            >
              Ver todos
            </button>
          </header>

          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Cliente</th>
                  <th>Teste</th>
                  <th>Resultado</th>
                  <th>Velocidade</th>
                  <th>Latência</th>
                  <th>Quando</th>
                </tr>
              </thead>
              <tbody>
                {stats.recentTests.map((test) => (
                  <tr key={test.id}>
                    <td>
                      <div className="cell-user">
                        <span className="cell-user__avatar">
                          {test.userName
                            .split(" ")
                            .map((part) => part[0])
                            .slice(0, 2)
                            .join("")}
                        </span>
                        <span>{test.userName}</span>
                      </div>
                    </td>
                    <td>
                      <span className="test-type">{testTypeLabels[test.tipo]}</span>
                    </td>
                    <td>
                      <span className={`status status--${test.status}`}>
                        {statusLabels[test.status]}
                      </span>
                    </td>
                    <td>
                      {test.download ? (
                        <span className="speed">
                          <DownloadIcon width={13} height={13} />
                          {formatSpeed(test.download)}
                        </span>
                      ) : (
                        <span className="cell-muted">—</span>
                      )}
                    </td>
                    <td>
                      <span className="cell-latency">{test.latencia ?? "—"} ms</span>
                    </td>
                    <td>
                      <span className="cell-muted">{formatRelative(test.data)}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>

        <article className="panel panel--types">
          <header className="panel__header">
            <div>
              <h3>Distribuição por tipo</h3>
              <p>Diagnósticos realizados no período.</p>
            </div>
          </header>

          <div className="types">
            {stats.porTipo.map((item) => (
              <div key={item.tipo} className="types__row">
                <div className="types__info">
                  <span>{testTypeLabels[item.tipo]}</span>
                  <strong>{formatNumber(item.total)}</strong>
                </div>
                <div className="types__track">
                  <span
                    style={{
                      width: `${(item.total / totalTipos) * 100}%`,
                      background: item.cor,
                    }}
                  />
                </div>
                <small>{((item.total / totalTipos) * 100).toFixed(1)}%</small>
              </div>
            ))}
          </div>

          <div className="types__callout">
            <AlertIcon width={16} height={16} />
            <p>
              <strong>{stats.porTipo[0]?.total ?? 0}</strong> speed tests no total. Mantenha o
              firmware dos dispositivos atualizado para reduzir falhas.
            </p>
          </div>
        </article>

        <article className="panel panel--ai">
          <div className="ai__glow" />
          <header className="ai__header">
            <span className="ai__icon">
              <SparklesIcon width={18} height={18} />
            </span>
            <div>
              <h3>Resumo por IA</h3>
              <p>Análise automática da operação</p>
            </div>
          </header>
          <p className="ai__text">
            {stats.taxaSucesso >= 95
              ? "Nenhuma anomalia crítica detectada. A taxa de sucesso dos diagnósticos está dentro do esperado e a latência média permanece estável. Continue monitorando os usuários inativos para evitar quedas de engajamento."
              : "Identificamos falhas acima do normal nos diagnósticos recentes. Recomendamos revisar os dispositivos com maior incidência de erro e validar a conectividade dos usuários inativos."}
          </p>
          <div className="ai__metrics">
            <div>
              <small>Testes hoje</small>
              <strong>{stats.testesHoje}</strong>
            </div>
            <div>
              <small>Taxa de sucesso</small>
              <strong>{stats.taxaSucesso.toFixed(1)}%</strong>
            </div>
            <div>
              <small>Latência média</small>
              <strong>{stats.latenciaMedia.toFixed(0)} ms</strong>
            </div>
          </div>
        </article>
      </section>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="page dashboard">
      <div className="dash-toolbar">
        <div>
          <div className="skeleton" style={{ width: 220, height: 22 }} />
          <div className="skeleton" style={{ width: 320, height: 13, marginTop: 10 }} />
        </div>
        <div className="skeleton" style={{ width: 110, height: 40 }} />
      </div>
      <section className="kpi-grid">
        {[0, 1, 2, 3].map((item) => (
          <div key={item} className="kpi">
            <div className="skeleton" style={{ width: 40, height: 40, borderRadius: 12 }} />
            <div className="skeleton" style={{ width: 110, height: 30, marginTop: 18 }} />
            <div className="skeleton" style={{ width: 90, height: 12, marginTop: 10 }} />
            <div className="skeleton" style={{ width: "100%", height: 8, marginTop: 16 }} />
          </div>
        ))}
      </section>
      <section className="dash-grid">
        <div className="panel" style={{ minHeight: 300 }}>
          <div className="skeleton" style={{ width: 240, height: 16 }} />
          <div className="skeleton" style={{ width: "100%", height: 200, marginTop: 24 }} />
        </div>
        <div className="panel" style={{ minHeight: 300 }}>
          <div className="skeleton" style={{ width: 160, height: 16 }} />
          <div className="skeleton" style={{ width: 160, height: 160, margin: "30px auto 0", borderRadius: "50%" }} />
        </div>
      </section>
    </div>
  );
}
