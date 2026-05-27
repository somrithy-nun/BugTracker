export enum Role {
  Admin = 'admin',
  Manager = 'manager',
  Developer = 'developer',
  Viewer = 'viewer'
}

export const readRoles = [Role.Admin, Role.Manager, Role.Developer, Role.Viewer];
export const writeRoles = [Role.Admin, Role.Manager, Role.Developer];
export const manageRoles = [Role.Admin, Role.Manager];
