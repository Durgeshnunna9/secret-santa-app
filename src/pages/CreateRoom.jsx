import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'
import BackToDashboard from '../components/BackToDashboard'

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let code = ''
  for (let i = 0; i < 6; i += 1) {
    code += chars[Math.floor(Math.random() * chars.length)]
  }
  return `SANTA-${code}`
}

function CreateRoom() {
  const navigate = useNavigate()
  const [roomName, setRoomName] = useState('')
  const [giftBudget, setGiftBudget] = useState('')
  const [instructions, setInstructions] = useState('')
  const [adminParticipates, setAdminParticipates] = useState(true)
  const [questions, setQuestions] = useState([
    'What are 2–3 things on your wishlist?',
    'Any allergies, sizes, or things to avoid?',
  ])
  const [loading, setLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  function handleQuestionChange(index, value) {
    setQuestions((prev) =>
      prev.map((question, idx) => (idx === index ? value : question))
    )
  }

  function handleAddQuestion() {
    setQuestions((prev) => [...prev, ''])
  }

  function handleRemoveQuestion(index) {
    setQuestions((prev) => prev.filter((_, idx) => idx !== index))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setErrorMessage('')
    setLoading(true)

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser()

    if (userError || !user) {
      setErrorMessage('Could not verify your session. Please log in again.')
      setLoading(false)
      return
    }

    const roomCode = generateRoomCode()

    // 1. Insert the room
    const { data: room, error: roomError } = await supabase
      .from('rooms')
      .insert({
        room_name: roomName.trim(),
        room_code: roomCode,
        admin_id: user.id,
        gift_budget: giftBudget.trim(),
        instructions: instructions.trim(),
        admin_participates: adminParticipates,
      })
      .select()
      .single()

    if (roomError) {
      setErrorMessage(roomError.message)
      setLoading(false)
      return
    }

    // 2. Add admin to room_participants (role = 'admin')
    // Note: admin_participates on the room record controls whether they enter the draw
    const { error: participantError } = await supabase
      .from('room_participants')
      .insert({
        room_id: room.id,
        user_id: user.id,
        role: 'admin',
      })

    if (participantError) {
      setErrorMessage(participantError.message)
      setLoading(false)
      return
    }

    // 3. Save non-empty custom questions for this room
    const cleanedQuestions = questions
      .map((q) => q.trim())
      .filter((q) => q.length > 0)

    if (cleanedQuestions.length > 0) {
      const questionRows = cleanedQuestions.map((questionText) => ({
        room_id: room.id,
        question_text: questionText,
        question_type: 'text',
      }))

      const { error: questionsError } = await supabase
        .from('questions')
        .insert(questionRows)

      if (questionsError) {
        setErrorMessage(questionsError.message)
        setLoading(false)
        return
      }
    }

    setLoading(false)
    navigate('/dashboard')
  }

  return (
    <div className="app page-create-room">
      <main className="dashboard-page">
        

        <div className="auth-card" style={{ maxWidth: '640px', margin: '1rem auto' }}>
          <BackToDashboard />
          <h1 style={{marginTop:"30px"}}>Create a Secret Santa Room</h1>
          <p className="description">
            Set the rules, budget, and wishlist questions for your group.
          </p>

          <form onSubmit={handleSubmit}>
            <label htmlFor="roomName">Room Name *</label>
            <input
              id="roomName"
              type="text"
              placeholder="e.g., Product Team Secret Santa"
              value={roomName}
              onChange={(e) => setRoomName(e.target.value)}
              required
            />

            <label htmlFor="giftBudget">Gift Budget</label>
            <input
              id="giftBudget"
              type="text"
              placeholder="e.g., ₹500 – ₹1,000 or $25 max"
              value={giftBudget}
              onChange={(e) => setGiftBudget(e.target.value)}
            />

            <label htmlFor="instructions">Event Instructions</label>
            <textarea
              id="instructions"
              rows={3}
              placeholder="Share gift exchange date, delivery rules, or fun hints..."
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
            />

            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={adminParticipates}
                onChange={(e) => setAdminParticipates(e.target.checked)}
              />
              <span>
                Include me (the admin) in the Secret Santa draw
              </span>
            </label>

            <div className="questions-builder">
              <label>Wishlist Questions for Participants</label>
              {questions.map((question, index) => (
                <div key={index} className="question-row">
                  <input
                    type="text"
                    placeholder={`Question ${index + 1}`}
                    value={question}
                    onChange={(e) => handleQuestionChange(index, e.target.value)}
                  />
                  {questions.length > 1 && (
                    <button
                      type="button"
                      className="login-button"
                      onClick={() => handleRemoveQuestion(index)}
                    >
                      Remove
                    </button>
                  )}
                </div>
              ))}

              <button
                type="button"
                className="secondary-button"
                onClick={handleAddQuestion}
              >
                + Add Another Question
              </button>
            </div>

            {errorMessage && (
              <p className="form-error" role="alert">
                {errorMessage}
              </p>
            )}

            <button type="submit" className="primary-button" disabled={loading}>
              {loading ? 'Creating Room...' : 'Create Room'}
            </button>
          </form>
        </div>
      </main>
    </div>
  )
}

export default CreateRoom