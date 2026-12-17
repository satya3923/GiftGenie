
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, User, Mail, Lock, Phone } from "lucide-react";
import AuthLayout from "../components/AuthLayout";

const API_URL = "http://127.0.0.1:5000/api/auth";

function Signup() {
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: ""
  });

  const updateField = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });

    setMessage("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setMessage("");
    setMessageType("");

    if (form.password.length < 8) {
      setMessage("Password must contain at least 8 characters.");
      setMessageType("error");
      return;
    }

    if (form.password !== form.confirmPassword) {
      setMessage("Passwords do not match.");
      setMessageType("error");
      return;
    }

    if (!/^[0-9]{10}$/.test(form.phone)) {
      setMessage("Enter a valid 10-digit phone number.");
      setMessageType("error");
      return;
    }

    setLoading(true);

    try {
      const apiResponse = await fetch(`${API_URL}/signup`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          full_name: form.name.trim(),
          email: form.email.trim().toLowerCase(),
          phone: form.phone.trim(),
          password: form.password
        })
      });

      const data = await apiResponse.json();

      if (!apiResponse.ok || !data.success) {
        throw new Error(data.message || "Registration failed.");
      }

      setMessage("Account created successfully! Welcome to GiftGenie 💗");
      setMessageType("success");

      // Clear the form after successful registration
      setForm({
        name: "",
        email: "",
        phone: "",
        password: "",
        confirmPassword: ""
      });

      // Redirect to login
      setTimeout(() => {
        navigate("/login");
      }, 1500);

    } catch (error) {
      setMessage(
        error.message === "Failed to fetch"
          ? "Cannot connect to server. Please start Flask backend."
          : error.message
      );

      setMessageType("error");

    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout subtitle="Join GiftGenie and make gifting special.">

      <div className="auth-heading">
        <span className="auth-mini-tag">JOIN OUR FAMILY 🎀</span>
        <h2>Create your account</h2>
        <p>Let's make gifting more meaningful!</p>
      </div>

      <form className="auth-form signup-form" onSubmit={handleSubmit}>

        <label>Full name</label>

        <div className="auth-input">
          <User size={19}/>

          <input
            name="name"
            placeholder="Enter your full name"
            value={form.name}
            onChange={updateField}
            autoComplete="name"
            required
          />
        </div>

        <label>Email address</label>

        <div className="auth-input">
          <Mail size={19}/>

          <input
            name="email"
            type="email"
            placeholder="Enter your email"
            value={form.email}
            onChange={updateField}
            autoComplete="email"
            required
          />
        </div>

        <label>Phone number</label>

        <div className="auth-input">
          <Phone size={19}/>

          <input
            name="phone"
            type="tel"
            placeholder="10-digit mobile number"
            value={form.phone}
            onChange={updateField}
            pattern="[0-9]{10}"
            maxLength={10}
            required
          />
        </div>

        <label>Password</label>

        <div className="auth-input">
          <Lock size={19}/>

          <input
            name="password"
            type={showPassword ? "text" : "password"}
            placeholder="Minimum 8 characters"
            value={form.password}
            onChange={updateField}
            minLength={8}
            autoComplete="new-password"
            required
          />

          <button
            type="button"
            className="password-toggle"
            onClick={() => setShowPassword(!showPassword)}
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword
              ? <EyeOff size={19}/>
              : <Eye size={19}/>
            }
          </button>
        </div>

        <label>Confirm password</label>

        <div className="auth-input">
          <Lock size={19}/>

          <input
            name="confirmPassword"
            type={showConfirm ? "text" : "password"}
            placeholder="Re-enter your password"
            value={form.confirmPassword}
            onChange={updateField}
            autoComplete="new-password"
            required
          />

          <button
            type="button"
            className="password-toggle"
            onClick={() => setShowConfirm(!showConfirm)}
            aria-label={showConfirm ? "Hide password" : "Show password"}
          >
            {showConfirm
              ? <EyeOff size={19}/>
              : <Eye size={19}/>
            }
          </button>
        </div>

        <button
          className="auth-submit"
          type="submit"
          disabled={loading}
        >
          {loading ? "Creating Account..." : "Create Account →"}
        </button>

        {message && (
          <p
            className="auth-feedback"
            role="alert"
            style={{
              color: messageType === "success"
                ? "#16834a"
                : "#d6336c"
            }}
          >
            {message}
          </p>
        )}

      </form>

      <div className="auth-switch">
        Already have an account?
        <Link to="/login"> Login</Link>
      </div>

    </AuthLayout>
  );
}

export default Signup;
