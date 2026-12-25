import { db } from './db';
import { hashPassword, hashToken, newToken, verifyPassword } from './auth';
import type { AuthUser, InventoryItem, Project, Requisition, ReqStatus, Role, Task } from './types';

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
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
  budget: number;
  actual_cost: number;
  progress: number;
  duration_days: number;
}

interface InventoryRow {
  id: string;
  sku: string;
  name: string;
  unit: string;
  stock: number;
  unit_price: number;
}

interface ReqRow {
  id: string;
  project_id: string;
  task_id: string;
  item_id: string;
  qty: number;
  snapshot_price: number;
  total_cost: number;
  status: string;
  created_at: string;
  task_name: string;
  item_name: string;
  unit: string;
}

const mapTask = (t: TaskRow): Task => ({
  id: t.id,
  name: t.name,
  budget: t.budget,
  actualCost: t.actual_cost,
  remainingBudget: t.budget - t.actual_cost,
  progress: t.progress,
  durationDays: t.duration_days,
});

const mapItem = (i: InventoryRow): InventoryItem => ({
  id: i.id,
  name: i.name,
  unit: i.unit,
  stock: i.stock,
  unitPrice: i.unit_price > 0 ? i.unit_price : null,
  priced: i.unit_price > 0,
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
  snapshotPrice: r.snapshot_price,
  totalCost: r.total_cost,
  status: r.status as ReqStatus,
  createdAt: r.created_at.includes('T') ? r.created_at : `${r.created_at.replace(' ', 'T')}Z`,
});

const REQ_SELECT = `
  SELECT r.*, t.name AS task_name, i.name AS item_name, i.unit AS unit
  FROM requisitions r
  JOIN tasks t ON t.id = r.task_id
  JOIN inventory_items i ON i.id = r.item_id
`;

// --- Auth ---
interface UserRow {
  id: string;
  username: string;
  name: string;
  role: string;
  password_hash: string;
}

const mapUser = (u: UserRow): AuthUser => ({
  id: u.id,
  username: u.username,
  name: u.name,
  role: u.role as Role,
});

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

/** Verified against when the username does not exist so response timing does not reveal valid users. */
const DUMMY_PASSWORD_HASH = hashPassword('dummy-password-for-timing');

export async function login(username: string, password: string): Promise<{ token: string; user: AuthUser }> {
  const row = db.query('SELECT * FROM users WHERE username = ?').get(username) as UserRow | null;
  const valid = await verifyPassword(password, row?.password_hash ?? DUMMY_PASSWORD_HASH);
  if (!row || !valid) {
    throw new ApiError(401, 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง');
  }

  const token = newToken();
  const now = new Date();
  db.query('DELETE FROM sessions WHERE expires_at <= ?').run(now.toISOString());
  db.query('INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)').run(
    hashToken(token),
    row.id,
    new Date(now.getTime() + SESSION_TTL_MS).toISOString()
  );
  return { token, user: mapUser(row) };
}

export function userForToken(token: string): AuthUser | null {
  const row = db
    .query(
      `SELECT u.* FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token = ? AND s.expires_at > ?`
    )
    .get(hashToken(token), new Date().toISOString()) as UserRow | null;
  return row ? mapUser(row) : null;
}

export function logout(token: string): void {
  db.query('DELETE FROM sessions WHERE token = ?').run(hashToken(token));
}

export async function changePassword(
  user: AuthUser,
  currentToken: string,
  currentPassword: string,
  newPassword: string
): Promise<void> {
  const row = db.query('SELECT * FROM users WHERE id = ?').get(user.id) as UserRow | null;
  if (!row) throw new ApiError(401, 'กรุณาเข้าสู่ระบบ');
  if (!(await verifyPassword(currentPassword, row.password_hash))) {
    throw new ApiError(401, 'รหัสผ่านปัจจุบันไม่ถูกต้อง');
  }
  if (currentPassword === newPassword) {
    throw new ApiError(400, 'รหัสผ่านใหม่ต้องไม่ซ้ำกับรหัสผ่านเดิม');
  }
  db.query('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(newPassword), row.id);
  // Sign out every other session for this user; the current session stays valid.
  db.query('DELETE FROM sessions WHERE user_id = ? AND token != ?').run(row.id, hashToken(currentToken));
}

// --- Reads ---
export function getProjects(): Project[] {
  const rows = db
    .query('SELECT * FROM projects ORDER BY created_at ASC, rowid ASC')
    .all() as ProjectRow[];
  const tasksStmt = db.query('SELECT * FROM tasks WHERE project_id = ? ORDER BY rowid ASC');

  return rows.map((p) => ({
    id: p.id,
    name: p.name,
    totalDays: p.total_days,
    remainingDays: p.remaining_days,
    tasks: (tasksStmt.all(p.id) as TaskRow[]).map(mapTask),
  }));
}

export function getProject(projectId: string): Project {
  const p = db.query('SELECT * FROM projects WHERE id = ?').get(projectId) as ProjectRow | null;
  if (!p) throw new ApiError(404, 'ไม่พบโครงการ');
  const tasks = db
    .query('SELECT * FROM tasks WHERE project_id = ? ORDER BY rowid ASC')
    .all(projectId) as TaskRow[];
  return {
    id: p.id,
    name: p.name,
    totalDays: p.total_days,
    remainingDays: p.remaining_days,
    tasks: tasks.map(mapTask),
  };
}

export function getInventory(): InventoryItem[] {
  const rows = db
    .query('SELECT * FROM inventory_items ORDER BY created_at DESC, sku ASC')
    .all() as InventoryRow[];
  return rows.map(mapItem);
}

export function getRequisitions(): Requisition[] {
  const rows = db
    .query(`${REQ_SELECT} ORDER BY r.created_at DESC, r.rowid DESC`)
    .all() as ReqRow[];
  return rows.map(mapReq);
}

function getRequisition(id: string): Requisition {
  const row = db.query(`${REQ_SELECT} WHERE r.id = ?`).get(id) as ReqRow | null;
  if (!row) throw new ApiError(404, 'ไม่พบใบเบิก');
  return mapReq(row);
}

// --- Requisition workflow ---
export function createRequisition(input: {
  projectId: string;
  taskId: string;
  itemId: string;
  qty: number;
}): Requisition {
  const project = db.query('SELECT id FROM projects WHERE id = ?').get(input.projectId);
  if (!project) throw new ApiError(404, 'ไม่พบโครงการ');

  const task = db
    .query('SELECT * FROM tasks WHERE id = ? AND project_id = ?')
    .get(input.taskId, input.projectId) as TaskRow | null;
  if (!task) throw new ApiError(404, 'ไม่พบหมวดงาน');

  const item = db.query('SELECT * FROM inventory_items WHERE id = ?').get(input.itemId) as
    | InventoryRow
    | null;
  if (!item) throw new ApiError(404, 'ไม่พบวัสดุ');

  if (item.unit_price <= 0) throw new ApiError(409, 'วัสดุนี้ยังไม่กำหนดราคา');
  if (input.qty <= 0) throw new ApiError(400, 'จำนวนเบิกต้องมากกว่า 0');
  if (input.qty > item.stock) {
    throw new ApiError(409, `สต็อกไม่พอ คงเหลือเพียง ${item.stock} ${item.unit}`);
  }

  // Count other open requisitions for this task so splitting requests cannot bypass admin approval.
  const outstanding = db
    .query(
      `SELECT COALESCE(SUM(total_cost), 0) AS reserved FROM requisitions
       WHERE task_id = ? AND status IN ('pending_admin', 'pending_warehouse')`
    )
    .get(input.taskId) as { reserved: number };

  const totalCost = input.qty * item.unit_price;
  const isOverBudget = task.actual_cost + outstanding.reserved + totalCost > task.budget;
  const id = `r_${crypto.randomUUID()}`;

  db.query(
    `INSERT INTO requisitions (id, project_id, task_id, item_id, qty, snapshot_price, total_cost, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    input.projectId,
    input.taskId,
    input.itemId,
    input.qty,
    item.unit_price,
    totalCost,
    isOverBudget ? 'pending_admin' : 'pending_warehouse'
  );

  return getRequisition(id);
}

function findReq(id: string): ReqRow {
  const row = db.query('SELECT * FROM requisitions WHERE id = ?').get(id) as ReqRow | null;
  if (!row) throw new ApiError(404, 'ไม่พบใบเบิก');
  return row;
}

export function approveRequisition(id: string): Requisition {
  const req = findReq(id);
  if (req.status !== 'pending_admin') {
    throw new ApiError(409, 'ใบเบิกนี้ไม่ได้อยู่ในสถานะรอ Admin อนุมัติ');
  }
  db.query('UPDATE requisitions SET status = ? WHERE id = ?').run('pending_warehouse', id);
  return getRequisition(id);
}

export function rejectRequisition(id: string): Requisition {
  const req = findReq(id);
  if (req.status !== 'pending_admin') {
    throw new ApiError(409, 'ใบเบิกนี้ไม่ได้อยู่ในสถานะรอ Admin อนุมัติ');
  }
  db.query('UPDATE requisitions SET status = ? WHERE id = ?').run('rejected', id);
  return getRequisition(id);
}

export function issueRequisition(id: string): Requisition {
  const issue = db.transaction(() => {
    const req = findReq(id);
    if (req.status !== 'pending_warehouse') {
      throw new ApiError(409, 'ใบเบิกนี้ไม่ได้อยู่ในสถานะรอคลังจ่ายของ');
    }

    const item = db.query('SELECT * FROM inventory_items WHERE id = ?').get(req.item_id) as
      | InventoryRow
      | null;
    if (!item) throw new ApiError(404, 'ไม่พบวัสดุในคลัง');
    if (item.stock < req.qty) throw new ApiError(409, 'สินค้าในคลังไม่เพียงพอ');

    // ตัดสต็อก + บวกต้นทุนจริงเข้าโครงการ (atomic)
    db.query('UPDATE inventory_items SET stock = stock - ? WHERE id = ?').run(req.qty, item.id);
    db.query('UPDATE tasks SET actual_cost = actual_cost + ? WHERE id = ?').run(
      req.total_cost,
      req.task_id
    );
    db.query('UPDATE requisitions SET status = ? WHERE id = ?').run('approved', id);
  });

  issue();
  return getRequisition(id);
}

// --- Office actions ---
export function addTask(
  projectId: string,
  input: { name: string; budget: number; durationDays?: number }
): Project {
  const project = db.query('SELECT id FROM projects WHERE id = ?').get(projectId);
  if (!project) throw new ApiError(404, 'ไม่พบโครงการ');

  const days = input.durationDays ?? 15;
  const id = `t_${crypto.randomUUID()}`;

  const create = db.transaction(() => {
    db.query(
      'INSERT INTO tasks (id, project_id, name, budget, duration_days) VALUES (?, ?, ?, ?, ?)'
    ).run(id, projectId, input.name, input.budget, days);
    db.query(
      'UPDATE projects SET total_days = total_days + ?, remaining_days = remaining_days + ? WHERE id = ?'
    ).run(days, days, projectId);
  });

  create();
  return getProject(projectId);
}

export function addInventory(input: {
  name: string;
  unit: string;
  stock: number;
  /** 0 = created by warehouse and still waiting for office to set a price. */
  unitPrice: number;
}): InventoryItem {
  const last = db
    .query('SELECT sku FROM inventory_items ORDER BY sku DESC LIMIT 1')
    .get() as { sku: string } | null;
  const lastNumber = last ? Number(last.sku.replace('MAT-', '')) || 0 : 0;
  const sku = `MAT-${String(lastNumber + 1).padStart(3, '0')}`;

  const id = `i_${crypto.randomUUID()}`;
  db.query(
    'INSERT INTO inventory_items (id, sku, name, unit, stock, unit_price) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(id, sku, input.name, input.unit, input.stock, input.unitPrice);

  const row = db.query('SELECT * FROM inventory_items WHERE id = ?').get(id) as InventoryRow;
  return mapItem(row);
}

export function receiveInventory(id: string, qty: number): InventoryItem {
  const item = db.query('SELECT * FROM inventory_items WHERE id = ?').get(id) as
    | InventoryRow
    | null;
  if (!item) throw new ApiError(404, 'ไม่พบวัสดุ');
  if (qty <= 0) throw new ApiError(400, 'จำนวนรับเข้าต้องมากกว่า 0');

  db.query('UPDATE inventory_items SET stock = stock + ? WHERE id = ?').run(qty, id);
  const row = db.query('SELECT * FROM inventory_items WHERE id = ?').get(id) as InventoryRow;
  return mapItem(row);
}

export function setInventoryPrice(id: string, unitPrice: number): InventoryItem {
  const item = db.query('SELECT * FROM inventory_items WHERE id = ?').get(id) as
    | InventoryRow
    | null;
  if (!item) throw new ApiError(404, 'ไม่พบวัสดุ');
  if (unitPrice <= 0) throw new ApiError(400, 'ราคาต่อหน่วยต้องมากกว่า 0');

  db.query('UPDATE inventory_items SET unit_price = ? WHERE id = ?').run(unitPrice, id);
  const row = db.query('SELECT * FROM inventory_items WHERE id = ?').get(id) as InventoryRow;
  return mapItem(row);
}

// --- Engineer action ---
export function updateProgress(taskId: string, delta: number): Task {
  const task = db.query('SELECT * FROM tasks WHERE id = ?').get(taskId) as TaskRow | null;
  if (!task) throw new ApiError(404, 'ไม่พบหมวดงาน');

  const progress = Math.min(100, Math.max(0, task.progress + delta));
  db.query('UPDATE tasks SET progress = ? WHERE id = ?').run(progress, taskId);
  return mapTask({ ...task, progress });
}
