import crypto from "node:crypto";

// Passwords are never stored as plain text. We store a random salt and a
// slow hash (scrypt). To check a login we hash the typed password with the
// same salt and compare the results.
const hashPassword = (password) => {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return { salt, hash };
};

export const verifyPassword = (password, { salt, hash }) => {
  const candidate = crypto.scryptSync(password, salt, 64);
  return crypto.timingSafeEqual(candidate, Buffer.from(hash, "hex"));
};

// Demo accounts (a real app keeps users in a database, already hashed)
const demoUsers = [
  { id: 1, username: "admin", password: "admin123", name: "Admin User", role: "admin" },
  { id: 2, username: "teacher", password: "teacher123", name: "Tina Teacher", role: "teacher" },
  { id: 3, username: "student", password: "student123", name: "Sam Student", role: "student" },
];

const users = demoUsers.map(({ password, ...user }) => ({
  ...user,
  password: hashPassword(password),
}));

export const findUserByUsername = (username) =>
  users.find((user) => user.username === username);

export const findUserById = (id) => users.find((user) => String(user.id) === String(id));

// What is safe to send to the browser (no password hash)
// eslint-disable-next-line no-unused-vars
export const toPublicUser = ({ password, ...user }) => user;
