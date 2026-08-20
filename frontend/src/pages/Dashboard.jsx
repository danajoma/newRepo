import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Card from '../components/Card'
import Loading from '../components/Loading'
import Button from '../components/Button'
import Input from '../components/Input'

function Dashboard() {
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)

  const limit = 10

  const navigate = useNavigate()

  const handleLogout = () => {
    localStorage.removeItem('token')
    navigate('/')
  }

  useEffect(() => {
    const fetchProjects = async () => {
      try {
        setLoading(true)
        setError('')

        const token = localStorage.getItem('token')

        const response = await fetch(
          `http://localhost:3000/projects?search=${search}&page=${page}&limit=${limit}`,
          {
            method: 'GET',
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        )

        const data = await response.json()

        if (!response.ok) {
          throw new Error(
            data.message || data.error || 'Failed to fetch projects'
          )
        }

        setProjects(data.projects)
      } catch (error) {
        setError(error.message)
      } finally {
        setLoading(false)
      }
    }

    fetchProjects()
  }, [search, page])

  const handleSearch = (e) => {
    setSearch(e.target.value)
    setPage(1)
  }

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

  return (
    <div className="dashboard-page">

      <Card className="dashboard-header">
        <div>
          <h1>Dashboard</h1>
          <p>Welcome to the internship system.</p>
        </div>

        <Button onClick={handleLogout}>
          Logout
        </Button>
      </Card>

      <Card className="projects-section">
        <h2>Projects</h2>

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
        <Card className="projects-list">
          {projects.length === 0 ? (
            <p>No projects found.</p>
          ) : (
            projects.map((project) => (
              <Card
                key={project.id}
                className="project-card"
              >
                <h3>{project.title}</h3>
                <p>{project.description}</p>
              </Card>
            ))
          )}
        </Card>
      )}

      {!loading && !error && projects.length > 0 && (
        <Card className="pagination">
          <Button
            onClick={handlePrevious}
            disabled={page === 1}
          >
            Previous
          </Button>

          <span>Page {page}</span>

          <Button
            onClick={handleNext}
            disabled={projects.length < limit}
          >
            Next
          </Button>
        </Card>
      )}

    </div>
  )
}

export default Dashboard