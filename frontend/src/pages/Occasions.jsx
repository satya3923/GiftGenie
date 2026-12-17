
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Gift,
  Heart,
  Sparkles
} from "lucide-react";
import "./Occasions.css";

const API_URL = "http://127.0.0.1:5000/api";

// Realistic occasion photographs
const occasionStyles = [
  {
    keywords: ["birthday", "birth"],
    image: "https://images.unsplash.com/photo-1530103862676-de8c9debad1d?w=900",
    color: "birthday",
    description: "Make their special day unforgettable."
  },
  {
    keywords: ["anniversary"],
    image: "https://images.unsplash.com/photo-1519741497674-611481863552?w=900",
    color: "anniversary",
    description: "Celebrate love and beautiful memories."
  },
  {
    keywords: ["wedding", "engagement"],
    image: "https://images.unsplash.com/photo-1519225421980-715cb0215aed?w=900",
    color: "wedding",
    description: "Thoughtful gifts for a beautiful beginning."
  },
  {
    keywords: ["festival", "diwali", "christmas", "holi"],
    image: "https://images.unsplash.com/photo-1603909223429-69bb7101f420?w=900",
    color: "festival",
    description: "Spread happiness with festive surprises."
  },
  {
    keywords: ["housewarming", "house warming"],
    image: "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=900",
    color: "housewarming",
    description: "Bring warmth to their new home."
  },
  {
    keywords: ["graduation"],
    image: "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=900",
    color: "graduation",
    description: "Celebrate their achievements and new beginnings."
  },
  {
    keywords: ["baby shower", "baby"],
    image: "https://images.unsplash.com/photo-1519689680058-324335c77eba?w=900",
    color: "baby",
    description: "Welcome a little bundle of joy."
  },
  {
    keywords: ["farewell", "retirement"],
    image: "https://images.unsplash.com/photo-1490750967868-88aa4486c946?w=900",
    color: "farewell",
    description: "Make every goodbye a beautiful memory."
  },
  {
    keywords: ["valentine"],
    image: "https://images.unsplash.com/photo-1518895949257-7621c3c786d7?w=900",
    color: "valentine",
    description: "Share love with a thoughtful surprise."
  },
  {
    keywords: ["special", "other"],
    image: "https://images.unsplash.com/photo-1549465220-1a8b9238cd48?w=900",
    color: "special",
    description: "Make every special moment memorable."
  }
];

function getOccasionStyle(name, index) {
  const normalized = (name || "").toLowerCase();

  const matchedStyle = occasionStyles.find(style =>
    style.keywords.some(keyword => normalized.includes(keyword))
  );

  return matchedStyle || {
    ...occasionStyles[9],
    color: `occasion-${index % 5}`
  };
}

function Occasions() {
  const navigate = useNavigate();

  const [occasions, setOccasions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadOccasions() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(`${API_URL}/filters`);
        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Unable to load occasions.");
        }

        if (!cancelled) {
          setOccasions(data.occasions || []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadOccasions();

    return () => {
      cancelled = true;
    };
  }, []);

  const viewGifts = (occasionId) => {
    navigate(`/find-gifts?occasion_id=${occasionId}`);
  };

  return (
    <div className="occasions-page">

      <header className="occasions-header">
        <div>
          <Link to="/dashboard" className="occasions-back">
            <ArrowLeft size={18} />
            Back to Dashboard
          </Link>

          <h1>
            Gifts for Every <span>Occasion</span>
          </h1>

          <p>
            Every celebration deserves a thoughtful surprise.
          </p>
        </div>

        <Link to="/wishlist" className="occasions-wishlist">
          <Heart size={19} />
          My Wishlist
        </Link>
      </header>

      <section className="occasions-hero">
        <div className="occasions-hero-content">
          <span className="occasions-eyebrow">
            <Sparkles size={16} />
            MAKE EVERY MOMENT SPECIAL
          </span>

          <h2>
            Celebrate moments.
            <br />
            Create memories.
          </h2>

          <p>
            From birthdays to weddings, discover meaningful
            gifts for every beautiful occasion.
          </p>

          <Link to="/find-gifts" className="occasions-explore-button">
            <Gift size={18} />
            Explore All Gifts
          </Link>
        </div>
      </section>

      <section className="occasions-content">

        <div className="occasions-section-heading">
          <div>
            <span>FIND THE PERFECT GIFT</span>
            <h2>Shop by Occasion</h2>
            <p>
              Choose an occasion and find something they'll love.
            </p>
          </div>

          <span className="occasions-total">
            {occasions.length} Occasions
          </span>
        </div>

        {loading ? (
          <div className="occasions-loading">
            Loading occasions...
          </div>
        ) : error ? (
          <div className="occasions-error">
            <p>{error}</p>
            <button onClick={() => window.location.reload()}>
              Try Again
            </button>
          </div>
        ) : occasions.length === 0 ? (
          <div className="occasions-empty">
            <Gift size={42} />
            <h3>No occasions available</h3>
            <p>
              Occasions will appear here once they are added
              to your database.
            </p>
          </div>
        ) : (
          <div className="occasions-grid">

            {occasions.map((occasion, index) => {
              const style = getOccasionStyle(
                occasion.occasion_name,
                index
              );

              return (
                <article
                  className={`occasion-card occasion-${style.color}`}
                  key={occasion.occasion_id}
                >

                  <div className="occasion-image-wrapper">
                    <img
                      src={style.image}
                      alt={`${occasion.occasion_name} celebration`}
                      className="occasion-photo"
                      loading="lazy"
                    />

                    <span className="occasion-number">
                      OCCASION {String(index + 1).padStart(2, "0")}
                    </span>

                    <span className="occasion-image-heart">
                      <Heart size={21} />
                    </span>
                  </div>

                  <div className="occasion-card-content">
                    <h3>{occasion.occasion_name}</h3>

                    <p>{style.description}</p>

                    <button
                      className="occasion-view-button"
                      onClick={() =>
                        viewGifts(occasion.occasion_id)
                      }
                    >
                      View Gifts
                      <span>→</span>
                    </button>
                  </div>

                </article>
              );
            })}

          </div>
        )}

      </section>

      <section className="occasions-bottom-banner">
        <div>
          <span>MAKE SOMEONE SMILE</span>
          <h2>A little gift can mean a lot.</h2>
          <p>
            Find something meaningful for the people you love.
          </p>
        </div>

        <Link to="/find-gifts">
          <Gift size={18} />
          Find a Gift
        </Link>
      </section>

    </div>
  );
}

export default Occasions;
