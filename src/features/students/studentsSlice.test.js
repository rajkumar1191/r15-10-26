import reducer, {
  clearStudents,
  fetchStudents,
  removeStudent,
  selectCourses,
  selectFilteredStudents,
  selectStudentStats,
  setCourseFilter,
} from "./studentsSlice";
import { deleteStudent, getStudents } from "../../services/studentServicesByAxios";
import { createTestStore } from "../../test/test-utils";

// Mocking: replace the real API module with automatic fakes (jest.fn()).
// Tests must not depend on a running server, and they must be fast and
// repeatable. Each test decides what the fake returns.
jest.mock("../../services/studentServicesByAxios");

const raj = { id: "1", name: "Raj", course: "React" };
const riya = { id: "2", name: "Riya", course: "Angular" };
const arun = { id: "3", name: "Arun", course: "React" };

// reducer(undefined, { type: "@@INIT" }) -> the initial state
const initialState = reducer(undefined, { type: "@@INIT" });

describe("students reducer (sync actions)", () => {
  // A reducer is a pure function: same input -> same output, no side effects.
  // That makes it the easiest thing to unit test.

  it("has the expected initial state", () => {
    expect(initialState).toEqual({
      items: [],
      status: "idle",
      error: null,
      courseFilter: "All",
    });
  });

  it("setCourseFilter stores the selected course", () => {
    const state = reducer(initialState, setCourseFilter("React"));
    expect(state.courseFilter).toBe("React");
  });

  it("does not mutate the previous state", () => {
    const before = { ...initialState };
    reducer(initialState, setCourseFilter("React"));
    expect(initialState).toEqual(before);
  });

  it("clearStudents resets everything", () => {
    const loaded = { ...initialState, items: [raj], status: "succeeded" };
    expect(reducer(loaded, clearStudents())).toEqual(initialState);
  });
});

describe("students reducer (thunk lifecycle actions)", () => {
  // We can create the pending/fulfilled/rejected actions ourselves to test
  // the extraReducers without running the thunk.

  it("pending -> status loading", () => {
    const state = reducer(initialState, { type: fetchStudents.pending.type });
    expect(state.status).toBe("loading");
  });

  it("fulfilled -> stores the students", () => {
    const state = reducer(initialState, {
      type: fetchStudents.fulfilled.type,
      payload: [raj, riya],
    });
    expect(state.status).toBe("succeeded");
    expect(state.items).toEqual([raj, riya]);
  });

  it("removeStudent.fulfilled -> removes by id", () => {
    const state = reducer(
      { ...initialState, items: [raj, riya] },
      { type: removeStudent.fulfilled.type, payload: "1" },
    );
    expect(state.items).toEqual([riya]);
  });
});

describe("selectors", () => {
  const rootState = (students) => ({
    students: { ...initialState, ...students },
  });

  it("selectFilteredStudents returns everyone for 'All'", () => {
    const state = rootState({ items: [raj, riya, arun] });
    expect(selectFilteredStudents(state)).toHaveLength(3);
  });

  it("selectFilteredStudents filters by course", () => {
    const state = rootState({ items: [raj, riya, arun], courseFilter: "React" });
    expect(selectFilteredStudents(state)).toEqual([raj, arun]);
  });

  it("selectCourses lists each course once", () => {
    expect(selectCourses(rootState({ items: [raj, riya, arun] }))).toEqual([
      "React",
      "Angular",
    ]);
  });

  it("selectStudentStats counts by course", () => {
    expect(selectStudentStats(rootState({ items: [raj, riya, arun] }))).toEqual({
      total: 3,
      reactStudents: 2,
      angularStudents: 1,
    });
  });

  it("memoizes: same input -> same result object", () => {
    const state = rootState({ items: [raj, riya] });
    expect(selectStudentStats(state)).toBe(selectStudentStats(state));
  });
});

describe("async thunks (with a mocked API)", () => {
  // Reset call counts and fake return values between tests
  afterEach(() => {
    jest.resetAllMocks();
  });

  it("fetchStudents loads the list into the store", async () => {
    getStudents.mockResolvedValue([raj, riya]); // fake API answer
    const store = createTestStore();

    await store.dispatch(fetchStudents());

    expect(getStudents).toHaveBeenCalledTimes(1);
    expect(store.getState().students.items).toEqual([raj, riya]);
    expect(store.getState().students.status).toBe("succeeded");
  });

  it("fetchStudents stores the server's error message on failure", async () => {
    getStudents.mockRejectedValue({
      message: "Request failed with status code 401",
      response: { data: { message: "Token expired" } },
    });
    const store = createTestStore();

    await store.dispatch(fetchStudents());

    expect(store.getState().students.status).toBe("failed");
    expect(store.getState().students.error).toBe("Token expired");
    // the notifications slice reacts to every rejected thunk
    expect(store.getState().notifications).toEqual({
      message: "Token expired",
      type: "error",
    });
  });

  it("removeStudent calls the API with the id and updates the list", async () => {
    deleteStudent.mockResolvedValue({});
    const store = createTestStore({
      students: { ...initialState, items: [raj, riya] },
    });

    await store.dispatch(removeStudent("1"));

    expect(deleteStudent).toHaveBeenCalledWith("1");
    expect(store.getState().students.items).toEqual([riya]);
    expect(store.getState().notifications.message).toBe("Student deleted");
  });

  it("removeStudent keeps the list when the server refuses (403)", async () => {
    deleteStudent.mockRejectedValue({
      message: "Request failed with status code 403",
      response: { data: { message: 'Role "teacher" cannot DELETE students' } },
    });
    const store = createTestStore({
      students: { ...initialState, items: [raj] },
    });

    const result = await store.dispatch(removeStudent("1"));

    expect(removeStudent.rejected.match(result)).toBe(true);
    expect(store.getState().students.items).toEqual([raj]);
    expect(store.getState().students.error).toMatch(/cannot DELETE/);
  });
});
