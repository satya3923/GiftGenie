
import logo from "../assets/giftgenie-logo.png";
import "./AuthLayout.css";

function AuthLayout({ children, subtitle }) {
  return (
    <div className="auth-page">

      {/* LEFT BRANDING SECTION */}
      <div className="auth-left">

        <a href="/login" className="auth-logo">
          <img src={logo} alt="GiftGenie - Gifting Made Magical" />
        </a>

        <div className="auth-message">

          <span className="auth-tag">
            GIFTING MADE MAGICAL
          </span>

          <h1>
            Make every
            <br />
            moment <span>special.</span>
          </h1>

          <p>
            Discover thoughtful gifts, create beautiful memories
            and make every celebration unforgettable.
          </p>

          <div className="auth-illustration">
            <div className="auth-gift">🎁</div>

            <span className="auth-decoration d1">💗</span>
            <span className="auth-decoration d2">✨</span>
            <span className="auth-decoration d3">🎀</span>
          </div>

          <div className="auth-quote">
            "The best gifts come from the heart."
          </div>

        </div>

        <div className="auth-left-footer">
          © 2026 GiftGenie. Made with love.
        </div>

      </div>

      {/* RIGHT AUTHENTICATION SECTION */}
      <div className="auth-right">

        <div className="auth-form-wrapper">

          <a href="/login" className="mobile-logo">
            <img src={logo} alt="GiftGenie Logo" />
          </a>

          {children}

          <p className="auth-subtitle">
            {subtitle}
          </p>

        </div>

      </div>

    </div>
  );
}

export default AuthLayout;
