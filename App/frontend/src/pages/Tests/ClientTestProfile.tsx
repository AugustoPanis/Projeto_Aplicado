import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import { ChevronLeftIcon } from "../../components/icons";
import { useToast } from "../../components/Toast/ToastProvider";
import { listTestsByClient, testTypeLabels } from "../../services/dashboardService";
import { getUser } from "../../services/userService";
import type { DetailedNetworkTest, User } from "../../types";
import { formatCpf, formatDateTime, formatSpeed } from "../../utils/format";
import "./ClientTestProfile.css";

const statusLabels = {
  concluido: "Concluído",
  falha: "Falha",
  em_andamento: "Em andamento",
} as const;

export default function ClientTestProfile() {
  const { id } = useParams();
  const { notify } = useToast();
  const [user, setUser] = useState<User | null>(null);
  const [tests, setTests] = useState<DetailedNetworkTest[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    if (!id) {
      setLoading(false);
      return;
    }

    Promise.all([getUser(id), listTestsByClient(id)])
      .then(([client, history]) => {
        if (!active) return;
        setUser(client);
        setTests(history);
      })
      .catch((error: unknown) => {
        if (active) {
          notify(
            error instanceof Error ? error.message : "Não foi possível carregar o histórico do cliente.",
            "error"
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, notify]);

  const summary = useMemo(() => {
    const average = (values: Array<number | null | undefined>) => {
      const valid = values.filter((value): value is number => typeof value === "number");
      return valid.length ? valid.reduce((total, value) => total + value, 0) / valid.length : null;
    };

    return {
      total: tests.length,
      completed: tests.filter((test) => test.status === "concluido").length,
      download: average(tests.map((test) => test.download)),
      upload: average(tests.map((test) => test.upload)),
      latency: average(tests.map((test) => test.latencia)),
    };
  }, [tests]);

  if (loading) {
    return (
      <div className="page client-profile">
        <Link className="app-button app-button--ghost profile-back" to="/testes">
          <ChevronLeftIcon width={16} height={16} />
          Voltar aos testes
        </Link>
        <div className="panel profile-loading">Carregando perfil e histórico...</div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="page client-profile">
        <Link className="app-button app-button--ghost profile-back" to="/testes">
          <ChevronLeftIcon width={16} height={16} />
          Voltar aos testes
        </Link>
        <div className="panel profile-loading">Cliente não encontrado.</div>
      </div>
    );
  }

  const chronologicalTests = [...tests].reverse();

  return (
    <div className="page client-profile">
      <Link className="app-button app-button--ghost profile-back" to="/testes">
        <ChevronLeftIcon width={16} height={16} />
        Voltar aos testes
      </Link>

      <section className="panel client-profile__identity">
        <div>
          <span className="profile-eyebrow">Perfil do cliente</span>
          <h2>{user.nome}</h2>
          <p>{user.email} · CPF {formatCpf(user.cpf)}</p>
        </div>
        <span className={`status status--${user.status === "ativo" ? "concluido" : "falha"}`}>
          {user.status === "ativo" ? "Ativo" : "Inativo"}
        </span>
      </section>

      <section className="profile-summary">
        <SummaryCard label="Testes enviados" value={String(summary.total)} />
        <SummaryCard label="Concluídos" value={String(summary.completed)} />
        <SummaryCard
          label="Download médio"
          value={summary.download === null ? "—" : formatSpeed(summary.download)}
        />
        <SummaryCard
          label="Upload médio"
          value={summary.upload === null ? "—" : formatSpeed(summary.upload)}
        />
        <SummaryCard
          label="Latência média"
          value={summary.latency === null ? "—" : `${summary.latency.toFixed(0)} ms`}
        />
      </section>

      <section className="profile-charts" aria-label="Gráficos do histórico">
        <MetricChart
          title="Download"
          unit="Mbps"
          tests={chronologicalTests}
          valueOf={(test) => test.download}
          format={(value) => formatSpeed(value)}
        />
        <MetricChart
          title="Upload"
          unit="Mbps"
          tests={chronologicalTests}
          valueOf={(test) => test.upload}
          format={(value) => formatSpeed(value)}
        />
        <MetricChart
          title="Latência"
          unit="ms"
          tests={chronologicalTests}
          valueOf={(test) => test.latencia}
          format={(value) => `${value.toFixed(0)} ms`}
        />
      </section>

      <section className="panel profile-history">
        <header className="profile-history__header">
          <div>
            <h3>Histórico de testes</h3>
            <p>Resultados e dados técnicos enviados pelo aplicativo.</p>
          </div>
          <span>{tests.length} testes</span>
        </header>

        {tests.length === 0 ? (
          <div className="profile-empty">Este cliente ainda não enviou testes.</div>
        ) : (
          <div className="profile-history__list">
            {tests.map((test) => (
              <article className="profile-test" key={test.id}>
                <header className="profile-test__header">
                  <div>
                    <strong>{testTypeLabels[test.tipo]}</strong>
                    <time>{formatDateTime(test.data)}</time>
                  </div>
                  <span className={`status status--${test.status}`}>{statusLabels[test.status]}</span>
                </header>

                <div className="profile-test__metrics">
                  <Metric label="Download" value={test.download === undefined ? "—" : formatSpeed(test.download)} />
                  <Metric label="Upload" value={test.upload === undefined ? "—" : formatSpeed(test.upload)} />
                  <Metric label="Latência" value={test.latencia == null ? "—" : `${test.latencia} ms`} />
                  <Metric label="Perda de pacotes" value={test.perdaPacotes == null ? "—" : `${test.perdaPacotes}%`} />
                  <Metric label="Jitter" value={test.jitter == null ? "—" : `${test.jitter} ms`} />
                </div>

                <details className="profile-test__details">
                  <summary>Ver dados técnicos</summary>
                  <div className="profile-technical">
                    <Metric label="Servidor" value={test.servidor ?? "—"} />
                    <Metric label="IP público" value={test.ipPublico ?? "—"} />
                    <Metric label="Dispositivo" value={test.dispositivo ?? "—"} />
                    <Metric label="Rede" value={test.detalhes?.rede ?? "—"} />
                    <Metric label="IP local" value={test.detalhes?.ipLocal ?? "—"} />
                    <LocationMetric
                      latitude={test.detalhes?.latitude}
                      longitude={test.detalhes?.longitude}
                    />
                    <Metric
                      label="Bytes transferidos"
                      value={`Download: ${test.detalhes?.downloadBytes ?? "—"} · Upload: ${test.detalhes?.uploadBytes ?? "—"}`}
                    />
                  </div>

                  {test.detalhes?.erro && (
                    <p className="profile-test__error">Erro: {test.detalhes.erro}</p>
                  )}
                  {test.detalhes?.ping && (
                    <pre className="profile-test__raw">{test.detalhes.ping}</pre>
                  )}

                  {test.detalhes?.servicos?.map((service) => (
                    <section className="profile-service" key={`${test.id}-${service.id}`}>
                      <header>
                        <strong>{service.servico}</strong>
                        <span>{service.host}</span>
                      </header>
                      <div className="profile-service__metrics">
                        <Metric
                          label={`Ping${service.ping?.metodo === "tcp_connect_443" ? " (TCP/443)" : ""}`}
                          value={
                            service.ping?.mediaMs == null
                              ? "Sem resposta"
                              : `${service.ping.mediaMs.toFixed(1)} ms`
                          }
                        />
                        <Metric
                          label="Perda"
                          value={
                            service.ping?.perdaPacotes == null
                              ? "—"
                              : `${service.ping.perdaPacotes.toFixed(0)}%`
                          }
                        />
                        <Metric label="Saltos" value={String(service.traceroute.length)} />
                      </div>
                      {service.erroPing && (
                        <p className="profile-test__error">Ping: {service.erroPing}</p>
                      )}
                      {service.erroTraceroute && (
                        <p className="profile-test__error">Traceroute: {service.erroTraceroute}</p>
                      )}
                      {service.traceroute.length > 0 && (
                        <ol className="profile-service__hops">
                          {service.traceroute.map((hop, index) => (
                            <li key={`${hop.ttl}-${index}`}>
                              {hop.linha ??
                                `TTL ${hop.ttl}: ${hop.endereco ?? "sem resposta"}${hop.rttMs == null ? "" : ` (${hop.rttMs.toFixed(1)} ms)`}`}
                            </li>
                          ))}
                        </ol>
                      )}
                    </section>
                  ))}

                  {(test.detalhes?.servicos?.length ?? 0) === 0 && (
                    <p className="profile-empty">Este registro não possui medições por serviço.</p>
                  )}
                </details>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <article className="panel profile-summary__card">
      <span>{label}</span>
      <strong>{value}</strong>
    </article>
  );
}

function Metric({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="profile-metric">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function LocationMetric({
  latitude,
  longitude,
}: {
  latitude: number | null | undefined;
  longitude: number | null | undefined;
}) {
  const value =
    latitude == null || longitude == null ? (
      "—"
    ) : (
      <a
        className="profile-metric__link"
        href={`https://www.google.com/maps?q=${latitude},${longitude}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        {latitude}, {longitude}
      </a>
    );

  return <Metric label="Localização" value={value} />;
}

function MetricChart({
  title,
  unit,
  tests,
  valueOf,
  format,
}: {
  title: string;
  unit: string;
  tests: DetailedNetworkTest[];
  valueOf: (test: DetailedNetworkTest) => number | undefined;
  format: (value: number) => string;
}) {
  const points = tests
    .map((test) => ({ test, value: valueOf(test) }))
    .filter((point): point is { test: DetailedNetworkTest; value: number } =>
      typeof point.value === "number"
    )
    .slice(-12);
  const max = Math.max(...points.map((point) => point.value), 1);

  return (
    <article className="panel profile-chart">
      <header>
        <div>
          <h3>{title}</h3>
          <span>{unit} · últimos 12 resultados</span>
        </div>
      </header>
      {points.length === 0 ? (
        <div className="profile-chart__empty">Sem dados para gerar o gráfico.</div>
      ) : (
        <div className="profile-chart__bars" role="img" aria-label={`Histórico de ${title}`}>
          {points.map(({ test, value }) => (
            <div className="profile-chart__point" key={test.id}>
              <div
                className="profile-chart__bar"
                style={{ height: `${Math.max((value / max) * 100, 8)}%` }}
                title={`${formatDateTime(test.data)} · ${format(value)}`}
              />
              <small>{new Date(test.data).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })}</small>
            </div>
          ))}
        </div>
      )}
    </article>
  );
}
