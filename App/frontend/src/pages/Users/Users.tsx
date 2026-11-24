import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  AlertIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  EditIcon,
  EyeIcon,
  EyeOffIcon,
  PlusIcon,
  SearchIcon,
  ShieldIcon,
  TrashIcon,
  UsersIcon,
} from "../../components/icons";
import Modal from "../../components/Modal/Modal";
import { useToast } from "../../components/Toast/ToastProvider";
import {
  createUser,
  deleteUser,
  listUsers,
  updateUser,
} from "../../services/userService";
import { getCurrentUser } from "../../services/authService";
import type { Role, User, UserInput, UserStatus } from "../../types";
import { formatCpf, formatDateTime, formatRelative, initials, onlyDigits } from "../../utils/format";
import "./Users.css";

const PAGE_SIZE = 8;

const emptyForm: UserInput = {
  nome: "",
  cpf: "",
  email: "",
  role: "cliente",
  status: "ativo",
  senha: "",
};

export default function Users() {
  const { notify } = useToast();
  const currentUser = getCurrentUser();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("todos");
  const [statusFilter, setStatusFilter] = useState("todos");
  const [page, setPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);
  const [deleting, setDeleting] = useState<User | null>(null);
  const [removing, setRemoving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await listUsers();
      setUsers(data);
    } catch {
      notify("Não foi possível carregar os usuários.", "error");
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    setPage(1);
  }, [search, roleFilter, statusFilter]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    const digits = onlyDigits(search);

    return users.filter((user) => {
      if (roleFilter !== "todos" && user.role !== roleFilter) return false;
      if (statusFilter !== "todos" && user.status !== statusFilter) return false;
      if (!term) return true;
      return (
        user.nome.toLowerCase().includes(term) ||
        user.email.toLowerCase().includes(term) ||
        (digits.length > 0 && onlyDigits(user.cpf).includes(digits))
      );
    });
  }, [users, search, roleFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const stats = useMemo(
    () => ({
      total: users.filter((u) => u.role === "cliente").length,
      ativos: users.filter((u) => u.role === "cliente" && u.status === "ativo").length,
      admins: users.filter((u) => u.role === "operador").length,
    }),
    [users]
  );

  function openCreate() {
    setEditing(null);
    setFormOpen(true);
  }

  function openEdit(user: User) {
    setEditing(user);
    setFormOpen(true);
  }

  async function handleSubmit(input: UserInput) {
    if (editing) {
      const updated = await updateUser(editing.id, input);
      setUsers((current) => current.map((u) => (u.id === updated.id ? updated : u)));
      notify(`Usuário "${updated.nome}" atualizado com sucesso.`);
    } else {
      const created = await createUser(input);
      setUsers((current) => [...current, created]);
      notify(`Usuário "${created.nome}" cadastrado com sucesso.`);
    }
    setFormOpen(false);
    setEditing(null);
  }

  async function confirmDelete() {
    if (!deleting) return;
    setRemoving(true);
    try {
      await deleteUser(deleting.id);
      setUsers((current) => current.filter((u) => u.id !== deleting.id));
      notify(`Usuário "${deleting.nome}" removido.`);
      setDeleting(null);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Erro ao remover usuário.", "error");
    } finally {
      setRemoving(false);
    }
  }

  return (
    <div className="page users">
      <div className="users-summary">
        <div className="users-summary__item">
          <span className="users-summary__icon users-summary__icon--blue">
            <UsersIcon width={17} height={17} />
          </span>
          <div>
            <strong>{stats.total}</strong>
            <small>Clientes cadastrados</small>
          </div>
        </div>
        <div className="users-summary__item">
          <span className="users-summary__icon users-summary__icon--mint">
            <span className="pulse-dot" />
          </span>
          <div>
            <strong>{stats.ativos}</strong>
            <small>Clientes ativos</small>
          </div>
        </div>
        <div className="users-summary__item">
          <span className="users-summary__icon users-summary__icon--pink">
            <ShieldIcon width={17} height={17} />
          </span>
          <div>
            <strong>{stats.admins}</strong>
            <small>Administradores</small>
          </div>
        </div>
        <button type="button" className="app-button app-button--primary users-new" onClick={openCreate}>
          <PlusIcon width={17} height={17} />
          Novo usuário
        </button>
      </div>

      <section className="panel users-panel">
        <div className="users-toolbar">
          <div className="users-search">
            <SearchIcon width={17} height={17} />
            <input
              type="search"
              placeholder="Buscar por nome, e-mail ou CPF..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Buscar usuários"
            />
          </div>

          <select
            className="users-filter"
            value={roleFilter}
            onChange={(event) => setRoleFilter(event.target.value)}
            aria-label="Filtrar por perfil"
          >
            <option value="todos">Todos os perfis</option>
            <option value="cliente">Clientes</option>
            <option value="operador">Administradores</option>
          </select>

          <select
            className="users-filter"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Filtrar por status"
          >
            <option value="todos">Todos os status</option>
            <option value="ativo">Ativos</option>
            <option value="inativo">Inativos</option>
          </select>

          <span className="users-count">{filtered.length} resultado(s)</span>
        </div>

        <div className="table-wrap">
          <table className="data-table users-table">
            <thead>
              <tr>
                <th>Usuário</th>
                <th>CPF</th>
                <th>Perfil</th>
                <th>Status</th>
                <th>Último acesso</th>
                <th aria-label="Ações" />
              </tr>
            </thead>
            <tbody>
              {loading
                ? Array.from({ length: 6 }).map((_, index) => (
                    <tr key={`skeleton-${index}`}>
                      <td>
                        <div className="user-cell">
                          <span className="skeleton" style={{ width: 36, height: 36, borderRadius: "50%" }} />
                          <div>
                            <span className="skeleton" style={{ display: "block", width: 130, height: 12 }} />
                            <span
                              className="skeleton"
                              style={{ display: "block", width: 170, height: 10, marginTop: 7 }}
                            />
                          </div>
                        </div>
                      </td>
                      <td><span className="skeleton" style={{ display: "block", width: 100, height: 12 }} /></td>
                      <td><span className="skeleton" style={{ display: "block", width: 70, height: 12 }} /></td>
                      <td><span className="skeleton" style={{ display: "block", width: 60, height: 12 }} /></td>
                      <td><span className="skeleton" style={{ display: "block", width: 90, height: 12 }} /></td>
                      <td />
                    </tr>
                  ))
                : pageItems.map((user) => {
                    const isSelf = user.id === currentUser?.id;
                    return (
                      <tr key={user.id}>
                        <td>
                          <div className="user-cell">
                            <span className={`user-cell__avatar role-${user.role}`}>
                              {initials(user.nome)}
                            </span>
                            <div className="user-cell__info">
                              <strong>{user.nome}</strong>
                              <small>{user.email}</small>
                            </div>
                          </div>
                        </td>
                        <td className="user-cpf">{formatCpf(user.cpf)}</td>
                        <td>
                          <span className={`role-badge role-badge--${user.role}`}>
                            {user.role === "operador" ? "Administrador" : "Cliente"}
                          </span>
                        </td>
                        <td>
                          <span className={`status status--${user.status === "ativo" ? "concluido" : "falha"}`}>
                            {user.status === "ativo" ? "Ativo" : "Inativo"}
                          </span>
                        </td>
                        <td className="user-access" title={formatDateTime(user.ultimoAcesso)}>
                          {formatRelative(user.ultimoAcesso)}
                        </td>
                        <td>
                          <div className="row-actions">
                            <button
                              type="button"
                              className="row-action"
                              onClick={() => openEdit(user)}
                              aria-label={`Editar ${user.nome}`}
                              title="Editar"
                            >
                              <EditIcon width={16} height={16} />
                            </button>
                            <button
                              type="button"
                              className="row-action row-action--danger"
                              onClick={() => setDeleting(user)}
                              disabled={isSelf}
                              aria-label={`Excluir ${user.nome}`}
                              title={isSelf ? "Você não pode excluir a própria conta" : "Excluir"}
                            >
                              <TrashIcon width={16} height={16} />
                            </button>
                          </div>
                        </td>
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
            <strong>Nenhum usuário encontrado</strong>
            <p>Ajuste os filtros ou cadastre um novo usuário.</p>
          </div>
        )}

        {!loading && filtered.length > 0 && (
          <footer className="users-pagination">
            <span>
              Mostrando {(safePage - 1) * PAGE_SIZE + 1}–
              {Math.min(safePage * PAGE_SIZE, filtered.length)} de {filtered.length}
            </span>
            <div className="pager">
              <button
                type="button"
                className="pager__btn"
                onClick={() => setPage((value) => Math.max(1, value - 1))}
                disabled={safePage === 1}
                aria-label="Página anterior"
              >
                <ChevronLeftIcon width={16} height={16} />
              </button>
              {Array.from({ length: totalPages }).slice(0, 7).map((_, index) => {
                const pageNumber = index + 1;
                return (
                  <button
                    key={pageNumber}
                    type="button"
                    className={`pager__btn${pageNumber === safePage ? " is-active" : ""}`}
                    onClick={() => setPage(pageNumber)}
                  >
                    {pageNumber}
                  </button>
                );
              })}
              <button
                type="button"
                className="pager__btn"
                onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
                disabled={safePage === totalPages}
                aria-label="Próxima página"
              >
                <ChevronRightIcon width={16} height={16} />
              </button>
            </div>
          </footer>
        )}
      </section>

      <UserFormModal
        open={formOpen}
        user={editing}
        onClose={() => {
          setFormOpen(false);
          setEditing(null);
        }}
        onSubmit={handleSubmit}
      />

      <Modal
        open={!!deleting}
        size="sm"
        title="Excluir usuário"
        subtitle="Esta ação não pode ser desfeita."
        onClose={() => !removing && setDeleting(null)}
        footer={
          <>
            <button
              type="button"
              className="app-button app-button--ghost"
              onClick={() => setDeleting(null)}
              disabled={removing}
            >
              Cancelar
            </button>
            <button
              type="button"
              className="app-button app-button--danger"
              onClick={confirmDelete}
              disabled={removing}
            >
              {removing ? "Excluindo..." : "Excluir usuário"}
            </button>
          </>
        }
      >
        <div className="delete-copy">
          <span className="delete-copy__icon">
            <AlertIcon width={20} height={20} />
          </span>
          <p>
            Deseja realmente excluir <strong>{deleting?.nome}</strong>? Todos os dados de
            acesso desse usuário serão removidos permanentemente.
          </p>
        </div>
      </Modal>
    </div>
  );
}

interface UserFormModalProps {
  open: boolean;
  user: User | null;
  onClose: () => void;
  onSubmit: (input: UserInput) => Promise<void>;
}

function UserFormModal({ open, user, onClose, onSubmit }: UserFormModalProps) {
  const [form, setForm] = useState<UserInput>(emptyForm);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (user) {
      setForm({
        nome: user.nome,
        cpf: formatCpf(user.cpf),
        email: user.email,
        role: user.role,
        status: user.status,
        senha: "",
      });
    } else {
      setForm({ ...emptyForm });
    }
    setError("");
    setShowPassword(false);
  }, [open, user]);

  function update<K extends keyof UserInput>(key: K, value: UserInput[K]) {
    setForm((current) => ({ ...current, [key]: value }));
    if (error) setError("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await onSubmit(form);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível salvar o usuário.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      title={user ? "Editar usuário" : "Novo usuário"}
      subtitle={
        user
          ? "Atualize as informações e permissões do usuário."
          : "Cadastre um novo cliente ou administrador."
      }
      onClose={onClose}
      footer={
        <>
          <button type="button" className="app-button app-button--ghost" onClick={onClose} disabled={saving}>
            Cancelar
          </button>
          <button
            type="submit"
            form="user-form"
            className="app-button app-button--primary"
            disabled={saving}
          >
            {saving ? "Salvando..." : user ? "Salvar alterações" : "Cadastrar usuário"}
          </button>
        </>
      }
    >
      <form id="user-form" className="modal-form" onSubmit={handleSubmit} noValidate>
        <div className="field span-2">
          <label htmlFor="nome">Nome completo</label>
          <input
            id="nome"
            value={form.nome}
            onChange={(event) => update("nome", event.target.value)}
            placeholder="Ex.: Mariana Souza"
            autoFocus
            required
          />
        </div>

        <div className="field">
          <label htmlFor="cpf">CPF</label>
          <input
            id="cpf"
            value={form.cpf}
            onChange={(event) => update("cpf", formatCpf(event.target.value))}
            placeholder="000.000.000-00"
            inputMode="numeric"
            required
          />
        </div>

        <div className="field">
          <label htmlFor="email">E-mail</label>
          <input
            id="email"
            type="email"
            value={form.email}
            onChange={(event) => update("email", event.target.value)}
            placeholder="usuario@email.com"
            required
          />
        </div>

        <div className="field">
          <label htmlFor="role">Perfil de acesso</label>
          <select
            id="role"
            value={form.role}
            onChange={(event) => update("role", event.target.value as Role)}
          >
            <option value="cliente">Cliente</option>
            <option value="operador">Administrador</option>
          </select>
        </div>

        <div className="field">
          <label htmlFor="status">Status</label>
          <select
            id="status"
            value={form.status}
            onChange={(event) => update("status", event.target.value as UserStatus)}
          >
            <option value="ativo">Ativo</option>
            <option value="inativo">Inativo</option>
          </select>
        </div>

        {form.role === "operador" && (
          <div className="field span-2">
            <label htmlFor="senha">
              Senha {user ? "(deixe vazio para manter)" : ""}
            </label>
            <div className="form-password">
              <input
                id="senha"
                type={showPassword ? "text" : "password"}
                value={form.senha ?? ""}
                onChange={(event) => update("senha", event.target.value)}
                placeholder={user ? "••••••••" : "Mínimo de 6 caracteres"}
                autoComplete="new-password"
              />
              <button
                type="button"
                className="form-password__eye"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
              >
                {showPassword ? <EyeOffIcon width={17} height={17} /> : <EyeIcon width={17} height={17} />}
              </button>
            </div>
            <span className="field-hint">Obrigatória para acessar o painel administrativo.</span>
          </div>
        )}

        {form.role === "cliente" && (
          <div className="modal-form__note span-2">
            Clientes acessam apenas o aplicativo mobile e não precisam de senha.
          </div>
        )}

        {error && (
          <div className="modal-form__error">
            <AlertIcon width={15} height={15} />
            {error}
          </div>
        )}
      </form>
    </Modal>
  );
}
