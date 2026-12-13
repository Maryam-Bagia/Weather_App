// Shows an error in a red box. Renders nothing when there is no message.
function ErrorMessage({ message, onClose }) {
  if (!message) return null;
  return (
    <div className="error-box" role="alert">
      <span>{message}</span>
      {onClose && (
        <button className="link-button" onClick={onClose} aria-label="Dismiss error">
          Dismiss
        </button>
      )}
    </div>
  );
}

export default ErrorMessage;
