import { render } from "@testing-library/react";
import { configureStore } from "@reduxjs/toolkit";
import { Provider } from "react-redux";
import { MemoryRouter } from "react-router";
import { AuthContext } from "../context/AuthContext";
import { hasPermission } from "../auth/permissions";
import studentsReducer from "../features/students/studentsSlice";
import notificationsReducer from "../features/notifications/notificationsSlice";

// Components need their providers (Redux store, router, auth context) to
// render, just like in main.jsx. This helper wraps a component with test
// versions of all of them.

// Fake AuthContext value: pass a role to log in as that role.
export const createAuthValue = ({ role = null, ...overrides } = {}) => {
  const user = role ? { id: 1, username: role, name: `Test ${role}`, role } : null;
  return {
    user,
    status: user ? "authenticated" : "guest",
    sessionMessage: "",
    login: jest.fn(),
    logout: jest.fn(),
    can: (permission) => hasPermission(user, permission),
    ...overrides,
  };
};

// A fresh store for every test, so tests never share state.
// preloadedState lets a test start with any data it needs.
export const createTestStore = (preloadedState) =>
  configureStore({
    reducer: { students: studentsReducer, notifications: notificationsReducer },
    preloadedState,
  });

export function renderWithProviders(
  ui,
  {
    route = "/",
    preloadedState,
    store = createTestStore(preloadedState),
    auth = createAuthValue(),
  } = {},
) {
  const Wrapper = ({ children }) => (
    <Provider store={store}>
      <AuthContext value={auth}>
        {/* MemoryRouter: a router that keeps the URL in memory (no browser) */}
        <MemoryRouter initialEntries={[route]}>{children}</MemoryRouter>
      </AuthContext>
    </Provider>
  );

  // Return the store and auth too, so tests can check them
  return { store, auth, ...render(ui, { wrapper: Wrapper }) };
}
