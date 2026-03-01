import { useState } from "react"
import KisanChatbot from "./KisanChatbot"
import "./FloatingChatbot.css"

export default function FloatingChatbot() {
  const [open, setOpen] = useState(false)

  return (
    <>
      {open && (
        <div className="kc-floating-window">
          <KisanChatbot />
        </div>
      )}

      <button
        className="kc-floating-button"
        onClick={() => setOpen(!open)}
      >
        💬
      </button>
    </>
  )
}