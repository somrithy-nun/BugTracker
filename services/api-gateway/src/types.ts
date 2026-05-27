import { Role } from './roles';

export interface GatewayUser {
  sub: string;
  email: string;
  role: Role;
}

export interface RequestContext {
  user?: GatewayUser;
}
