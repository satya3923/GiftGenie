
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, Mail, Lock } from "lucide-react";
import AuthLayout from "../components/AuthLayout";

const API_URL = "http://127.0.0.1:5000/api/auth";

function Login() {
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");

  const [form, setForm] = useState({
    email: "",
    password: "",
    remember: false
  });

  const handleSubmit = async (e) => {
    e.preventDefault();

    setMessage("");
    setMessageType("");
    setLoading(true);

    try {
      const apiResponse = await fetch(`${API_URL}/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          email: form.email.trim().toLowerCase(),
          password: form.password
        })
      });

      const data = await apiResponse.json();

      if (!apiResponse.ok || !data.success) {
        throw new Error(data.message || "Login failed.");
      }

      // Store authentication details
      const storage = form.remember
        ? localStorage
        : sessionStorage;

      // Clear previous login details from both stores
      localStorage.removeItem("access_token");
      localStorage.removeItem("user");
      sessionStorage.removeItem("access_token");
      sessionStorage.removeItem("user");

      storage.setItem("access_token", data.access_token);
      storage.setItem("user", JSON.stringify(data.user));

      setMessage("Login successful! Welcome to GiftGenie 💗");
      setMessageType("success");

      // Redirect to dashboard
      setTimeout(() => {
        navigate("/dashboard");
      }, 800);

    } catch (error) {
      setMessage(
        error.message === "Failed to fetch"
          ? "Cannot connect to server. Please start your Flask backend."
          : error.message
      );

      setMessageType("error");

    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout subtitle="Your perfect gift is just a click away.">

      <div className="auth-heading">
        <span className="auth-mini-tag">WELCOME BACK 💗</span>
        <h2>Login to your account</h2>
        <p>We're happy to see you again!</p>
      </div>

      <form className="auth-form" onSubmit={handleSubmit}>

        <label>Email address</label>

        <div className="auth-input">
          <Mail size={19} />

          <input
            type="email"
            placeholder="Enter your email"
            value={form.email}
            onChange={(e) =>
              setForm({ ...form, email: e.target.value })
            }
            autoComplete="email"
            required
          />
        </div>

        <label>Password</label>

        <div className="auth-input">
          <Lock size={19} />

          <input
            type={showPassword ? "text" : "password"}
            placeholder="Enter your password"
            value={form.password}
            onChange={(e) =>
              setForm({ ...form, password: e.target.value })
            }
            autoComplete="current-password"
            required
          />

          <button
            type="button"
            className="password-toggle"
            onClick={() => setShowPassword(!showPassword)}
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword
              ? <EyeOff size={19} />
              : <Eye size={19} />
            }
          </button>
        </div>

        <div className="auth-options">

          <label className="remember-option">
            <input
              type="checkbox"
              checked={form.remember}
              onChange={(e) =>
                setForm({ ...form, remember: e.target.checked })
              }
            />
            Remember me
          </label>

          <Link to="/forgot-password">
            Forgot password?
          </Link>

        </div>

        <button
          className="auth-submit"
          type="submit"
          disabled={loading}
        >
          {loading ? "Logging in..." : "Login →"}
        </button>

        {message && (
          <p
            className="auth-feedback"
            role="alert"
            style={{
              color: messageType === "success" ? "#16834a" : "#d6336c"
            }}
          >
            {message}
          </p>
        )}

      </form>

      <div className="auth-switch">
        Don't have an account?
        <Link to="/signup"> Create an account</Link>
      </div>

    </AuthLayout>
  );
}

export default Login;
