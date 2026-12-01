import StudentList from "./components/StudentList";
import { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import {
  clearStudents,
  fetchStudents,
} from "./features/students/studentsSlice";
import { useAuth } from "./context/AuthContext";
import { PERMISSIONS } from "./auth/permissions";
import Profile from "./components/Profile";
import "./App.css";
import StudentFormUseReducer from "./components/StudentFormUseReducer";
import { Routes, Route } from "react-router";
import Home from "./components/Home";
import Dashboard from "./components/Dashboard";
import DashboardOverview from "./components/DashboardOverview";
import CourseStudents from "./components/CourseStudents";
import Layout from "./components/Layout";
import StudentDetails from "./components/StudentDetails";
import Login from "./components/Login";
import ProtectedRoute from "./components/ProtectedRoute";
import NotFound from "./components/NotFound";

// const initialStudents = [
//   {
//     id: 1,
//     name: "Raj",
//     course: "React",
//   },
//   {
//     id: 2,
//     name: "Kumar",
//     course: "Angular",
//   },
// ];

const App = () => {
  const [name] = useState("Student Management");
  const dispatch = useDispatch();

  // The student API needs a token, so load students when a user logs in
  // (or the session is restored) and clear them on logout.
  const { user } = useAuth();
  const userId = user?.id;
  useEffect(() => {
    if (userId) {
      dispatch(fetchStudents());
    } else {
      dispatch(clearStudents());
    }
  }, [userId, dispatch]);

  // Module 10: the logged-in user lives in AuthProvider (Context).
  // Module 11: the student list lives in the Redux store (see store/store.js);
  // components read it with useSelector and change it with useDispatch.

  //no dependency array
  useEffect(() => {
    console.log("app rendered on every event");
  }); // triggers for every browser events

  //dependency array
  useEffect(() => {
    console.log("app rendered on name variable update");
  }, [name]); // triggers only on the dependency get updates

  /*
    Route tree (Module 9 routing + Module 12 auth)

    /                               Home                public
    /login                          Login               public
    /profile                        Profile             logged in
    /students                       StudentList         logged in (students:read)
    /students/:id                   StudentDetails      logged in
    /students/add                   Add form            students:create (admin, teacher)
    /students/:id/edit              Edit form           students:update (admin, teacher)
    /dashboard                      Dashboard > Overview        dashboard:view
    /dashboard/courses/:courseName  Dashboard > CourseStudents  dashboard:view
    *                               NotFound            (catch-all 404)

    ProtectedRoutes can be nested: the outer one checks "logged in", the
    inner one checks a permission.
  */
  return (
    <Routes>
      <Route element={<Layout title={name} />}>
        <Route index element={<Home />} />
        <Route path="login" element={<Login />} />

        {/* Any logged-in user */}
        <Route element={<ProtectedRoute />}>
          <Route path="profile" element={<Profile />} />

          <Route path="students">
            <Route index element={<StudentList />} />
            <Route path=":id" element={<StudentDetails />} />

            {/* Role-based: needs a specific permission */}
            <Route
              element={<ProtectedRoute permission={PERMISSIONS.CREATE_STUDENTS} />}
            >
              <Route path="add" element={<StudentFormUseReducer />} />
            </Route>
            <Route
              element={<ProtectedRoute permission={PERMISSIONS.UPDATE_STUDENTS} />}
            >
              <Route path=":id/edit" element={<StudentFormUseReducer />} />
            </Route>
          </Route>
        </Route>

        <Route element={<ProtectedRoute permission={PERMISSIONS.VIEW_DASHBOARD} />}>
          <Route path="dashboard" element={<Dashboard />}>
            <Route index element={<DashboardOverview />} />
            <Route path="courses/:courseName" element={<CourseStudents />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
};

export default App;
