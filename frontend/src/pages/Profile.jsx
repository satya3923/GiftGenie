
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  UserRound,
  Mail,
  Phone,
  CalendarDays,
  Heart,
  Gift,
  Pencil,
  Save,
  X,
  LogOut,
  ShieldCheck,
  ArrowLeft,
  Camera
} from "lucide-react";
import "./Profile.css";

const API_URL = "http://127.0.0.1:5000/api";

function getToken() {
  return (
    localStorage.getItem("access_token") ||
    sessionStorage.getItem("access_token")
  );
}

function Profile() {
  const [profile, setProfile] = useState({
    full_name: "",
    email: "",
    phone: "",
    role: "",
    user_id: "",
    created_at: ""
  });

  const [formData, setFormData] = useState({
    full_name: "",
    phone: ""
  });

  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const token = getToken();

  const loadProfile = async () => {
    if (!token) {
      setError("Please log in to view your profile.");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/profile`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load profile.");
      }

      setProfile(data.profile);

      setFormData({
        full_name: data.profile.full_name || "",
        phone: data.profile.phone || ""
      });

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  const handleSave = async (event) => {
    event.preventDefault();

    if (!formData.full_name.trim() || !formData.phone.trim()) {
      setError("Please enter your name and phone number.");
      return;
    }

    if (formData.phone.length > 15) {
      setError("Phone number cannot exceed 15 characters.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setMessage("");

      const response = await fetch(`${API_URL}/profile`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          full_name: formData.full_name.trim(),
          phone: formData.phone.trim()
        })
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to update profile.");
      }

      setProfile(data.profile);
      setFormData({
        full_name: data.profile.full_name || "",
        phone: data.profile.phone || ""
      });

      setEditing(false);
      setMessage("Your profile has been updated successfully!");

    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const cancelEditing = () => {
    setFormData({
      full_name: profile.full_name || "",
      phone: profile.phone || ""
    });

    setEditing(false);
    setError("");
    setMessage("");
  };

  const joinedDate = profile.created_at
    ? new Date(profile.created_at).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric"
      })
    : "Not available";

  const initials = profile.full_name
    ? profile.full_name
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0].toUpperCase())
        .join("")
    : "GG";

  if (loading) {
    return (
      <div className="profile-loading">
        <div className="profile-spinner"></div>
        <p>Loading your profile...</p>
      </div>
    );
  }

  if (error && !profile.user_id) {
    return (
      <div className="profile-error-page">
        <UserRound size={45} />
        <h2>Unable to load your profile</h2>
        <p>{error}</p>
        <Link to="/login" className="profile-primary-link">
          Go to Login
        </Link>
      </div>
    );
  }

  return (
    <div className="profile-page">
      <div className="profile-container">

        <div className="profile-topbar">
          <Link to="/dashboard" className="profile-back-link">
            <ArrowLeft size={18} />
            Back to Dashboard
          </Link>

          <span className="profile-brand">
            <Gift size={20} />
            GiftGenie
          </span>
        </div>

        <div className="profile-heading">
          <div>
            <p className="profile-eyebrow">YOUR ACCOUNT</p>
            <h1>My Profile</h1>
            <p>Manage your personal information and account details.</p>
          </div>

          {!editing && (
            <button
              className="profile-edit-button"
              onClick={() => {
                setEditing(true);
                setMessage("");
                setError("");
              }}
            >
              <Pencil size={17} />
              Edit Profile
            </button>
          )}
        </div>

        {message && (
          <div className="profile-success-message">
            <ShieldCheck size={18} />
            {message}
          </div>
        )}

        {error && (
          <div className="profile-error-message">
            {error}
          </div>
        )}

        <div className="profile-main-grid">

          <section className="profile-card profile-summary-card">

            <div className="profile-cover"></div>

            <div className="profile-avatar-wrapper">
              <div className="profile-avatar">
                {initials}
              </div>
              <span className="profile-avatar-camera">
                <Camera size={15} />
              </span>
            </div>

            <div className="profile-summary-details">
              <h2>{profile.full_name || "GiftGenie User"}</h2>
              <p>{profile.email}</p>

              <span className="profile-role">
                <ShieldCheck size={14} />
                {profile.role || "Customer"}
              </span>
            </div>

            <div className="profile-summary-divider"></div>

            <div className="profile-summary-stat">
              <span>Member since</span>
              <strong>{joinedDate}</strong>
            </div>

            <div className="profile-summary-stat">
              <span>Account ID</span>
              <strong>#{profile.user_id}</strong>
            </div>

            <Link to="/wishlist" className="profile-wishlist-link">
              <Heart size={18} />
              My Wishlist
            </Link>

          </section>

          <section className="profile-card profile-details-card">

            <div className="profile-section-heading">
              <div>
                <h2>Personal Information</h2>
                <p>Your registered account details</p>
              </div>
              <UserRound size={23} />
            </div>

            <form onSubmit={handleSave}>

              <div className="profile-fields-grid">

                <div className="profile-field">
                  <label htmlFor="full_name">Full Name</label>

                  <div className="profile-input-wrapper">
                    <UserRound size={18} />
                    <input
                      id="full_name"
                      name="full_name"
                      type="text"
                      value={editing ? formData.full_name : profile.full_name}
                      onChange={handleChange}
                      disabled={!editing}
                      maxLength={150}
                      required
                    />
                  </div>
                </div>

                <div className="profile-field">
                  <label htmlFor="email">Email Address</label>

                  <div className="profile-input-wrapper">
                    <Mail size={18} />
                    <input
                      id="email"
                      type="email"
                      value={profile.email}
                      disabled
                    />
                  </div>

                  <small>Email address cannot be changed here.</small>
                </div>

                <div className="profile-field">
                  <label htmlFor="phone">Phone Number</label>

                  <div className="profile-input-wrapper">
                    <Phone size={18} />
                    <input
                      id="phone"
                      name="phone"
                      type="tel"
                      value={editing ? formData.phone : profile.phone}
                      onChange={handleChange}
                      disabled={!editing}
                      maxLength={15}
                      required
                    />
                  </div>
                </div>

                <div className="profile-field">
                  <label>Account Type</label>

                  <div className="profile-input-wrapper">
                    <ShieldCheck size={18} />
                    <input
                      type="text"
                      value={profile.role || "Customer"}
                      disabled
                    />
                  </div>
                </div>

                <div className="profile-field">
                  <label>Member Since</label>

                  <div className="profile-input-wrapper">
                    <CalendarDays size={18} />
                    <input
                      type="text"
                      value={joinedDate}
                      disabled
                    />
                  </div>
                </div>

              </div>

              {editing && (
                <div className="profile-form-actions">
                  <button
                    type="button"
                    className="profile-cancel-button"
                    onClick={cancelEditing}
                    disabled={saving}
                  >
                    <X size={17} />
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="profile-save-button"
                    disabled={saving}
                  >
                    <Save size={17} />
                    {saving ? "Saving..." : "Save Changes"}
                  </button>
                </div>
              )}

            </form>

          </section>

        </div>

        <section className="profile-bottom-card">
          <div className="profile-bottom-icon">
            <Heart size={23} />
          </div>

          <div>
            <h3>Your gifting journey starts here!</h3>
            <p>
              Explore thoughtful gifts and save your favourite ideas
              for every special occasion.
            </p>
          </div>

          <Link to="/find-gifts" className="profile-explore-button">
            Explore Gifts
          </Link>
        </section>

      </div>
    </div>
  );
}

export default Profile;
