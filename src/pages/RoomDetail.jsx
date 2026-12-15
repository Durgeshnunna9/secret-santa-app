import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { supabase } from '../lib/supabaseClient'
import GumballMachine3D from '../components/GumballMachine3D'
import BackToDashboard from '../components/BackToDashboard'

const cardTransition = {
  type: 'spring',
  stiffness: 340,
  damping: 28,
}

function RoomDetail() {
  const { roomId } = useParams()
  const [userId, setUserId] = useState(null)
  const [room, setRoom] = useState(null)
  const [questions, setQuestions] = useState([])
  const [answers, setAnswers] = useState({})
  const [hasSubmittedWishlist, setHasSubmittedWishlist] = useState(false)
  const [isWishlistCollapsed, setIsWishlistCollapsed] = useState(false)

  const [incomingBallTick, setIncomingBallTick] = useState(0)
  
  // Pop-up modal draft state for editing answers
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [draftAnswers, setDraftAnswers] = useState({})

  // Admin state
  const [participants, setParticipants] = useState([])
  const [completedUserIds, setCompletedUserIds] = useState(new Set())
  const [viewMode, setViewMode] = useState('participant') // 'admin' | 'participant'
  const [showCloseReview, setShowCloseReview] = useState(false)
  const [closingRoom, setClosingRoom] = useState(false)

  // Gumball / assignment state
  const [assignmentData, setAssignmentData] = useState(null)
  const [revealing, setRevealing] = useState(false)

  // UI feedback state
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  useEffect(() => {
    async function loadRoomData() {
      setLoading(true)
      setErrorMessage('')

      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) return
      setUserId(user.id)

      // 1. Fetch room details
      const { data: roomData, error: roomError } = await supabase
        .from('rooms')
        .select('*')
        .eq('id', roomId)
        .single()

      if (roomError || !roomData) {
        setErrorMessage('Could not load this room or you do not have access.')
        setLoading(false)
        return
      }
      setRoom(roomData)

      const userIsAdmin = roomData.admin_id === user.id
      setViewMode(userIsAdmin ? 'admin' : 'participant')

      // 2. Fetch custom questions for this specific room
      const { data: questionsData, error: questionsError } = await supabase
        .from('questions')
        .select('id, question_text, question_type')
        .eq('room_id', roomId)

      if (questionsError) {
        setErrorMessage(questionsError.message)
      } else {
        setQuestions(questionsData || [])
      }

      // 3. Fetch this user's existing answers for THIS room only
      const { data: myAnswersData } = await supabase
        .from('wishlist_answers')
        .select('question_id, answer')
        .eq('room_id', roomId)
        .eq('participant_id', user.id)

      if (myAnswersData && myAnswersData.length > 0) {
        const answerMap = {}
        let anyNonEmpty = false
        myAnswersData.forEach((row) => {
          answerMap[row.question_id] = row.answer
          if (row.answer && row.answer.trim().length > 0) {
            anyNonEmpty = true
          }
        })
        setAnswers(answerMap)
        if (anyNonEmpty) {
          setHasSubmittedWishlist(true)
          setIsWishlistCollapsed(true)
        }
      }

      // 4. If current user is the room admin, load participant list & readiness
      if (userIsAdmin) {
        const { data: memberRows } = await supabase
          .from('room_participants')
          .select(`
            user_id,
            role,
            joined_at,
            profiles (
              full_name,
              email
            )
          `)
          .eq('room_id', roomId)
          .order('joined_at', { ascending: true })

        if (memberRows) {
          setParticipants(memberRows)
        }

        const { data: allRoomAnswers } = await supabase
          .from('wishlist_answers')
          .select('participant_id, answer')
          .eq('room_id', roomId)

        if (allRoomAnswers) {
          const answeredUsers = new Set(
            allRoomAnswers
              .filter((row) => row.answer && row.answer.trim().length > 0)
              .map((row) => row.participant_id)
          )
          setCompletedUserIds(answeredUsers)
        }
      }

      // 5. If room is already closed and user participates, check if already revealed
      const userParticipates = !userIsAdmin || roomData.admin_participates
      if (roomData.registration_status === 'closed' && userParticipates) {
        const { data: assignRes } = await supabase.rpc(
          'get_or_reveal_my_assignment',
          {
            target_room_id: roomId,
            should_reveal: false,
          }
        )
        if (assignRes) {
          setAssignmentData(assignRes)
        }
      }

      setLoading(false)
    }

    loadRoomData()
  }, [roomId])

  useEffect(() => {
    if (!isEditModalOpen) return

    function handleKeyDown(event) {
      if (event.key === 'Escape' && !saving) {
        setIsEditModalOpen(false)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isEditModalOpen, saving])

  function handleAnswerChange(questionId, value) {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: value,
    }))
  }

  function openEditModal() {
    setDraftAnswers({ ...answers })
    setIsEditModalOpen(true)
  }

  function handleDraftChange(questionId, value) {
    setDraftAnswers((prev) => ({
      ...prev,
      [questionId]: value,
    }))
  }

  async function upsertAnswersToSupabase(answerSource) {
    const rowsToUpsert = questions.map((q) => ({
      room_id: roomId,
      participant_id: userId,
      question_id: q.id,
      answer: (answerSource[q.id] || '').trim(),
    }))

    return supabase.from('wishlist_answers').upsert(rowsToUpsert, {
      onConflict: 'room_id,participant_id,question_id',
    })
  }

  async function handleSaveWishlist(event) {
    event.preventDefault()
    if (saving) return

    setErrorMessage('')
    setSuccessMessage('')
    setSaving(true)

    const { error } = await upsertAnswersToSupabase(answers)

    setSaving(false)

    if (error) {
      setErrorMessage(error.message)
      return
    }
    setIncomingBallTick((tick) => tick + 1)

    setHasSubmittedWishlist(true)
    setIsWishlistCollapsed(true)
    setSuccessMessage(
      'Wishlist saved and collapsed! Click the edit icon anytime to update.'
    )
    setCompletedUserIds((prev) => new Set(prev).add(userId))
  }

  async function handleSaveModalEdits(event) {
    event.preventDefault()
    if (saving) return

    setErrorMessage('')
    setSuccessMessage('')
    setSaving(true)

    const { error } = await upsertAnswersToSupabase(draftAnswers)

    setSaving(false)

    if (error) {
      setErrorMessage(error.message)
      return
    }

    setIncomingBallTick((tick) => tick + 1)

    setAnswers({ ...draftAnswers })
    setHasSubmittedWishlist(true)
    setIsWishlistCollapsed(true)
    setIsEditModalOpen(false)
    setSuccessMessage('Your wishlist updates have been saved!')
    setCompletedUserIds((prev) => new Set(prev).add(userId))
  }

  async function handleRevealAssignment() {
    setErrorMessage('')
    setRevealing(true)

    const { data, error } = await supabase.rpc('get_or_reveal_my_assignment', {
      target_room_id: roomId,
      should_reveal: true,
    })

    setRevealing(false)

    if (error) {
      setErrorMessage(error.message)
      return
    }

    setAssignmentData(data)
  }

  async function handleConfirmCloseRegistration() {
    if (closingRoom) return

    setErrorMessage('')
    setSuccessMessage('')
    setClosingRoom(true)

    const { error } = await supabase.rpc('close_registration_and_assign', {
      target_room_id: roomId,
    })

    setClosingRoom(false)

    if (error) {
      setErrorMessage(error.message)
      return
    }

    setShowCloseReview(false)
    setRoom((prev) => ({
      ...prev,
      registration_status: 'closed',
    }))
    setSuccessMessage(
      'Registration is permanently closed and Secret Santa assignments have been generated!'
    )
  }

  if (loading) {
    return (
      <main className="dashboard-page">
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: [0.45, 1, 0.45] }}
          transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
        >
          Opening room...
        </motion.p>
      </main>
    )
  }

  if (!room) {
    return (
      <main className="dashboard-page">
        <Link to="/dashboard" className="back-link">
          ← Back to Dashboard
        </Link>
        <p className="form-error">{errorMessage || 'Room not found.'}</p>
      </main>
    )
  }

  const isAdmin = room.admin_id === userId
  const isParticipating = !isAdmin || room.admin_participates
  const isOpen = room.registration_status === 'open'
  const activeRoleView = isAdmin ? viewMode : 'participant'

  const drawParticipants = participants.filter(
    (p) => p.role !== 'admin' || room.admin_participates
  )

  return (
    <main className="dashboard-page page-room-detail">
      

      <motion.header
        className="dashboard-header"
        style={{ marginTop: '1rem' }}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={cardTransition}
      >
        
        <div>
          <BackToDashboard />
          
          <h1 style={{marginTop:'50px'}}>{room.room_name}</h1>
          <p>
            <strong>Invite Code:</strong> {room.room_code} &bull;{' '}
            <strong>Status:</strong>{' '}
            {isOpen ? 'Registration Open' : 'Registration Closed'}
          </p>
        </div>

        {isAdmin && (
          <div
            className="view-switcher view-switcher-animated"
            role="group"
            aria-label="Switch page view"
          >
            <button
              type="button"
              className={`view-tab-btn ${
                viewMode === 'admin' ? 'is-active' : ''
              }`}
              onClick={() => setViewMode('admin')}
            >
              {viewMode === 'admin' && (
                <motion.span
                  layoutId="roomViewTabIndicator"
                  className="view-tab-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                />
              )}
              <span className="view-tab-label">View as Admin</span>
            </button>

            <button
              type="button"
              className={`view-tab-btn ${
                viewMode === 'participant' ? 'is-active' : ''
              }`}
              onClick={() => setViewMode('participant')}
            >
              {viewMode === 'participant' && (
                <motion.span
                  layoutId="roomViewTabIndicator"
                  className="view-tab-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                />
              )}
              <span className="view-tab-label">View as Participant</span>
            </button>
          </div>
        )}
      </motion.header>

      {/* Room Rules & Budget */}
      <motion.section
        className="room-card"
        style={{ marginBottom: '1.5rem' }}
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...cardTransition, delay: 0.05 }}
      >
        <h2>Event Details</h2>
        <p>
          <strong>Gift Budget:</strong>{' '}
          {room.gift_budget || 'No specific budget set'}
        </p>
        <p>
          <strong>Instructions:</strong>{' '}
          {room.instructions || 'No special instructions provided.'}
        </p>
      </motion.section>

      <AnimatePresence mode="wait">
        {errorMessage && (
          <motion.p
            key="room-error"
            className="form-error"
            role="alert"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
          >
            {errorMessage}
          </motion.p>
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait">
        {successMessage && (
          <motion.p
            key="room-success"
            className="form-success"
            role="status"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
          >
            {successMessage}
          </motion.p>
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait">
        {/* PARTICIPANT VIEW */}
        {activeRoleView === 'participant' && (
          <motion.div
            key="participant-view"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
          >
            {isParticipating ? (
              <GumballMachine3D
                registrationStatus={room.registration_status}
                assignmentData={assignmentData}
                revealing={revealing}
                onReveal={handleRevealAssignment}
                incomingBallTick={incomingBallTick}
              />
            ) : (
              <section className="room-card" style={{ marginBottom: '1.5rem' }}>
                <h2>Organizer Mode</h2>
                <p>
                  You created this room as an organizer only and are excluded
                  from the gift draw.
                </p>
              </section>
            )}

            {isParticipating && (
              <section className="room-card" style={{ marginTop: '1.5rem' }}>
                <div className="wishlist-header-row">
                  <div>
                    <h2>Your Wishlist for This Room</h2>
                    <p style={{ marginBottom: 0 }}>
                      {hasSubmittedWishlist
                        ? 'Submitted and collapsed to keep things neat.'
                        : isOpen
                        ? 'Answer these questions to help your Secret Santa pick the right gift.'
                        : 'Registration is closed, so wishlists are locked.'}
                    </p>
                  </div>

                  {hasSubmittedWishlist && isOpen && (
                    <motion.button
                      type="button"
                      className="icon-edit-button"
                      onClick={openEditModal}
                      title="Edit your wishlist answers"
                      aria-label="Edit wishlist"
                      whileHover={{ scale: 1.04, y: -1 }}
                      whileTap={{ scale: 0.96 }}
                    >
                      ✏️ Edit
                    </motion.button>
                  )}
                </div>

                {questions.length === 0 ? (
                  <p style={{ marginTop: '1rem' }}>
                    The admin did not add custom wishlist questions for this room.
                  </p>
                ) : (
                  <AnimatePresence mode="wait">
                    {isWishlistCollapsed ? (
                      <motion.div
                        key="collapsed-wishlist"
                        className="collapsed-summary"
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.2 }}
                      >
                        <span>
                          ✓ {questions.length} wishlist question(s) answered for{' '}
                          <strong>{room.room_name}</strong>.
                        </span>
                      </motion.div>
                    ) : (
                      <motion.form
                        key="expanded-wishlist"
                        onSubmit={handleSaveWishlist}
                        className="wishlist-form"
                        style={{ marginTop: '1rem' }}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.22 }}
                      >
                        {questions.map((question) => (
                          <div key={question.id} className="wishlist-field">
                            <label htmlFor={`q-${question.id}`}>
                              {question.question_text}
                            </label>
                            <textarea
                              id={`q-${question.id}`}
                              rows={2}
                              placeholder="Write your answer here..."
                              value={answers[question.id] || ''}
                              onChange={(e) =>
                                handleAnswerChange(question.id, e.target.value)
                              }
                              disabled={!isOpen}
                              required
                            />
                          </div>
                        ))}

                        {isOpen && (
                          <motion.button
                            type="submit"
                            className="primary-button"
                            disabled={saving}
                            whileHover={saving ? undefined : { scale: 1.015, y: -1 }}
                            whileTap={saving ? undefined : { scale: 0.98 }}
                          >
                            {saving ? 'Saving Wishlist...' : 'Save Wishlist'}
                          </motion.button>
                        )}
                      </motion.form>
                    )}
                  </AnimatePresence>
                )}
              </section>
            )}
          </motion.div>
        )}

        {/* ADMIN VIEW */}
        {activeRoleView === 'admin' && isAdmin && (
          <motion.div
            key="admin-view"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
          >
            <section className="room-card">
              <h2>
                Participants &amp; Wishlist Status ({drawParticipants.length})
              </h2>
              <p style={{ marginBottom: '1rem' }}>
                Admin participation:{' '}
                <strong>
                  {room.admin_participates ? 'Included' : 'Excluded'}
                </strong>
              </p>

              {drawParticipants.length === 0 ? (
                <p>
                  No participants in the draw yet. Share code: {room.room_code}
                </p>
              ) : (
                <ul className="participant-list">
                  {drawParticipants.map((member, index) => {
                    const name =
                      member.profiles?.full_name ||
                      member.profiles?.email ||
                      'Participant'
                    const hasAnswered = completedUserIds.has(member.user_id)

                    return (
                      <motion.li
                        key={member.user_id}
                        className="participant-item"
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.2, delay: index * 0.03 }}
                      >
                        <span>
                          {name} {member.role === 'admin' ? '(Admin)' : ''}
                        </span>
                        <span
                          className={
                            hasAnswered ? 'badge-ready' : 'badge-pending'
                          }
                        >
                          {hasAnswered
                            ? 'Submitted wishlist'
                            : 'Not submitted yet'}
                        </span>
                      </motion.li>
                    )
                  })}
                </ul>
              )}

              {isOpen && (
                <div
                  style={{
                    marginTop: '1.5rem',
                    borderTop: '1px solid var(--border-warm)',
                    paddingTop: '1.25rem',
                  }}
                >
                  <AnimatePresence mode="wait">
                    {!showCloseReview ? (
                      <motion.button
                        key="open-close-review"
                        type="button"
                        className="primary-button"
                        onClick={() => setShowCloseReview(true)}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        whileHover={{ scale: 1.015, y: -1 }}
                        whileTap={{ scale: 0.98 }}
                      >
                        Close Registration &amp; Generate Assignments
                      </motion.button>
                    ) : (
                      <motion.div
                        key="close-review-box"
                        className="review-box"
                        initial={{ opacity: 0, y: 10, scale: 0.99 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -8, scale: 0.99 }}
                        transition={cardTransition}
                      >
                        <h3>Final Review Before Closing Registration</h3>
                        <p>
                          Please verify everything carefully before confirming:
                        </p>
                        <ul>
                          <li>
                            <strong>Total participants in draw:</strong>{' '}
                            {drawParticipants.length}{' '}
                            {drawParticipants.length < 2 &&
                              '(Need at least 2 participants!)'}
                          </li>
                          <li>
                            <strong>Admin participating:</strong>{' '}
                            {room.admin_participates
                              ? 'Yes'
                              : 'No (Organizer only)'}
                          </li>
                          <li>
                            <strong>Wishlists submitted:</strong>{' '}
                            {
                              drawParticipants.filter((p) =>
                                completedUserIds.has(p.user_id)
                              ).length
                            }{' '}
                            of {drawParticipants.length} participants
                          </li>
                          <li>
                            <strong>Budget &amp; Instructions:</strong>{' '}
                            {room.gift_budget || 'None'} —{' '}
                            {room.instructions || 'No instructions'}
                          </li>
                        </ul>

                        <p className="form-error">
                          <strong>Permanent Action:</strong> Once closed, no new
                          participants can join, wishlists and settings are
                          locked, and registration cannot be reopened.
                        </p>

                        <div className="dashboard-actions">
                          <motion.button
                            type="button"
                            className="primary-button"
                            onClick={handleConfirmCloseRegistration}
                            disabled={
                              closingRoom || drawParticipants.length < 2
                            }
                            whileHover={
                              closingRoom || drawParticipants.length < 2
                                ? undefined
                                : { scale: 1.015, y: -1 }
                            }
                            whileTap={
                              closingRoom || drawParticipants.length < 2
                                ? undefined
                                : { scale: 0.98 }
                            }
                          >
                            {closingRoom
                              ? 'Generating Assignments...'
                              : 'Confirm & Close Permanently'}
                          </motion.button>
                          <button
                            type="button"
                            className="login-button"
                            onClick={() => setShowCloseReview(false)}
                            disabled={closingRoom}
                          >
                            Cancel
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}
            </section>
          </motion.div>
        )}
      </AnimatePresence>

      {/* POP-UP MODAL FOR EDITING WISHLIST ANSWERS */}
      <AnimatePresence>
        {isEditModalOpen && (
          <motion.div
            className="modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-wishlist-title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => {
              if (e.target === e.currentTarget && !saving) {
                setIsEditModalOpen(false)
              }
            }}
          >
            <motion.div
              className="modal-card"
              initial={{ opacity: 0, y: 18, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.96 }}
              transition={cardTransition}
            >
              <div className="wishlist-header-row">
                <h3 id="edit-wishlist-title" style={{ margin: 0 }}>
                  Edit Your Wishlist
                </h3>
                <button
                  type="button"
                  className="login-button"
                  onClick={() => setIsEditModalOpen(false)}
                  disabled={saving}
                >
                  ✕
                </button>
              </div>

              <form
                onSubmit={handleSaveModalEdits}
                className="wishlist-form"
                style={{ marginTop: '1rem' }}
              >
                {questions.map((question) => (
                  <div key={question.id} className="wishlist-field">
                    <label htmlFor={`modal-q-${question.id}`}>
                      {question.question_text}
                    </label>
                    <textarea
                      id={`modal-q-${question.id}`}
                      rows={3}
                      value={draftAnswers[question.id] || ''}
                      onChange={(e) =>
                        handleDraftChange(question.id, e.target.value)
                      }
                      required
                    />
                  </div>
                ))}

                <div className="dashboard-actions">
                  <motion.button
                    type="submit"
                    className="primary-button"
                    disabled={saving}
                    whileHover={saving ? undefined : { scale: 1.015, y: -1 }}
                    whileTap={saving ? undefined : { scale: 0.98 }}
                  >
                    {saving ? 'Saving...' : 'Save Changes'}
                  </motion.button>
                  <button
                    type="button"
                    className="login-button"
                    onClick={() => setIsEditModalOpen(false)}
                    disabled={saving}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  )
}

export default RoomDetail