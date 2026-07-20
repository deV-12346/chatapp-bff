import { Request } from 'express';

export interface JwtUser {
  u_id: number;
  email: string;
  username?: string;

}
declare module 'express' {
  interface Request {
    user: JwtUser;
  }
}