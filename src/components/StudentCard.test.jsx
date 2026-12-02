import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Route, Routes } from "react-router";
import StudentCard from "./StudentCard";
import { createAuthValue, renderWithProviders } from "../test/test-utils";

// React Testing Library (RTL): test components the way a USER sees them.
//   render(...)   -> put the component in the fake DOM
//   screen.getBy* -> find elements by role / label / text (like a user would)
//   userEvent     -> click, type, select (like a real user)
// Avoid testing internals (state, class names); test what appears on screen.
//
// Query types:
//   getBy...   -> element must exist (throws if not)
//   queryBy... -> returns null if missing (use to assert "not there")
//   findBy...  -> async, waits for the element to appear

const props = { id: "1", name: "Raj", course: "React" };

describe("<StudentCard />", () => {
  it("shows the name as a link to the details page", () => {
    renderWithProviders(<StudentCard {...props} onDeleteStudent={jest.fn()} />, {
      auth: createAuthValue({ role: "student" }),
    });

    const link = screen.getByRole("link", { name: "Raj" });
    expect(link).toHaveAttribute("href", "/students/1");
    expect(screen.getByText("Course: React")).toBeInTheDocument();
  });

  it("admin sees Delete and Edit; clicking Delete calls the handler with the id", async () => {
    const user = userEvent.setup();
    const onDeleteStudent = jest.fn(); // mock function: records its calls

    renderWithProviders(<StudentCard {...props} onDeleteStudent={onDeleteStudent} />, {
      auth: createAuthValue({ role: "admin" }),
    });

    await user.click(screen.getByRole("button", { name: "Delete" }));

    expect(onDeleteStudent).toHaveBeenCalledTimes(1);
    expect(onDeleteStudent).toHaveBeenCalledWith("1");
    expect(screen.getByRole("button", { name: "Edit" })).toBeInTheDocument();
  });

  it("teacher sees Edit but not Delete", () => {
    renderWithProviders(<StudentCard {...props} onDeleteStudent={jest.fn()} />, {
      auth: createAuthValue({ role: "teacher" }),
    });

    expect(screen.getByRole("button", { name: "Edit" })).toBeInTheDocument();
    // queryBy returns null instead of throwing -> good for "not present"
    expect(screen.queryByRole("button", { name: "Delete" })).not.toBeInTheDocument();
  });

  it("student sees no buttons at all", () => {
    renderWithProviders(<StudentCard {...props} onDeleteStudent={jest.fn()} />, {
      auth: createAuthValue({ role: "student" }),
    });

    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });

  it("Edit navigates to the edit page", async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <Routes>
        <Route path="/" element={<StudentCard {...props} onDeleteStudent={jest.fn()} />} />
        <Route path="/students/:id/edit" element={<h1>Edit page</h1>} />
      </Routes>,
      { auth: createAuthValue({ role: "teacher" }) },
    );

    await user.click(screen.getByRole("button", { name: "Edit" }));

    expect(screen.getByRole("heading", { name: "Edit page" })).toBeInTheDocument();
  });
});
