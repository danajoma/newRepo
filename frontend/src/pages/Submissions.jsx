import { useEffect, useState } from 'react'

import Card from '../components/Card'
import Loading from '../components/Loading'
import Button from '../components/Button'

import { api } from '../services/api'
import { useAuth } from '../context/AuthContext'


const API_URL = 'http://localhost:3000'


function Submissions() {

  const {
    user,
    loading: authLoading
  } = useAuth()

  const [submissions, setSubmissions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')


  // ==========================================
  // GET FILE URL
  // ==========================================

  const getFileUrl = (fileUrl) => {

    if (!fileUrl) {
      return null
    }

    if (
      fileUrl.startsWith('http://') ||
      fileUrl.startsWith('https://')
    ) {
      return fileUrl
    }

    return `${API_URL}${fileUrl}`
  }


  // ==========================================
  // OPEN SUBMISSION FILE WITH TOKEN
  // ==========================================

  const openSubmissionFile = async (submission) => {

    try {

      const token = localStorage.getItem('token')

      if (!token) {
        alert('Please log in again.')
        return
      }

      const response = await fetch(
        `${API_URL}/submission/file/${submission.id}`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )


      if (!response.ok) {

        const data = await response.json().catch(() => null)

        throw new Error(
          data?.message ||
          'Failed to open submitted file'
        )

      }


      const blob = await response.blob()

      const fileUrl = window.URL.createObjectURL(blob)

      window.open(
        fileUrl,
        '_blank',
        'noopener,noreferrer'
      )


      setTimeout(() => {

        window.URL.revokeObjectURL(fileUrl)

      }, 10000)


    } catch (error) {

      console.error(
        'OPEN SUBMITTED FILE ERROR:',
        error
      )

      alert(
        error.message ||
        'Unable to open submitted file'
      )

    }

  }


  // ==========================================
  // GET SUBMISSIONS
  // ==========================================

  const fetchSubmissions = async () => {

    try {

      setLoading(true)
      setError('')


      // ==========================================
      // INTERN
      // ==========================================

      if (user?.role === 'INTERN') {

        const data = await api.get('/submission/my')

        const submissionList =
          Array.isArray(data)
            ? data
            : data?.submissions ||
              data?.data ||
              []

        setSubmissions(
          Array.isArray(submissionList)
            ? submissionList
            : []
        )

        return
      }


      // ==========================================
      // SUPERVISOR
      // ==========================================

      if (user?.role === 'SUPERVISOR') {

        const data = await api.get('/tasks')

        const tasks =
          Array.isArray(data)
            ? data
            : data?.tasks ||
              data?.data ||
              []

        const allSubmissions = []


        tasks.forEach((task) => {

          const taskSubmissions =
            Array.isArray(task?.submissions)
              ? task.submissions
              : []


          taskSubmissions.forEach((submission) => {

            allSubmissions.push({

              ...submission,

              task:
                submission.task ||
                {
                  id: task.id,
                  title: task.title,
                  description: task.description,
                  project: task.project
                }

            })

          })

        })


        setSubmissions(allSubmissions)

        return
      }


      // ==========================================
      // OTHER ROLES
      // ==========================================

      setSubmissions([])

    } catch (error) {

      console.error(
        'FETCH SUBMISSIONS ERROR:',
        error
      )

      setError(
        error.message ||
        'Failed to load submissions'
      )

    } finally {

      setLoading(false)

    }

  }


  // ==========================================
  // LOAD DATA
  // ==========================================

  useEffect(() => {

    if (authLoading) {
      return
    }

    if (!user) {
      setLoading(false)
      return
    }

    fetchSubmissions()

  }, [user, authLoading])


  // ==========================================
  // STATUS CLASS
  // ==========================================

  const getStatusClass = (status) => {

    if (
      status === 'APPROVED' ||
      status === 'COMPLETED'
    ) {

      return 'submission-status approved'

    }


    if (
      status === 'REJECTED' ||
      status === 'FAILED'
    ) {

      return 'submission-status rejected'

    }


    return 'submission-status pending'

  }


  // ==========================================
  // AUTH LOADING
  // ==========================================

  if (authLoading) {

    return <Loading />

  }


  // ==========================================
  // NO USER
  // ==========================================

  if (!user) {

    return (

      <Card className="error-message">

        <p>
          Please log in again.
        </p>

      </Card>

    )

  }


  // ==========================================
  // INTERN PAGE
  // ==========================================

  if (user?.role === 'INTERN') {

    return (

      <div className="intern-submissions-page">


        {/* HEADER */}

        <section className="intern-submissions-header">

          <div>

            <p className="admin-eyebrow">
              INTERNSHIP WORK
            </p>

            <h1>
              My Submissions
            </h1>

            <p>
              Track the tasks you have submitted
              and monitor their review status.
            </p>

          </div>


          <div className="submission-count-box">

            <span>
              {submissions.length}
            </span>

            <p>

              {submissions.length === 1
                ? 'Submission'
                : 'Submissions'}

            </p>

          </div>

        </section>


        {/* LOADING */}

        {loading && <Loading />}


        {/* ERROR */}

        {error && (

          <Card className="error-message">

            <p>
              {error}
            </p>

          </Card>

        )}


        {/* SUBMISSIONS */}

        {!loading && !error && (

          submissions.length === 0 ? (

            <Card className="submissions-empty-state">

              <div className="submission-empty-icon">
                📄
              </div>

              <h3>
                No submissions yet
              </h3>

              <p>
                Your submitted tasks will appear here.
              </p>

            </Card>

          ) : (

            <div className="intern-submissions-list">

              {submissions.map((submission) => (

                <Card
                  key={submission.id}
                  className="intern-submission-card"
                >

                  <div className="submission-card-header">

                    <div>

                      <p className="submission-label">
                        TASK
                      </p>

                      <h2>

                        {submission.task?.title ||
                          'Untitled Task'}

                      </h2>

                    </div>


                    <span
                      className={getStatusClass(
                        submission.status
                      )}
                    >

                      {submission.status ||
                        'PENDING'}

                    </span>

                  </div>


                  <div className="submission-card-details">

                    <div>

                      <span>
                        SUBMITTED
                      </span>

                      <strong>

                        {submission.submission_date
                          ?.slice(0, 10) ||
                          '—'}

                      </strong>

                    </div>


                    <div>

                      <span>
                        STATUS
                      </span>

                      <strong>

                        {submission.status ||
                          'PENDING'}

                      </strong>

                    </div>

                  </div>


                  {/* TEXT */}

                  {submission.text_content && (

                    <div className="submission-content">

                      <span>
                        SUBMITTED TEXT
                      </span>

                      <p>
                        {submission.text_content}
                      </p>

                    </div>

                  )}


                  {/* LINK */}

                  {submission.link_url && (

                    <div className="submission-file-row">

                      <span>
                        Submitted Link
                      </span>

                      <a
                        href={submission.link_url}
                        target="_blank"
                        rel="noreferrer"
                      >

                        Open Submission →

                      </a>

                    </div>

                  )}


                  {/* FILE */}

                  {submission.file_url && (

                    <div className="submission-file-row">

                      <span>
                        Submitted File
                      </span>

                      <button
                        type="button"
                        onClick={() =>
                          openSubmissionFile(submission)
                        }
                      >

                        View Submission →

                      </button>

                    </div>

                  )}

                </Card>

              ))}

            </div>

          )

        )}

      </div>

    )

  }


  // ==========================================
  // SUPERVISOR PAGE
  // ==========================================

  if (user?.role === 'SUPERVISOR') {

    return (

      <div className="supervisor-submissions-page">


        {/* HEADER */}

        <section className="supervisor-submissions-hero">

          <div>

            <p className="admin-eyebrow">
              SUBMISSION REVIEW
            </p>

            <h1>
              Intern Submissions
            </h1>

            <p>
              Review work submitted by interns
              assigned to your tasks.
            </p>

          </div>


          <div className="submission-count-box">

            <span>
              {submissions.length}
            </span>

            <p>

              {submissions.length === 1
                ? 'Submission'
                : 'Submissions'}

            </p>

          </div>

        </section>


        {/* LOADING */}

        {loading && <Loading />}


        {/* ERROR */}

        {error && (

          <Card className="error-message">

            <p>
              {error}
            </p>

          </Card>

        )}


        {/* SUBMISSIONS */}

        {!loading && !error && (

          <section className="supervisor-submissions-section">

            <div className="section-heading">

              <div>

                <p className="section-eyebrow">
                  REVIEW WORK
                </p>

                <h2>
                  Pending & Recent Submissions
                </h2>

                <p>
                  Review the work submitted by your interns.
                </p>

              </div>

            </div>


            {submissions.length === 0 ? (

              <Card className="submissions-empty-state">

                <div className="submission-empty-icon">
                  📋
                </div>

                <h3>
                  No submissions found
                </h3>

                <p>
                  There are no submissions from your interns yet.
                </p>

              </Card>

            ) : (

              <div className="supervisor-submissions-list">

                {submissions.map((submission) => (

                  <Card
                    key={submission.id}
                    className="supervisor-submission-card"
                  >


                    {/* TOP */}

                    <div className="supervisor-submission-top">

                      <div>

                        <p className="submission-label">
                          TASK
                        </p>

                        <h2>

                          {submission.task?.title ||
                            'Untitled Task'}

                        </h2>

                      </div>


                      <span
                        className={getStatusClass(
                          submission.status
                        )}
                      >

                        {submission.status ||
                          'PENDING'}

                      </span>

                    </div>


                    {/* INTERN */}

                    <div className="submission-intern">

                      <div className="intern-avatar">

                        {(
                          submission.intern?.user?.name ||
                          submission.intern?.user?.email ||
                          'I'
                        )
                          .charAt(0)
                          .toUpperCase()}

                      </div>


                      <div>

                        <span>
                          SUBMITTED BY
                        </span>

                        <strong>

                          {submission.intern?.user?.name ||
                            submission.intern?.user?.email ||
                            'Unknown Intern'}

                        </strong>

                      </div>

                    </div>


                    {/* PROJECT */}

                    {submission.task?.project?.title && (

                      <div className="submission-card-details">

                        <div>

                          <span>
                            PROJECT
                          </span>

                          <strong>
                            {submission.task.project.title}
                          </strong>

                        </div>

                      </div>

                    )}


                    {/* DETAILS */}

                    <div className="supervisor-submission-details">

                      <div>

                        <span>
                          SUBMISSION DATE
                        </span>

                        <strong>

                          {submission.submission_date
                            ?.slice(0, 10) ||
                            '—'}

                        </strong>

                      </div>


                      <div>

                        <span>
                          STATUS
                        </span>

                        <strong>

                          {submission.status ||
                            'PENDING'}

                        </strong>

                      </div>


                      <div>

                        <span>
                          TYPE
                        </span>

                        <strong>

                          {submission.submission_type ||
                            '—'}

                        </strong>

                      </div>

                    </div>


                    {/* ======================================
                        WHAT DID THE INTERN SUBMIT?
                    ====================================== */}

                    <div className="supervisor-submission-content">

                      <span>
                        SUBMISSION
                      </span>


                      {/* TEXT */}

                      {submission.text_content && (

                        <div className="submission-content">

                          <strong>
                            TEXT
                          </strong>

                          <p>
                            {submission.text_content}
                          </p>

                        </div>

                      )}


                      {/* LINK */}

                      {submission.link_url && (

                        <div className="submission-file-row">

                          <span>
                            🔗 Submitted Link
                          </span>

                          <a
                            href={submission.link_url}
                            target="_blank"
                            rel="noreferrer"
                          >

                            Open Submitted Link →

                          </a>

                        </div>

                      )}


                      {/* FILE */}

                      {submission.file_url && (

                        <div className="submission-file-row">

                          <span>
                            📎 Submitted File
                          </span>

                          <button
                            type="button"
                            onClick={() =>
                              openSubmissionFile(submission)
                            }
                          >

                            View Submitted File →

                          </button>

                        </div>

                      )}

                    </div>


                    {/* ======================================
                        REVIEW BUTTON
                        ONLY PENDING
                    ====================================== */}

                   

                  </Card>

                ))}

              </div>

            )}

          </section>

        )}

      </div>

    )

  }


  // ==========================================
  // DEFAULT
  // ==========================================

  return (

    <div className="submissions-page">

      <Card className="page-header">

        <h1>
          Submissions
        </h1>

        <p>
          View submitted tasks.
        </p>

      </Card>

    </div>

  )

}


export default Submissions