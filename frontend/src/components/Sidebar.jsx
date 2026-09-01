import { NavLink } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

function Sidebar() {
  const { user } = useAuth()

  const isAdmin = user?.role === 'ADMIN'

  const getLinkClass = ({ isActive }) =>
    isActive
      ? 'sidebar-link active'
      : 'sidebar-link'

  return (
    <aside
      className={
        isAdmin
          ? 'sidebar admin-sidebar'
          : 'sidebar'
      }
    >

      {/* ==========================================
          LOGO
      ========================================== */}

      <div className="sidebar-logo">

        <div className="sidebar-logo-mark">
          IS
        </div>

        <div className="sidebar-logo-text">
          <h2>Internship</h2>
          <span>Management</span>
        </div>

      </div>


      {/* ==========================================
          ADMIN SIDEBAR
      ========================================== */}

      {isAdmin && (
        <>

          {/* ================= OVERVIEW ================= */}

          <div className="sidebar-section-title">
            OVERVIEW
          </div>

          <nav className="sidebar-nav">

            <NavLink
              to="/dashboard"
              end
              className={getLinkClass}
            >
              <span className="sidebar-link-icon">
                ◉
              </span>

              <span>
                Dashboard
              </span>
            </NavLink>

          </nav>


          {/* ================= MANAGEMENT ================= */}

          <div className="sidebar-section-title">
            MANAGEMENT
          </div>

          <nav className="sidebar-nav">

            <NavLink
              to="/dashboard/users"
              className={getLinkClass}
            >
              <span className="sidebar-link-icon">
                ◇
              </span>

              <span>
                Users
              </span>
            </NavLink>


            <NavLink
              to="/dashboard/projects"
              className={getLinkClass}
            >
              <span className="sidebar-link-icon">
                □
              </span>

              <span>
                Projects
              </span>
            </NavLink>


            <NavLink
              to="/dashboard/tasks"
              className={getLinkClass}
            >
              <span className="sidebar-link-icon">
                ✓
              </span>

              <span>
                Tasks
              </span>
            </NavLink>


            <NavLink
              to="/dashboard/submissions"
              className={getLinkClass}
            >
              <span className="sidebar-link-icon">
                ↗
              </span>

              <span>
                Submissions
              </span>
            </NavLink>

          </nav>


          {/* ======================================
              ADMIN PROFILE
          ====================================== */}

          <div className="sidebar-bottom">

            <div className="sidebar-user">

              <div className="sidebar-avatar">
                {(user?.name || 'A')
                  .charAt(0)
                  .toUpperCase()}
              </div>

              <div className="sidebar-user-info">

                <strong>
                  {user?.name || 'Admin'}
                </strong>

                <span>
                  Administrator
                </span>

              </div>

            </div>

          </div>

        </>
      )}


      {/* ==========================================
          SUPERVISOR
      ========================================== */}

      {!isAdmin && user?.role === 'SUPERVISOR' && (

        <nav className="sidebar-nav">

          <NavLink
            to="/dashboard"
            end
            className={getLinkClass}
          >
            <span className="sidebar-link-icon">
              ◉
            </span>

            <span>
              Dashboard
            </span>
          </NavLink>


          <NavLink
            to="/dashboard/projects"
            className={getLinkClass}
          >
            <span className="sidebar-link-icon">
              □
            </span>

            <span>
              My Projects
            </span>
          </NavLink>


          <NavLink
            to="/dashboard/tasks"
            className={getLinkClass}
          >
            <span className="sidebar-link-icon">
              ✓
            </span>

            <span>
              My Tasks
            </span>
          </NavLink>


          <NavLink
            to="/dashboard/submissions"
            className={getLinkClass}
          >
            <span className="sidebar-link-icon">
              ↗
            </span>

            <span>
              Submissions
            </span>
          </NavLink>

        </nav>
      )}


      {/* ==========================================
          INTERN
      ========================================== */}

      {!isAdmin && user?.role === 'INTERN' && (

        <nav className="sidebar-nav">

          <NavLink
            to="/dashboard"
            end
            className={getLinkClass}
          >
            <span className="sidebar-link-icon">
              ◉
            </span>

            <span>
              Dashboard
            </span>
          </NavLink>


          <NavLink
            to="/dashboard/tasks"
            className={getLinkClass}
          >
            <span className="sidebar-link-icon">
              ✓
            </span>

            <span>
              My Tasks
            </span>
          </NavLink>


          <NavLink
            to="/dashboard/submissions"
            className={getLinkClass}
          >
            <span className="sidebar-link-icon">
              ↗
            </span>

            <span>
              My Submissions
            </span>
          </NavLink>

        </nav>
      )}

    </aside>
  )
}

export default Sidebar