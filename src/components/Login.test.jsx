import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Route, Routes } from "react-router";
import Login from "./Login";
import { createAuthValue, renderWithProviders } from "../test/test-utils";

const renderLogin = (auth) =>
  renderWithProviders(
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/students" element={<h1>Students page</h1>} />
    </Routes>,
    { route: "/login", auth },
  );

describe("<Login />", () => {
  it("logs in with the typed credentials and goes to /students", async () => {
    const user = userEvent.setup();
    const auth = createAuthValue();
    // mockResolvedValue: the fake login() returns a resolved Promise
    auth.login.mockResolvedValue({ id: 1, role: "admin" });
    renderLogin(auth);

    await user.type(screen.getByPlaceholderText("Username"), "admin");
    await user.type(screen.getByPlaceholderText("Password"), "admin123");
    await user.click(screen.getByRole("button", { name: "Login" }));

    expect(auth.login).toHaveBeenCalledWith("admin", "admin123");
    // findBy waits for the async navigation
    expect(await screen.findByRole("heading", { name: "Students page" })).toBeInTheDocument();
  });

  it("shows the server's error message when login fails", async () => {
    const user = userEvent.setup();
    const auth = createAuthValue();
    auth.login.mockRejectedValue({
      message: "Request failed with status code 401",
      response: { data: { message: "Invalid username or password" } },
    });
    renderLogin(auth);

    await user.type(screen.getByPlaceholderText("Username"), "admin");
    await user.type(screen.getByPlaceholderText("Password"), "wrong");
    await user.click(screen.getByRole("button", { name: "Login" }));

    expect(await screen.findByText("Invalid username or password")).toBeInTheDocument();
    expect(screen.queryByText("Students page")).not.toBeInTheDocument();
  });

  it("fills the form when a demo account is clicked", async () => {
    const user = userEvent.setup();
    renderLogin(createAuthValue());

    await user.click(screen.getByRole("button", { name: "teacher / teacher123" }));

    expect(screen.getByPlaceholderText("Username")).toHaveValue("teacher");
    expect(screen.getByPlaceholderText("Password")).toHaveValue("teacher123");
  });

  it("shows the session-expired message", () => {
    renderLogin(createAuthValue({ sessionMessage: "Your session has expired." }));

    expect(screen.getByText("Your session has expired.")).toBeInTheDocument();
  });
});
