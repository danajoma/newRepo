import { useEffect, useState } from 'react'

import Card from '../components/Card'
import Loading from '../components/Loading'
import Button from '../components/Button'
import Input from '../components/Input'

import { api } from '../services/api'
import { useAuth } from '../context/AuthContext'


function Tasks() {

  const { user } = useAuth()


  // ======================================================
  // DATA
  // ======================================================

  const [tasks, setTasks] = useState([])
  const [projects, setProjects] = useState([])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')


  // ======================================================
  // PROJECT INTERNS
  // ======================================================

  const [projectInterns, setProjectInterns] =
    useState([])

  const [loadingProjectInterns, setLoadingProjectInterns] =
    useState(false)


  // ======================================================
  // TASK DETAILS
  // ======================================================

  const [showTaskDetails, setShowTaskDetails] =
    useState(false)

  const [taskDetails, setTaskDetails] =
    useState(null)


  // ======================================================
  // SUBMISSION
  // ======================================================

  const [showSubmitForm, setShowSubmitForm] =
    useState(false)

  const [selectedTask, setSelectedTask] =
    useState(null)

  const [submissionContent, setSubmissionContent] =
    useState('')

  const [submissionFile, setSubmissionFile] =
    useState(null)


  // ======================================================
  // FEEDBACK
  // ======================================================

  const [feedbackComment, setFeedbackComment] =
    useState('')

  const [feedbackRating, setFeedbackRating] =
    useState(5)

  const [sendingFeedback, setSendingFeedback] =
    useState(false)


  // ======================================================
  // DRAG & DROP
  // ======================================================

  const [draggedTask, setDraggedTask] =
    useState(null)

  const [dragOverColumn, setDragOverColumn] =
    useState(null)


  // ======================================================
  // CREATE TASK
  // ======================================================

  const [showCreateTaskForm, setShowCreateTaskForm] =
    useState(false)

  const [taskTitle, setTaskTitle] =
    useState('')

  const [taskDescription, setTaskDescription] =
    useState('')

  const [taskDeadline, setTaskDeadline] =
    useState('')

  const [taskProjectId, setTaskProjectId] =
    useState('')

  const [taskInternId, setTaskInternId] =
    useState('')

  const [taskDocumentation, setTaskDocumentation] =
    useState(null)


  // ======================================================
  // REASSIGNMENT
  // ======================================================

  const [showReassignForm, setShowReassignForm] =
    useState(false)

  const [reassignTask, setReassignTask] =
    useState(null)

  const [reassignInternId, setReassignInternId] =
    useState('')

  const [reassignmentRequests, setReassignmentRequests] =
    useState([])

  const [reassignProjectInterns, setReassignProjectInterns] =
    useState([])

  const [loadingReassignInterns, setLoadingReassignInterns] =
    useState(false)


  // ======================================================
  // GET TASKS
  // ======================================================

  const fetchTasks = async () => {

    try {

      setLoading(true)
      setError('')

      const endpoint =
        user?.role === 'INTERN'
          ? '/intern-tasks'
          : '/tasks'

      const data =
        await api.get(endpoint)

      setTasks(
        Array.isArray(data)
          ? data
          : data?.tasks ||
            data?.data ||
            []
      )

    } catch (error) {

      setError(error.message)

    } finally {

      setLoading(false)

    }

  }


  // ======================================================
  // GET PROJECTS
  // ======================================================

  const fetchProjects = async () => {

    if (user?.role !== 'SUPERVISOR') {
      return
    }

    try {

      const data =
        await api.get('/projects')

      const projectList =
        data?.projects ||
        data?.data ||
        data ||
        []

      setProjects(
        Array.isArray(projectList)
          ? projectList
          : []
      )

    } catch (error) {

      setError(error.message)

    }

  }


  // ======================================================
  // GET INTERNS FOR SELECTED PROJECT
  // ======================================================

  const fetchProjectInterns = async (projectId) => {

    if (!projectId) {

      setProjectInterns([])

      return

    }

    try {

      setLoadingProjectInterns(true)
      setError('')

      const data =
        await api.get(
          `/projects/${projectId}/interns`
        )

      const projectInternList =
        Array.isArray(data)
          ? data
          : data?.interns ||
            data?.projectInterns ||
            data?.data ||
            []

      const interns =
        projectInternList
          .map(projectIntern => {

            if (projectIntern?.intern) {
              return projectIntern.intern
            }

            return projectIntern

          })
          .filter(intern => intern?.id)

      setProjectInterns(interns)

    } catch (error) {

      const localProject =
        projects.find(
          project =>
            Number(project.id) ===
            Number(projectId)
        )

      let interns = []

      if (
        Array.isArray(
          localProject?.interns
        )
      ) {

        interns =
          localProject.interns
            .map(item =>
              item?.intern
                ? item.intern
                : item
            )
            .filter(intern => intern?.id)

      }

      setProjectInterns(interns)

      if (interns.length === 0) {
        setError(error.message)
      }

    } finally {

      setLoadingProjectInterns(false)

    }

  }


  // ======================================================
  // GET INTERNS FOR REASSIGN FORM
  // ======================================================

  const fetchReassignProjectInterns = async (projectId) => {

    if (!projectId) {
      setReassignProjectInterns([])
      return
    }

    try {

      setLoadingReassignInterns(true)

      const data =
        await api.get(
          `/projects/${projectId}/interns`
        )

      const list =
        Array.isArray(data)
          ? data
          : data?.interns ||
            data?.projectInterns ||
            data?.data ||
            []

      const interns =
        list
          .map(item => item?.intern || item)
          .filter(intern => intern?.id)

      setReassignProjectInterns(interns)

    } catch (error) {

      setReassignProjectInterns([])
      setError(error.message)

    } finally {

      setLoadingReassignInterns(false)

    }

  }


  // ======================================================
  // GET REASSIGNMENT REQUESTS
  // ======================================================

  const fetchReassignmentRequests = async () => {

    if (user?.role !== 'SUPERVISOR') {
      return
    }

    try {

      const data =
        await api.get(
          '/tasks/reassignment-requests'
        )

      setReassignmentRequests(
        Array.isArray(data)
          ? data
          : data?.requests ||
            data?.data ||
            []
      )

    } catch (error) {

      setError(error.message)

    }

  }


  // ======================================================
  // LOAD DATA
  // ======================================================

  useEffect(() => {

    if (!user) {
      return
    }

    fetchTasks()

    if (user.role === 'SUPERVISOR') {

      fetchProjects()
      fetchReassignmentRequests()

    }

  }, [user])


  // ======================================================
  // PROJECT ID FROM URL
  // ======================================================

  const getProjectIdFromUrl = () => {

    const params =
      new URLSearchParams(
        window.location.search
      )

    return params.get('projectId')

  }


  useEffect(() => {

    const projectId =
      getProjectIdFromUrl()

    if (projectId) {

      setTaskProjectId(projectId)

    }

  }, [])


  // ======================================================
  // LOAD INTERNS WHEN PROJECT CHANGES
  // ======================================================

  useEffect(() => {

    if (
      user?.role !== 'SUPERVISOR'
    ) {
      return
    }

    if (!taskProjectId) {

      setProjectInterns([])
      setTaskInternId('')

      return

    }

    setTaskInternId('')
    setProjectInterns([])

    fetchProjectInterns(
      taskProjectId
    )

  }, [taskProjectId, user])


  // ======================================================
  // SELECTED PROJECT
  // ======================================================

  const selectedProject =
    projects.find(
      project =>
        Number(project.id) ===
        Number(taskProjectId)
    )


  // ======================================================
  // OPEN TASK DETAILS
  // ======================================================

  const handleOpenTaskDetails = async (task) => {

    try {

      setError('')

      const taskId =
        task.task_id || task.id

      const endpoint =
        user?.role === 'INTERN'
          ? `/intern-tasks/${taskId}`
          : `/tasks/${taskId}`

      const data =
        await api.get(endpoint)

      setTaskDetails(data)

      setFeedbackComment('')
      setFeedbackRating(5)

      setShowTaskDetails(true)

    } catch (error) {

      setError(error.message)

    }

  }


  // ======================================================
  // CLOSE TASK DETAILS
  // ======================================================

  const handleCloseTaskDetails = () => {

    setShowTaskDetails(false)
    setTaskDetails(null)

    setFeedbackComment('')
    setFeedbackRating(5)

  }


  // ======================================================
  // START TASK
  // ======================================================

  const handleStartTask = async (taskId) => {

    try {

      setError('')

      await api.patch(
        `/intern-tasks/${taskId}/start`
      )

      await fetchTasks()

    } catch (error) {

      setError(error.message)

    }

  }


  // ======================================================
  // OPEN SUBMISSION
  // ======================================================

  const handleOpenSubmit = (task) => {

    setSelectedTask(task)

    setSubmissionContent('')
    setSubmissionFile(null)

    setShowSubmitForm(true)

    setError('')

  }


  // ======================================================
  // SUBMIT TASK
  // ======================================================

  const handleSubmitTask = async (e) => {

    e.preventDefault()

    if (
      !submissionContent.trim() &&
      !submissionFile
    ) {

      setError(
        'Please enter text or a link, or attach a file'
      )

      return

    }

    try {

      setError('')

      const formData =
        new FormData()

      const content =
        submissionContent.trim()

      /*
       * If the entered content looks like a URL,
       * send it as link_url.
       *
       * Otherwise send it as text_content.
       */

      if (content) {

        const isLink =
          /^https?:\/\/\S+$/i.test(content)

        if (isLink) {

          formData.append(
            'link_url',
            content
          )

          formData.append(
            'submission_type',
            'LINK'
          )

        } else {

          formData.append(
            'text_content',
            content
          )

          formData.append(
            'submission_type',
            'TEXT'
          )

        }

      }

      if (submissionFile) {

        formData.append(
          'file',
          submissionFile
        )

      }

      /*
       * If there is a file together with text/link,
       * the backend still accepts the combination.
       */

      if (
        submissionFile &&
        content
      ) {

        formData.set(
          'submission_type',
          'MIXED'
        )

      } else if (submissionFile) {

        formData.set(
          'submission_type',
          'FILE'
        )

      }

      formData.append(
        'task_id',
        String(
          selectedTask.task_id ||
          selectedTask.id
        )
      )

      await api.post(
        '/submission',
        formData
      )

      setShowSubmitForm(false)

      setSelectedTask(null)

      setSubmissionContent('')
      setSubmissionFile(null)

      await fetchTasks()

    } catch (error) {

      setError(error.message)

    }

  }


  // ======================================================
  // CANCEL SUBMISSION
  // ======================================================

  const handleCancelSubmit = () => {

    setShowSubmitForm(false)

    setSelectedTask(null)

    setSubmissionContent('')
    setSubmissionFile(null)

    setError('')

  }


  // ======================================================
  // SEND FEEDBACK
  // ======================================================

  const handleSendFeedback = async (e) => {

    e.preventDefault()

    if (!taskDetails) {
      return
    }

    if (!feedbackComment.trim()) {

      setError(
        'Please enter feedback comment'
      )

      return

    }

    if (
      !feedbackRating ||
      Number(feedbackRating) < 1 ||
      Number(feedbackRating) > 5
    ) {

      setError(
        'Rating must be between 1 and 5'
      )

      return

    }

    try {

      setSendingFeedback(true)
      setError('')

      const taskId =
        taskDetails.task_id ||
        taskDetails.id

      const assignedTaskIntern =
        taskDetails.taskInterns?.[0]

      const internId =
        taskDetails.intern_id ||
        taskDetails.assignedIntern?.id ||
        taskDetails.intern?.id ||
        assignedTaskIntern?.intern_id ||
        assignedTaskIntern?.intern?.id

      if (!internId) {

        setError(
          'No intern is assigned to this task'
        )

        return

      }

      await api.post(
        '/feedbacks',
        {

          task_id:
            Number(taskId),

          intern_id:
            Number(internId),

          comment:
            feedbackComment.trim(),

          rating:
            Number(feedbackRating)

        }
      )

      setFeedbackComment('')
      setFeedbackRating(5)

      const refreshedTask =
        await api.get(
          `/tasks/${taskId}`
        )

      setTaskDetails(
        refreshedTask
      )

    } catch (error) {

      setError(error.message)

    } finally {

      setSendingFeedback(false)

    }

  }


  // ======================================================
  // CREATE TASK
  // ======================================================

  const handleCreateTask = async (e) => {

    e.preventDefault()

    if (!taskProjectId) {

      setError(
        'Please select a project'
      )

      return

    }

    if (!taskInternId) {

      setError(
        'Please select an intern'
      )

      return

    }

    if (!taskTitle.trim()) {

      setError(
        'Please enter a task title'
      )

      return

    }

    if (!taskDescription.trim()) {

      setError(
        'Please enter a task description'
      )

      return

    }

    if (!taskDeadline) {

      setError(
        'Please select a deadline'
      )

      return

    }

    const projectStartDate =
      selectedProject?.start_date?.slice(0, 10)

    const projectEndDate =
      selectedProject?.end_date?.slice(0, 10)

    if (
      projectStartDate &&
      taskDeadline < projectStartDate
    ) {
      setError(
        'Task deadline cannot be before the project start date'
      )
      return
    }

    if (
      projectEndDate &&
      taskDeadline > projectEndDate
    ) {
      setError(
        'Task deadline cannot be after the project end date'
      )
      return
    }

    try {

      setError('')

      const formData =
        new FormData()

      formData.append(
        'project_id',
        String(Number(taskProjectId))
      )

      formData.append(
        'intern_id',
        String(Number(taskInternId))
      )

      formData.append(
        'title',
        taskTitle
      )

      formData.append(
        'description',
        taskDescription
      )

      formData.append(
        'deadline',
        taskDeadline
      )

      if (taskDocumentation) {

        formData.append(
          'documentation',
          taskDocumentation
        )

      }

      await api.post(
        '/tasks',
        formData
      )

      setTaskTitle('')
      setTaskDescription('')
      setTaskDeadline('')
      setTaskInternId('')
      setTaskDocumentation(null)
      setProjectInterns([])

      setShowCreateTaskForm(false)

      await fetchTasks()

    } catch (error) {

      setError(error.message)

    }

  }


  // ======================================================
  // CANCEL CREATE TASK
  // ======================================================

  const handleCancelCreateTask = () => {

    setShowCreateTaskForm(false)

    setTaskTitle('')
    setTaskDescription('')
    setTaskDeadline('')
    setTaskProjectId('')
    setTaskInternId('')
    setTaskDocumentation(null)
    setProjectInterns([])

    setError('')

  }


  // ======================================================
  // SELECT ONE INTERN
  // ======================================================

  const handleInternSelection = (e) => {

    const value =
      e.target.value

    setTaskInternId(
      value
    )

  }


  // ======================================================
  // OPEN REASSIGNMENT FORM
  // ======================================================

  const handleOpenReassign = async (task) => {

    setReassignTask(task)

    setReassignInternId('')

    setShowReassignForm(true)

    setError('')

    const projectId =
      task.project_id ||
      task.project?.id

    await fetchReassignProjectInterns(projectId)

  }


  // ======================================================
  // CANCEL REASSIGNMENT
  // ======================================================

  const handleCancelReassign = () => {

    setShowReassignForm(false)

    setReassignTask(null)

    setReassignInternId('')

    setError('')

  }


  // ======================================================
  // REQUEST REASSIGNMENT
  // ======================================================

  const handleRequestReassignment = async (e) => {

    e.preventDefault()

    if (!reassignInternId) {

      setError(
        'Please select an intern'
      )

      return

    }

    try {

      setError('')

      const taskId =
        reassignTask.task_id ||
        reassignTask.id

      await api.post(
        `/tasks/${taskId}/reassign`,
        {

          requested_intern_id:
            Number(reassignInternId)

        }
      )

      setShowReassignForm(false)

      setReassignTask(null)

      setReassignInternId('')

      await fetchTasks()

    } catch (error) {

      setError(error.message)

    }

  }


  // ======================================================
  // APPROVE REASSIGNMENT
  // ======================================================

  const handleApproveReassignment = async (
    taskInternId
  ) => {

    try {

      setError('')

      await api.patch(
        `/tasks/${taskInternId}/reassign`,
        {
          action: 'APPROVE'
        }
      )

      await fetchReassignmentRequests()
      await fetchTasks()

    } catch (error) {

      setError(error.message)

    }

  }


  // ======================================================
  // REJECT REASSIGNMENT
  // ======================================================

  const handleRejectReassignment = async (
    taskInternId
  ) => {

    try {

      setError('')

      await api.patch(
        `/tasks/${taskInternId}/reassign`,
        {
          action: 'REJECT'
        }
      )

      await fetchReassignmentRequests()
      await fetchTasks()

    } catch (error) {

      setError(error.message)

    }

  }


  // ======================================================
  // PROJECT FILTER
  // ======================================================

  const selectedProjectId =
    getProjectIdFromUrl()


  const visibleTasks =
    user?.role === 'SUPERVISOR' &&
    selectedProjectId

      ? tasks.filter(
          task =>
            Number(task.project_id) ===
              Number(selectedProjectId) ||
            Number(task.project?.id) ===
              Number(selectedProjectId)
        )

      : tasks


  // ======================================================
  // TASK COLUMNS
  // ======================================================

  const newTasks =
    visibleTasks.filter(
      task =>
        task.status === 'NEW'
    )

  const inProgressTasks =
    visibleTasks.filter(
      task =>
        task.status === 'IN_PROGRESS'
    )

  const submittedTasks =
    visibleTasks.filter(
      task =>
        task.status === 'SUBMITTED'
    )

  const failedTasks =
    visibleTasks.filter(
      task =>
        task.status === 'FAILED'
    )

  const completedTasks =
    visibleTasks.filter(
      task =>
        task.status === 'COMPLETED'
    )


  // ======================================================
  // DRAG START
  // ======================================================

  const handleDragStart = (e, task) => {

    const taskId =
      task.task_id || task.id

    const internId =
      task.intern_id ||
      task.assignedIntern?.id ||
      task.taskInterns?.[0]?.intern_id ||
      ''

    setDraggedTask({
      taskId,
      internId
    })

    e.dataTransfer.effectAllowed =
      'move'

    e.dataTransfer.setData(
      'taskId',
      String(taskId)
    )

    e.dataTransfer.setData(
      'internId',
      String(internId)
    )

  }


  // ======================================================
  // DRAG END
  // ======================================================

  const handleDragEnd = () => {

    setDraggedTask(null)

    setDragOverColumn(null)

  }


  // ======================================================
  // DRAG OVER
  // ======================================================

  const handleDragOver = (e, status) => {

    e.preventDefault()

    e.dataTransfer.dropEffect =
      'move'

    setDragOverColumn(status)

  }


  // ======================================================
  // DRAG LEAVE
  // ======================================================

  const handleDragLeave = (e) => {

    if (
      e.currentTarget === e.target
    ) {

      setDragOverColumn(null)

    }

  }


  // ======================================================
  // DROP
  // ======================================================

  const handleDrop = async (
    e,
    newStatus
  ) => {

    e.preventDefault()

    setDragOverColumn(null)

    const taskId =
      Number(
        e.dataTransfer.getData(
          'taskId'
        )
      )

    const internId =
      e.dataTransfer.getData(
        'internId'
      )


    if (!taskId) {

      setDraggedTask(null)

      return

    }


    const currentTask =
      tasks.find(
        task =>
          Number(
            task.task_id || task.id
          ) === taskId
      )


    if (
      currentTask?.status === newStatus
    ) {

      setDraggedTask(null)

      return

    }


    try {

      setError('')

      const body = {
        status: newStatus
      }


      if (
        user?.role === 'SUPERVISOR'
      ) {

        const actualInternId =
          internId ||
          currentTask?.intern_id ||
          currentTask?.taskInterns?.[0]?.intern_id

        if (actualInternId) {

          body.intern_id =
            Number(actualInternId)

        }

      }


      await api.patch(
        `/tasks/${taskId}/status`,
        body
      )

      setDraggedTask(null)

      await fetchTasks()

    } catch (error) {

      setDraggedTask(null)

      setError(error.message)

    }

  }


  // ======================================================
  // TASK CARD
  // ======================================================

  const renderTask = (task) => {

    const taskId =
      task.task_id || task.id


    const assignedInterns =
      task.taskInterns || []


    const internNames =
      assignedInterns.map(
        item =>
          item.intern?.user?.name ||
          item.intern?.user?.email ||
          `Intern #${item.intern_id}`
      )


    const fallbackInternName =
      task.assignedIntern?.user?.name ||
      task.assignedIntern?.user?.email ||
      task.intern?.user?.name ||
      task.intern?.user?.email ||
      ''


    return (

      <div

        key={`${taskId}-${task.intern_id || 'task'}`}

        className={`task-card ${
          draggedTask?.taskId === taskId
            ? 'task-card-dragging'
            : ''
        }`}

        draggable="true"

        onDragStart={(e) =>
          handleDragStart(
            e,
            task
          )
        }

        onDragEnd={
          handleDragEnd
        }

        onClick={() =>
          handleOpenTaskDetails(
            task
          )
        }

      >

        <div className="task-card-top">

          <span className="task-status-badge">

            {task.status}

          </span>

          <span className="task-id">

            #{taskId}

          </span>

        </div>


        <h2>

          {task.title}

        </h2>


        <p className="task-description">

          {task.description}

        </p>


        <div className="task-card-info">

          <div>

            <span>
              DEADLINE
            </span>

            <strong>

              {task.deadline
                ? task.deadline.slice(
                    0,
                    10
                  )
                : '—'}

            </strong>

          </div>


          {user?.role === 'SUPERVISOR' && (

            <div>

              <span>
                INTERN
              </span>

              <strong>

                {internNames.length > 0

                  ? internNames.join(', ')

                  : fallbackInternName ||
                    '—'}

              </strong>

            </div>

          )}

        </div>


        {task.project && (

          <p className="task-project">

            Project:

            {' '}

            <strong>

              {task.project.title}

            </strong>

          </p>

        )}


        {user?.role === 'INTERN' && (

          <div
            className="task-card-actions"

            onClick={(e) =>
              e.stopPropagation()
            }
          >

            {task.status === 'NEW' && (

              <Button
                onClick={() =>
                  handleStartTask(
                    taskId
                  )
                }
              >

                Start Task

              </Button>

            )}


            {task.status === 'IN_PROGRESS' && (

              <Button
                onClick={() =>
                  handleOpenSubmit(
                    task
                  )
                }
              >

                Submit Task

              </Button>

            )}


            {task.status === 'FAILED' && (

              <Button
                onClick={() =>
                  handleOpenSubmit(
                    task
                  )
                }
              >

                Resubmit Task

              </Button>

            )}


            {task.status === 'SUBMITTED' && (

              <span>
                Waiting for review
              </span>

            )}


            {task.status === 'COMPLETED' && (

              <span>
                Completed
              </span>

            )}


            {task.status !== 'COMPLETED' && (

              <Button
                onClick={() =>
                  handleOpenReassign(
                    task
                  )
                }
              >

                Request Reassignment

              </Button>

            )}

          </div>

        )}


        <div className="task-drag-hint">

          ⋮⋮ Drag to change status

        </div>

      </div>

    )

  }


  // ======================================================
  // TASK COLUMN
  // ======================================================

  const renderColumn = (
    title,
    status,
    taskList,
    emptyText
  ) => {

    const isDragOver =
      dragOverColumn === status


    return (

      <div

        className={`task-column ${
          isDragOver
            ? 'task-column-drag-over'
            : ''
        }`}

        onDragOver={(e) =>
          handleDragOver(
            e,
            status
          )
        }

        onDragEnter={(e) =>
          handleDragOver(
            e,
            status
          )
        }

        onDragLeave={
          handleDragLeave
        }

        onDrop={(e) =>
          handleDrop(
            e,
            status
          )
        }

      >

        <div className="task-column-header">

          <div>

            <h2>
              {title}
            </h2>

            <span className="task-column-subtitle">

              {taskList.length === 1
                ? '1 task'
                : `${taskList.length} tasks`}

            </span>

          </div>


          <span className="task-column-count">

            {taskList.length}

          </span>

        </div>


        <div className="task-column-content">

          {taskList.length === 0 ? (

            <div className="task-column-empty">

              <span>

                {isDragOver
                  ? '↓'
                  : '—'}

              </span>

              <p>

                {isDragOver
                  ? 'Drop task here'
                  : emptyText}

              </p>

            </div>

          ) : (

            taskList.map(
              renderTask
            )

          )}

        </div>

      </div>

    )

  }


  // ======================================================
  // LOADING
  // ======================================================

  if (loading) {

    return <Loading />

  }


  // ======================================================
  // PAGE
  // ======================================================

  return (

    <div className="tasks-page">


      {/* ==================================================
          HEADER
      ================================================== */}

      <Card className="tasks-header">

        <div>

          <p className="section-eyebrow">
            TASK MANAGEMENT
          </p>


          <h1>

            {user?.role === 'SUPERVISOR' &&
            selectedProjectId

              ? 'Project Tasks'

              : 'Tasks'}

          </h1>


          <p>

            {user?.role === 'INTERN'

              ? 'Manage your assigned internship tasks.'

              : user?.role === 'SUPERVISOR'

              ? 'Create, manage and track tasks for your interns.'

              : 'View internship tasks.'}

          </p>


          {user?.role === 'SUPERVISOR' &&
            selectedProjectId && (

              <p>

                Project:

                {' '}

                <strong>

                  {tasks.find(
                    task =>
                      Number(
                        task.project_id
                      ) ===
                      Number(
                        selectedProjectId
                      )
                  )?.project?.title ||

                    selectedProject?.title ||

                    `Project #${selectedProjectId}`}

                </strong>

              </p>

            )}

        </div>


        {user?.role === 'SUPERVISOR' && (

          <Button
            onClick={() =>
              setShowCreateTaskForm(
                !showCreateTaskForm
              )
            }
          >

            {showCreateTaskForm
              ? 'Cancel'
              : '+ Create Task'}

          </Button>

        )}

      </Card>


      {/* ==================================================
          ERROR
      ================================================== */}

      {error && (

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

      )}


      {/* ==================================================
          REASSIGNMENT REQUESTS - SUPERVISOR
      ================================================== */}

      {user?.role === 'SUPERVISOR' &&
        reassignmentRequests.length > 0 && (

        <Card className="reassignment-requests">

          <div className="task-form-header">

            <p className="section-eyebrow">
              REASSIGNMENT
            </p>

            <h2>
              Reassignment Requests
            </h2>

            <p>
              Review task reassignment requests
              from your interns.
            </p>

          </div>


          <div className="reassignment-request-list">

            {reassignmentRequests.map(
              request => {

                const requestedInternId =
                  request.requested_intern_id

                const requestedIntern =
                  request.task?.project?.interns?.find(
                    projectIntern =>
                      Number(
                        projectIntern.intern_id
                      ) ===
                      Number(
                        requestedInternId
                      )
                  )?.intern


                return (

                  <div
                    key={request.id}
                    className="reassignment-request-card"
                  >

                    <div className="reassignment-request-info">

                      <span>
                        TASK
                      </span>

                      <strong>
                        {request.task?.title ||
                          `Task #${request.task_id}`}
                      </strong>

                    </div>


                    <div className="reassignment-request-info">

                      <span>
                        CURRENT INTERN
                      </span>

                      <strong>

                        {request.intern?.user?.name ||
                          request.intern?.user?.email ||
                          `Intern #${request.intern_id}`}

                      </strong>

                    </div>


                    <div className="reassignment-request-info">

                      <span>
                        REQUESTED INTERN
                      </span>

                      <strong>

                        {requestedIntern?.user?.name ||
                          requestedIntern?.user?.email ||
                          `Intern #${requestedInternId}`}

                      </strong>

                    </div>


                    <div className="reassignment-request-actions">

                      <Button
                        onClick={() =>
                          handleApproveReassignment(
                            request.id
                          )
                        }
                      >

                        Approve

                      </Button>


                      <Button
                        onClick={() =>
                          handleRejectReassignment(
                            request.id
                          )
                        }
                      >

                        Reject

                      </Button>

                    </div>

                  </div>

                )

              }
            )}

          </div>

        </Card>

      )}


      {/* ==================================================
          CREATE TASK FORM
      ================================================== */}

      {user?.role === 'SUPERVISOR' &&
        showCreateTaskForm && (

        <Card className="task-form">

          <div className="task-form-header">

            <p className="section-eyebrow">
              NEW TASK
            </p>

            <h2>
              Create Task
            </h2>

            <p>
              Create a task and assign it to
              one intern.
            </p>

          </div>


          <form
            onSubmit={
              handleCreateTask
            }
          >

            <div className="task-form-grid">


              {/* PROJECT */}

              <div className="admin-form-field">

                <label>
                  Project
                </label>


                <Input
                  type="text"

                  value={
                    selectedProject?.title ||
                    selectedProject?.name ||
                    'Current Project'
                  }

                  disabled

                />

              </div>


              {/* ONE INTERN */}

              <div className="admin-form-field">

                <label>
                  Assigned Intern
                </label>


                <select

                  value={
                    taskInternId
                  }

                  onChange={
                    handleInternSelection
                  }

                  disabled={
                    !taskProjectId ||
                    loadingProjectInterns
                  }

                  className="intern-multi-select"

                >

                  <option value="">

                    {!taskProjectId

                      ? 'Select project first'

                      : loadingProjectInterns

                      ? 'Loading project interns...'

                      : projectInterns.length === 0

                      ? 'No interns assigned to this project'

                      : 'Select an intern'}

                  </option>


                  {projectInterns.map(
                    intern => {

                      const internId =
                        intern?.id

                      return (

                        <option
                          key={
                            internId
                          }

                          value={
                            internId
                          }
                        >

                          {intern?.user?.name ||
                            intern?.user?.email ||
                            `Intern #${internId}`}

                        </option>

                      )

                    }
                  )}

                </select>


                {projectInterns.length > 0 && (

                  <small>

                    Select one intern for this task.

                  </small>

                )}


                {taskProjectId &&
                  !loadingProjectInterns &&
                  projectInterns.length === 0 && (

                    <small>

                      This project currently has no assigned interns.

                    </small>

                  )}

              </div>


              {/* TITLE */}

              <div className="admin-form-field">

                <label>
                  Task Title
                </label>

                <Input
                  type="text"

                  placeholder="Enter task title"

                  value={
                    taskTitle
                  }

                  onChange={(e) =>
                    setTaskTitle(
                      e.target.value
                    )
                  }

                />

              </div>


              {/* DEADLINE */}

              <div className="admin-form-field">

                <label>
                  Deadline
                </label>

                <Input
                  type="date"

                  value={
                    taskDeadline
                  }

                  min={
                    selectedProject?.start_date
                      ? selectedProject.start_date.slice(0, 10)
                      : undefined
                  }

                  max={
                    selectedProject?.end_date
                      ? selectedProject.end_date.slice(0, 10)
                      : undefined
                  }

                  onChange={(e) =>
                    setTaskDeadline(
                      e.target.value
                    )
                  }

                />

              </div>


              {/* DESCRIPTION */}

              <div className="admin-form-field task-form-full">

                <label>
                  Task Description
                </label>

                <textarea

                  placeholder="Explain what the intern needs to do..."

                  value={
                    taskDescription
                  }

                  onChange={(e) =>
                    setTaskDescription(
                      e.target.value
                    )
                  }

                />

              </div>


              {/* DOCUMENTATION */}

              <div className="admin-form-field task-form-full">

                <label>
                  Task Documentation
                </label>


                <div className="task-file-upload">

                  <input
                    type="file"

                    id="task-documentation"

                    onChange={(e) =>
                      setTaskDocumentation(
                        e.target.files[0] ||
                        null
                      )
                    }

                  />


                  <label
                    htmlFor="task-documentation"

                    className="task-file-label"
                  >

                    <span className="task-file-icon">
                      📄
                    </span>


                    <span>

                      {taskDocumentation

                        ? taskDocumentation.name

                        : 'Choose task documentation'}

                    </span>

                  </label>

                </div>


                <small>

                  Upload instructions, requirements or other task information.

                </small>

              </div>

            </div>


            {/* ACTIONS */}

            <div className="admin-form-actions">

              <Button type="submit">

                Create Task

              </Button>


              <Button
                type="button"

                onClick={
                  handleCancelCreateTask
                }
              >

                Cancel

              </Button>

            </div>

          </form>

        </Card>

      )}


      {/* ==================================================
          SUBMISSION FORM - INTERN
      ================================================== */}

      {user?.role === 'INTERN' &&
        showSubmitForm &&
        selectedTask && (

        <Card className="task-form">

          <div className="task-form-header">

            <p className="section-eyebrow">
              SUBMISSION
            </p>


            <h2>

              Submit:

              {' '}

              {selectedTask.title}

            </h2>


            <p>
              Add text, a link, or attach a file.
            </p>

          </div>


          <form
            onSubmit={
              handleSubmitTask
            }
          >

            <div className="submission-input-row">

              <div className="admin-form-field submission-content-field">

                <label>
                  Submission
                </label>

                <textarea

                  placeholder="Write your submission or paste a link here..."

                  value={
                    submissionContent
                  }

                  onChange={(e) =>
                    setSubmissionContent(
                      e.target.value
                    )
                  }

                />

              </div>


              <div className="submission-file-field">

                <input
                  type="file"

                  id="submission-file"

                  onChange={(e) =>
                    setSubmissionFile(
                      e.target.files[0] ||
                      null
                    )
                  }

                />

                <label
                  htmlFor="submission-file"

                  className="submission-attach-button"
                >

                  📎 Attach File

                </label>


                {submissionFile && (

                  <span className="submission-file-name">

                    {submissionFile.name}

                  </span>

                )}

              </div>

            </div>


            <div className="admin-form-actions">

              <Button type="submit">

                Submit Task

              </Button>


              <Button
                type="button"

                onClick={
                  handleCancelSubmit
                }
              >

                Cancel

              </Button>

            </div>

          </form>

        </Card>

      )}


      {/* ==================================================
          REASSIGNMENT FORM - INTERN
      ================================================== */}

      {user?.role === 'INTERN' &&
        showReassignForm &&
        reassignTask && (

        <Card className="task-form reassign-form">

          <div className="task-form-header">

            <p className="section-eyebrow">
              TASK REASSIGNMENT
            </p>


            <h2>
              Request Reassignment
            </h2>


            <p>
              Request this task to be reassigned
              to another intern in the same project.
            </p>

          </div>


          <form
            onSubmit={
              handleRequestReassignment
            }
          >

            <div className="admin-form-field">

              <label>
                Task
              </label>

              <Input
                type="text"
                value={
                  reassignTask.title
                }
                disabled
              />

            </div>


            <div className="admin-form-field">

              <label>
                Select Intern
              </label>

              <select
                value={
                  reassignInternId
                }

                onChange={(e) =>
                  setReassignInternId(
                    e.target.value
                  )
                }
              >

                <option value="">
                  Select intern
                </option>


                {loadingReassignInterns ? (

                  <option disabled>
                    Loading interns...
                  </option>

                ) : (

                  reassignProjectInterns
                    .filter(
                      intern =>
                        Number(intern.id) !== Number(user.id)
                    )
                    .map(
                      intern => (

                        <option
                          key={
                            intern.id
                          }

                          value={
                            intern.id
                          }
                        >

                          {intern.user?.name ||
                            intern.user?.email ||
                            `Intern #${intern.id}`}

                        </option>

                      )
                    )

                )}

              </select>

            </div>


            <div className="admin-form-actions">

              <Button type="submit">
                Send Request
              </Button>


              <Button
                type="button"
                onClick={
                  handleCancelReassign
                }
              >
                Cancel
              </Button>

            </div>

          </form>

        </Card>

      )}


      {/* ==================================================
          TASK BOARD
      ================================================== */}

      {!loading && (

        <div className="tasks-board">

          {renderColumn(
            'New',
            'NEW',
            newTasks,
            'No new tasks'
          )}


          {renderColumn(
            'In Progress',
            'IN_PROGRESS',
            inProgressTasks,
            'No tasks in progress'
          )}


          {renderColumn(
            'Submitted',
            'SUBMITTED',
            submittedTasks,
            'No submitted tasks'
          )}


          {renderColumn(
            'Failed',
            'FAILED',
            failedTasks,
            'No failed tasks'
          )}


          {renderColumn(
            'Completed',
            'COMPLETED',
            completedTasks,
            'No completed tasks'
          )}

        </div>

      )}


      {/* ==================================================
          TASK DETAILS MODAL
      ================================================== */}

      {showTaskDetails &&
        taskDetails && (

        <div
          className="task-details-overlay"

          onClick={
            handleCloseTaskDetails
          }
        >

          <Card
            className="task-details-modal"

            onClick={(e) =>
              e.stopPropagation()
            }
          >

            <div className="task-details-header">

              <div>

                <p className="section-eyebrow">
                  TASK DETAILS
                </p>


                <h2>
                  {taskDetails.title}
                </h2>

              </div>


              <button
                type="button"

                className="task-details-close"

                onClick={
                  handleCloseTaskDetails
                }
              >

                ×

              </button>

            </div>


            <div className="task-details-content">


              {/* DESCRIPTION */}

              <div className="task-detail-section">

                <span>
                  DESCRIPTION
                </span>


                <p>

                  {taskDetails.description ||
                    'No description available.'}

                </p>

              </div>


              {/* PROJECT */}

              <div className="task-detail-section">

                <span>
                  PROJECT
                </span>


                <p>

                  {taskDetails.project?.title ||
                    '—'}

                </p>

              </div>


              {/* DEADLINE */}

              <div className="task-detail-section">

                <span>
                  DEADLINE
                </span>


                <p>

                  {taskDetails.deadline
                    ? taskDetails.deadline.slice(
                        0,
                        10
                      )
                    : '—'}

                </p>

              </div>


              {/* STATUS */}

              <div className="task-detail-section">

                <span>
                  STATUS
                </span>


                <strong className="task-detail-status">

                  {taskDetails.status ||
                    taskDetails.taskInterns?.[0]?.status ||
                    'NEW'}

                </strong>

              </div>


              {/* INTERNS */}

              {taskDetails.taskInterns?.length > 0 && (

                <div className="task-detail-section">

                  <span>
                    ASSIGNED INTERN
                  </span>


                  <div className="task-detail-interns">

                    {taskDetails.taskInterns.map(
                      taskIntern => (

                        <div
                          key={
                            taskIntern.id
                          }

                          className="task-detail-intern"
                        >

                          <strong>

                            {taskIntern.intern?.user?.name ||
                              taskIntern.intern?.user?.email ||
                              `Intern #${taskIntern.intern_id}`}

                          </strong>


                          <span>

                            {taskIntern.status}

                          </span>

                        </div>

                      )
                    )}

                  </div>

                </div>

              )}


              {/* DOCUMENTATION */}

              {taskDetails.documentation && (

                <div className="task-detail-section">

                  <span>
                    DOCUMENTATION
                  </span>


                  <a
                    href={
                      `http://localhost:3000${taskDetails.documentation}`
                    }

                    target="_blank"

                    rel="noreferrer"

                    className="task-documentation-link"
                  >

                    📄 View Task Documentation

                  </a>

                </div>

              )}


              {/* ==================================================
                  SUBMISSION TYPE ONLY
              ================================================== */}

              {taskDetails.submissions?.length > 0 && (
  <div className="task-detail-section">
    <span>
      SUBMISSION
    </span>
 <div className="task-submission-list">

      {taskDetails.submissions.map(
        submission => (

          <div
            key={submission.id}
            className="task-submission-item"
          >

            <div className="task-submission-meta">

              <span className="task-submission-type">
                {submission.submission_type}
              </span>

              <span
                className={
                  `task-submission-status status-${submission.status?.toLowerCase()}`
                }
              >
                {submission.status}
              </span>

            </div>


            {/* TEXT SUBMISSION */}

            {submission.text_content && (

              <p>
                {submission.text_content}
              </p>

            )}


            {/* LINK SUBMISSION */}

            {submission.link_url && (

              <a
                href={submission.link_url}
                target="_blank"
                rel="noreferrer"
                className="task-submission-link"
              >
                🔗 {submission.link_url}
              </a>

            )}


            {/* FILE SUBMISSION */}

            {submission.file_url && (
  <button
    type="button"
    className="task-submission-link"
    onClick={async () => {
      try {
        const token = localStorage.getItem("token");

        const response = await fetch(
          `http://localhost:3000/submission/file/${submission.id}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!response.ok) {
          throw new Error("Failed to open submitted file");
        }

        const blob = await response.blob();

        const fileUrl = window.URL.createObjectURL(blob);

        window.open(fileUrl, "_blank");

        setTimeout(() => {
          window.URL.revokeObjectURL(fileUrl);
        }, 10000);

      } catch (error) {
        console.error("OPEN SUBMITTED FILE ERROR:", error);
        alert("Unable to open the submitted file");
      }
    }}
  >
    📎 View Submitted File
  </button>
)}


            {/* SUBMISSION DATE */}

            <small className="task-submission-date">

              {submission.submission_date
                ? new Date(
                    submission.submission_date
                  ).toLocaleString()
                : ''}

            </small>

          </div>

        )
      )}

    </div>
   
  </div>
)}


              {/* ==================================================
                  SUPERVISOR FEEDBACK FORM
              ================================================== */}

              {user?.role === 'SUPERVISOR' && (

                <div className="task-detail-section">

                  <span>
                    SUPERVISOR FEEDBACK
                  </span>


                  <form
                    onSubmit={
                      handleSendFeedback
                    }

                    className="task-feedback-form"
                  >

                    <textarea

                      placeholder="Write your feedback to the intern..."

                      value={
                        feedbackComment
                      }

                      onChange={(e) =>
                        setFeedbackComment(
                          e.target.value
                        )
                      }

                    />


                    <div className="admin-form-field">

                      <label>
                        Rating
                      </label>


                      <select

                        value={
                          feedbackRating
                        }

                        onChange={(e) =>
                          setFeedbackRating(
                            Number(
                              e.target.value
                            )
                          )
                        }

                      >

                        <option value={1}>
                          1 - Poor
                        </option>

                        <option value={2}>
                          2 - Needs Improvement
                        </option>

                        <option value={3}>
                          3 - Good
                        </option>

                        <option value={4}>
                          4 - Very Good
                        </option>

                        <option value={5}>
                          5 - Excellent
                        </option>

                      </select>

                    </div>


                    <Button
                      type="submit"
                      disabled={
                        sendingFeedback
                      }
                    >

                      {sendingFeedback
                        ? 'Sending...'
                        : 'Send Feedback'}

                    </Button>

                  </form>

                </div>

              )}


              {/* ==================================================
                  EXISTING FEEDBACK
              ================================================== */}

              {taskDetails.feedbacks?.length > 0 && (

                <div className="task-detail-section">

                  <span>
                    FEEDBACK HISTORY
                  </span>


                  <div className="task-feedback-list">

                    {taskDetails.feedbacks.map(
                      feedback => (

                        <div
                          key={
                            feedback.id
                          }

                          className="task-feedback-item"
                        >

                          <div>

                            <strong>

                              {feedback.supervisor?.user?.name ||
                                feedback.supervisor?.user?.email ||
                                'Supervisor'}

                            </strong>

                          </div>


                          <p>
                            {feedback.comment}
                          </p>


                          <strong>

                            Rating:
                            {' '}
                            {feedback.rating}

                            {' '}
                            / 5

                          </strong>

                        </div>

                      )
                    )}

                  </div>

                </div>

              )}

            </div>

          </Card>

        </div>

      )}

    </div>

  )

}


export default Tasks
