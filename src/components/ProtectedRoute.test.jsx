import { screen } from "@testing-library/react";
import { Route, Routes } from "react-router";
import ProtectedRoute from "./ProtectedRoute";
import { PERMISSIONS } from "../auth/permissions";
import { createAuthValue, renderWithProviders } from "../test/test-utils";

// A small route tree just for this test
const renderRoutes = (auth) =>
  renderWithProviders(
    <Routes>
      <Route path="/login" element={<h1>Login page</h1>} />
      <Route element={<ProtectedRoute permission={PERMISSIONS.VIEW_DASHBOARD} />}>
        <Route path="/dashboard" element={<h1>Dashboard page</h1>} />
      </Route>
    </Routes>,
    { route: "/dashboard", auth },
  );

describe("<ProtectedRoute />", () => {
  it("waits while the session is being checked", () => {
    renderRoutes(createAuthValue({ status: "checking" }));

    expect(screen.getByText("Checking session...")).toBeInTheDocument();
    expect(screen.queryByText("Login page")).not.toBeInTheDocument();
  });

  it("redirects guests to /login", () => {
    renderRoutes(createAuthValue()); // no role = not logged in

    expect(screen.getByRole("heading", { name: "Login page" })).toBeInTheDocument();
  });

  it("shows 403 when the role lacks the permission", () => {
    renderRoutes(createAuthValue({ role: "student" }));

    expect(screen.getByRole("heading", { name: /403/ })).toBeInTheDocument();
    expect(screen.queryByText("Dashboard page")).not.toBeInTheDocument();
  });

  it("renders the page when the role has the permission", () => {
    renderRoutes(createAuthValue({ role: "teacher" }));

    expect(screen.getByRole("heading", { name: "Dashboard page" })).toBeInTheDocument();
  });
});
