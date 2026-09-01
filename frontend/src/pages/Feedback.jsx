import { useEffect, useState } from 'react'

import Card from '../components/Card'
import Loading from '../components/Loading'
import Button from '../components/Button'
import Input from '../components/Input'

import { api } from '../services/api'
import { useAuth } from '../context/AuthContext'


function Feedback() {

  const { user } = useAuth()


  // ======================================================
  // DATA
  // ======================================================

  const [feedbacks, setFeedbacks] = useState([])

  const [loading, setLoading] = useState(true)

  const [error, setError] = useState('')


  // ======================================================
  // SELECTED TASK
  // ======================================================

  const [selectedTaskId, setSelectedTaskId] = useState(null)

  const [selectedTask, setSelectedTask] = useState(null)


  // ======================================================
  // CREATE FEEDBACK
  // ======================================================

  const [comment, setComment] = useState('')

  const [rating, setRating] = useState(5)

  const [sending, setSending] = useState(false)


  // ======================================================
  // GET FEEDBACKS
  // ======================================================

  const fetchFeedbacks = async () => {

    try {

      setLoading(true)
      setError('')

      const data = await api.get('/feedbacks')

      const feedbackList =
        Array.isArray(data)
          ? data
          : data?.feedbacks ||
            data?.data ||
            []

      setFeedbacks(
        Array.isArray(feedbackList)
          ? feedbackList
          : []
      )

    } catch (error) {

      setError(error.message)

    } finally {

      setLoading(false)

    }

  }


  // ======================================================
  // LOAD
  // ======================================================

  useEffect(() => {

    if (!user) {
      return
    }

    fetchFeedbacks()

  }, [user])


  // ======================================================
  // GROUP FEEDBACKS BY TASK
  // ======================================================

  const taskGroups = feedbacks.reduce(
    (groups, feedback) => {

      const taskId =
        feedback.task_id

      if (!groups[taskId]) {

        groups[taskId] = []

      }

      groups[taskId].push(feedback)

      return groups

    },
    {}
  )


  // ======================================================
  // TASKS
  // ======================================================

  const tasks = Object.values(taskGroups).map(
    feedbackList => {

      const firstFeedback =
        feedbackList[0]

      return {

        id:
          firstFeedback.task_id,

        title:
          firstFeedback.task?.title ||
          `Task #${firstFeedback.task_id}`,

        project:
          firstFeedback.task?.project?.title ||
          '—',

        intern:
          firstFeedback.intern?.user?.name ||
          firstFeedback.intern?.user?.email ||
          `Intern #${firstFeedback.intern_id}`,

        feedbacks:
          feedbackList

      }

    }
  )


  // ======================================================
  // OPEN TASK
  // ======================================================

  const handleOpenTask = (task) => {

    setSelectedTaskId(task.id)

    setSelectedTask(task)

    setComment('')

    setRating(5)

    setError('')

  }


  // ======================================================
  // CLOSE CHAT
  // ======================================================

  const handleCloseTask = () => {

    setSelectedTaskId(null)

    setSelectedTask(null)

    setComment('')

    setRating(5)

    setError('')

  }


  // ======================================================
  // SEND FEEDBACK
  // ======================================================

  const handleSendFeedback = async (e) => {

    e.preventDefault()


    if (!selectedTask) {
      return
    }


    if (!comment.trim()) {

      setError(
        'Please enter a feedback comment.'
      )

      return

    }


    try {

      setSending(true)

      setError('')


      await api.post(
        '/feedbacks',
        {

          task_id:
            Number(selectedTask.id),

          intern_id:
            Number(
              selectedTask.feedbacks[0].intern_id
            ),

          comment:
            comment.trim(),

          rating:
            Number(rating)

        }
      )


      setComment('')

      setRating(5)


      await fetchFeedbacks()


      const updatedData =
        await api.get('/feedbacks')


      const updatedFeedbacks =
        Array.isArray(updatedData)
          ? updatedData
          : updatedData?.feedbacks ||
            updatedData?.data ||
            []


      const updatedTaskFeedbacks =
        updatedFeedbacks.filter(
          feedback =>
            Number(feedback.task_id) ===
            Number(selectedTask.id)
        )


      setSelectedTask({

        ...selectedTask,

        feedbacks:
          updatedTaskFeedbacks

      })

    } catch (error) {

      setError(error.message)

    } finally {

      setSending(false)

    }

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

    <div className="feedback-page">


      {/* ==================================================
          HEADER
      ================================================== */}

      <Card className="feedback-header">

        <div>

          <p className="section-eyebrow">
            FEEDBACK
          </p>

          <h1>
            Feedback
          </h1>

          <p>

            {user?.role === 'SUPERVISOR'

              ? 'Communicate with your interns about their tasks.'

              : 'View feedback and communication about your tasks.'}

          </p>

        </div>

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
          NO FEEDBACK
      ================================================== */}

      {tasks.length === 0 && (

        <Card className="feedback-empty">

          <h2>
            No feedback yet
          </h2>

          <p>
            There are no feedback conversations available.
          </p>

        </Card>

      )}


      {/* ==================================================
          TASK LIST
      ================================================== */}

      {tasks.length > 0 && (

        <div className="feedback-task-list">

          {tasks.map(task => (

            <Card
              key={task.id}
              className="feedback-task-card"
              onClick={() =>
                handleOpenTask(task)
              }
            >

              <div className="feedback-task-info">

                <p className="section-eyebrow">
                  TASK #{task.id}
                </p>

                <h2>
                  {task.title}
                </h2>

                <p>
                  Project: {task.project}
                </p>

                <p>
                  Intern: {task.intern}
                </p>

              </div>


              <div className="feedback-task-meta">

                <span>
                  {task.feedbacks.length}
                  {' '}
                  {task.feedbacks.length === 1
                    ? 'message'
                    : 'messages'}
                </span>

                <Button
                  onClick={(e) => {

                    e.stopPropagation()

                    handleOpenTask(task)

                  }}
                >
                  Open Feedback
                </Button>

              </div>

            </Card>

          ))}

        </div>

      )}


      {/* ==================================================
          CHAT MODAL
      ================================================== */}

      {selectedTask && (

        <div
          className="feedback-overlay"
          onClick={
            handleCloseTask
          }
        >

          <Card
            className="feedback-chat"
            onClick={(e) =>
              e.stopPropagation()
            }
          >


            {/* CHAT HEADER */}

            <div className="feedback-chat-header">

              <div>

                <p className="section-eyebrow">
                  TASK #{selectedTask.id}
                </p>

                <h2>
                  {selectedTask.title}
                </h2>

                <p>
                  {selectedTask.project}
                </p>

              </div>


              <button
                type="button"
                className="feedback-close"
                onClick={
                  handleCloseTask
                }
              >
                ×
              </button>

            </div>


            {/* CHAT */}

            <div className="feedback-messages">

              {selectedTask.feedbacks
                .sort(
                  (a, b) =>
                    new Date(a.date) -
                    new Date(b.date)
                )
                .map(feedback => {

                  const isSupervisor =
                    Number(
                      feedback.supervisor_id
                    ) ===
                    Number(user?.id)


                  return (

                    <div
                      key={feedback.id}
                      className={
                        `feedback-message ${
                          isSupervisor
                            ? 'feedback-message-supervisor'
                            : 'feedback-message-intern'
                        }`
                      }
                    >

                      <div className="feedback-message-header">

                        <strong>

                          {isSupervisor
                            ? 'You'
                            : feedback.supervisor?.user?.name ||
                              feedback.supervisor?.user?.email ||
                              'Supervisor'}

                        </strong>


                        <span>

                          {feedback.date
                            ? new Date(
                                feedback.date
                              ).toLocaleDateString()
                            : ''}

                        </span>

                      </div>


                      <p>
                        {feedback.comment}
                      </p>


                      <div className="feedback-rating">

                        {'★'.repeat(
                          Number(
                            feedback.rating
                          )
                        )}

                        {'☆'.repeat(
                          5 -
                          Number(
                            feedback.rating
                          )
                        )}

                      </div>

                    </div>

                  )

                })}

            </div>


            {/* ==================================================
                SEND MESSAGE - SUPERVISOR
            ================================================== */}

            {user?.role === 'SUPERVISOR' && (

              <form
                className="feedback-form"
                onSubmit={
                  handleSendFeedback
                }
              >

                <div className="feedback-form-rating">

                  <label>
                    Rating
                  </label>


                  <select
                    value={rating}
                    onChange={(e) =>
                      setRating(
                        Number(
                          e.target.value
                        )
                      )
                    }
                  >

                    <option value="1">
                      1 ★
                    </option>

                    <option value="2">
                      2 ★
                    </option>

                    <option value="3">
                      3 ★
                    </option>

                    <option value="4">
                      4 ★
                    </option>

                    <option value="5">
                      5 ★
                    </option>

                  </select>

                </div>


                <Input
                  type="text"
                  placeholder="Write feedback to the intern..."
                  value={comment}
                  onChange={(e) =>
                    setComment(
                      e.target.value
                    )
                  }
                />


                <div className="feedback-form-actions">

                  <Button
                    type="submit"
                    disabled={sending}
                  >

                    {sending
                      ? 'Sending...'
                      : 'Send Feedback'}

                  </Button>

                </div>

              </form>

            )}

          </Card>

        </div>

      )}

    </div>

  )

}


export default Feedback