import { BrowserRouter, Routes, Route } from 'react-router-dom'

import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import NotFound from './pages/NotFound'

import ProtectedRoute from './components/ProtectedRoute'
import RoleRoute from './components/RoleRoute'
import DashboardLayout from './layouts/DashboardLayout'

import Projects from './pages/Projects'
import Tasks from './pages/Tasks'
import Users from './pages/Users'
import Submissions from './pages/Submissions'
import Feedback from './pages/Feedback'


function App() {
  return (
    <BrowserRouter>

      <Routes>

        {/* ================= PUBLIC ================= */}

        <Route
          path="/"
          element={<Login />}
        />


        {/* ================= PROTECTED ================= */}

        <Route
          path="/dashboard"
          element={<ProtectedRoute />}
        >

          <Route element={<DashboardLayout />}>

            {/* ================= DASHBOARD ================= */}

            <Route
              index
              element={<Dashboard />}
            />


            {/* ================= ADMIN ================= */}

            <Route
              path="users"
              element={
                <RoleRoute allowedRoles={['ADMIN']}>
                  <Users />
                </RoleRoute>
              }
            />


            {/* ================= PROJECTS ================= */}

            <Route
              path="projects"
              element={
                <RoleRoute
                  allowedRoles={[
                    'ADMIN',
                    'SUPERVISOR'
                  ]}
                >
                  <Projects />
                </RoleRoute>
              }
            />


            {/* ================= TASKS ================= */}

            <Route
              path="tasks"
              element={
                <RoleRoute
                  allowedRoles={[
                    'ADMIN',
                    'SUPERVISOR',
                    'INTERN'
                  ]}
                >
                  <Tasks />
                </RoleRoute>
              }
            />


            {/* ================= SUBMISSIONS ================= */}

            {/* All submissions */}

            <Route
              path="submissions"
              element={
                <RoleRoute
                  allowedRoles={[
                    'INTERN',
                    'SUPERVISOR'
                  ]}
                >
                  <Submissions />
                </RoleRoute>
              }
            />


            {/* Submissions for a specific task */}

            <Route
              path="submissions/:taskId"
              element={
                <RoleRoute
                  allowedRoles={[
                    'INTERN',
                    'SUPERVISOR'
                  ]}
                >
                  <Submissions />
                </RoleRoute>
              }
            />


            {/* ================= FEEDBACK ================= */}

            <Route
              path="feedback"
              element={
                <RoleRoute
                  allowedRoles={[
                    'SUPERVISOR'
                  ]}
                >
                  <Feedback />
                </RoleRoute>
              }
            />


            {/* ================= DASHBOARD NOT FOUND ================= */}

            <Route
              path="*"
              element={<NotFound />}
            />

          </Route>

        </Route>


        {/* ================= UNKNOWN ROUTES ================= */}

        <Route
          path="*"
          element={<NotFound />}
        />

      </Routes>

    </BrowserRouter>
  )
}


export default App