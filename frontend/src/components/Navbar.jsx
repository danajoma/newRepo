import { Link, useNavigate } from 'react-router-dom'

function Navbar() {
  const navigate = useNavigate()

  const handleLogout = () => {
    localStorage.removeItem('token')
    navigate('/')
  }

  return (
    <nav className="navbar">

      <Link to="/dashboard" className="navbar-brand">
        Internship System
      </Link>

      <div className="navbar-actions">

        <span className="navbar-user">
          Welcome
        </span>

        <button
          type="button"
          onClick={handleLogout}
          className="navbar-logout"
        >
          Logout
        </button>

      </div>

    </nav>
  )
}

export default Navbar