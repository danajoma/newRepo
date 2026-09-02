import { useEffect, useState } from 'react'
import Card from '../components/Card'
import Loading from '../components/Loading'
import Button from '../components/Button'
import Input from '../components/Input'
import { api } from '../services/api'

function Users() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [showForm, setShowForm] = useState(false)
  const [search, setSearch] = useState('')

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState('INTERN')

  const fetchUsers = async () => {
    try {
      setLoading(true)
      setError('')

      const data = await api.get('/users')

      setUsers(data.users || data)
    } catch (error) {
      setError(error.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchUsers()
  }, [])

  const resetForm = () => {
    setName('')
    setEmail('')
    setPassword('')
    setRole('INTERN')
    setShowForm(false)
  }

  const handleCreateUser = async (e) => {
    e.preventDefault()

    try {
      setError('')

      await api.post('/users', {
        name,
        email,
        password,
        role,
      })

      resetForm()
      await fetchUsers()
    } catch (error) {
      setError(error.message)
    }
  }

  const getInitials = (name = '') => {
    return name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => word[0])
      .join('')
      .toUpperCase()
  }

  const filteredUsers = users.filter((user) => {
    const value = search.toLowerCase()

    return (
      user.name?.toLowerCase().includes(value) ||
      user.email?.toLowerCase().includes(value) ||
      user.role?.toLowerCase().includes(value)
    )
  })

  const formatRole = (role) => {
    if (!role) return '-'

    return role.charAt(0) + role.slice(1).toLowerCase()
  }

  return (
    <div className="admin-users-page">

      {/* PAGE HEADER */}
      <div className="users-page-header">

        <div>
          <p className="users-eyebrow">USER MANAGEMENT</p>

          <h1>Users</h1>

          <p className="users-description">
            Manage users, roles, and access across the system.
          </p>
        </div>

        <Button
          onClick={() => setShowForm(!showForm)}
        >
          {showForm ? 'Cancel' : '+ Add User'}
        </Button>

      </div>


      {/* CREATE USER FORM */}
      {showForm && (
        <Card className="admin-user-form">

          <div className="user-form-heading">
            <div>
              <p className="users-eyebrow">NEW USER</p>
              <h2>Create User</h2>
            </div>
          </div>

          <form onSubmit={handleCreateUser}>

            <div className="user-form-grid">

              <div className="user-form-field">
                <label>Name</label>

                <Input
                  type="text"
                  placeholder="Enter full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>


              <div className="user-form-field">
                <label>Email</label>

                <Input
                  type="email"
                  placeholder="Enter email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>


              <div className="user-form-field">
                <label>Password</label>

                <Input
                  type="password"
                  placeholder="Enter password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>


              <div className="user-form-field">
                <label>Role</label>

                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                >
                  <option value="INTERN">Intern</option>
                  <option value="SUPERVISOR">Supervisor</option>
                  <option value="ADMIN">Admin</option>
                </select>
              </div>

            </div>


            <div className="user-form-actions">

              <Button type="submit">
                Create User
              </Button>

              <button
                type="button"
                className="user-cancel-button"
                onClick={resetForm}
              >
                Cancel
              </button>

            </div>

          </form>

        </Card>
      )}


      {/* ERROR */}
      {error && (
        <Card className="error-message">
          <p>{error}</p>
        </Card>
      )}


      {/* USERS CONTENT */}
      {!loading && !error && (
        <>

          {/* SEARCH + COUNT */}
          <div className="users-toolbar">

            <div className="users-search">

              <Input
                type="text"
                placeholder="Search by name, email, or role..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />

            </div>

            <div className="users-count">
              <strong>{filteredUsers.length}</strong>
              <span>
                {filteredUsers.length === 1 ? ' user' : ' users'}
              </span>
            </div>

          </div>


          {/* USERS TABLE */}
          <Card className="users-table-card">

            {filteredUsers.length === 0 ? (

              <div className="users-empty">

                <div className="users-empty-icon">
                  👤
                </div>

                <h3>No users found</h3>

                <p>
                  Try changing your search or create a new user.
                </p>

              </div>

            ) : (

              <div className="users-table">

                {/* HEADER */}
                <div className="users-table-header">

                  <span>User</span>
                  <span>Email</span>
                  <span>Role</span>
                  <span>Status</span>

                </div>


                {/* ROWS */}
                {filteredUsers.map((user) => (

                  <div
                    className="users-table-row"
                    key={user.id}
                  >

                    <div className="user-name-cell">

                      <div className="user-avatar">
                        {getInitials(user.name)}
                      </div>

                      <div>
                        <strong>{user.name}</strong>
                        <small>
                          ID #{user.id}
                        </small>
                      </div>

                    </div>


                    <div className="user-email-cell">
                      {user.email}
                    </div>


                    <div>
                      <span
                        className={`user-role-badge ${user.role?.toLowerCase()}`}
                      >
                        {formatRole(user.role)}
                      </span>
                    </div>


                    <div>
                      <span className="user-status-badge">
                        <span className="status-dot"></span>
                        Active
                      </span>
                    </div>

                  </div>

                ))}

              </div>

            )}

          </Card>

        </>
      )}


      {/* LOADING */}
      {loading && (
        <div className="users-loading">
          <Loading />
        </div>
      )}

    </div>
  )
}

export default Users