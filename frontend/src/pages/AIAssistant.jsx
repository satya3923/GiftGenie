
import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Send,
  Gift,
  Heart,
  ExternalLink,
  Sparkles,
  Bot,
  User,
  LoaderCircle,
  ShoppingBag,
  RefreshCw,
  ImageOff,
  Star,
  House,
  SlidersHorizontal,
} from "lucide-react";

import "./AIAssistant.css";

const API_BASE = "http://127.0.0.1:5000/api";

function getToken() {
  return (
    localStorage.getItem("access_token") ||
    sessionStorage.getItem("access_token")
  );
}

function formatPrice(price) {
  if (price === null || price === undefined || price === "") {
    return "Price unavailable";
  }

  const numericPrice = Number(price);

  if (Number.isNaN(numericPrice)) {
    return String(price);
  }

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(numericPrice);
}

function ProductImage({ src, name }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className="ai-product-image-placeholder">
        <ImageOff size={30} />
        <span>Image unavailable</span>
      </div>
    );
  }

  return (
    <img
      className="ai-product-image"
      src={src}
      alt={name || "Gift product"}
      onError={() => setFailed(true)}
    />
  );
}

function AIAssistant() {
  const [message, setMessage] = useState("");
  const [budget, setBudget] = useState("");
  const [occasionId, setOccasionId] = useState("");
  const [relationshipId, setRelationshipId] = useState("");

  const [occasions, setOccasions] = useState([]);
  const [relationships, setRelationships] = useState([]);

  const [messages, setMessages] = useState([
    {
      id: 1,
      type: "assistant",
      text:
        "Hi! I'm your GiftGenie assistant. 🎁 Tell me who you're shopping for, select your preferences, and describe the gift you have in mind. I'll help you discover thoughtful gifts!",
      products: [],
      externalProducts: [],
    },
  ]);

  const [loading, setLoading] = useState(false);
  const [filterLoading, setFilterLoading] = useState(true);
  const [wishlistLoading, setWishlistLoading] = useState({});
  const [error, setError] = useState("");

  const messagesEndRef = useRef(null);
  const messageListRef = useRef(null);

  useEffect(() => {
    loadFilters();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [messages, loading]);

  async function loadFilters() {
    setFilterLoading(true);

    try {
      const response = await fetch(`${API_BASE}/filters`);
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load preferences.");
      }

      setOccasions(data.occasions || []);
      setRelationships(data.relationships || []);
    } catch (err) {
      console.error("Filter loading error:", err);
      setError("Unable to load gift preferences. Please refresh the page.");
    } finally {
      setFilterLoading(false);
    }
  }

  function getSelectedPreferenceNames() {
    const occasion = occasions.find(
      (item) => String(item.occasion_id) === String(occasionId)
    );

    const relationship = relationships.find(
      (item) =>
        String(item.relationship_id) === String(relationshipId)
    );

    return {
      occasion: occasion?.occasion_name || "Any occasion",
      relationship: relationship?.relationship_name || "Anyone",
      budget: budget ? formatPrice(budget) : "No budget specified",
    };
  }

  async function sendMessage(event) {
    event?.preventDefault();

    if (loading) return;

    const trimmedMessage = message.trim();

    const hasPreferences =
      budget !== "" || occasionId !== "" || relationshipId !== "";

    if (!trimmedMessage && !hasPreferences) {
      setError(
        "Please enter a message or select at least one gift preference."
      );
      return;
    }

    if (budget !== "" && (!Number.isFinite(Number(budget)) || Number(budget) < 0)) {
      setError("Please enter a valid non-negative budget.");
      return;
    }

    const token = getToken();

    if (!token) {
      setError("Please log in before using the AI assistant.");
      return;
    }

    const requestMessage =
      trimmedMessage ||
      "Please recommend gifts based on my selected preferences.";

    const preferences = getSelectedPreferenceNames();

    const userMessage = {
      id: Date.now(),
      type: "user",
      text: trimmedMessage || "Find gifts using my selected preferences.",
      products: [],
      externalProducts: [],
    };

    setMessages((previous) => [...previous, userMessage]);
    setMessage("");
    setError("");
    setLoading(true);

    try {
      const response = await fetch(`${API_BASE}/ai/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          message: requestMessage,
          budget: budget === "" ? null : Number(budget),
          occasion_id: occasionId || null,
          relationship_id: relationshipId || null,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to generate recommendations."
        );
      }

      const assistantMessage = {
        id: Date.now() + 1,
        type: "assistant",
        text: data.reply || "Here are some gift ideas for you!",
        products: data.products || [],
        externalProducts: data.external_products || [],
        externalSearchAvailable: data.external_search_available,
        appliedPreferences: data.applied_preferences || preferences,
      };

      setMessages((previous) => [...previous, assistantMessage]);
    } catch (err) {
      console.error("AI assistant error:", err);
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function addToWishlist(productId) {
    const token = getToken();

    if (!token) {
      setError("Please log in to add products to your wishlist.");
      return;
    }

    setWishlistLoading((previous) => ({
      ...previous,
      [productId]: true,
    }));

    try {
      const response = await fetch(`${API_BASE}/wishlist`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          product_id: productId,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to add to wishlist.");
      }

      setMessages((previous) =>
        previous.map((chatMessage) => ({
          ...chatMessage,
          products: (chatMessage.products || []).map((product) =>
            product.product_id === productId
              ? { ...product, addedToWishlist: true }
              : product
          ),
        }))
      );

      setError("");
    } catch (err) {
      setError(err.message || "Unable to add product to wishlist.");
    } finally {
      setWishlistLoading((previous) => ({
        ...previous,
        [productId]: false,
      }));
    }
  }

  function renderLocalProduct(product) {
    const productId = product.product_id;
    const isAdding = wishlistLoading[productId];

    return (
      <article className="ai-product-card" key={`local-${productId}`}>
        <div className="ai-product-image-wrapper">
          <ProductImage
            src={product.image_url}
            name={product.product_name}
          />

          <span className="ai-product-source local-source">
            GiftGenie
          </span>
        </div>

        <div className="ai-product-details">
          <h4>{product.product_name}</h4>

          {product.brand && (
            <p className="ai-product-brand">{product.brand}</p>
          )}

          {product.category_name && (
            <span className="ai-product-category">
              {product.category_name}
            </span>
          )}

          <div className="ai-product-price">
            {formatPrice(product.price)}
          </div>

          {product.original_price &&
            Number(product.original_price) > Number(product.price) && (
              <span className="ai-original-price">
                {formatPrice(product.original_price)}
              </span>
            )}

          {product.seller_name && (
            <p className="ai-product-seller">
              Seller: {product.seller_name}
            </p>
          )}

          <button
            type="button"
            className={`ai-wishlist-button ${
              product.addedToWishlist ? "added" : ""
            }`}
            disabled={isAdding || product.addedToWishlist}
            onClick={() => addToWishlist(productId)}
          >
            {isAdding ? (
              <LoaderCircle size={16} className="ai-spin" />
            ) : (
              <Heart
                size={16}
                fill={product.addedToWishlist ? "currentColor" : "none"}
              />
            )}

            {product.addedToWishlist
              ? "Added to Wishlist"
              : "Add to Wishlist"}
          </button>

          {product.product_url && (
            <a
              className="ai-product-link"
              href={product.product_url}
              target="_blank"
              rel="noopener noreferrer"
            >
              View Product <ExternalLink size={14} />
            </a>
          )}
        </div>
      </article>
    );
  }

  function renderExternalProduct(product, index) {
    const externalId =
      product.external_id || `${product.product_name}-${index}`;

    return (
      <article
        className="ai-product-card"
        key={`external-${externalId}`}
      >
        <div className="ai-product-image-wrapper">
          <ProductImage
            src={product.image_url}
            name={product.product_name}
          />

          <span className="ai-product-source external-source">
            Google Shopping
          </span>
        </div>

        <div className="ai-product-details">
          <h4>{product.product_name}</h4>

          <div className="ai-product-price">
            {formatPrice(product.display_price)}
          </div>

          {product.seller_name && (
            <p className="ai-product-seller">
              Seller: {product.seller_name}
            </p>
          )}

          {product.rating !== null &&
            product.rating !== undefined && (
              <p className="ai-product-rating">
                <Star size={15} fill="currentColor" />
                {product.rating}
                {product.reviews ? ` (${product.reviews} reviews)` : ""}
              </p>
            )}

          {product.source && (
            <p className="ai-product-source-name">
              Source: {product.source}
            </p>
          )}

          {product.product_url ? (
            <a
              className="ai-external-link"
              href={product.product_url}
              target="_blank"
              rel="noopener noreferrer"
            >
              View Product <ExternalLink size={15} />
            </a>
          ) : (
            <span className="ai-no-link">
              Product link unavailable
            </span>
          )}
        </div>
      </article>
    );
  }

  function renderRecommendations(chatMessage) {
    const localProducts = chatMessage.products || [];
    const externalProducts = chatMessage.externalProducts || [];

    if (!localProducts.length && !externalProducts.length) {
      return (
        <div className="ai-no-products">
          No matching products were found in the available catalogues.
          Try changing your budget or describing the gift differently.
        </div>
      );
    }

    return (
      <div className="ai-recommendations">
        {localProducts.length > 0 && (
          <section className="ai-product-section">
            <div className="ai-section-heading">
              <div>
                <ShoppingBag size={19} />
                <h3>GiftGenie Collection</h3>
              </div>
              <span>{localProducts.length} products</span>
            </div>

            <div className="ai-products-grid">
              {localProducts.map(renderLocalProduct)}
            </div>
          </section>
        )}

        {externalProducts.length > 0 && (
          <section className="ai-product-section">
            <div className="ai-section-heading">
              <div>
                <ExternalLink size={19} />
                <h3>More Gifts from Google Shopping</h3>
              </div>
              <span>{externalProducts.length} products</span>
            </div>

            <div className="ai-products-grid">
              {externalProducts.map(renderExternalProduct)}
            </div>

            <p className="ai-external-disclaimer">
              External product details and prices are supplied by
              shopping sources and may change. Please verify them
              on the seller's website before purchasing.
            </p>
          </section>
        )}

        {chatMessage.externalSearchAvailable === false && (
          <p className="ai-search-unavailable">
            External shopping search is currently unavailable.
            You can still explore GiftGenie's collection.
          </p>
        )}
      </div>
    );
  }

  function clearChat() {
    setMessages([
      {
        id: Date.now(),
        type: "assistant",
        text:
          "Let's find something special! 🎁 Select your preferences and tell me what kind of gift you're looking for.",
        products: [],
        externalProducts: [],
      },
    ]);

    setError("");
    setMessage("");
  }

  return (
    <div className="ai-assistant-page">
      <div className="ai-assistant-container">

        <header className="ai-assistant-header">
          <div className="ai-header-brand">
            <div className="ai-header-icon">
              <Gift size={27} />
            </div>

            <div>
              <h1>GiftGenie AI Assistant</h1>
              <p>Your personal gift discovery companion</p>
            </div>
          </div>

          <div className="ai-header-actions">
            <Link to="/dashboard" className="ai-dashboard-button">
              <House size={16} />
              <span>Dashboard</span>
            </Link>

            <button
              type="button"
              className="ai-clear-button"
              onClick={clearChat}
              disabled={loading}
            >
              <RefreshCw size={16} />
              New Chat
            </button>
          </div>
        </header>

        <div className="ai-assistant-layout">

          <aside className="ai-preferences-panel">
            <div className="ai-preferences-title">
              <Sparkles size={19} />
              <h2>Gift Preferences</h2>
            </div>

            <p className="ai-preferences-description">
              Your AI assistant uses these preferences to find
              relevant gifts.
            </p>

            <div className="ai-form-group">
              <label htmlFor="ai-budget">Your Budget (₹)</label>

              <input
                id="ai-budget"
                type="number"
                min="0"
                placeholder="Example: 1000"
                value={budget}
                onChange={(event) => setBudget(event.target.value)}
              />
            </div>

            <div className="ai-form-group">
              <label htmlFor="ai-occasion">Occasion</label>

              <select
                id="ai-occasion"
                value={occasionId}
                onChange={(event) => setOccasionId(event.target.value)}
                disabled={filterLoading}
              >
                <option value="">Any occasion</option>

                {occasions.map((occasion) => (
                  <option
                    key={occasion.occasion_id}
                    value={occasion.occasion_id}
                  >
                    {occasion.occasion_name}
                  </option>
                ))}
              </select>
            </div>

            <div className="ai-form-group">
              <label htmlFor="ai-relationship">Who is it for?</label>

              <select
                id="ai-relationship"
                value={relationshipId}
                onChange={(event) =>
                  setRelationshipId(event.target.value)
                }
                disabled={filterLoading}
              >
                <option value="">Anyone</option>

                {relationships.map((relationship) => (
                  <option
                    key={relationship.relationship_id}
                    value={relationship.relationship_id}
                  >
                    {relationship.relationship_name}
                  </option>
                ))}
              </select>
            </div>

            <div className="ai-selected-preferences">
              <div className="ai-selected-title">
                <SlidersHorizontal size={15} />
                Current preferences
              </div>

              <p>
                <strong>Budget:</strong>{" "}
                {budget ? formatPrice(budget) : "Any"}
              </p>

              <p>
                <strong>Occasion:</strong>{" "}
                {getSelectedPreferenceNames().occasion}
              </p>

              <p>
                <strong>Recipient:</strong>{" "}
                {getSelectedPreferenceNames().relationship}
              </p>
            </div>

            <div className="ai-preference-note">
              <Gift size={19} />
              <p>
                Add interests, hobbies, age or gift ideas directly
                in the chat for more personalized results.
              </p>
            </div>

            <Link to="/wishlist" className="ai-wishlist-page-link">
              <Heart size={17} />
              My Wishlist
            </Link>
          </aside>

          <main className="ai-chat-panel">

            <div className="ai-chat-messages" ref={messageListRef}>
              {messages.map((chatMessage) => (
                <div
                  className={`ai-chat-message ${
                    chatMessage.type === "user"
                      ? "user-message"
                      : "assistant-message"
                  }`}
                  key={chatMessage.id}
                >
                  <div className="ai-message-avatar">
                    {chatMessage.type === "user" ? (
                      <User size={18} />
                    ) : (
                      <Bot size={19} />
                    )}
                  </div>

                  <div className="ai-message-content">
                    <div className="ai-message-bubble">
                      {chatMessage.text}
                    </div>

                    {renderRecommendations(chatMessage)}
                  </div>
                </div>
              ))}

              {loading && (
                <div className="ai-chat-message assistant-message">
                  <div className="ai-message-avatar">
                    <Bot size={19} />
                  </div>

                  <div className="ai-message-bubble ai-loading-bubble">
                    <LoaderCircle size={18} className="ai-spin" />
                    Understanding your preferences and finding gifts...
                  </div>
                </div>
              )}

              {error && (
                <div className="ai-error-message">
                  {error}
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            <form className="ai-chat-input-area" onSubmit={sendMessage}>
              <input
                type="text"
                placeholder="Describe the perfect gift..."
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                disabled={loading}
                maxLength={2000}
              />

              <button
                type="submit"
                disabled={
                  loading ||
                  (!message.trim() &&
                    !budget &&
                    !occasionId &&
                    !relationshipId)
                }
                aria-label="Send message"
              >
                {loading ? (
                  <LoaderCircle size={20} className="ai-spin" />
                ) : (
                  <Send size={20} />
                )}
              </button>
            </form>

            <p className="ai-chat-footer">
              <Sparkles size={13} />
              GiftGenie AI can make mistakes. Verify product details
              and prices before purchasing.
            </p>

          </main>
        </div>
      </div>
    </div>
  );
}

export default AIAssistant;
