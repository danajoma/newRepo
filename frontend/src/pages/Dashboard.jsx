import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Card from '../components/Card'
import Loading from '../components/Loading'
import Button from '../components/Button'
import { api } from '../services/api'
import { useAuth } from '../context/AuthContext'
import Input from '../components/Input'

function Dashboard() {
  const { user, loading: authLoading } = useAuth()
  const navigate = useNavigate()

  // ========================================
  // ADMIN / SUPERVISOR DATA
  // ========================================

  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)

  const limit = 10

  const [stats, setStats] = useState({
    users: 0,
    projects: 0,
    tasks: 0,
    submissions: 0,
  })

  // ========================================
  // LOGOUT
  // ========================================

  const handleLogout = () => {
    localStorage.removeItem('token')
    navigate('/')
  }

  // ========================================
  // GET PROJECTS
  // ADMIN + SUPERVISOR
  // ========================================

  useEffect(() => {
    if (
      authLoading ||
      !user ||
      !['ADMIN', 'SUPERVISOR'].includes(user.role)
    ) {
      return
    }

    const fetchProjects = async () => {
      try {
        setLoading(true)
        setError('')

        const data = await api.get(
          `/projects?search=${search}&page=${page}&limit=${limit}`
        )

        const projectList = data.projects || data || []

        setProjects(projectList)

        setStats((prev) => ({
          ...prev,
          projects:
            data.total !== undefined
              ? data.total
              : projectList.length,
        }))
      } catch (error) {
        setError(error.message)
      } finally {
        setLoading(false)
      }
    }

    fetchProjects()
  }, [user, authLoading, search, page])

  // ========================================
  // ADMIN STATS
  // ========================================

  useEffect(() => {
    if (
      authLoading ||
      !user ||
      user.role !== 'ADMIN'
    ) {
      return
    }

    const fetchAdminStats = async () => {

      // ========================================
      // USERS
      // ========================================

      try {
        const usersData = await api.get('/users')

        const users =
          Array.isArray(usersData)
            ? usersData
            : usersData.users || []

        setStats((prev) => ({
          ...prev,
          users: users.length,
        }))
      } catch (error) {
        console.error('Users stats error:', error)
      }


      // ========================================
      // TASKS + SUBMISSIONS
      // ========================================

      try {
        const tasksData = await api.get('/tasks')

        const tasks =
          Array.isArray(tasksData)
            ? tasksData
            : tasksData.tasks || []

        const submissionCount = tasks.reduce(
          (total, task) =>
            total +
            (
              Array.isArray(task.submissions)
                ? task.submissions.length
                : 0
            ),
          0
        )

        setStats((prev) => ({
          ...prev,
          tasks: tasks.length,
          submissions: submissionCount,
        }))

      } catch (error) {
        console.error(
          'Tasks and submissions stats error:',
          error
        )
      }
    }

    fetchAdminStats()
  }, [user, authLoading])

  // ========================================
  // SUPERVISOR STATS
  // ========================================

  useEffect(() => {
    if (
      authLoading ||
      !user ||
      user.role !== 'SUPERVISOR'
    ) {
      return
    }

    const fetchSupervisorStats = async () => {

      // ========================================
      // TASKS + SUBMISSIONS
      // ========================================

      try {
        const tasksData = await api.get('/tasks')

        const tasks =
          Array.isArray(tasksData)
            ? tasksData
            : tasksData.tasks || []

        const submissionCount = tasks.reduce(
          (total, task) =>
            total +
            (
              Array.isArray(task.submissions)
                ? task.submissions.length
                : 0
            ),
          0
        )

        setStats((prev) => ({
          ...prev,
          tasks: tasks.length,
          submissions: submissionCount,
        }))

      } catch (error) {
        console.error(
          'Supervisor tasks and submissions stats error:',
          error
        )
      }
    }

    fetchSupervisorStats()
  }, [user, authLoading])

  // ========================================
  // SEARCH
  // ========================================

  const handleSearch = (e) => {
    setSearch(e.target.value)
    setPage(1)
  }

  // ========================================
  // PAGINATION
  // ========================================

  const handlePrevious = () => {
    if (page > 1) {
      setPage(page - 1)
    }
  }

  const handleNext = () => {
    if (projects.length === limit) {
      setPage(page + 1)
    }
  }

  // ========================================
  // AUTH LOADING
  // ========================================

  if (authLoading) {
    return <Loading />
  }

  // ========================================
  // INTERN DASHBOARD
  // ========================================

  if (user?.role === 'INTERN') {
    return (
      <div className="role-dashboard intern-dashboard">

        <section className="role-hero intern-hero">

          <div className="role-hero-content">

            <p className="role-eyebrow">
              INTERNSHIP PORTAL
            </p>

            <h1>
              Welcome back,
              <br />
              {user.name || 'Intern'}
            </h1>

            <p className="role-hero-description">
              Stay on top of your internship tasks,
              submissions, and progress.
            </p>

          </div>

          <Button
            onClick={handleLogout}
            className="role-logout-button"
          >
            Logout
          </Button>

        </section>


        {/* INTERN ACTIONS */}

        <section className="role-dashboard-grid">

          <Card
            className="role-feature-card"
            onClick={() =>
              navigate('/dashboard/tasks')
            }
          >

            <div className="feature-icon">
              ✓
            </div>

            <div>

              <p className="section-eyebrow">
                WORK
              </p>

              <h2>
                My Tasks
              </h2>

              <p>
                View your assigned internship tasks,
                start tasks, and submit your work.
              </p>

              <span className="feature-link">
                View Tasks →
              </span>

            </div>

          </Card>


          <Card
            className="role-feature-card"
            onClick={() =>
              navigate('/dashboard/submissions')
            }
          >

            <div className="feature-icon">
              ↗
            </div>

            <div>

              <p className="section-eyebrow">
                PROGRESS
              </p>

              <h2>
                My Submissions
              </h2>

              <p>
                Track submitted tasks and check
                their current review status.
              </p>

              <span className="feature-link">
                View Submissions →
              </span>

            </div>

          </Card>

        </section>


        {/* INTERN INFO */}

        <section className="role-info-section">

          <p className="section-eyebrow">
            INTERNSHIP
          </p>

          <h2>
            Keep your internship moving forward
          </h2>

          <p>
            Complete your assigned tasks,
            submit your work, and follow your
            submission status from one place.
          </p>

        </section>

      </div>
    )
  }

  // ========================================
  // SUPERVISOR DASHBOARD
  // ========================================

  if (user?.role === 'SUPERVISOR') {
    return (
      <div className="admin-dashboard supervisor-dashboard">

        {/* ==================================
            SUPERVISOR HERO
        ================================== */}

        <section className="admin-hero supervisor-hero">

          <div className="admin-hero-content">

            <p className="admin-eyebrow">
              SUPERVISOR PORTAL
            </p>

            <h1>
              Welcome back,
              <br />
              {user?.name || 'Supervisor'}
            </h1>

            <p className="admin-hero-description">
              Manage your assigned projects,
              create tasks, and review intern
              submissions.
            </p>

          </div>

          <Button
            onClick={handleLogout}
            className="admin-logout-button"
          >
            Logout
          </Button>

        </section>


        {/* ==================================
            SUPERVISOR STATS
        ================================== */}

        <section className="admin-stats">

          <Card
            className="admin-stat-card clickable-stat"
            onClick={() =>
              navigate('/dashboard/projects')
            }
          >

            <div className="stat-label">
              MY PROJECTS
            </div>

            <div className="stat-value">
              {stats.projects}
            </div>

            <div className="stat-description">
              Projects assigned to you
            </div>

          </Card>


          <Card
            className="admin-stat-card clickable-stat"
            onClick={() =>
              navigate('/dashboard/tasks')
            }
          >

            <div className="stat-label">
              MY TASKS
            </div>

            <div className="stat-value">
              {stats.tasks}
            </div>

            <div className="stat-description">
              Tasks across your projects
            </div>

          </Card>


          <Card
            className="admin-stat-card clickable-stat"
            onClick={() =>
              navigate('/dashboard/submissions')
            }
          >

            <div className="stat-label">
              SUBMISSIONS
            </div>

            <div className="stat-value">
              {stats.submissions}
            </div>

            <div className="stat-description">
              Intern submissions to review
            </div>

          </Card>

        </section>


        {/* ==================================
            MY PROJECTS
        ================================== */}

        <section className="admin-projects-section">

          <div className="section-heading">

            <div>

              <p className="section-eyebrow">
                MANAGEMENT
              </p>

              <h2>
                My Projects
              </h2>

              <p>
                View the projects assigned to you
                and manage their internship work.
              </p>

            </div>

            <Button
              onClick={() =>
                navigate('/dashboard/projects')
              }
            >
              View All Projects
            </Button>

          </div>


          {/* SEARCH */}

          <Card className="admin-search-card">

            <Input
              type="text"
              placeholder="Search my projects..."
              value={search}
              onChange={handleSearch}
              className="project-search"
            />

          </Card>


          {loading && <Loading />}

          {error && (
            <Card className="error-message">
              <p>{error}</p>
            </Card>
          )}


          {!loading && !error && (

            <Card className="admin-projects-table">

              {projects.length === 0 ? (

                <div className="admin-empty-state">

                  <h3>
                    No projects found
                  </h3>

                  <p>
                    There are no projects matching
                    your search.
                  </p>

                </div>

              ) : (

                <div className="project-table-wrapper">

                  <div className="project-table-header">

                    <span>
                      PROJECT
                    </span>

                    <span>
                      START DATE
                    </span>

                    <span>
                      END DATE
                    </span>

                    <span>
                      STATUS
                    </span>

                  </div>


                  {projects.map((project) => (

                    <div
                      key={project.id}
                      className="project-table-row"
                    >

                      <div>

                        <strong>
                          {project.title}
                        </strong>

                        <p>
                          {project.description ||
                            'No description available'}
                        </p>

                      </div>

                      <div>
                        {project.start_date?.slice(0, 10) ||
                          '—'}
                      </div>

                      <div>
                        {project.end_date?.slice(0, 10) ||
                          '—'}
                      </div>

                      <div>

                        <span className="status-badge">
                          Active
                        </span>

                      </div>

                    </div>

                  ))}

                </div>

              )}

            </Card>

          )}


          {/* PAGINATION */}

          {!loading &&
            !error &&
            projects.length > 0 && (

              <div className="admin-pagination">

                <Button
                  onClick={handlePrevious}
                  disabled={page === 1}
                >
                  Previous
                </Button>

                <span>
                  Page {page}
                </span>

                <Button
                  onClick={handleNext}
                  disabled={projects.length < limit}
                >
                  Next
                </Button>

              </div>

            )}

        </section>


        {/* ==================================
            SUPERVISOR QUICK ACTIONS
        ================================== */}

        <section className="admin-quick-actions">

          <p className="section-eyebrow">
            QUICK ACTIONS
          </p>

          <h2>
            Manage your internship projects
          </h2>

          <div className="quick-action-grid">

            <Card
              className="quick-action-card"
              onClick={() =>
                navigate('/dashboard/projects')
              }
            >

              <h3>
                My Projects
              </h3>

              <p>
                View the projects assigned to you
                and their current progress.
              </p>

              <span>
                Open Projects →
              </span>

            </Card>


            <Card
              className="quick-action-card"
              onClick={() =>
                navigate('/dashboard/tasks')
              }
            >

              <h3>
                Manage Tasks
              </h3>

              <p>
                Create and manage tasks for
                interns in your projects.
              </p>

              <span>
                Open Tasks →
              </span>

            </Card>


            <Card
              className="quick-action-card"
              onClick={() =>
                navigate('/dashboard/submissions')
              }
            >

              <h3>
                Review Submissions
              </h3>

              <p>
                Review intern submissions and
                follow their progress.
              </p>

              <span>
                Open Submissions →
              </span>

            </Card>

          </div>

        </section>

      </div>
    )
  }

  // ========================================
  // ADMIN DASHBOARD
  // ========================================

  return (
    <div className="admin-dashboard">

      {/* ==================================
          ADMIN HERO
      ================================== */}

      <section className="admin-hero">

        <div className="admin-hero-content">

          <p className="admin-eyebrow">
            INTERNSHIP MANAGEMENT
          </p>

          <h1>
            Welcome back,
            <br />
            {user?.name || 'Admin'}
          </h1>

          <p className="admin-hero-description">
            Here's an overview of your internship
            program and active projects.
          </p>

        </div>

        <Button
          onClick={handleLogout}
          className="admin-logout-button"
        >
          Logout
        </Button>

      </section>


      {/* ==================================
          ADMIN STATS
      ================================== */}

      <section className="admin-stats">

        <Card
          className="admin-stat-card clickable-stat"
          onClick={() =>
            navigate('/dashboard/projects')
          }
        >

          <div className="stat-label">
            ACTIVE PROJECTS
          </div>

          <div className="stat-value">
            {stats.projects}
          </div>

          <div className="stat-description">
            Projects currently visible
          </div>

        </Card>


        <Card
          className="admin-stat-card clickable-stat"
          onClick={() =>
            navigate('/dashboard/users')
          }
        >

          <div className="stat-label">
            USERS
          </div>

          <div className="stat-value">
            {stats.users}
          </div>

          <div className="stat-description">
            Manage system users
          </div>

        </Card>


        <Card
          className="admin-stat-card clickable-stat"
          onClick={() =>
            navigate('/dashboard/tasks')
          }
        >

          <div className="stat-label">
            TASKS
          </div>

          <div className="stat-value">
            {stats.tasks}
          </div>

          <div className="stat-description">
            View internship tasks
          </div>

        </Card>


        <Card
          className="admin-stat-card clickable-stat"
          onClick={() =>
            navigate('/dashboard/submissions')
          }
        >

          <div className="stat-label">
            SUBMISSIONS
          </div>

          <div className="stat-value">
            {stats.submissions}
          </div>

          <div className="stat-description">
            Review intern submissions
          </div>

        </Card>

      </section>


      {/* ==================================
          ADMIN PROJECTS
      ================================== */}

      <section className="admin-projects-section">

        <div className="section-heading">

          <div>

            <p className="section-eyebrow">
              MANAGEMENT
            </p>

            <h2>
              Projects Overview
            </h2>

            <p>
              Monitor and manage your internship
              projects.
            </p>

          </div>

          <Button
            onClick={() =>
              navigate('/dashboard/projects')
            }
          >
            View All Projects
          </Button>

        </div>


        {/* SEARCH */}

        <Card className="admin-search-card">

          <Input
            type="text"
            placeholder="Search projects..."
            value={search}
            onChange={handleSearch}
            className="project-search"
          />

        </Card>


        {loading && <Loading />}

        {error && (
          <Card className="error-message">
            <p>{error}</p>
          </Card>
        )}


        {!loading && !error && (

          <Card className="admin-projects-table">

            {projects.length === 0 ? (

              <div className="admin-empty-state">

                <h3>
                  No projects found
                </h3>

                <p>
                  There are no projects matching
                  your search.
                </p>

              </div>

            ) : (

              <div className="project-table-wrapper">

                <div className="project-table-header">

                  <span>
                    PROJECT
                  </span>

                  <span>
                    SUPERVISOR
                  </span>

                  <span>
                    START DATE
                  </span>

                  <span>
                    END DATE
                  </span>

                  <span>
                    STATUS
                  </span>

                </div>


                {projects.map((project) => (

                  <div
                    key={project.id}
                    className="project-table-row"
                  >

                    <div>

                      <strong>
                        {project.title}
                      </strong>

                      <p>
                        {project.description ||
                          'No description available'}
                      </p>

                    </div>

                    <div>
                      {project.supervisor?.user?.name ||
                        'Unassigned'}
                    </div>

                    <div>
                      {project.start_date?.slice(0, 10) ||
                        '—'}
                    </div>

                    <div>
                      {project.end_date?.slice(0, 10) ||
                        '—'}
                    </div>

                    <div>

                      <span className="status-badge">
                        Active
                      </span>

                    </div>

                  </div>

                ))}

              </div>

            )}

          </Card>

        )}


        {/* PAGINATION */}

        {!loading &&
          !error &&
          projects.length > 0 && (

            <div className="admin-pagination">

              <Button
                onClick={handlePrevious}
                disabled={page === 1}
              >
                Previous
              </Button>

              <span>
                Page {page}
              </span>

              <Button
                onClick={handleNext}
                disabled={projects.length < limit}
              >
                Next
              </Button>

            </div>

          )}

      </section>


      {/* ==================================
          ADMIN QUICK ACTIONS
      ================================== */}

      <section className="admin-quick-actions">

        <p className="section-eyebrow">
          QUICK ACTIONS
        </p>

        <h2>
          Manage your internship program
        </h2>

        <div className="quick-action-grid">

          <Card
            className="quick-action-card"
            onClick={() =>
              navigate('/dashboard/users')
            }
          >

            <h3>
              Manage Users
            </h3>

            <p>
              View and manage interns,
              supervisors and administrators.
            </p>

            <span>
              Open Users →
            </span>

          </Card>


          <Card
            className="quick-action-card"
            onClick={() =>
              navigate('/dashboard/projects')
            }
          >

            <h3>
              Manage Projects
            </h3>

            <p>
              Review projects and their
              assigned supervisors.
            </p>

            <span>
              Open Projects →
            </span>

          </Card>


          <Card
            className="quick-action-card"
            onClick={() =>
              navigate('/dashboard/tasks')
            }
          >

            <h3>
              Manage Tasks
            </h3>

            <p>
              Monitor internship tasks
              across your projects.
            </p>

            <span>
              Open Tasks →
            </span>

          </Card>


          <Card
            className="quick-action-card"
            onClick={() =>
              navigate('/dashboard/submissions')
            }
          >

            <h3>
              Review Submissions
            </h3>

            <p>
              Review submissions and
              track their progress.
            </p>

            <span>
              Open Submissions →
            </span>

          </Card>

        </div>

      </section>

    </div>
  )
}

export default Dashboard