export type Role = 'CANDIDATE' | 'EXAMINER';

export interface User {
  id: string;
  email: string;
  fullName: string;
  role: Role;
}

export interface JwtPayload {
  sub: string;   // userId
  role: Role;
  email: string;
  exp: number;
  iat: number;
}
