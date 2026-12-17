
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Heart,
  Trash2,
  ShoppingBag,
  ArrowLeft
} from "lucide-react";
import "./Wishlist.css";

const API_URL = "http://127.0.0.1:5000/api";

// Get login token from either storage location
function getToken() {
  return (
    localStorage.getItem("access_token") ||
    sessionStorage.getItem("access_token")
  );
}

function Wishlist() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [removingId, setRemovingId] = useState(null);

  // ==========================================
  // LOAD WISHLIST
  // ==========================================

  const loadWishlist = useCallback(async () => {
    const token = getToken();

    if (!token) {
      setProducts([]);
      setError("Please log in to view your wishlist.");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");
      setMessage("");

      const res = await fetch(`${API_URL}/wishlist`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        }
      });

      const data = await res.json();

      if (res.status === 401) {
        setProducts([]);
        throw new Error(
          "Your login session has expired. Please log in again."
        );
      }

      if (!res.ok || !data.success) {
        throw new Error(
          data.message || "Unable to load wishlist."
        );
      }

      setProducts(data.products || []);

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWishlist();
  }, [loadWishlist]);

  // ==========================================
  // REMOVE PRODUCT FROM WISHLIST
  // ==========================================

  const removeProduct = async (itemId) => {
    const token = getToken();

    if (!token) {
      setError("Please log in again.");
      return;
    }

    try {
      setRemovingId(itemId);
      setError("");
      setMessage("");

      const res = await fetch(
        `${API_URL}/wishlist/${itemId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json"
          }
        }
      );

      const data = await res.json();

      if (res.status === 401) {
        throw new Error(
          "Your login session has expired. Please log in again."
        );
      }

      if (!res.ok || !data.success) {
        throw new Error(
          data.message || "Unable to remove gift."
        );
      }

      setProducts((previous) =>
        previous.filter(
          (product) =>
            Number(product.wishlist_item_id) !== Number(itemId)
        )
      );

      setMessage("Gift removed from your wishlist successfully!");

    } catch (err) {
      setError(err.message);
    } finally {
      setRemovingId(null);
    }
  };

  // ==========================================
  // FORMAT PRICE
  // ==========================================

  const formatPrice = (price) =>
    Number(price || 0).toLocaleString("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2
    });

  // ==========================================
  // LOADING SCREEN
  // ==========================================

  if (loading) {
    return (
      <div className="wishlist-status">
        Loading your wishlist...
      </div>
    );
  }

  // ==========================================
  // WISHLIST PAGE
  // ==========================================

  return (
    <div className="wishlist-page">

      {/* HEADER */}

      <header className="wishlist-header">
        <div>
          <Link to="/dashboard" className="wishlist-back">
            <ArrowLeft size={18} />
            Back to Dashboard
          </Link>

          <h1>
            My <span>Wishlist</span>
          </h1>

          <p>
            Your favourite gifts, all in one place.
          </p>
        </div>

        <div className="wishlist-count">
          <Heart size={20} />
          {products.length} Saved Gifts
        </div>
      </header>

      {/* ERROR MESSAGE */}

      {error && (
        <div className="wishlist-error" role="alert">
          <p>{error}</p>

          {error.toLowerCase().includes("log in") && (
            <Link to="/login">Go to Login</Link>
          )}

          <button onClick={loadWishlist}>
            Try again
          </button>
        </div>
      )}

      {/* SUCCESS MESSAGE */}

      {message && (
        <div className="wishlist-status" role="status">
          {message}
        </div>
      )}

      {/* EMPTY WISHLIST */}

      {!error && products.length === 0 ? (

        <div className="wishlist-empty">

          <div className="wishlist-empty-icon">
            <Heart size={45} />
          </div>

          <h2>Your wishlist is waiting!</h2>

          <p>
            You haven't saved any gifts yet.
            Explore our collection and save your favourites.
          </p>

          <Link
            to="/find-gifts"
            className="wishlist-shop-button"
          >
            <ShoppingBag size={18} />
            Explore Gifts
          </Link>

        </div>

      ) : (

        /* SAVED PRODUCTS */

        products.length > 0 && (

          <>
            <div className="wishlist-section-heading">
              <h2>Your Saved Gifts</h2>
              <span>{products.length} items</span>
            </div>

            <div className="wishlist-grid">

              {products.map((product) => (

                <article
                  className="wishlist-card"
                  key={product.wishlist_item_id}
                >

                  {/* PRODUCT IMAGE */}

                  <div className="wishlist-image-container">

                    <img
                      src={
                        product.image_url ||
                        "https://placehold.co/500x400?text=Gift"
                      }
                      alt={product.product_name}
                      className="wishlist-product-image"
                    />

                    <button
                      className="wishlist-remove-icon"
                      onClick={() =>
                        removeProduct(product.wishlist_item_id)
                      }
                      disabled={
                        removingId === product.wishlist_item_id
                      }
                      aria-label="Remove gift from wishlist"
                    >
                      <Heart size={19} fill="currentColor" />
                    </button>

                  </div>

                  {/* PRODUCT DETAILS */}

                  <div className="wishlist-card-content">

                    {product.brand && (
                      <span className="wishlist-brand">
                        {product.brand}
                      </span>
                    )}

                    <h3>{product.product_name}</h3>

                    {product.description && (
                      <p className="wishlist-description">
                        {product.description}
                      </p>
                    )}

                    {/* PRICE */}

                    <div className="wishlist-prices">

                      <strong>
                        {formatPrice(product.price)}
                      </strong>

                      {product.original_price &&
                        Number(product.original_price) >
                          Number(product.price) && (
                          <del>
                            {formatPrice(product.original_price)}
                          </del>
                        )}

                    </div>

                    {/* REMOVE BUTTON */}

                    <button
                      className="wishlist-remove-button"
                      onClick={() =>
                        removeProduct(product.wishlist_item_id)
                      }
                      disabled={
                        removingId === product.wishlist_item_id
                      }
                    >
                      <Trash2 size={17} />

                      {removingId === product.wishlist_item_id
                        ? "Removing..."
                        : "Remove from Wishlist"}
                    </button>

                    {/* PRODUCT LINK */}

                    {product.product_url && (
                      <a
                        className="wishlist-product-link"
                        href={product.product_url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        View Product
                      </a>
                    )}

                  </div>

                </article>

              ))}

            </div>
          </>
        )
      )}

      {/* FOOTER */}

      <footer className="wishlist-footer">
        <Link to="/find-gifts">
          <ShoppingBag size={17} />
          Discover More Gifts
        </Link>
      </footer>

    </div>
  );
}

export default Wishlist;
