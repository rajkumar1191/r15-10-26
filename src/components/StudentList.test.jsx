import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import StudentList from "./StudentList";
import { deleteStudent } from "../services/studentServicesByAxios";
import { createAuthValue, renderWithProviders } from "../test/test-utils";

jest.mock("../services/studentServicesByAxios");

const students = [
  { id: "1", name: "Raj", course: "React" },
  { id: "2", name: "Riya", course: "Angular" },
  { id: "3", name: "Arun", course: "React" },
];

// Start the Redux store with data already loaded
const preloadedState = {
  students: { items: students, status: "succeeded", error: null, courseFilter: "All" },
};

// The card for one student (to click ITS Delete button)
const cardOf = (name) => screen.getByRole("link", { name }).closest(".student-card");

describe("<StudentList /> (connected to Redux)", () => {
  // jest.spyOn: watch (and here silence) an existing function.
  // StudentList logs on every render; keep the test output clean.
  beforeEach(() => {
    jest.spyOn(console, "log").mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("renders every student from the store", () => {
    renderWithProviders(<StudentList />, {
      preloadedState,
      auth: createAuthValue({ role: "student" }),
    });

    expect(screen.getAllByRole("link")).toHaveLength(3);
    expect(screen.getByRole("link", { name: "Riya" })).toBeInTheDocument();
  });

  it("filters by the search text (local state)", async () => {
    const user = userEvent.setup();
    renderWithProviders(<StudentList />, {
      preloadedState,
      auth: createAuthValue({ role: "student" }),
    });

    await user.type(screen.getByPlaceholderText("search student"), "ri");

    expect(screen.getByRole("link", { name: "Riya" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Raj" })).not.toBeInTheDocument();
  });

  it("filters by course and saves the filter in Redux", async () => {
    const user = userEvent.setup();
    const { store } = renderWithProviders(<StudentList />, {
      preloadedState,
      auth: createAuthValue({ role: "student" }),
    });

    await user.selectOptions(screen.getByRole("combobox"), "Angular");

    expect(screen.getAllByRole("link")).toHaveLength(1);
    expect(store.getState().students.courseFilter).toBe("Angular");
  });

  it("shows a message when nothing matches", async () => {
    const user = userEvent.setup();
    renderWithProviders(<StudentList />, {
      preloadedState,
      auth: createAuthValue({ role: "student" }),
    });

    await user.type(screen.getByPlaceholderText("search student"), "zzz");

    expect(screen.getByText("No students found")).toBeInTheDocument();
  });

  it("admin can delete a student", async () => {
    const user = userEvent.setup();
    deleteStudent.mockResolvedValue({});
    renderWithProviders(<StudentList />, {
      preloadedState,
      auth: createAuthValue({ role: "admin" }),
    });

    // within(): search inside one element only
    await user.click(within(cardOf("Raj")).getByRole("button", { name: "Delete" }));

    expect(deleteStudent).toHaveBeenCalledWith("1");
    // the store updates after the async thunk finishes
    await waitFor(() =>
      expect(screen.queryByRole("link", { name: "Raj" })).not.toBeInTheDocument(),
    );
    expect(screen.getAllByRole("link")).toHaveLength(2);
  });
});
