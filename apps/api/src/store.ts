import { db } from './db';
import { hashPassword, hashToken, newToken, verifyPassword } from './auth';
import type {
  AuditEntry,
  AuditPage,
  AuditQuery,
  AuthUser,
  InventoryItem,
  Project,
  Requisition,
  RequisitionCounts,
  RequisitionListQuery,
  RequisitionPage,
  ReqStatus,
  Role,
  Task,
  UserAccount,
} from './types';

/** Newest-first pages of requisitions; 200 rows is about 70 KB of JSON. */
const DEFAULT_REQ_LIMIT = 50;
const MAX_REQ_LIMIT = 200;

export class ApiError extends Error {
  status: number;
  /** Stable machine-readable reason for callers inside the server (never sent to clients). */
  code?: string;

  constructor(status: number, message: string, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

/** Upper bound for a single stock level; keeps quantities inside exact integer range. */
export const MAX_STOCK = 1_000_000_000;

// --- Query helpers -----------------------------------------------------------------------------
// bun:sqlite caches prepared statements by SQL text, so each call only binds parameters.
type Param = string | number | null;

const one = <T>(sql: string, ...params: Param[]): T | null =>
  (db.query(sql).get(...params) as T | null) ?? null;

const many = <T>(sql: string, ...params: Param[]): T[] =>
  db.query(sql).all(...params) as T[];

const run = (sql: string, ...params: Param[]) => db.query(sql).run(...params);

/** Takes SQLite's write lock before the first read: checks and writes stay atomic under concurrency. */
const writeTx = <T>(fn: () => T): T => db.transaction(fn).immediate();

/** Consistent read snapshot across several SELECTs (WAL lets readers proceed during writes). */
const readTx = <T>(fn: () => T): T => db.transaction(fn).deferred();

function rowOr404<T>(sql: string, message: string, ...params: Param[]): T {
  const row = one<T>(sql, ...params);
  if (!row) throw new ApiError(404, message);
  return row;
}

interface ProjectRow {
  id: string;
  name: string;
  total_days: number;
  remaining_days: number;
}

interface TaskRow {
  id: string;
  project_id: string;
  name: string;
  budget_satang: number;
  actual_cost_satang: number;
  progress: number;
  duration_days: number;
}

interface InventoryRow {
  id: string;
  sku: string;
  name: string;
  unit: string;
  stock: number;
  /** 0 = waiting for office to set a price. */
  unit_price_satang: number;
}

interface ReqRow {
  id: string;
  project_id: string;
  task_id: string;
  item_id: string;
  qty: number;
  snapshot_price_satang: number;
  total_cost_satang: number;
  status: string;
  created_at: string;
  task_name: string;
  item_name: string;
  unit: string;
  item_stock: number;
  item_price_satang: number;
  created_by: string | null;
  approved_by: string | null;
  approved_at: string | null;
  rejected_by: string | null;
  rejected_at: string | null;
  issued_by: string | null;
  issued_at: string | null;
  created_by_name: string | null;
  approved_by_name: string | null;
  rejected_by_name: string | null;
  issued_by_name: string | null;
}

interface AuditRow {
  id: number;
  at: string;
  user_id: string | null;
  user_name: string | null;
  action: string;
  entity_type: string;
  entity_id: string;
  detail: string | null;
}

interface UserRow {
  id: string;
  username: string;
  name: string;
  role: string;
  password_hash: string;
  disabled: number;
  created_at: string;
}

/** SQLite `datetime('now')` is UTC without the zone marker; ISO strings already carry it. */
const iso = (value: string | null): string | null =>
  value ? (value.includes('T') ? value : `${value.replace(' ', 'T')}Z`) : null;

const toProject = (p: ProjectRow, tasks: Task[]): Project => ({
  id: p.id,
  name: p.name,
  totalDays: p.total_days,
  remainingDays: p.remaining_days,
  tasks,
});

const mapTask = (t: TaskRow): Task => ({
  id: t.id,
  name: t.name,
  budgetSatang: t.budget_satang,
  actualCostSatang: t.actual_cost_satang,
  remainingBudgetSatang: t.budget_satang - t.actual_cost_satang,
  progress: t.progress,
  durationDays: t.duration_days,
});

const mapItem = (i: InventoryRow): InventoryItem => ({
  id: i.id,
  name: i.name,
  unit: i.unit,
  stock: i.stock,
  unitPriceSatang: i.unit_price_satang > 0 ? i.unit_price_satang : null,
  priced: i.unit_price_satang > 0,
});

const mapReq = (r: ReqRow): Requisition => ({
  id: r.id,
  projectId: r.project_id,
  taskId: r.task_id,
  taskName: r.task_name,
  itemId: r.item_id,
  itemName: r.item_name,
  unit: r.unit,
  qty: r.qty,
  snapshotPriceSatang: r.snapshot_price_satang,
  totalCostSatang: r.total_cost_satang,
  itemStock: r.item_stock,
  itemUnitPriceSatang: r.item_price_satang > 0 ? r.item_price_satang : null,
  status: r.status as ReqStatus,
  createdAt: iso(r.created_at) as string,
  createdByName: r.created_by_name,
  approvedByName: r.approved_by_name,
  approvedAt: iso(r.approved_at),
  rejectedByName: r.rejected_by_name,
  rejectedAt: iso(r.rejected_at),
  issuedByName: r.issued_by_name,
  issuedAt: iso(r.issued_at),
});

const mapUser = (u: UserRow): AuthUser => ({
  id: u.id,
  username: u.username,
  name: u.name,
  role: u.role as Role,
});

const mapAccount = (u: UserRow): UserAccount => ({
  id: u.id,
  username: u.username,
  name: u.name,
  role: u.role as Role,
  active: u.disabled === 0,
  createdAt: iso(u.created_at) as string,
});

const REQ_SELECT = `
  SELECT r.*, t.name AS task_name, i.name AS item_name, i.unit AS unit,
         i.stock AS item_stock, i.unit_price_satang AS item_price_satang,
         creator.name AS created_by_name, approver.name AS approved_by_name,
         rejecter.name AS rejected_by_name, issuer.name AS issued_by_name
  FROM requisitions r
  JOIN tasks t ON t.id = r.task_id
  JOIN inventory_items i ON i.id = r.item_id
  LEFT JOIN users creator ON creator.id = r.created_by
  LEFT JOIN users approver ON approver.id = r.approved_by
  LEFT JOIN users rejecter ON rejecter.id = r.rejected_by
  LEFT JOIN users issuer ON issuer.id = r.issued_by
`;

/** Appends one row to the action trail inside the caller's transaction. */
function audit(
  actorId: string | null,
  action: string,
  entityType: string,
  entityId: string,
  detail?: Record<string, unknown>
): void {
  run(
    'INSERT INTO audit_log (user_id, action, entity_type, entity_id, detail) VALUES (?, ?, ?, ?, ?)',
    actorId,
    action,
    entityType,
    entityId,
    detail ? JSON.stringify(detail) : null
  );
}

const itemById = (id: string): InventoryRow =>
  rowOr404<InventoryRow>('SELECT * FROM inventory_items WHERE id = ?', 'ไม่พบวัสดุ', id);

// --- Auth ---
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

/** Verified against when the username does not exist so response timing does not reveal valid users. */
const DUMMY_PASSWORD_HASH = hashPassword('dummy-password-for-timing');

export async function login(username: string, password: string): Promise<{ token: string; user: AuthUser }> {
  const row = one<UserRow>('SELECT * FROM users WHERE username = ?', username.trim().toLowerCase());
  const valid = await verifyPassword(password, row?.password_hash ?? DUMMY_PASSWORD_HASH);
  if (!row || !valid) {
    throw new ApiError(401, 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง');
  }
  // Checked only after the password is proven, so a disabled account cannot be probed without it.
  if (row.disabled) {
    throw new ApiError(403, 'บัญชีนี้ถูกปิดใช้งาน กรุณาติดต่อผู้ดูแลระบบ');
  }

  const token = newToken();
  const now = new Date();
  writeTx(() => {
    run('DELETE FROM sessions WHERE expires_at <= ?', now.toISOString());
    run(
      'INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)',
      hashToken(token),
      row.id,
      new Date(now.getTime() + SESSION_TTL_MS).toISOString()
    );
  });
  return { token, user: mapUser(row) };
}

export function userForToken(token: string): AuthUser | null {
  const row = one<UserRow>(
    `SELECT u.* FROM sessions s
      JOIN users u ON u.id = s.user_id
      WHERE s.token = ? AND s.expires_at > ? AND u.disabled = 0`,
    hashToken(token),
    new Date().toISOString()
  );
  return row ? mapUser(row) : null;
}

export function logout(token: string): void {
  run('DELETE FROM sessions WHERE token = ?', hashToken(token));
}

export async function changePassword(
  user: AuthUser,
  currentToken: string,
  currentPassword: string,
  newPassword: string
): Promise<void> {
  const row = rowOr404<UserRow>('SELECT * FROM users WHERE id = ?', 'กรุณาเข้าสู่ระบบ', user.id);
  // 400, not 401: a mistyped current password must not look like an expired session to the client.
  if (!(await verifyPassword(currentPassword, row.password_hash))) {
    throw new ApiError(400, 'รหัสผ่านปัจจุบันไม่ถูกต้อง', 'INVALID_CURRENT_PASSWORD');
  }
  if (currentPassword === newPassword) {
    throw new ApiError(400, 'รหัสผ่านใหม่ต้องไม่ซ้ำกับรหัสผ่านเดิม');
  }
  // Hash before taking the write lock so the expensive scrypt work never blocks other writers.
  const passwordHash = hashPassword(newPassword);
  writeTx(() => {
    run('UPDATE users SET password_hash = ? WHERE id = ?', passwordHash, row.id);
    // Sign out every other session for this user; the current session stays valid.
    run('DELETE FROM sessions WHERE user_id = ? AND token != ?', row.id, hashToken(currentToken));
    audit(row.id, 'password.change', 'user', row.id);
  });
}

// --- Accounts (admin) ---
const accountById = (userId: string): UserRow =>
  rowOr404<UserRow>('SELECT * FROM users WHERE id = ?', 'ไม่พบผู้ใช้', userId);

export function listUsers(): UserAccount[] {
  return many<UserRow>('SELECT * FROM users ORDER BY created_at ASC, rowid ASC').map(mapAccount);
}

export function createUser(
  input: { username: string; name: string; role: Role; password: string },
  actor: AuthUser
): UserAccount {
  const username = input.username.trim().toLowerCase();
  const passwordHash = hashPassword(input.password);
  const id = `u_${crypto.randomUUID()}`;
  writeTx(() => {
    if (one('SELECT id FROM users WHERE username = ?', username)) {
      throw new ApiError(409, 'ชื่อผู้ใช้นี้มีคนใช้แล้ว');
    }
    run(
      'INSERT INTO users (id, username, name, role, password_hash) VALUES (?, ?, ?, ?, ?)',
      id,
      username,
      input.name.trim(),
      input.role,
      passwordHash
    );
    audit(actor.id, 'user.create', 'user', id, { username, role: input.role });
  });
  return mapAccount(accountById(id));
}

/** Admin password reset. Signs out every session of the account, so the owner must sign in again. */
export function setUserPassword(userId: string, newPassword: string, actor: AuthUser): UserAccount {
  accountById(userId);
  const passwordHash = hashPassword(newPassword);
  writeTx(() => {
    run('UPDATE users SET password_hash = ? WHERE id = ?', passwordHash, userId);
    run('DELETE FROM sessions WHERE user_id = ?', userId);
    audit(actor.id, 'user.password_reset', 'user', userId);
  });
  return mapAccount(accountById(userId));
}

/** Activates or deactivates an account. Deactivation signs the user out immediately. */
export function setUserActive(userId: string, active: boolean, actor: AuthUser): UserAccount {
  accountById(userId);
  if (!active && userId === actor.id) {
    throw new ApiError(400, 'ไม่สามารถปิดใช้งานบัญชีของตัวเองได้');
  }
  writeTx(() => {
    run('UPDATE users SET disabled = ? WHERE id = ?', active ? 0 : 1, userId);
    if (!active) run('DELETE FROM sessions WHERE user_id = ?', userId);
    audit(actor.id, active ? 'user.enable' : 'user.disable', 'user', userId);
  });
  return mapAccount(accountById(userId));
}

// --- Audit ---
const parseDetail = (value: string | null): Record<string, unknown> | null => {
  if (!value) return null;
  try {
    const parsed: unknown = JSON.parse(value);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
};

const mapAudit = (row: AuditRow): AuditEntry => ({
  id: row.id,
  at: iso(row.at) as string,
  userId: row.user_id,
  userName: row.user_name,
  action: row.action,
  entityType: row.entity_type,
  entityId: row.entity_id,
  detail: parseDetail(row.detail),
});

export function listAudit(query: AuditQuery): AuditPage {
  const where: string[] = [];
  const params: Param[] = [];
  if (query.entityType) {
    where.push('a.entity_type = ?');
    params.push(query.entityType);
  }
  if (query.entityId) {
    where.push('a.entity_id = ?');
    params.push(query.entityId);
  }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const rows = many<AuditRow>(
    `SELECT a.id, a.at, a.user_id, u.name AS user_name, a.action, a.entity_type, a.entity_id, a.detail
     FROM audit_log a
     LEFT JOIN users u ON u.id = a.user_id
     ${whereSql}
     ORDER BY a.id DESC
     LIMIT ?`,
    ...params,
    Math.min(Math.max(query.limit ?? 50, 1), 500)
  );
  return { items: rows.map(mapAudit) };
}

// --- Reads ---
export function getProjects(): Project[] {
  const projects = many<ProjectRow>('SELECT * FROM projects ORDER BY created_at ASC, rowid ASC');
  const tasksByProject = new Map<string, Task[]>();
  for (const t of many<TaskRow>('SELECT * FROM tasks ORDER BY rowid ASC')) {
    const tasks = tasksByProject.get(t.project_id) ?? [];
    tasks.push(mapTask(t));
    tasksByProject.set(t.project_id, tasks);
  }
  return projects.map((p) => toProject(p, tasksByProject.get(p.id) ?? []));
}

export function getProject(projectId: string): Project {
  const p = rowOr404<ProjectRow>('SELECT * FROM projects WHERE id = ?', 'ไม่พบโครงการ', projectId);
  const tasks = many<TaskRow>('SELECT * FROM tasks WHERE project_id = ? ORDER BY rowid ASC', projectId);
  return toProject(p, tasks.map(mapTask));
}

export function getInventory(): InventoryItem[] {
  return many<InventoryRow>(
    'SELECT * FROM inventory_items ORDER BY created_at DESC, sku ASC'
  ).map(mapItem);
}

const OPEN_STATUSES = "('pending_admin', 'pending_warehouse')";
const CLOSED_STATUSES = "('approved', 'rejected')";

/** Builds the WHERE clause shared by the page query and its count. */
function requisitionWhere(query: RequisitionListQuery): { sql: string; params: Param[]; searching: boolean } {
  const where: string[] = [];
  const params: Param[] = [];
  if (query.projectId) {
    where.push('r.project_id = ?');
    params.push(query.projectId);
  }
  switch (query.status) {
    case undefined:
    case 'all':
      break;
    case 'open':
      where.push(`r.status IN ${OPEN_STATUSES}`);
      break;
    case 'closed':
      where.push(`r.status IN ${CLOSED_STATUSES}`);
      break;
    default:
      where.push('r.status = ?');
      params.push(query.status);
  }
  const search = query.q?.trim();
  if (search) {
    // % and _ are matched literally; SQLite's LIKE is case-insensitive for Latin text.
    const pattern = `%${search.replace(/[\\%_]/g, '\\$&')}%`;
    where.push(
      `(r.id LIKE ? ESCAPE '\\' OR i.name LIKE ? ESCAPE '\\' OR i.unit LIKE ? ESCAPE '\\' OR t.name LIKE ? ESCAPE '\\')`
    );
    params.push(pattern, pattern, pattern, pattern);
  }
  return { sql: where.length ? `WHERE ${where.join(' AND ')}` : '', params, searching: Boolean(search) };
}

function requisitionCounts(projectId?: string): RequisitionCounts {
  const rows = projectId
    ? many<{ status: ReqStatus; count: number }>(
        'SELECT status, COUNT(*) AS count FROM requisitions WHERE project_id = ? GROUP BY status',
        projectId
      )
    : many<{ status: ReqStatus; count: number }>(
        'SELECT status, COUNT(*) AS count FROM requisitions GROUP BY status'
      );
  const counts: Record<ReqStatus, number> = { pending_admin: 0, pending_warehouse: 0, approved: 0, rejected: 0 };
  for (const row of rows) counts[row.status] += row.count;
  const open = counts.pending_admin + counts.pending_warehouse;
  const closed = counts.approved + counts.rejected;
  return { ...counts, open, closed, all: open + closed };
}

/** One page of requisitions, newest first, with the total that matches the filter and the tab counts. */
export function listRequisitions(query: RequisitionListQuery): RequisitionPage {
  const { sql, params, searching } = requisitionWhere(query);
  // The query string may carry fractions ("limit=1.9"); SQLite needs whole numbers.
  const limit = Math.trunc(Math.min(Math.max(query.limit ?? DEFAULT_REQ_LIMIT, 1), MAX_REQ_LIMIT));
  const offset = Math.trunc(Math.max(query.offset ?? 0, 0));

  // Rows, total and tab counts come from one snapshot so badges never disagree with the visible page.
  return readTx(() => {
    const rows = many<ReqRow>(
      `${REQ_SELECT} ${sql} ORDER BY r.created_at DESC, r.rowid DESC LIMIT ? OFFSET ?`,
      ...params,
      limit,
      offset
    );
    // Only a search touches the joined tables; every other filter lives on the requisition row itself.
    const countSql = searching
      ? `SELECT COUNT(*) AS count FROM requisitions r
         JOIN tasks t ON t.id = r.task_id
         JOIN inventory_items i ON i.id = r.item_id
         ${sql}`
      : `SELECT COUNT(*) AS count FROM requisitions r ${sql}`;
    const total = one<{ count: number }>(countSql, ...params)?.count ?? 0;
    return {
      items: rows.map(mapReq),
      total,
      counts: requisitionCounts(query.projectId),
      limit,
      offset,
    };
  });
}

export function getRequisitionById(id: string): Requisition {
  return mapReq(rowOr404<ReqRow>(`${REQ_SELECT} WHERE r.id = ?`, 'ไม่พบใบเบิก', id));
}

// --- Requisition workflow ---
export function createRequisition(
  input: { projectId: string; taskId: string; itemId: string; qty: number },
  actor: AuthUser
): Requisition {
  const id = `r_${crypto.randomUUID()}`;
  return writeTx(() => {
    if (!one('SELECT id FROM projects WHERE id = ?', input.projectId)) {
      throw new ApiError(404, 'ไม่พบโครงการ');
    }
    const task = one<TaskRow>(
      'SELECT * FROM tasks WHERE id = ? AND project_id = ?',
      input.taskId,
      input.projectId
    );
    if (!task) throw new ApiError(404, 'ไม่พบหมวดงาน');

    const item = one<InventoryRow>('SELECT * FROM inventory_items WHERE id = ?', input.itemId);
    if (!item) throw new ApiError(404, 'ไม่พบวัสดุ');
    if (item.unit_price_satang <= 0) throw new ApiError(409, 'วัสดุนี้ยังไม่กำหนดราคา');
    if (input.qty <= 0) throw new ApiError(400, 'จำนวนเบิกต้องมากกว่า 0');
    if (input.qty > item.stock) {
      throw new ApiError(409, `สต็อกไม่พอ คงเหลือเพียง ${item.stock} ${item.unit}`);
    }

    // Count other open requisitions for this task so splitting requests cannot bypass admin approval.
    const reserved =
      one<{ reserved: number }>(
        `SELECT COALESCE(SUM(total_cost_satang), 0) AS reserved FROM requisitions
         WHERE task_id = ? AND status IN ('pending_admin', 'pending_warehouse')`,
        input.taskId
      )?.reserved ?? 0;

    // Both sides are integer satang, so the comparison is exact once the product is inside the
    // safe integer range (qty and unit price are each bounded by the request schema).
    const totalCostSatang = input.qty * item.unit_price_satang;
    if (!Number.isSafeInteger(totalCostSatang)) {
      throw new ApiError(400, 'มูลค่ารวมของใบเบิกเกินขีดจำกัดที่ระบบรองรับ');
    }
    const isOverBudget =
      task.actual_cost_satang + reserved + totalCostSatang > task.budget_satang;

    run(
      `INSERT INTO requisitions
         (id, project_id, task_id, item_id, qty, snapshot_price_satang, total_cost_satang, status, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      id,
      input.projectId,
      input.taskId,
      input.itemId,
      input.qty,
      item.unit_price_satang,
      totalCostSatang,
      isOverBudget ? 'pending_admin' : 'pending_warehouse',
      actor.id
    );
    audit(actor.id, 'requisition.create', 'requisition', id, {
      projectId: input.projectId,
      taskId: input.taskId,
      itemId: input.itemId,
      qty: input.qty,
    });
    return getRequisitionById(id);
  });
}

function findReq(id: string): ReqRow {
  return rowOr404<ReqRow>('SELECT * FROM requisitions WHERE id = ?', 'ไม่พบใบเบิก', id);
}

function reviewRequisition(id: string, actor: AuthUser, decision: 'approve' | 'reject'): Requisition {
  return writeTx(() => {
    const req = findReq(id);
    if (req.status !== 'pending_admin') {
      throw new ApiError(409, 'ใบเบิกนี้ไม่ได้อยู่ในสถานะรอ Admin อนุมัติ');
    }
    if (decision === 'approve') {
      run(
        `UPDATE requisitions SET status = 'pending_warehouse', approved_by = ?, approved_at = datetime('now')
         WHERE id = ?`,
        actor.id,
        id
      );
    } else {
      run(
        `UPDATE requisitions SET status = 'rejected', rejected_by = ?, rejected_at = datetime('now')
         WHERE id = ?`,
        actor.id,
        id
      );
    }
    audit(actor.id, `requisition.${decision}`, 'requisition', id);
    return getRequisitionById(id);
  });
}

export function approveRequisition(id: string, actor: AuthUser): Requisition {
  return reviewRequisition(id, actor, 'approve');
}

export function rejectRequisition(id: string, actor: AuthUser): Requisition {
  return reviewRequisition(id, actor, 'reject');
}

export function issueRequisition(id: string, actor: AuthUser): Requisition {
  return writeTx(() => {
    const req = findReq(id);
    if (req.status !== 'pending_warehouse') {
      throw new ApiError(409, 'ใบเบิกนี้ไม่ได้อยู่ในสถานะรอคลังจ่ายของ');
    }

    const item = one<InventoryRow>('SELECT * FROM inventory_items WHERE id = ?', req.item_id);
    if (!item) throw new ApiError(404, 'ไม่พบวัสดุในคลัง');
    if (item.stock < req.qty) throw new ApiError(409, 'สินค้าในคลังไม่เพียงพอ');

    // Conditional update is a second guard against overselling even if the check above changes.
    const stockUpdate = run(
      'UPDATE inventory_items SET stock = stock - ? WHERE id = ? AND stock >= ?',
      req.qty,
      item.id,
      req.qty
    );
    if (stockUpdate.changes !== 1) throw new ApiError(409, 'สินค้าในคลังไม่เพียงพอ');
    run(
      'UPDATE tasks SET actual_cost_satang = actual_cost_satang + ? WHERE id = ?',
      req.total_cost_satang,
      req.task_id
    );
    run(
      `UPDATE requisitions SET status = 'approved', issued_by = ?, issued_at = datetime('now')
       WHERE id = ?`,
      actor.id,
      id
    );
    audit(actor.id, 'requisition.issue', 'requisition', id, {
      qty: req.qty,
      totalCostSatang: req.total_cost_satang,
      stockAfter: item.stock - req.qty,
    });
    return getRequisitionById(id);
  });
}

// --- Office actions ---
export function createProject(input: { name: string }, actor: AuthUser): Project {
  const name = input.name.trim();
  const id = `p_${crypto.randomUUID()}`;
  writeTx(() => {
    if (one('SELECT id FROM projects WHERE name = ?', name)) {
      throw new ApiError(409, 'มีชื่อโครงการนี้อยู่แล้ว');
    }
    // Days are the sum of the task durations, so a new project starts at zero.
    run('INSERT INTO projects (id, name, total_days, remaining_days) VALUES (?, ?, 0, 0)', id, name);
    audit(actor.id, 'project.create', 'project', id, { name });
  });
  return getProject(id);
}

export function addTask(
  projectId: string,
  input: { name: string; budgetSatang: number; durationDays?: number },
  actor: AuthUser
): Project {
  const days = input.durationDays ?? 15;
  const id = `t_${crypto.randomUUID()}`;
  writeTx(() => {
    if (!one('SELECT id FROM projects WHERE id = ?', projectId)) {
      throw new ApiError(404, 'ไม่พบโครงการ');
    }
    run(
      'INSERT INTO tasks (id, project_id, name, budget_satang, duration_days) VALUES (?, ?, ?, ?, ?)',
      id,
      projectId,
      input.name,
      input.budgetSatang,
      days
    );
    run(
      'UPDATE projects SET total_days = total_days + ?, remaining_days = remaining_days + ? WHERE id = ?',
      days,
      days,
      projectId
    );
    audit(actor.id, 'task.create', 'task', id, {
      projectId,
      name: input.name,
      budgetSatang: input.budgetSatang,
    });
  });
  return getProject(projectId);
}

export function addInventory(
  input: {
    name: string;
    unit: string;
    stock: number;
    /** 0 = created by warehouse and still waiting for office to set a price. */
    unitPriceSatang: number;
  },
  actor: AuthUser
): InventoryItem {
  const id = `i_${crypto.randomUUID()}`;
  return writeTx(() => {
    // Compare SKU numbers as numbers: as text "MAT-999" sorts after "MAT-1000", which reused a taken SKU.
    const last = one<{ number: number | null }>(
      'SELECT MAX(CAST(substr(sku, 5) AS INTEGER)) AS number FROM inventory_items'
    );
    const sku = `MAT-${String((last?.number ?? 0) + 1).padStart(3, '0')}`;
    run(
      'INSERT INTO inventory_items (id, sku, name, unit, stock, unit_price_satang) VALUES (?, ?, ?, ?, ?, ?)',
      id,
      sku,
      input.name,
      input.unit,
      input.stock,
      input.unitPriceSatang
    );
    audit(actor.id, 'inventory.create', 'inventory', id, {
      sku,
      stock: input.stock,
      priced: input.unitPriceSatang > 0,
    });
    return mapItem(itemById(id));
  });
}

export function receiveInventory(id: string, qty: number, actor: AuthUser): InventoryItem {
  return writeTx(() => {
    const item = itemById(id);
    if (qty <= 0) throw new ApiError(400, 'จำนวนรับเข้าต้องมากกว่า 0');
    if (item.stock + qty > MAX_STOCK) {
      throw new ApiError(400, `จำนวนสต็อกต้องไม่เกิน ${MAX_STOCK}`);
    }
    const update = run(
      'UPDATE inventory_items SET stock = stock + ? WHERE id = ? AND stock + ? <= ?',
      qty,
      id,
      qty,
      MAX_STOCK
    );
    if (update.changes !== 1) throw new ApiError(400, `จำนวนสต็อกต้องไม่เกิน ${MAX_STOCK}`);
    audit(actor.id, 'inventory.receive', 'inventory', id, { qty, stockAfter: item.stock + qty });
    return mapItem(itemById(id));
  });
}

export function setInventoryPrice(id: string, unitPriceSatang: number, actor: AuthUser): InventoryItem {
  return writeTx(() => {
    const item = itemById(id);
    if (unitPriceSatang <= 0) throw new ApiError(400, 'ราคาต่อหน่วยต้องมากกว่า 0');
    run('UPDATE inventory_items SET unit_price_satang = ? WHERE id = ?', unitPriceSatang, id);
    audit(actor.id, 'inventory.price', 'inventory', id, {
      fromSatang: item.unit_price_satang,
      toSatang: unitPriceSatang,
    });
    return mapItem({ ...item, unit_price_satang: unitPriceSatang });
  });
}

// --- Engineer action ---
export function updateProgress(taskId: string, delta: number, actor: AuthUser): Task {
  return writeTx(() => {
    const task = rowOr404<TaskRow>('SELECT * FROM tasks WHERE id = ?', 'ไม่พบหมวดงาน', taskId);
    const progress = Math.min(100, Math.max(0, task.progress + delta));
    run('UPDATE tasks SET progress = ? WHERE id = ?', progress, taskId);
    audit(actor.id, 'task.progress', 'task', taskId, { from: task.progress, to: progress });
    return mapTask({ ...task, progress });
  });
}
