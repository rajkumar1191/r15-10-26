// Role-Based Access Control (RBAC)
//
// Users have a ROLE; each role has a list of PERMISSIONS. Components check a
// permission ("can this user delete students?"), not a role name, so adding
// a new role later only means editing this table.
//
// The server (server/auth-server.js) enforces the same rules. These checks
// only decide what the UI shows; the server decides what is allowed.

export const PERMISSIONS = {
  READ_STUDENTS: "students:read",
  CREATE_STUDENTS: "students:create",
  UPDATE_STUDENTS: "students:update",
  DELETE_STUDENTS: "students:delete",
  VIEW_DASHBOARD: "dashboard:view",
};

const P = PERMISSIONS;

export const ROLE_PERMISSIONS = {
  admin: [P.READ_STUDENTS, P.CREATE_STUDENTS, P.UPDATE_STUDENTS, P.DELETE_STUDENTS, P.VIEW_DASHBOARD],
  teacher: [P.READ_STUDENTS, P.CREATE_STUDENTS, P.UPDATE_STUDENTS, P.VIEW_DASHBOARD],
  student: [P.READ_STUDENTS],
};

export const hasPermission = (user, permission) =>
  Boolean(user && ROLE_PERMISSIONS[user.role]?.includes(permission));
