import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { DownloadIcon, SearchIcon, UploadIcon, WifiIcon } from "../../components/icons";
import { listTests, testTypeLabels } from "../../services/dashboardService";
import { formatDateTime, formatSpeed, initials } from "../../utils/format";
import type { NetworkTest, TestStatus, TestType } from "../../types";
import "./Tests.css";

const statusLabels: Record<TestStatus, string> = {
  concluido: "Concluído",
  falha: "Falha",
  em_andamento: "Em andamento",
};

export default function Tests() {
  const navigate = useNavigate();
  const [tests, setTests] = useState<NetworkTest[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"todos" | TestType>("todos");
  const [statusFilter, setStatusFilter] = useState<"todos" | TestStatus>("todos");

  useEffect(() => {
    let active = true;
    listTests()
      .then((data) => {
        if (active) setTests(data);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return tests.filter((test) => {
      if (typeFilter !== "todos" && test.tipo !== typeFilter) return false;
      if (statusFilter !== "todos" && test.status !== statusFilter) return false;
      if (!term) return true;
      return test.userName.toLowerCase().includes(term);
    });
  }, [tests, search, typeFilter, statusFilter]);

  const resumo = useMemo(
    () => ({
      total: filtered.length,
      sucesso: filtered.filter((t) => t.status === "concluido").length,
      falha: filtered.filter((t) => t.status === "falha").length,
    }),
    [filtered]
  );

  return (
    <div className="page tests">
      <div className="tests-summary">
        <div>
          <span>Total filtrado</span>
          <strong>{resumo.total}</strong>
        </div>
        <div>
          <span>Concluídos</span>
          <strong className="is-mint">{resumo.sucesso}</strong>
        </div>
        <div>
          <span>Falhas</span>
          <strong className="is-danger">{resumo.falha}</strong>
        </div>
        <div className="tests-summary__hint">
          <WifiIcon width={16} height={16} />
          Diagnósticos enviados pelos usuários via aplicativo.
        </div>
      </div>

      <section className="panel tests-panel">
        <div className="users-toolbar">
          <div className="users-search">
            <SearchIcon width={17} height={17} />
            <input
              type="search"
              placeholder="Buscar por cliente..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Buscar testes"
            />
          </div>

          <select
            className="users-filter"
            value={typeFilter}
            onChange={(event) => setTypeFilter(event.target.value as "todos" | TestType)}
            aria-label="Filtrar por tipo"
          >
            <option value="todos">Todos os tipos</option>
            {(Object.keys(testTypeLabels) as TestType[]).map((tipo) => (
              <option key={tipo} value={tipo}>
                {testTypeLabels[tipo]}
              </option>
            ))}
          </select>

          <select
            className="users-filter"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value as "todos" | TestStatus)}
            aria-label="Filtrar por resultado"
          >
            <option value="todos">Todos os resultados</option>
            <option value="concluido">Concluídos</option>
            <option value="falha">Falhas</option>
            <option value="em_andamento">Em andamento</option>
          </select>

          <span className="users-count">{filtered.length} testes</span>
        </div>

        <div className="table-wrap">
          <table className="data-table tests-table">
            <thead>
              <tr>
                <th>Cliente</th>
                <th>Teste</th>
                <th>Resultado</th>
                <th>Download</th>
                <th>Upload</th>
                <th>Latência</th>
                <th>Data</th>
              </tr>
            </thead>
            <tbody>
              {loading
                ? Array.from({ length: 8 }).map((_, index) => (
                    <tr key={`skeleton-${index}`}>
                      <td><span className="skeleton" style={{ display: "block", width: 150, height: 12 }} /></td>
                      <td><span className="skeleton" style={{ display: "block", width: 90, height: 12 }} /></td>
                      <td><span className="skeleton" style={{ display: "block", width: 80, height: 12 }} /></td>
                      <td><span className="skeleton" style={{ display: "block", width: 70, height: 12 }} /></td>
                      <td><span className="skeleton" style={{ display: "block", width: 70, height: 12 }} /></td>
                      <td><span className="skeleton" style={{ display: "block", width: 50, height: 12 }} /></td>
                      <td><span className="skeleton" style={{ display: "block", width: 110, height: 12 }} /></td>
                    </tr>
                  ))
                : filtered.map((test) => {
                    const canOpenProfile = Boolean(test.userId);
                    const openProfile = () => {
                      if (test.userId) navigate(`/testes/cliente/${test.userId}`);
                    };
                    return (
                    <tr
                      key={test.id}
                      className={canOpenProfile ? "tests-row--clickable" : undefined}
                      role={canOpenProfile ? "link" : undefined}
                      tabIndex={canOpenProfile ? 0 : undefined}
                      aria-label={canOpenProfile ? `Abrir perfil de ${test.userName}` : undefined}
                      onClick={canOpenProfile ? openProfile : undefined}
                      onKeyDown={
                        canOpenProfile
                          ? (event) => {
                              if (event.key === "Enter" || event.key === " ") {
                                event.preventDefault();
                                openProfile();
                              }
                            }
                          : undefined
                      }
                    >
                      <td>
                        <div className="cell-user">
                          <span className="cell-user__avatar">{initials(test.userName)}</span>
                          <span>{test.userName}</span>
                        </div>
                      </td>
                      <td><span className="test-type">{testTypeLabels[test.tipo]}</span></td>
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
                        {test.upload ? (
                          <span className="speed speed--upload">
                            <UploadIcon width={13} height={13} />
                            {formatSpeed(test.upload)}
                          </span>
                        ) : (
                          <span className="cell-muted">—</span>
                        )}
                      </td>
                      <td><span className="cell-latency">{test.latencia ?? "—"} ms</span></td>
                      <td><span className="cell-muted">{formatDateTime(test.data)}</span></td>
                    </tr>
                    );
                  })}
            </tbody>
          </table>
        </div>

        {!loading && filtered.length === 0 && (
          <div className="users-empty">
            <span className="users-empty__icon">
              <SearchIcon width={22} height={22} />
            </span>
            <strong>Nenhum teste encontrado</strong>
            <p>Ajuste os filtros para visualizar outros diagnósticos.</p>
          </div>
        )}
      </section>
    </div>
  );
}
