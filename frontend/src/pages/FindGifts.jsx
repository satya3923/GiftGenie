
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "./FindGifts.css";

const API_URL = "http://127.0.0.1:5000/api";

function getToken() {
  return (
    localStorage.getItem("access_token") ||
    sessionStorage.getItem("access_token")
  );
}

function FindGifts() {
  const [products, setProducts] = useState([]);
  const [wishlistIds, setWishlistIds] = useState([]);

  const [categories, setCategories] = useState([]);
  const [occasions, setOccasions] = useState([]);
  const [relationships, setRelationships] = useState([]);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [occasion, setOccasion] = useState("all");
  const [relationship, setRelationship] = useState("all");
  const [budget, setBudget] = useState("all");
  const [sort, setSort] = useState("newest");

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalProducts, setTotalProducts] = useState(0);

  const [loading, setLoading] = useState(true);
  const [filtersLoading, setFiltersLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");

  // ==========================================
  // 1. LOAD FILTER OPTIONS
  // ==========================================

  useEffect(() => {
    let cancelled = false;

    async function loadFilters() {
      try {
        setFiltersLoading(true);

        const response = await fetch(`${API_URL}/filters`);
        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Unable to load filter options."
          );
        }

        if (!cancelled) {
          setCategories(data.categories || []);
          setOccasions(data.occasions || []);
          setRelationships(data.relationships || []);
        }
      } catch (error) {
        if (!cancelled) {
          setMessage(error.message);
          setMessageType("error");
        }
      } finally {
        if (!cancelled) {
          setFiltersLoading(false);
        }
      }
    }

    loadFilters();

    return () => {
      cancelled = true;
    };
  }, []);

  // ==========================================
  // 2. LOAD PRODUCTS
  // ==========================================

  useEffect(() => {
    let cancelled = false;

    async function loadProducts() {
      try {
        setLoading(true);

        const params = new URLSearchParams();

        params.set("page", String(page));
        params.set("per_page", "20");
        params.set("sort", sort);

        if (search.trim()) {
          params.set("search", search.trim());
        }

        if (category !== "all") {
          params.set("category_id", category);
        }

        if (occasion !== "all") {
          params.set("occasion_id", occasion);
        }

        if (relationship !== "all") {
          params.set("relationship_id", relationship);
        }

        if (budget === "500") {
          params.set("max_price", "500");
        } else if (budget === "1000") {
          params.set("max_price", "1000");
        } else if (budget === "2000") {
          params.set("max_price", "2000");
        } else if (budget === "above") {
          params.set("min_price", "2000");
        }

        const response = await fetch(
          `${API_URL}/products?${params.toString()}`
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Unable to load products."
          );
        }

        if (!cancelled) {
          setProducts(data.products || []);
          setTotalPages(
            Math.max(1, Number(data.total_pages) || 1)
          );
          setTotalProducts(Number(data.total) || 0);
          setMessage("");
          setMessageType("");
        }
      } catch (error) {
        if (!cancelled) {
          setProducts([]);
          setTotalProducts(0);
          setTotalPages(1);
          setMessage(error.message);
          setMessageType("error");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadProducts();

    return () => {
      cancelled = true;
    };
  }, [
    page,
    search,
    category,
    occasion,
    relationship,
    budget,
    sort
  ]);

  // ==========================================
  // 3. LOAD USER WISHLIST
  // ==========================================

  useEffect(() => {
    let cancelled = false;

    async function loadWishlist() {
      const token = getToken();

      if (!token) {
        setWishlistIds([]);
        return;
      }

      try {
        const response = await fetch(`${API_URL}/wishlist`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`
          }
        });

        const data = await response.json();

        if (response.status === 401) {
          console.warn("Wishlist session expired. Please log in again.");
          return;
        }

        if (response.ok && data.success && !cancelled) {
          setWishlistIds(
            (data.products || []).map((item) =>
              Number(item.product_id)
            )
          );
        }
      } catch (error) {
        console.error("Wishlist loading failed:", error);
      }
    }

    loadWishlist();

    return () => {
      cancelled = true;
    };
  }, []);

  // ==========================================
  // 4. ADD PRODUCT TO WISHLIST
  // ==========================================

  const addToWishlist = async (productId) => {
    const token = getToken();

    if (!token) {
      setMessage("Please log in to save gifts.");
      setMessageType("error");
      return;
    }

    if (wishlistIds.includes(Number(productId))) {
      setMessage("This gift is already in your wishlist.");
      setMessageType("info");
      return;
    }

    try {
      setSavingId(productId);
      setMessage("");
      setMessageType("");

      const response = await fetch(`${API_URL}/wishlist`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          product_id: productId
        })
      });

      const data = await response.json();

      if (response.status === 401) {
        throw new Error(
          "Your login session has expired. Please log in again."
        );
      }

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to save gift."
        );
      }

      setWishlistIds((previous) => {
        if (previous.includes(Number(productId))) {
          return previous;
        }

        return [...previous, Number(productId)];
      });

      setMessage(data.message || "Gift added to your wishlist!");
      setMessageType("success");

    } catch (error) {
      setMessage(error.message);
      setMessageType("error");
    } finally {
      setSavingId(null);
    }
  };

  // ==========================================
  // 5. FORMAT PRICE
  // ==========================================

  const formatPrice = (price) => {
    return Number(price || 0).toLocaleString("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2
    });
  };

  // ==========================================
  // 6. CLEAR ALL FILTERS
  // ==========================================

  const clearFilters = () => {
    setSearch("");
    setCategory("all");
    setOccasion("all");
    setRelationship("all");
    setBudget("all");
    setSort("newest");
    setPage(1);
    setMessage("");
    setMessageType("");
  };

  // ==========================================
  // 7. HANDLE SEARCH
  // ==========================================

  const handleSearch = (event) => {
    setPage(1);
    setSearch(event.target.value);
  };

  // ==========================================
  // 8. PAGE UI
  // ==========================================

  return (
    <div className="find-gifts-page">

      {/* HEADER */}

      <header className="find-gifts-header">
        <div>
          <Link to="/dashboard" className="find-back-link">
            ← Dashboard
          </Link>

          <h1>Find Your Perfect Gift</h1>

          <p>
            Thoughtful gifts make unforgettable memories.
          </p>
        </div>

        <Link to="/wishlist" className="find-wishlist-link">
          ♡ Wishlist ({wishlistIds.length})
        </Link>
      </header>

      {/* BANNER */}

      <section className="find-gifts-banner">
        <div className="find-banner-content">

          <span>GIFTING MADE MAGICAL</span>

          <h2>
            Find something special for someone special.
          </h2>

          <p>
            Explore thoughtful gifts for birthdays,
            anniversaries and every beautiful moment.
          </p>

        </div>
      </section>

      {/* SEARCH */}

      <section className="find-search-section">
        <input
          type="search"
          placeholder="Search gifts, brands and products..."
          value={search}
          onChange={handleSearch}
          aria-label="Search gifts"
        />
      </section>

      {/* FILTERS */}

      <section className="find-filter-section">

        {/* CATEGORY */}

        <div className="find-filter">
          <label htmlFor="gift-category">
            Category
          </label>

          <select
            id="gift-category"
            value={category}
            disabled={filtersLoading}
            onChange={(event) => {
              setPage(1);
              setCategory(event.target.value);
            }}
          >
            <option value="all">
              {filtersLoading
                ? "Loading categories..."
                : "All Categories"}
            </option>

            {categories.map((item) => (
              <option
                key={item.category_id}
                value={item.category_id}
              >
                {item.category_name}
              </option>
            ))}
          </select>
        </div>

        {/* OCCASION */}

        <div className="find-filter">
          <label htmlFor="gift-occasion">
            Occasion
          </label>

          <select
            id="gift-occasion"
            value={occasion}
            disabled={filtersLoading}
            onChange={(event) => {
              setPage(1);
              setOccasion(event.target.value);
            }}
          >
            <option value="all">
              {filtersLoading
                ? "Loading occasions..."
                : "All Occasions"}
            </option>

            {occasions.map((item) => (
              <option
                key={item.occasion_id}
                value={item.occasion_id}
              >
                {item.occasion_name}
              </option>
            ))}
          </select>
        </div>

        {/* RELATIONSHIP */}

        <div className="find-filter">
          <label htmlFor="gift-relationship">
            Relationship
          </label>

          <select
            id="gift-relationship"
            value={relationship}
            disabled={filtersLoading}
            onChange={(event) => {
              setPage(1);
              setRelationship(event.target.value);
            }}
          >
            <option value="all">
              {filtersLoading
                ? "Loading relationships..."
                : "All Relationships"}
            </option>

            {relationships.map((item) => (
              <option
                key={item.relationship_id}
                value={item.relationship_id}
              >
                {item.relationship_name}
              </option>
            ))}
          </select>
        </div>

        {/* BUDGET */}

        <div className="find-filter">
          <label htmlFor="gift-budget">
            Budget
          </label>

          <select
            id="gift-budget"
            value={budget}
            onChange={(event) => {
              setPage(1);
              setBudget(event.target.value);
            }}
          >
            <option value="all">Any Budget</option>
            <option value="500">Under ₹500</option>
            <option value="1000">Under ₹1,000</option>
            <option value="2000">Under ₹2,000</option>
            <option value="above">Above ₹2,000</option>
          </select>
        </div>

        {/* SORT */}

        <div className="find-filter">
          <label htmlFor="gift-sort">
            Sort by
          </label>

          <select
            id="gift-sort"
            value={sort}
            onChange={(event) => {
              setPage(1);
              setSort(event.target.value);
            }}
          >
            <option value="newest">Latest Products</option>
            <option value="low">Price: Low to High</option>
            <option value="high">Price: High to Low</option>
            <option value="name">Name: A to Z</option>
          </select>
        </div>

      </section>

      {/* STATUS MESSAGE */}

      {message && (
        <div
          className="find-status-message"
          role="status"
          aria-live="polite"
        >
          {message}

          {message.toLowerCase().includes("log in") && (
            <>
              {" "}
              <Link to="/login">Login</Link>
            </>
          )}
        </div>
      )}

      {/* PRODUCTS SECTION */}

      <section className="find-products-section">

        <div className="find-products-heading">

          <div>
            <h2>Explore Gifts</h2>

            <p>
              {loading
                ? "Loading..."
                : `${totalProducts} gifts found`}
            </p>
          </div>

          <button
            className="find-clear-button"
            onClick={clearFilters}
          >
            Clear filters
          </button>

        </div>

        {/* LOADING */}

        {loading ? (

          <p>Loading gifts from GiftGenie...</p>

        ) : products.length > 0 ? (

          /* PRODUCT GRID */

          <div className="find-products-grid">

            {products.map((product) => {

              const saved = wishlistIds.includes(
                Number(product.product_id)
              );

              const saving =
                Number(savingId) === Number(product.product_id);

              return (

                <article
                  className="find-product-card"
                  key={product.product_id}
                >

                  {/* PRODUCT IMAGE */}

                  <div className="find-product-image">

                    <img
                      src={
                        product.image_url ||
                        "https://placehold.co/600x450?text=Gift"
                      }
                      alt={product.product_name}
                      loading="lazy"
                    />

                    {/* WISHLIST HEART */}

                    <button
                      className={`find-heart-button ${
                        saved ? "selected" : ""
                      }`}
                      onClick={() =>
                        addToWishlist(product.product_id)
                      }
                      disabled={saved || saving}
                      aria-label={
                        saved
                          ? "Already in wishlist"
                          : "Add to wishlist"
                      }
                      title={
                        saved
                          ? "Already saved"
                          : "Add to wishlist"
                      }
                    >
                      {saved ? "♥" : "♡"}
                    </button>

                  </div>

                  {/* PRODUCT DETAILS */}

                  <div className="find-product-details">

                    <span className="find-product-category">
                      {product.category_name ||
                        product.brand ||
                        "Gift"}
                    </span>

                    <h3>{product.product_name}</h3>

                    <p>
                      {product.description}
                    </p>

                    {/* PRICE AND BUTTON */}

                    <div className="find-product-bottom">

                      <div>

                        <strong>
                          {formatPrice(product.price)}
                        </strong>

                        {product.original_price &&
                          Number(product.original_price) >
                            Number(product.price) && (
                            <del className="find-original-price">
                              {formatPrice(product.original_price)}
                            </del>
                          )}

                      </div>

                      <button
                        className="find-add-button"
                        onClick={() =>
                          addToWishlist(product.product_id)
                        }
                        disabled={saved || saving}
                      >
                        {saving
                          ? "Saving..."
                          : saved
                            ? "Added ♥"
                            : "Add to Wishlist"}
                      </button>

                    </div>

                  </div>

                </article>

              );
            })}

          </div>

        ) : (

          /* EMPTY STATE */

          <div className="find-empty-state">

            <h3>No gifts found</h3>

            <p>
              Try changing your filters or search.
            </p>

            <button onClick={clearFilters}>
              Show All Gifts
            </button>

          </div>

        )}

        {/* PAGINATION */}

        {!loading && totalProducts > 0 && (
          <div className="find-pagination">

            <button
              disabled={page <= 1}
              onClick={() =>
                setPage((current) => current - 1)
              }
            >
              Previous
            </button>

            <span>
              Page {page} of {totalPages}
            </span>

            <button
              disabled={page >= totalPages}
              onClick={() =>
                setPage((current) => current + 1)
              }
            >
              Next
            </button>

          </div>
        )}

      </section>

    </div>
  );
}

export default FindGifts;
