export type Role = 'office' | 'warehouse' | 'admin' | 'engineer';

export interface User {
  id: string;
  username: string;
  name: string;
  role: Role;
}

/** The session itself is an HttpOnly cookie set by the API and is never part of this body. */
export interface LoginResponse {
  user: User;
}

/** A staff account as the admin manages it. The API never sends the password hash. */
export interface UserAccount {
  id: string;
  username: string;
  name: string;
  role: Role;
  /** False once an admin deactivates the account; that person cannot sign in. */
  active: boolean;
  /** ISO timestamp. */
  createdAt: string;
}
