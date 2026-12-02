import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Route, Routes } from "react-router";
import StudentFormUseReducer from "./StudentFormUseReducer";
import { addStudent, getStudentById, updateStudent } from "../services/studentServicesByAxios";
import { createAuthValue, renderWithProviders } from "../test/test-utils";

jest.mock("../services/studentServicesByAxios");

const renderForm = (route) =>
  renderWithProviders(
    <Routes>
      <Route path="/students/add" element={<StudentFormUseReducer />} />
      <Route path="/students/:id/edit" element={<StudentFormUseReducer />} />
      <Route path="/students/:id" element={<h1>Details page</h1>} />
    </Routes>,
    { route, auth: createAuthValue({ role: "teacher" }) },
  );

describe("<StudentFormUseReducer />", () => {
  afterEach(() => {
    jest.resetAllMocks();
  });

  describe("add mode (/students/add)", () => {
    it("shows validation errors and does not call the API", async () => {
      const user = userEvent.setup();
      renderForm("/students/add");

      await user.click(screen.getByRole("button", { name: "Add Student" }));

      expect(screen.getByText("Student name is required")).toBeInTheDocument();
      expect(screen.getByText("Student course is required")).toBeInTheDocument();
      expect(addStudent).not.toHaveBeenCalled();
    });

    it("clears a field's error when the user types in it", async () => {
      const user = userEvent.setup();
      renderForm("/students/add");

      await user.click(screen.getByRole("button", { name: "Add Student" }));
      await user.type(screen.getByPlaceholderText("Student Name"), "M");

      expect(screen.queryByText("Student name is required")).not.toBeInTheDocument();
      expect(screen.getByText("Student course is required")).toBeInTheDocument();
    });

    it("saves a valid student, updates the store and opens the details page", async () => {
      const user = userEvent.setup();
      // the fake API returns whatever it was given
      addStudent.mockImplementation(async (student) => student);
      const { store } = renderForm("/students/add");

      await user.type(screen.getByPlaceholderText("Student Name"), "Meena");
      await user.type(screen.getByPlaceholderText("Student Course"), "React");
      await user.click(screen.getByRole("button", { name: "Add Student" }));

      // expect.objectContaining / expect.any: match only what matters
      expect(addStudent).toHaveBeenCalledWith(
        expect.objectContaining({ name: "Meena", course: "React", id: expect.any(String) }),
      );
      expect(await screen.findByRole("heading", { name: "Details page" })).toBeInTheDocument();
      expect(store.getState().students.items).toEqual([
        expect.objectContaining({ name: "Meena" }),
      ]);
    });
  });

  describe("edit mode (/students/:id/edit)", () => {
    it("loads the student from the URL id and saves changes", async () => {
      const user = userEvent.setup();
      getStudentById.mockResolvedValue({ id: "5", name: "Old Name", course: "Vue" });
      updateStudent.mockImplementation(async (student) => student);
      renderForm("/students/5/edit");

      expect(getStudentById).toHaveBeenCalledWith("5");
      // findBy: wait for the async load to fill the input
      const nameInput = await screen.findByDisplayValue("Old Name");
      expect(screen.getByRole("heading", { name: /Edit Student/ })).toBeInTheDocument();

      await user.clear(nameInput);
      await user.type(nameInput, "New Name");
      await user.click(screen.getByRole("button", { name: "Update Student" }));

      expect(updateStudent).toHaveBeenCalledWith({ id: "5", name: "New Name", course: "Vue" });
      expect(await screen.findByRole("heading", { name: "Details page" })).toBeInTheDocument();
    });
  });
});
