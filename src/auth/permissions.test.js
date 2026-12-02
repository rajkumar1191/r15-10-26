import { hasPermission, PERMISSIONS, ROLE_PERMISSIONS } from "./permissions";

// Jest fundamentals
//   describe(name, fn) -> groups related tests
//   it / test(name, fn) -> one test case
//   expect(value).matcher(expected) -> an assertion; the test fails if it's false
//
// Pattern for every test: Arrange (set up) -> Act (run) -> Assert (check)

describe("hasPermission", () => {
  it("returns true when the role has the permission", () => {
    // Arrange
    const admin = { id: 1, role: "admin" };
    // Act
    const result = hasPermission(admin, PERMISSIONS.DELETE_STUDENTS);
    // Assert
    expect(result).toBe(true);
  });

  it("returns false when the role lacks the permission", () => {
    const teacher = { id: 2, role: "teacher" };
    expect(hasPermission(teacher, PERMISSIONS.DELETE_STUDENTS)).toBe(false);
  });

  it("returns false when nobody is logged in", () => {
    expect(hasPermission(null, PERMISSIONS.READ_STUDENTS)).toBe(false);
  });

  it("returns false for an unknown role", () => {
    expect(hasPermission({ role: "hacker" }, PERMISSIONS.READ_STUDENTS)).toBe(false);
  });

  // test.each: run the same test with a table of inputs
  test.each([
    ["admin", PERMISSIONS.VIEW_DASHBOARD, true],
    ["teacher", PERMISSIONS.VIEW_DASHBOARD, true],
    ["student", PERMISSIONS.VIEW_DASHBOARD, false],
    ["student", PERMISSIONS.READ_STUDENTS, true],
    ["teacher", PERMISSIONS.CREATE_STUDENTS, true],
    ["student", PERMISSIONS.CREATE_STUDENTS, false],
  ])("%s + %s -> %s", (role, permission, expected) => {
    expect(hasPermission({ role }, permission)).toBe(expected);
  });
});

describe("ROLE_PERMISSIONS", () => {
  it("gives admin every permission", () => {
    // toEqual compares contents (arrays/objects); toBe compares identity
    expect([...ROLE_PERMISSIONS.admin].sort()).toEqual(
      Object.values(PERMISSIONS).sort(),
    );
  });

  it("makes the student role read-only", () => {
    expect(ROLE_PERMISSIONS.student).toEqual([PERMISSIONS.READ_STUDENTS]);
    expect(ROLE_PERMISSIONS.student).not.toContain(PERMISSIONS.DELETE_STUDENTS);
  });
});
