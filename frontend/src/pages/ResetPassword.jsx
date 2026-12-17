
import { useState } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { Lock, Eye, EyeOff } from "lucide-react";
import AuthLayout from "../components/AuthLayout";

const API_URL = "http://127.0.0.1:5000/api/auth";

function ResetPassword() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const token = searchParams.get("token");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();

    setMessage("");

    if (!token) {
      setMessage("Reset token is missing. Request a new reset link.");
      return;
    }

    if (password.length < 8) {
      setMessage("Password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setMessage("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const apiResponse = await fetch(
        `${API_URL}/reset-password`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            token: token,
            new_password: password
          })
        }
      );

      const data = await apiResponse.json();

      if (!apiResponse.ok || !data.success) {
        throw new Error(data.message || "Password reset failed.");
      }

      setMessage("Password updated successfully! 💗");

      setTimeout(() => {
        navigate("/login");
      }, 1500);

    } catch (error) {
      setMessage(
        error.message === "Failed to fetch"
          ? "Cannot connect to Flask backend."
          : error.message
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout subtitle="Your perfect gift is just a click away.">

      <div className="auth-heading">
        <span className="auth-mini-tag">SECURE YOUR ACCOUNT 💗</span>
        <h2>Reset password</h2>
        <p>Create a new password for your GiftGenie account.</p>
      </div>

      <form className="auth-form" onSubmit={handleSubmit}>

        <label>New password</label>

        <div className="auth-input">
          <Lock size={19}/>

          <input
            type={showPassword ? "text" : "password"}
            placeholder="Enter new password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={8}
            required
          />

          <button
            type="button"
            className="password-toggle"
            onClick={() => setShowPassword(!showPassword)}
          >
            {showPassword ? <EyeOff size={19}/> : <Eye size={19}/>}
          </button>
        </div>

        <label>Confirm new password</label>

        <div className="auth-input">
          <Lock size={19}/>

          <input
            type={showConfirm ? "text" : "password"}
            placeholder="Confirm new password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
          />

          <button
            type="button"
            className="password-toggle"
            onClick={() => setShowConfirm(!showConfirm)}
          >
            {showConfirm ? <EyeOff size={19}/> : <Eye size={19}/>}
          </button>
        </div>

        <button
          className="auth-submit"
          type="submit"
          disabled={loading}
        >
          {loading ? "Updating..." : "Update Password →"}
        </button>

        {message && (
          <p className="auth-feedback" role="alert">
            {message}
          </p>
        )}

      </form>

      <div className="auth-switch">
        <Link to="/login">← Back to Login</Link>
      </div>

    </AuthLayout>
  );
}

export default ResetPassword;
