import { NavLink } from 'react-router-dom'

function Sidebar() {
  return (
    <aside className="sidebar">
      <h3>Menu</h3>

      <nav>
        <div>
          <NavLink to="/dashboard">
            Dashboard
          </NavLink>
        </div>

        <div>
          <NavLink to="/dashboard/projects">
            Projects
          </NavLink>
        </div>

        <div>
          <NavLink to="/dashboard/tasks">
            Tasks
          </NavLink>
        </div>
      </nav>
    </aside>
  )
}

export default Sidebar