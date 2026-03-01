import { useState, useRef } from "react"
import "./KisanChatbot.css"

export default function KisanChatbot() {
  const [messages, setMessages] = useState([
    { text: "Hello 👋 I'm KisanCare AI. How can I help you today?", bot: true }
  ])
  const [input, setInput] = useState("")
  const [typing, setTyping] = useState(false)
  const [selectedImage, setSelectedImage] = useState(null)
  const recognitionRef = useRef(null)
  const fileInputRef = useRef(null)

  const speak = (text) => {
    const speech = new SpeechSynthesisUtterance(text)
    speech.lang = "en-IN"
    window.speechSynthesis.speak(speech)
  }

  const sendMessage = async () => {
    if (!input.trim() && !selectedImage) return

    const userMessage = { text: input || "📷 [Image uploaded]", bot: false }
    setMessages(prev => [...prev, userMessage])
    setTyping(true)

    try {
      let response, data

      if (selectedImage) {
        const formData = new FormData()
        formData.append('image', selectedImage)
        if (input) formData.append('question', input)

        response = await fetch("http://localhost:5001/image", {
          method: "POST",
          body: formData
        })
        
        data = await response.json()
        console.log('Image API Response:', data)  // Debug log
        
        // Handle both 'reply' and 'error' fields
        const replyText = data.reply || data.error || "No response from AI"
        setMessages(prev => [...prev, { text: replyText, bot: true }])
      } else {
        response = await fetch("http://localhost:5001/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: input })
        })
        
        data = await response.json()
        console.log('Chat API Response:', data)  // Debug log
        
        const replyText = data.reply || "No response from AI"
        setMessages(prev => [...prev, { text: replyText, bot: true }])
      }
    } catch (error) {
      console.error("Frontend error:", error)
      setMessages(prev => [
        ...prev,
        { text: "⚠️ Cannot connect to AI server. Make sure Flask backend is running on port 5001", bot: true }
      ])
    }

    setTyping(false)
    setInput("")
    setSelectedImage(null)
  }

  const startListening = () => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition

    if (!SpeechRecognition) {
      alert("Speech recognition not supported in this browser")
      return
    }

    recognitionRef.current = new SpeechRecognition()
    recognitionRef.current.lang = "en-IN"
    recognitionRef.current.start()

    recognitionRef.current.onresult = event => {
      const transcript = event.results[0][0].transcript
      setInput(transcript)
    }
  }

  const handleImageSelect = (e) => {
    const file = e.target.files[0]
    if (file) {
      setSelectedImage(file)
      setMessages(prev => [...prev, { text: `📷 Image selected: ${file.name}`, bot: false }])
    }
  }

  return (
    <div className="kc-chat-container">
      <div className="kc-chat-header">
        <h3>KisanCare AI Assistant</h3>
        <span className="kc-status">● Online</span>
      </div>

      <div className="kc-chat-body">
        {messages.map((msg, i) => (
          <div key={i} className={`kc-message ${msg.bot ? "bot" : "user"}`}>
            {msg.text}
          </div>
        ))}

        {typing && <div className="kc-message bot">replying...</div>}
      </div>

      <div className="kc-chat-input">
        <input
          type="text"
          placeholder="Type or speak your question..."
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === "Enter" && sendMessage()}
        />

        <input
          type="file"
          ref={fileInputRef}
          accept="image/*"
          onChange={handleImageSelect}
          style={{ display: 'none' }}
        />
        <button onClick={() => fileInputRef.current?.click()} title="Upload image">📷</button>
        <button onClick={startListening} title="Voice input">🎤</button>
        <button onClick={sendMessage}>Send</button>
      </div>
    </div>
  )
}
