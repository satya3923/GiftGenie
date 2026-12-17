
import { useState } from "react";
import { Link } from "react-router-dom";
import AuthLayout from "../components/AuthLayout";
import "./AuthPages.css";

const API_URL = "http://127.0.0.1:5000/api/auth";

function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();

    setMessage("");
    setError("");

    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }

    try {
      setLoading(true);

      const res = await fetch(`${API_URL}/forgot-password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(
          data.message || "Unable to send reset email."
        );
      }

      setMessage("Password reset email sent successfully!");
    } catch (err) {
      setError(
        err.message || "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout subtitle="Join GiftGenie and make gifting special.">

      <div className="auth-form">

        <h2>Forgot password?</h2>

        <p className="auth-description">
          Don't worry! Enter your registered email address
          and we'll help you reset your password.
        </p>

        <form onSubmit={handleSubmit}>

          <div className="input-group">

            <label htmlFor="email">Email address</label>

            <div className="input-wrapper">
              <span className="input-icon">✉</span>

              <input
                id="email"
                type="email"
                placeholder="Enter your registered email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setMessage("");
                  setError("");
                }}
                required
              />
            </div>

          </div>

          <button
            type="submit"
            className="auth-submit-btn"
            disabled={loading}
          >
            {loading ? "Sending..." : "Send Reset Link →"}
          </button>

        </form>

        {message && (
          <div className="auth-success-message">
            {message}
          </div>
        )}

        {error && (
          <div className="auth-error-message">
            {error}
          </div>
        )}

        <div className="auth-links">
          <Link to="/login">← Back to Login</Link>
        </div>

      </div>

    </AuthLayout>
  );
}

export default ForgotPassword;
