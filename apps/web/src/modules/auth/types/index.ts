export type Role = 'office' | 'warehouse' | 'admin' | 'engineer';

export interface User {
  id: string;
  username: string;
  name: string;
  role: Role;
}

export interface LoginResponse {
  token: string;
  user: User;
}
