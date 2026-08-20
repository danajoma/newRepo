function Dialog({ open, title, children, onClose }) {
  if (!open) {
    return null
  }

  return (
    <div className="dialog-overlay">
      <div className="dialog">
        <h2>{title}</h2>

        <div>
          {children}
        </div>

        <button onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  )
}

export default Dialog