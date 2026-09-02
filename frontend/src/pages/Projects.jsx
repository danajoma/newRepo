import { useEffect, useState } from 'react'

import Card from '../components/Card'
import Loading from '../components/Loading'
import Button from '../components/Button'
import Input from '../components/Input'

import { api } from '../services/api'
import { useAuth } from '../context/AuthContext'


function Projects() {

  const { user } = useAuth()


  // ==========================================
  // DATA
  // ==========================================

  const [projects, setProjects] = useState([])
  const [supervisors, setSupervisors] = useState([])
  const [interns, setInterns] = useState([])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')


  // ==========================================
  // PAGINATION
  // ==========================================

  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)

  const limit = 10


  // ==========================================
  // PROJECT DETAILS
  // ==========================================

  const [showProjectDetails, setShowProjectDetails] =
    useState(false)

  const [selectedProject, setSelectedProject] =
    useState(null)


  // ==========================================
  // FORM
  // ==========================================

  const [showForm, setShowForm] = useState(false)
  const [editingProject, setEditingProject] = useState(null)

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [supervisorId, setSupervisorId] = useState('')
  const [selectedInternIds, setSelectedInternIds] = useState([])
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [documentation, setDocumentation] = useState(null)


  // ==========================================
  // GET PROJECTS
  // ==========================================

  const fetchProjects = async (currentPage = page) => {

    try {

      setLoading(true)
      setError('')

      const data = await api.get(
        `/projects?page=${currentPage}&limit=${limit}`
      )

      setProjects(data.projects || [])

      setTotal(data.total || 0)

    } catch (error) {

      setError(error.message)

    } finally {

      setLoading(false)

    }

  }


  // ==========================================
  // GET SUPERVISORS
  // ==========================================

  const fetchSupervisors = async () => {

    try {

      const data = await api.get('/supervisors')

      setSupervisors(
        data.supervisors || data || []
      )

    } catch (error) {

      setError(error.message)

    }

  }


  // ==========================================
  // GET INTERNS
  // ==========================================

  const fetchInterns = async () => {

    try {

      const data = await api.get('/interns')

      setInterns(
        data.interns || data || []
      )

    } catch (error) {

      setError(error.message)

    }

  }


  // ==========================================
  // LOAD DATA
  // ==========================================

  useEffect(() => {

    if (!user) {
      return
    }

    fetchProjects(page)

    if (user.role === 'ADMIN') {

      fetchSupervisors()
      fetchInterns()

    }

  }, [user, page])


  // ==========================================
  // PAGINATION HANDLERS
  // ==========================================

  const handleNextPage = () => {

    if (page < Math.ceil(total / limit)) {
      setPage(page + 1)
    }

  }


  const handlePreviousPage = () => {

    if (page > 1) {
      setPage(page - 1)
    }

  }


  // ==========================================
  // RESET FORM
  // ==========================================

  const resetForm = () => {

    setTitle('')
    setDescription('')
    setSupervisorId('')
    setSelectedInternIds([])
    setStartDate('')
    setEndDate('')
    setDocumentation(null)

    setShowForm(false)
    setEditingProject(null)

  }


  // ==========================================
  // ADD INTERN
  // ==========================================

  const handleInternChange = (e) => {

    const internId =
      Number(e.target.value)

    if (!internId) {
      return
    }

    if (selectedInternIds.includes(internId)) {
      return
    }

    setSelectedInternIds([
      ...selectedInternIds,
      internId
    ])

  }


  // ==========================================
  // REMOVE INTERN
  // ==========================================

  const handleRemoveIntern = (internId) => {

    setSelectedInternIds(
      selectedInternIds.filter(
        (id) => id !== internId
      )
    )

  }


  // ==========================================
  // CREATE PROJECT
  // ==========================================

  const handleCreateProject = async (e) => {

    e.preventDefault()

    try {

      setError('')


      if (!title.trim()) {

        setError(
          'Please enter a project title'
        )

        return

      }


      if (!description.trim()) {

        setError(
          'Please enter a project description'
        )

        return

      }


      if (!supervisorId) {

        setError(
          'Please select a supervisor'
        )

        return

      }


      if (selectedInternIds.length === 0) {

        setError(
          'Please select at least one intern'
        )

        return

      }


      if (!startDate || !endDate) {

        setError(
          'Please select start and end dates'
        )

        return

      }


      const formData = new FormData()


      formData.append(
        'supervisor_id',
        Number(supervisorId)
      )


      formData.append(
        'title',
        title
      )


      formData.append(
        'description',
        description
      )


      formData.append(
        'start_date',
        startDate
      )


      formData.append(
        'end_date',
        endDate
      )


      selectedInternIds.forEach(
        (internId) => {

          formData.append(
            'intern_ids',
            internId
          )

        }
      )


      if (documentation) {

        formData.append(
          'documentation',
          documentation
        )

      }


      await api.post(
        '/projects',
        formData
      )


      resetForm()

      await fetchProjects(page)

    } catch (error) {

      setError(error.message)

    }

  }


  // ==========================================
  // EDIT PROJECT
  // ==========================================

  const handleEdit = (project) => {

    setEditingProject(project)

    setTitle(
      project.title || ''
    )

    setDescription(
      project.description || ''
    )


    setSupervisorId(
      project.supervisor_id
        ? String(project.supervisor_id)
        : ''
    )


    setStartDate(
      project.start_date
        ? project.start_date.slice(0, 10)
        : ''
    )


    setEndDate(
      project.end_date
        ? project.end_date.slice(0, 10)
        : ''
    )


    const existingInternIds =
      project.interns?.map(
        (item) => item.intern_id
      ) || []


    setSelectedInternIds(
      existingInternIds
    )


    setDocumentation(null)

    setShowForm(true)

  }


  // ==========================================
  // UPDATE PROJECT
  // ==========================================

  const handleUpdateProject = async (e) => {

    e.preventDefault()

    try {

      setError('')


      if (!title.trim()) {

        setError(
          'Please enter a project title'
        )

        return

      }


      if (!description.trim()) {

        setError(
          'Please enter a project description'
        )

        return

      }


      if (!startDate || !endDate) {

        setError(
          'Please select start and end dates'
        )

        return

      }


      await api.put(
        `/projects/${editingProject.id}`,
        {
          title,
          description,
          start_date: startDate,
          end_date: endDate
        }
      )


      resetForm()

      await fetchProjects(page)

    } catch (error) {

      setError(error.message)

    }

  }


  // ==========================================
  // DELETE PROJECT
  // ==========================================

  const handleDelete = async (projectId) => {

    const confirmed =
      window.confirm(
        'Are you sure you want to delete this project?'
      )


    if (!confirmed) {
      return
    }


    try {

      setError('')


      await api.delete(
        `/projects/${projectId}`
      )


      // إذا حذفنا آخر مشروع بالصفحة
      // وكانت الصفحة الحالية أكبر من الأولى
      // نرجع للصفحة السابقة

      if (
        projects.length === 1 &&
        page > 1
      ) {

        setPage(page - 1)

      } else {

        await fetchProjects(page)

      }

    } catch (error) {

      setError(error.message)

    }

  }


  // ==========================================
  // VIEW PROJECT TASKS
  // ==========================================

  const handleViewTasks = (projectId) => {

    window.location.href =
      `/dashboard/tasks?projectId=${projectId}`

  }


  // ==========================================
  // VIEW PROJECT DETAILS
  // ==========================================

  const handleViewProjectDetails =
    async (projectId) => {

      try {

        setError('')


        const data =
          await api.get(
            `/projects/${projectId}`
          )


        setSelectedProject(data)

        setShowProjectDetails(true)

      } catch (error) {

        setError(error.message)

      }

    }


  // ==========================================
  // CLOSE PROJECT DETAILS
  // ==========================================

  const handleCloseProjectDetails = () => {

    setShowProjectDetails(false)

    setSelectedProject(null)

  }


  // ==========================================
  // LOADING
  // ==========================================

  if (loading) {

    return <Loading />

  }


  // ==========================================
  // ERROR
  // ==========================================

  if (error) {

    return (

      <div className="projects-page">

        <Card className="error-message">

          <p>
            {error}
          </p>

          <Button
            onClick={() =>
              setError('')
            }
          >
            Close
          </Button>

        </Card>

      </div>

    )

  }


  // ============================================================
  // SUPERVISOR PAGE
  // ============================================================

  if (user?.role === 'SUPERVISOR') {

    return (

      <div className="supervisor-projects-page">


        {/* HERO */}

        <section className="supervisor-projects-hero">

          <div>

            <p className="admin-eyebrow">
              PROJECT MANAGEMENT
            </p>


            <h1>
              My Projects
            </h1>


            <p className="admin-hero-description">
              View the internship projects assigned to you.
            </p>

          </div>


          <div className="supervisor-project-count">

            <span>
              {projects.length}
            </span>

            <p>
              {projects.length === 1
                ? 'Project'
                : 'Projects'}
            </p>

          </div>

        </section>


        {/* PROJECTS */}

        <section className="supervisor-projects-section">

          <div className="section-heading">

            <div>

              <p className="section-eyebrow">
                YOUR WORKSPACE
              </p>


              <h2>
                Assigned Projects
              </h2>


              <p>
                Projects currently assigned to you.
              </p>

            </div>

          </div>


          {projects.length === 0 ? (

            <Card className="supervisor-empty-projects">

              <div className="empty-project-icon">
                📁
              </div>


              <h3>
                No projects assigned
              </h3>


              <p>
                You don't have any projects assigned to you yet.
              </p>

            </Card>

          ) : (

            <div className="supervisor-project-grid">

              {projects.map((project) => (

                <Card
                  key={project.id}
                  className="supervisor-project-card"
                >


                  {/* CARD TOP */}

                  <div className="supervisor-project-card-top">

                    <span className="project-status-badge">
                      Active
                    </span>


                    <span className="project-id">
                      #{project.id}
                    </span>

                  </div>


                  {/* CONTENT */}

                  <div className="supervisor-project-content">

                    <h2>
                      {project.title}
                    </h2>


                    <p className="supervisor-project-description">

                      {project.description ||
                        'No description available for this project.'}

                    </p>

                  </div>


                  {/* DETAILS */}

                  <div className="supervisor-project-details">

                    <div className="project-detail">

                      <span className="project-detail-label">
                        START DATE
                      </span>


                      <strong>

                        {project.start_date
                          ? project.start_date.slice(0, 10)
                          : '—'}

                      </strong>

                    </div>


                    <div className="project-detail">

                      <span className="project-detail-label">
                        END DATE
                      </span>


                      <strong>

                        {project.end_date
                          ? project.end_date.slice(0, 10)
                          : '—'}

                      </strong>

                    </div>


                    <div className="project-detail">

                      <span className="project-detail-label">
                        INTERNS
                      </span>


                      <strong>

                        {project.interns?.length || 0}

                      </strong>

                    </div>

                  </div>


                  {/* FOOTER */}

                  <div className="supervisor-project-footer">


                    <Button
                      onClick={() =>
                        handleViewProjectDetails(
                          project.id
                        )
                      }
                    >
                      Project Details
                    </Button>


                    <Button
                      onClick={() =>
                        handleViewTasks(
                          project.id
                        )
                      }
                    >
                      View Tasks
                    </Button>


                  </div>

                </Card>

              ))}

            </div>

          )}


          {/* PAGINATION */}

          {total > limit && (

            <div className="projects-pagination">

              <Button
                onClick={handlePreviousPage}
                disabled={page === 1}
              >
                Previous
              </Button>


              <span>
                Page {page} of {Math.ceil(total / limit)}
              </span>


              <Button
                onClick={handleNextPage}
                disabled={
                  page >= Math.ceil(total / limit)
                }
              >
                Next
              </Button>

            </div>

          )}

        </section>


        {/* PROJECT DETAILS MODAL */}

        {showProjectDetails &&
          selectedProject && (

          <div
            className="task-details-overlay"
            onClick={
              handleCloseProjectDetails
            }
          >

            <Card
              className="task-details-modal"
              onClick={(e) =>
                e.stopPropagation()
              }
            >


              {/* HEADER */}

              <div className="task-details-header">

                <div>

                  <p className="section-eyebrow">
                    PROJECT DETAILS
                  </p>


                  <h2>
                    {selectedProject.title}
                  </h2>

                </div>


                <button
                  type="button"
                  className="task-details-close"
                  onClick={
                    handleCloseProjectDetails
                  }
                >
                  ×
                </button>

              </div>


              {/* CONTENT */}

              <div className="task-details-content">


                {/* DESCRIPTION */}

                <div className="task-detail-section">

                  <span>
                    DESCRIPTION
                  </span>


                  <p>

                    {selectedProject.description ||
                      'No description available.'}

                  </p>

                </div>


                {/* START DATE */}

                <div className="task-detail-section">

                  <span>
                    START DATE
                  </span>


                  <p>

                    {selectedProject.start_date
                      ? selectedProject.start_date.slice(0, 10)
                      : '—'}

                  </p>

                </div>


                {/* END DATE */}

                <div className="task-detail-section">

                  <span>
                    END DATE
                  </span>


                  <p>

                    {selectedProject.end_date
                      ? selectedProject.end_date.slice(0, 10)
                      : '—'}

                  </p>

                </div>


                {/* SUPERVISOR */}

                <div className="task-detail-section">

                  <span>
                    SUPERVISOR
                  </span>


                  <p>

                    {selectedProject.supervisor?.user?.name ||
                      selectedProject.supervisor?.user?.email ||
                      '—'}

                  </p>

                </div>


                {/* INTERNS */}

                <div className="task-detail-section">

                  <span>
                    ASSIGNED INTERNS
                  </span>


                  {selectedProject.interns?.length > 0 ? (

                    <div className="task-detail-interns">

                      {selectedProject.interns.map(
                        (projectIntern) => {

                          const intern =
                            projectIntern.intern

                          return (

                            <div
                              key={
                                projectIntern.id
                              }
                              className="task-detail-intern"
                            >

                              <strong>

                                {intern?.user?.name ||
                                  intern?.user?.email ||
                                  `Intern #${projectIntern.intern_id}`}

                              </strong>

                            </div>

                          )

                        }
                      )}

                    </div>

                  ) : (

                    <p>
                      No interns assigned.
                    </p>

                  )}

                </div>


                {/* DOCUMENTATION */}

                <div className="task-detail-section">

                  <span>
                    PROJECT DOCUMENTATION
                  </span>


                  {selectedProject.documentation ? (

                    <a
                      href={
                        `http://localhost:3000${selectedProject.documentation}`
                      }

                      target="_blank"

                      rel="noreferrer"

                      className="task-documentation-link"
                    >

                      📄 View Project Documentation

                    </a>

                  ) : (

                    <p>
                      No documentation uploaded.
                    </p>

                  )}

                </div>


                {/* TASKS */}

                <div className="task-detail-section">

                  <span>
                    TASKS
                  </span>


                  <p>

                    {selectedProject.tasks?.length || 0}
                    {' '}
                    {selectedProject.tasks?.length === 1
                      ? 'task'
                      : 'tasks'}

                  </p>

                </div>


                {/* ACTIONS */}

                <div className="admin-form-actions">

                  <Button
                    onClick={() =>
                      handleViewTasks(
                        selectedProject.id
                      )
                    }
                  >
                    View Project Tasks
                  </Button>


                  <Button
                    onClick={
                      handleCloseProjectDetails
                    }
                  >
                    Close
                  </Button>

                </div>


              </div>

            </Card>

          </div>

        )}

      </div>

    )

  }


  // ============================================================
  // ADMIN PAGE
  // ============================================================

  return (

    <div className="admin-dashboard projects-admin-page">


      {/* HEADER */}

      <div className="admin-hero">

        <div>

          <p className="admin-eyebrow">
            PROJECT MANAGEMENT
          </p>


          <h1>
            Projects
          </h1>


          <p className="admin-hero-description">
            Create, monitor and manage internship projects.
          </p>

        </div>


        <Button
          onClick={() => {

            if (showForm) {

              resetForm()

            } else {

              setShowForm(true)

            }

          }}
        >

          {showForm
            ? 'Cancel'
            : '+ Add Project'}

        </Button>

      </div>


      {/* FORM */}

      {showForm && (

        <Card className="admin-project-form">


          <div className="admin-form-header">

            <div>

              <p className="section-eyebrow">

                {editingProject
                  ? 'EDIT PROJECT'
                  : 'NEW PROJECT'}

              </p>


              <h2>

                {editingProject
                  ? 'Edit Project'
                  : 'Create Project'}

              </h2>

            </div>

          </div>


          <form
            onSubmit={
              editingProject
                ? handleUpdateProject
                : handleCreateProject
            }
          >

            <div className="admin-form-grid">


              {/* PROJECT TITLE */}

              <div className="admin-form-field">

                <label>
                  Project Title <span className="required-star">*</span>
                </label>


                <Input
                  type="text"
                  placeholder="Enter project title"
                  value={title}
                  onChange={(e) =>
                    setTitle(e.target.value)
                  }
                />

              </div>


              {/* SUPERVISOR */}

              <div className="admin-form-field">

                <label>
                  Supervisor <span className="required-star">*</span>
                </label>


                <select
                  value={supervisorId}
                  onChange={(e) =>
                    setSupervisorId(
                      e.target.value
                    )
                  }
                  disabled={!!editingProject}
                >

                  <option value="">
                    Select Supervisor
                  </option>


                  {supervisors.map(
                    (supervisor) => (

                      <option
                        key={supervisor.id}
                        value={supervisor.id}
                      >

                        {supervisor.user?.name ||
                          supervisor.user?.username ||
                          supervisor.user?.email ||
                          `Supervisor #${supervisor.id}`}

                      </option>

                    )
                  )}

                </select>

              </div>


              {/* DESCRIPTION */}

              <div className="admin-form-field admin-form-full">

                <label>
                  Description
                </label>


                <Input
                  type="text"
                  placeholder="Describe the project"
                  value={description}
                  onChange={(e) =>
                    setDescription(
                      e.target.value
                    )
                  }
                />

              </div>


              {/* INTERNS */}

              <div className="admin-form-field admin-form-full">

                <label>
                  Assign Interns <span className="required-star">*</span>
                </label>


                <div className="intern-select-wrapper">

                  <select
                    multiple
                    value={
                      selectedInternIds.map(
                        String
                      )
                    }
                    onChange={
                      handleInternChange
                    }
                    className="intern-select"
                    disabled={!!editingProject}
                  >

                    {interns.length === 0 ? (

                      <option disabled>
                        No interns available
                      </option>

                    ) : (

                      interns.map(
                        (intern) => (

                          <option
                            key={intern.id}
                            value={intern.id}
                          >

                            {intern.user?.name ||
                              intern.user?.username ||
                              intern.user?.email ||
                              `Intern #${intern.id}`}

                          </option>

                        )
                      )

                    )}

                  </select>

                </div>


                {/* SELECTED INTERNS */}

                {selectedInternIds.length > 0 && (

                  <div className="selected-interns">

                    {selectedInternIds.map(
                      (internId) => {

                        const intern =
                          interns.find(
                            (item) =>
                              item.id === internId
                          )


                        return (

                          <div
                            key={internId}
                            className="selected-intern"
                          >

                            <span>

                              {intern?.user?.name ||
                                intern?.user?.username ||
                                intern?.user?.email ||
                                `Intern #${internId}`}

                            </span>


                            {!editingProject && (

                              <button
                                type="button"
                                onClick={() =>
                                  handleRemoveIntern(
                                    internId
                                  )
                                }
                              >
                                ×
                              </button>

                            )}

                          </div>

                        )

                      }
                    )}

                  </div>

                )}

              </div>


              {/* DOCUMENTATION */}

              {!editingProject && (

                <div className="admin-form-field admin-form-full">

                  <label>
                    Project Documentation 
                  </label>


                  <input
                    type="file"
                    onChange={(e) =>
                      setDocumentation(
                        e.target.files[0] || null
                      )
                    }
                  />

                </div>

              )}


              {/* START DATE */}

              <div className="admin-form-field">

                <label>
                  Start Date <span className="required-star">*</span>
                </label>


                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) =>
                    setStartDate(
                      e.target.value
                    )
                  }
                />

              </div>


              {/* END DATE */}

              <div className="admin-form-field">

                <label>
                  End Date <span className="required-star">*</span>
                </label>


                <Input
                  type="date"
                  value={endDate}
                  onChange={(e) =>
                    setEndDate(
                      e.target.value
                    )
                  }
                />

              </div>

            </div>


            {/* FORM ACTIONS */}

            <div className="admin-form-actions">

              <Button type="submit">

                {editingProject
                  ? 'Save Changes'
                  : 'Create Project'}

              </Button>


              <Button
                type="button"
                onClick={resetForm}
              >
                Cancel
              </Button>

            </div>

          </form>

        </Card>

      )}


      {/* PROJECTS */}

      <div className="admin-projects-section">


        <div className="section-heading">

          <div>

            <p className="section-eyebrow">
              ACTIVE PROJECTS
            </p>


            <h2>
              All Projects
            </h2>


            <p>
              {total} projects in the system
            </p>

          </div>

        </div>


        {projects.length === 0 ? (

          <Card className="admin-empty-state">

            <h3>
              No projects found
            </h3>


            <p>
              There are currently no projects in the system.
            </p>

          </Card>

        ) : (

          <>

            <div className="admin-projects-table">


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
                  ACTIONS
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
                      project.supervisor?.user?.username ||
                      project.supervisor?.user?.email ||
                      project.supervisor_id ||
                      '—'}

                  </div>


                  <div>

                    {project.start_date
                      ? project.start_date.slice(0, 10)
                      : '—'}

                  </div>


                  <div>

                    {project.end_date
                      ? project.end_date.slice(0, 10)
                      : '—'}

                  </div>


                  <div className="project-row-actions">


                    <button
                      className="table-action edit"
                      onClick={() =>
                        handleEdit(project)
                      }
                    >
                      Edit
                    </button>


                    <button
                      className="table-action delete"
                      onClick={() =>
                        handleDelete(
                          project.id
                        )
                      }
                    >
                      Delete
                    </button>

                  </div>

                </div>

              ))}


            </div>


            {/* ==========================================
                ADMIN PAGINATION
            ========================================== */}

            {total > limit && (

              <div className="projects-pagination">

                <Button
                  onClick={handlePreviousPage}
                  disabled={page === 1}
                >
                  Previous
                </Button>


                <span>
                  Page {page} of {Math.ceil(total / limit)}
                </span>


                <Button
                  onClick={handleNextPage}
                  disabled={
                    page >= Math.ceil(total / limit)
                  }
                >
                  Next
                </Button>

              </div>

            )}

          </>

        )}

      </div>

    </div>

  )

}


export default Projects