
import { useNavigate } from "react-router-dom";
import logo from "../assets/giftgenie-logo.png";
import "./Dashboard.css";

function Dashboard() {
  const navigate = useNavigate();

  const user = JSON.parse(
    localStorage.getItem("user") ||
    sessionStorage.getItem("user") ||
    "{}"
  );

  const menuItems = [
    { name: "Dashboard", icon: "⌂", path: "/dashboard" },
    { name: "Find Gifts", icon: "◇", path: "/find-gifts" },
    { name: "Occasions", icon: "▦", path: "/occasions" },
    { name: "Wishlist", icon: "♡", path: "/wishlist" },
    { name: "AI Assistant", icon: "✧", path: "/ai-assistant" },
    { name: "My Profile", icon: "○", path: "/profile" },
  ];

  const cards = [
    {
      title: "Find Gifts",
      description: "Discover thoughtful gifts for every personality.",
      image: "https://images.unsplash.com/photo-1513201099705-a9746e1e201f?w=900",
      path: "/find-gifts",
    },
    {
      title: "Occasions",
      description: "Make birthdays and celebrations unforgettable.",
      image: "https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?w=900",
      path: "/occasions",
    },
    {
      title: "My Wishlist",
      description: "Keep all your favourite gift ideas together.",
      image: "https://images.unsplash.com/photo-1549465220-1a8b9238cd48?w=900",
      path: "/wishlist",
    },
    {
      title: "AI Gift Assistant",
      description: "Get personalised gift suggestions with AI.",
      image: "https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=900",
      path: "/ai-assistant",
    },
  ];

  const firstName = user.full_name?.split(" ")[0] || "there";
  const displayName = user.full_name || "GiftGenie User";
  const initial = displayName.charAt(0).toUpperCase();

  const handleLogout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("user");
    sessionStorage.removeItem("access_token");
    sessionStorage.removeItem("user");
    navigate("/login");
  };

  return (
    <div className="dashboard-container">

      {/* SIDEBAR */}
      <aside className="dashboard-sidebar">

        <div className="dashboard-logo">
          <img src={logo} alt="GiftGenie Logo" />
        </div>

        <p className="sidebar-label">MAIN MENU</p>

        <nav className="sidebar-navigation">
          {menuItems.map((item) => (
            <button
              key={item.name}
              className={
                item.name === "Dashboard"
                  ? "sidebar-item active"
                  : "sidebar-item"
              }
              onClick={() => navigate(item.path)}
            >
              <span className="sidebar-icon">{item.icon}</span>
              {item.name}
            </button>
          ))}
        </nav>

        <button
          className="sidebar-item logout-button"
          onClick={handleLogout}
        >
          <span className="sidebar-icon">↪</span>
          Logout
        </button>

      </aside>

      {/* MAIN CONTENT */}
      <main className="dashboard-main">

        <header className="dashboard-header">

          <div>
            <h2>Dashboard</h2>
            <p>Your personal gifting space</p>
          </div>

          {/* USER ACCOUNT */}
          <div className="dashboard-user">

            <div className="user-avatar">
              {initial}
            </div>

            <span>{displayName}</span>

          </div>

        </header>

        {/* HERO BANNER */}
        <section className="welcome-banner">

          <div className="welcome-content">

            <span className="welcome-tag">
              GIFTING MADE MAGICAL
            </span>

            <h1>
              Hello, {firstName}!
              <br />
              Make someone smile today.
            </h1>

            <p>
              Thoughtful gifts create beautiful memories.
              Find something special for someone you love.
            </p>

            <button onClick={() => navigate("/find-gifts")}>
              Explore Gifts →
            </button>

          </div>

        </section>

        {/* EXPLORE SECTION */}
        <section className="dashboard-section">

          <div className="section-heading">

            <div>
              <h2>Explore GiftGenie</h2>
              <p>Everything you need to find the perfect gift.</p>
            </div>

            <button
              className="view-all-btn"
              onClick={() => navigate("/find-gifts")}
            >
              View all
            </button>

          </div>

          <div className="dashboard-cards">

            {cards.map((card) => (
              <article
                className="dashboard-card"
                key={card.title}
                onClick={() => navigate(card.path)}
              >

                <div className="card-image">
                  <img
                    src={card.image}
                    alt={card.title}
                    loading="lazy"
                  />
                </div>

                <div className="card-content">
                  <h3>{card.title}</h3>
                  <p>{card.description}</p>
                  <span className="card-link">Explore →</span>
                </div>

              </article>
            ))}

          </div>

        </section>

        {/* FOOTER */}
        <section className="dashboard-bottom">
          <p>A little thought can make a big difference.</p>
          <span>Made with love by GiftGenie</span>
        </section>

      </main>
    </div>
  );
}

export default Dashboard;
