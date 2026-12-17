
import os
import secrets
import hashlib
import smtplib
import requests

from datetime import datetime, timedelta
from decimal import Decimal
from email.message import EmailMessage

from flask import Flask, jsonify, request
from flask_cors import CORS

from flask_jwt_extended import (
    JWTManager,
    create_access_token,
    jwt_required,
    get_jwt_identity
)

from werkzeug.security import (
    generate_password_hash,
    check_password_hash
)

from sqlalchemy import text
from sqlalchemy.exc import IntegrityError

from database import engine
from config import Config
from google import genai


# ==========================================
# 1. CREATE FLASK APPLICATION
# ==========================================

app = Flask(__name__)

app.config["SECRET_KEY"] = Config.SECRET_KEY
app.config["JWT_SECRET_KEY"] = Config.SECRET_KEY
app.config["JWT_ACCESS_TOKEN_EXPIRES"] = timedelta(hours=12)

CORS(app)

jwt = JWTManager(app)


# ==========================================
# GEMINI CONFIGURATION
# ==========================================

gemini_client = (
    genai.Client(api_key=Config.GEMINI_API_KEY)
    if Config.GEMINI_API_KEY else None
)

GEMINI_MODEL = os.getenv(
    "GEMINI_MODEL",
    "gemini-3.5-flash-lite"
)


# ==========================================
# JWT ERROR HANDLERS
# ==========================================

@jwt.unauthorized_loader
def handle_missing_token(reason):
    return response(
        "Please log in to access your wishlist.",
        False,
        401
    )


@jwt.invalid_token_loader
def handle_invalid_token(reason):
    return response(
        "Your login session is invalid. Please log in again.",
        False,
        401
    )


@jwt.expired_token_loader
def handle_expired_token(jwt_header, jwt_payload):
    return response(
        "Your login session has expired. Please log in again.",
        False,
        401
    )


# ==========================================
# 2. CONFIGURATION
# ==========================================

FRONTEND_URL = os.getenv(
    "FRONTEND_URL",
    "http://localhost:5173"
)

MAIL_SERVER = os.getenv("MAIL_SERVER", "smtp.gmail.com")
MAIL_PORT = int(os.getenv("MAIL_PORT", "587"))
MAIL_USERNAME = os.getenv("MAIL_USERNAME")
MAIL_PASSWORD = os.getenv("MAIL_PASSWORD")

MAIL_USE_TLS = (
    os.getenv("MAIL_USE_TLS", "True").lower() == "true"
)


# ==========================================
# SERPAPI CONFIGURATION
# ==========================================

SERPAPI_API_KEY = os.getenv("SERPAPI_API_KEY")

SERPAPI_LOCATION = os.getenv(
    "SERPAPI_LOCATION",
    "Hyderabad, Telangana, India"
)


# ==========================================
# 3. HELPER FUNCTIONS
# ==========================================

def response(message, success=True, status=200, **extra):
    data = {
        "success": success,
        "message": message
    }

    data.update(extra)

    return jsonify(data), status


def get_current_user_id():
    try:
        return int(get_jwt_identity())
    except (TypeError, ValueError):
        return None


def generate_reset_token():
    return secrets.token_urlsafe(32)


def hash_reset_token(token):
    return hashlib.sha256(
        token.encode("utf-8")
    ).hexdigest()


def send_reset_email(email, token):

    if not MAIL_USERNAME or not MAIL_PASSWORD:
        raise RuntimeError(
            "Gmail SMTP credentials are missing."
        )

    reset_link = (
        f"{FRONTEND_URL.rstrip('/')}/reset-password"
        f"?token={token}"
    )

    message = EmailMessage()

    message["Subject"] = "GiftGenie - Reset Your Password"
    message["From"] = MAIL_USERNAME
    message["To"] = email

    message.set_content(f"""
Hello,

We received a request to reset your GiftGenie password.

Click the link below to create a new password:

{reset_link}

This link expires in 30 minutes and can only be used once.

If you did not request this password reset, ignore this email.

Thank you,
GiftGenie Team
""")

    with smtplib.SMTP(
        MAIL_SERVER,
        MAIL_PORT,
        timeout=20
    ) as smtp:

        if MAIL_USE_TLS:
            smtp.starttls()

        smtp.login(
            MAIL_USERNAME,
            MAIL_PASSWORD
        )

        smtp.send_message(message)


def get_or_create_wishlist(connection, user_id):

    wishlist = connection.execute(
        text("""
            SELECT wishlist_id
            FROM wishlists
            WHERE user_id = :user_id
            ORDER BY wishlist_id ASC
            LIMIT 1
        """),
        {"user_id": user_id}
    ).mappings().first()

    if wishlist:
        return wishlist["wishlist_id"]

    result = connection.execute(
        text("""
            INSERT INTO wishlists
            (user_id, wishlist_name)
            VALUES
            (:user_id, :wishlist_name)
        """),
        {
            "user_id": user_id,
            "wishlist_name": "My Wishlist"
        }
    )

    return result.lastrowid


def serialize_product(product):

    item = dict(product)

    for key in ("price", "original_price"):
        if isinstance(item.get(key), Decimal):
            item[key] = float(item[key])

    return item


# ==========================================
# GOOGLE SHOPPING SEARCH HELPER
# ==========================================

def search_google_shopping(query, budget=None):

    if not SERPAPI_API_KEY:
        app.logger.warning(
            "SerpApi key is not configured."
        )
        return []

    try:

        params = {
            "engine": "google_shopping",
            "q": f"{query} gift India",
            "location": SERPAPI_LOCATION,
            "hl": "en",
            "gl": "in",
            "api_key": SERPAPI_API_KEY
        }

        api_response = requests.get(
            "https://serpapi.com/search.json",
            params=params,
            timeout=20
        )

        api_response.raise_for_status()

        shopping_results = api_response.json().get(
            "shopping_results",
            []
        )

        external_products = []

        for index, item in enumerate(shopping_results):

            price = item.get("extracted_price")

            if price is None:
                continue

            try:
                price = float(price)
            except (TypeError, ValueError):
                continue

            if budget is not None and price > budget:
                continue

            external_products.append({
                "external_id": str(
                    item.get("product_id")
                    or f"external-{index}"
                ),
                "product_name": item.get(
                    "title",
                    "Gift product"
                ),
                "display_price": price,
                "image_url": item.get("thumbnail"),
                "product_url": (
                    item.get("product_link")
                    or item.get("link")
                ),
                "seller_name": item.get(
                    "source",
                    "Online seller"
                ),
                "rating": item.get("rating"),
                "reviews": item.get("reviews"),
                "delivery": item.get("delivery"),
                "source": "Google Shopping",
                "is_external": True
            })

        return external_products[:12]

    except requests.RequestException:
        app.logger.exception(
            "Google Shopping search failed."
        )
        return []

    except Exception:
        app.logger.exception(
            "Unexpected SerpApi error."
        )
        return []


# ==========================================
# 4. HOME ROUTE
# ==========================================

@app.route("/", methods=["GET"])
def home():
    return jsonify({
        "message": "Welcome to GiftGenie API!",
        "status": "Backend running successfully"
    })


# ==========================================
# 5. HEALTH CHECK
# ==========================================

@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({
        "success": True,
        "message": "GiftGenie backend is healthy"
    })


# ==========================================
# 6. USER SIGNUP
# ==========================================

@app.route("/api/auth/signup", methods=["POST"])
def signup():

    data = request.get_json(silent=True) or {}

    full_name = data.get("full_name", "").strip()
    email = data.get("email", "").strip().lower()
    phone = data.get("phone", "").strip()
    password = data.get("password", "")

    if not all([full_name, email, phone, password]):
        return response(
            "All fields are required.",
            False,
            400
        )

    if "@" not in email or "." not in email.split("@")[-1]:
        return response(
            "Enter a valid email address.",
            False,
            400
        )

    if len(password) < 8:
        return response(
            "Password must contain at least 8 characters.",
            False,
            400
        )

    if len(phone) > 15:
        return response(
            "Phone number is too long.",
            False,
            400
        )

    password_hash = generate_password_hash(password)

    try:

        with engine.begin() as connection:

            result = connection.execute(
                text("""
                    INSERT INTO users
                    (
                        full_name,
                        email,
                        phone,
                        password_hash,
                        role
                    )
                    VALUES
                    (
                        :full_name,
                        :email,
                        :phone,
                        :password_hash,
                        'customer'
                    )
                """),
                {
                    "full_name": full_name,
                    "email": email,
                    "phone": phone,
                    "password_hash": password_hash
                }
            )

            user_id = result.lastrowid

        access_token = create_access_token(
            identity=str(user_id)
        )

        return response(
            "Account created successfully!",
            True,
            201,
            access_token=access_token,
            user={
                "user_id": user_id,
                "full_name": full_name,
                "email": email,
                "phone": phone,
                "role": "customer"
            }
        )

    except IntegrityError:
        return response(
            "This email is already registered.",
            False,
            409
        )

    except Exception:
        app.logger.exception("Signup failed")
        return response(
            "Unable to create account.",
            False,
            500
        )


# ==========================================
# 7. USER LOGIN
# ==========================================

@app.route("/api/auth/login", methods=["POST"])
def login():

    data = request.get_json(silent=True) or {}

    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    if not email or not password:
        return response(
            "Email and password are required.",
            False,
            400
        )

    try:

        with engine.connect() as connection:

            user = connection.execute(
                text("""
                    SELECT
                        user_id,
                        full_name,
                        email,
                        phone,
                        password_hash,
                        role,
                        is_active
                    FROM users
                    WHERE email = :email
                    LIMIT 1
                """),
                {"email": email}
            ).mappings().first()

        if not user or not check_password_hash(
            user["password_hash"],
            password
        ):
            return response(
                "Invalid email or password.",
                False,
                401
            )

        if not user["is_active"]:
            return response(
                "Your account is inactive.",
                False,
                403
            )

        access_token = create_access_token(
            identity=str(user["user_id"])
        )

        return response(
            "Login successful!",
            True,
            200,
            access_token=access_token,
            user={
                "user_id": user["user_id"],
                "full_name": user["full_name"],
                "email": user["email"],
                "phone": user["phone"],
                "role": user["role"]
            }
        )

    except Exception:
        app.logger.exception("Login failed")
        return response(
            "Unable to process login.",
            False,
            500
        )

# ==========================================
# 8. FORGOT PASSWORD
# ==========================================

@app.route("/api/auth/forgot-password", methods=["POST"])
def forgot_password():

    data = request.get_json(silent=True) or {}

    email = data.get("email", "").strip().lower()

    if not email:
        return response(
            "Email is required.",
            False,
            400
        )

    generic_message = (
        "If the account exists, password reset instructions "
        "will be sent to your email."
    )

    try:

        with engine.connect() as connection:

            user = connection.execute(
                text("""
                    SELECT user_id
                    FROM users
                    WHERE email = :email
                    LIMIT 1
                """),
                {"email": email}
            ).mappings().first()

        if not user:
            return response(generic_message)

        raw_token = generate_reset_token()
        token_hash = hash_reset_token(raw_token)

        expires_at = datetime.utcnow() + timedelta(minutes=30)

        with engine.begin() as connection:

            connection.execute(
                text("""
                    UPDATE password_reset_tokens
                    SET used_at = UTC_TIMESTAMP()
                    WHERE user_id = :user_id
                    AND used_at IS NULL
                """),
                {"user_id": user["user_id"]}
            )

            connection.execute(
                text("""
                    INSERT INTO password_reset_tokens
                    (user_id, token_hash, expires_at)
                    VALUES
                    (:user_id, :token_hash, :expires_at)
                """),
                {
                    "user_id": user["user_id"],
                    "token_hash": token_hash,
                    "expires_at": expires_at
                }
            )

        try:

            send_reset_email(
                email,
                raw_token
            )

        except Exception:

            app.logger.exception(
                "Reset email sending failed"
            )

            with engine.begin() as connection:

                connection.execute(
                    text("""
                        DELETE FROM password_reset_tokens
                        WHERE token_hash = :token_hash
                    """),
                    {"token_hash": token_hash}
                )

            return response(
                "Unable to send the reset email. Please try again later.",
                False,
                500
            )

        return response(generic_message)

    except Exception:

        app.logger.exception("Forgot password failed")

        return response(
            "Unable to process request.",
            False,
            500
        )


# ==========================================
# 9. RESET PASSWORD
# ==========================================

@app.route("/api/auth/reset-password", methods=["POST"])
def reset_password():

    data = request.get_json(silent=True) or {}

    token = data.get("token", "")
    new_password = data.get("new_password", "")

    if not token or not new_password:
        return response(
            "Reset token and new password are required.",
            False,
            400
        )

    if len(new_password) < 8:
        return response(
            "Password must contain at least 8 characters.",
            False,
            400
        )

    token_hash = hash_reset_token(token)
    password_hash = generate_password_hash(new_password)

    try:

        with engine.begin() as connection:

            reset_record = connection.execute(
                text("""
                    SELECT token_id, user_id
                    FROM password_reset_tokens
                    WHERE token_hash = :token_hash
                    AND used_at IS NULL
                    AND expires_at > UTC_TIMESTAMP()
                    LIMIT 1
                    FOR UPDATE
                """),
                {"token_hash": token_hash}
            ).mappings().first()

            if not reset_record:
                return response(
                    "Invalid or expired reset link. Please request a new one.",
                    False,
                    400
                )

            result = connection.execute(
                text("""
                    UPDATE users
                    SET password_hash = :password_hash
                    WHERE user_id = :user_id
                """),
                {
                    "password_hash": password_hash,
                    "user_id": reset_record["user_id"]
                }
            )

            if result.rowcount == 0:
                return response(
                    "User not found.",
                    False,
                    404
                )

            connection.execute(
                text("""
                    UPDATE password_reset_tokens
                    SET used_at = UTC_TIMESTAMP()
                    WHERE token_id = :token_id
                """),
                {"token_id": reset_record["token_id"]}
            )

        return response(
            "Password reset successfully!"
        )

    except Exception:

        app.logger.exception("Password reset failed")

        return response(
            "Unable to reset password.",
            False,
            500
        )


# ==========================================
# 10. FILTER OPTIONS
# ==========================================

@app.route("/api/filters", methods=["GET"])
def get_filter_options():

    try:

        with engine.connect() as connection:

            categories = connection.execute(
                text("""
                    SELECT category_id, category_name
                    FROM categories
                    WHERE is_active = TRUE
                    ORDER BY category_name
                """)
            ).mappings().all()

            occasions = connection.execute(
                text("""
                    SELECT occasion_id, occasion_name
                    FROM occasions
                    ORDER BY occasion_name
                """)
            ).mappings().all()

            relationships = connection.execute(
                text("""
                    SELECT relationship_id, relationship_name
                    FROM relationships
                    ORDER BY relationship_name
                """)
            ).mappings().all()

        return jsonify({
            "success": True,
            "categories": [
                dict(item) for item in categories
            ],
            "occasions": [
                dict(item) for item in occasions
            ],
            "relationships": [
                dict(item) for item in relationships
            ]
        })

    except Exception:

        app.logger.exception(
            "Loading filter options failed"
        )

        return response(
            "Unable to load filter options.",
            False,
            500
        )


# ==========================================
# 11. GET PRODUCTS WITH FILTERS
# ==========================================

@app.route("/api/products", methods=["GET"])
def get_products():

    try:

        page = request.args.get(
            "page",
            1,
            type=int
        )

        per_page = request.args.get(
            "per_page",
            20,
            type=int
        )

        search = request.args.get(
            "search",
            ""
        ).strip()

        category_id = request.args.get(
            "category_id",
            type=int
        )

        occasion_id = request.args.get(
            "occasion_id",
            type=int
        )

        relationship_id = request.args.get(
            "relationship_id",
            type=int
        )

        min_price = request.args.get(
            "min_price",
            type=float
        )

        max_price = request.args.get(
            "max_price",
            type=float
        )

        sort = request.args.get(
            "sort",
            "newest"
        ).lower()

        page = max(1, page)

        per_page = max(
            1,
            min(per_page, 100)
        )

        conditions = [
            "p.status = 'active'",
            "p.stock_quantity > 0"
        ]

        params = {}

        if search:

            conditions.append("""
                (
                    p.product_name LIKE :search
                    OR p.description LIKE :search
                    OR p.brand LIKE :search
                )
            """)

            params["search"] = f"%{search}%"

        if category_id is not None:

            conditions.append(
                "p.category_id = :category_id"
            )

            params["category_id"] = category_id

        if occasion_id is not None:

            conditions.append("""
                EXISTS (
                    SELECT 1
                    FROM product_occasions po
                    WHERE po.product_id = p.product_id
                    AND po.occasion_id = :occasion_id
                )
            """)

            params["occasion_id"] = occasion_id

        if relationship_id is not None:

            conditions.append("""
                EXISTS (
                    SELECT 1
                    FROM product_relationships pr
                    WHERE pr.product_id = p.product_id
                    AND pr.relationship_id = :relationship_id
                )
            """)

            params["relationship_id"] = relationship_id

        if min_price is not None:

            if min_price < 0:
                return response(
                    "Minimum price cannot be negative.",
                    False,
                    400
                )

            conditions.append(
                "p.price >= :min_price"
            )

            params["min_price"] = min_price

        if max_price is not None:

            if max_price < 0:
                return response(
                    "Maximum price cannot be negative.",
                    False,
                    400
                )

            conditions.append(
                "p.price <= :max_price"
            )

            params["max_price"] = max_price

        if (
            min_price is not None
            and max_price is not None
            and min_price > max_price
        ):
            return response(
                "Minimum price cannot exceed maximum price.",
                False,
                400
            )

        where_clause = " AND ".join(conditions)

        sort_options = {
            "low": "p.price ASC",
            "high": "p.price DESC",
            "newest": "p.created_at DESC",
            "popular": "p.created_at DESC",
            "name": "p.product_name ASC"
        }

        order_clause = sort_options.get(
            sort,
            "p.created_at DESC"
        )

        offset = (page - 1) * per_page

        with engine.connect() as connection:

            total = connection.execute(
                text(f"""
                    SELECT COUNT(*)
                    FROM products p
                    WHERE {where_clause}
                """),
                params
            ).scalar() or 0

            products = connection.execute(
                text(f"""
                    SELECT
                        p.product_id,
                        p.category_id,
                        c.category_name,
                        p.product_name,
                        p.description,
                        p.brand,
                        p.price,
                        p.original_price,
                        p.image_url,
                        p.product_url,
                        p.seller_name,
                        p.stock_quantity,
                        p.status
                    FROM products p
                    LEFT JOIN categories c
                        ON p.category_id = c.category_id
                    WHERE {where_clause}
                    ORDER BY {order_clause}
                    LIMIT :limit OFFSET :offset
                """),
                {
                    **params,
                    "limit": per_page,
                    "offset": offset
                }
            ).mappings().all()

        product_list = [
            serialize_product(product)
            for product in products
        ]

        total_pages = (
            (total + per_page - 1) // per_page
            if total else 0
        )

        return jsonify({
            "success": True,
            "products": product_list,
            "page": page,
            "per_page": per_page,
            "total": total,
            "total_pages": total_pages
        })

    except Exception:

        app.logger.exception(
            "Get products failed"
        )

        return response(
            "Unable to fetch products.",
            False,
            500
        )

# ==========================================
# 12. GET USER WISHLIST
# ==========================================

@app.route("/api/wishlist", methods=["GET"])
@jwt_required()
def get_wishlist():

    try:

        user_id = get_current_user_id()

        with engine.connect() as connection:

            wishlist = connection.execute(
                text("""
                    SELECT wishlist_id
                    FROM wishlists
                    WHERE user_id = :user_id
                    ORDER BY created_at DESC
                    LIMIT 1
                """),
                {"user_id": user_id}
            ).mappings().first()

            if not wishlist:
                return jsonify({
                    "success": True,
                    "wishlist": [],
                    "products": []
                })

            products = connection.execute(
                text("""
                    SELECT
                        wi.wishlist_item_id,
                        wi.added_at,
                        p.product_id,
                        p.product_name,
                        p.description,
                        p.brand,
                        p.price,
                        p.original_price,
                        p.image_url,
                        p.product_url,
                        p.seller_name,
                        p.stock_quantity,
                        c.category_name
                    FROM wishlist_items wi
                    JOIN products p
                        ON wi.product_id = p.product_id
                    LEFT JOIN categories c
                        ON p.category_id = c.category_id
                    WHERE wi.wishlist_id = :wishlist_id
                    ORDER BY wi.added_at DESC
                """),
                {
                    "wishlist_id": wishlist["wishlist_id"]
                }
            ).mappings().all()

        wishlist_products = []

        for product in products:

            item = serialize_product(product)

            item["wishlist_item_id"] = product[
                "wishlist_item_id"
            ]

            item["added_at"] = (
                product["added_at"].isoformat()
                if product["added_at"]
                else None
            )

            wishlist_products.append(item)

        return jsonify({
            "success": True,
            "wishlist": wishlist_products,
            "products": wishlist_products
        })

    except Exception:

        app.logger.exception(
            "Get wishlist failed"
        )

        return response(
            "Unable to load wishlist.",
            False,
            500
        )


# ==========================================
# 13. ADD PRODUCT TO WISHLIST
# ==========================================

@app.route("/api/wishlist", methods=["POST"])
@jwt_required()
def add_to_wishlist():

    data = request.get_json(silent=True) or {}

    product_id = data.get("product_id")

    if not product_id:
        return response(
            "Product ID is required.",
            False,
            400
        )

    try:

        user_id = get_current_user_id()

        with engine.begin() as connection:

            product = connection.execute(
                text("""
                    SELECT product_id
                    FROM products
                    WHERE product_id = :product_id
                    AND status = 'active'
                    LIMIT 1
                """),
                {"product_id": product_id}
            ).mappings().first()

            if not product:
                return response(
                    "Product not found.",
                    False,
                    404
                )

            wishlist = connection.execute(
                text("""
                    SELECT wishlist_id
                    FROM wishlists
                    WHERE user_id = :user_id
                    ORDER BY created_at DESC
                    LIMIT 1
                """),
                {"user_id": user_id}
            ).mappings().first()

            if not wishlist:

                result = connection.execute(
                    text("""
                        INSERT INTO wishlists
                        (user_id, wishlist_name)
                        VALUES
                        (:user_id, :wishlist_name)
                    """),
                    {
                        "user_id": user_id,
                        "wishlist_name": "My Wishlist"
                    }
                )

                wishlist_id = result.lastrowid

            else:
                wishlist_id = wishlist["wishlist_id"]

            existing_item = connection.execute(
                text("""
                    SELECT wishlist_item_id
                    FROM wishlist_items
                    WHERE wishlist_id = :wishlist_id
                    AND product_id = :product_id
                    LIMIT 1
                """),
                {
                    "wishlist_id": wishlist_id,
                    "product_id": product_id
                }
            ).mappings().first()

            if existing_item:
                return response(
                    "Product is already in your wishlist.",
                    True,
                    200
                )

            connection.execute(
                text("""
                    INSERT INTO wishlist_items
                    (wishlist_id, product_id)
                    VALUES
                    (:wishlist_id, :product_id)
                """),
                {
                    "wishlist_id": wishlist_id,
                    "product_id": product_id
                }
            )

        return response(
            "Product added to wishlist successfully!"
        )

    except Exception:

        app.logger.exception(
            "Add to wishlist failed"
        )

        return response(
            "Unable to add product to wishlist.",
            False,
            500
        )


# ==========================================
# 14. REMOVE PRODUCT FROM WISHLIST
# ==========================================

@app.route(
    "/api/wishlist/<int:item_id>",
    methods=["DELETE"]
)
@jwt_required()
def remove_from_wishlist(item_id):

    try:

        user_id = get_current_user_id()

        with engine.begin() as connection:

            wishlist = connection.execute(
                text("""
                    SELECT wishlist_id
                    FROM wishlists
                    WHERE user_id = :user_id
                    ORDER BY created_at DESC
                    LIMIT 1
                """),
                {"user_id": user_id}
            ).mappings().first()

            if not wishlist:
                return response(
                    "Wishlist not found.",
                    False,
                    404
                )

            result = connection.execute(
                text("""
                    DELETE FROM wishlist_items
                    WHERE wishlist_item_id = :item_id
                    AND wishlist_id = :wishlist_id
                """),
                {
                    "item_id": item_id,
                    "wishlist_id": wishlist["wishlist_id"]
                }
            )

            if result.rowcount == 0:
                return response(
                    "Wishlist item not found.",
                    False,
                    404
                )

        return response(
            "Product removed from wishlist successfully!"
        )

    except Exception:

        app.logger.exception(
            "Remove from wishlist failed"
        )

        return response(
            "Unable to remove product from wishlist.",
            False,
            500
        )


# ==========================================
# 15. HYBRID AI GIFT RECOMMENDATION CHATBOT
# MySQL + Google Shopping + Gemini
# ==========================================

@app.route("/api/ai/chat", methods=["POST"])
@jwt_required()
def giftgenie_ai_chat():
    """Recommend gifts using saved catalogue products, Google Shopping and Gemini."""

    user_id = get_current_user_id()
    if user_id is None:
        return response("Invalid user token.", False, 401)

    data = request.get_json(silent=True) or {}
    message = data.get("message", "")

    if not isinstance(message, str):
        return response("Message must be text.", False, 400)

    message = message.strip()
    if len(message) > 2000:
        return response("Message is too long.", False, 400)

    budget = data.get("budget")
    occasion_id = data.get("occasion_id")
    relationship_id = data.get("relationship_id")

    try:
        # Validate optional budget.
        if budget not in (None, ""):
            try:
                budget = float(budget)
            except (TypeError, ValueError):
                return response("Invalid budget.", False, 400)
            if budget < 0:
                return response("Budget cannot be negative.", False, 400)
        else:
            budget = None

        # Validate optional occasion ID.
        if occasion_id not in (None, ""):
            try:
                occasion_id = int(occasion_id)
            except (TypeError, ValueError):
                return response("Invalid occasion.", False, 400)
            if occasion_id <= 0:
                return response("Invalid occasion.", False, 400)
        else:
            occasion_id = None

        # Validate optional recipient/relationship ID.
        if relationship_id not in (None, ""):
            try:
                relationship_id = int(relationship_id)
            except (TypeError, ValueError):
                return response("Invalid relationship.", False, 400)
            if relationship_id <= 0:
                return response("Invalid relationship.", False, 400)
        else:
            relationship_id = None

        # The user may submit preferences without typing a message.
        if not message and budget is None and occasion_id is None and relationship_id is None:
            return response(
                "Enter a gift request or select at least one preference.",
                False,
                400
            )

        occasion_name = None
        relationship_name = None

        # Resolve selected IDs to readable names and validate they exist.
        with engine.connect() as connection:
            if occasion_id is not None:
                occasion = connection.execute(
                    text("""
                        SELECT occasion_name
                        FROM occasions
                        WHERE occasion_id = :occasion_id
                        LIMIT 1
                    """),
                    {"occasion_id": occasion_id}
                ).mappings().first()
                if not occasion:
                    return response("Selected occasion was not found.", False, 400)
                occasion_name = occasion["occasion_name"]

            if relationship_id is not None:
                relationship = connection.execute(
                    text("""
                        SELECT relationship_name
                        FROM relationships
                        WHERE relationship_id = :relationship_id
                        LIMIT 1
                    """),
                    {"relationship_id": relationship_id}
                ).mappings().first()
                if not relationship:
                    return response("Selected recipient was not found.", False, 400)
                relationship_name = relationship["relationship_name"]

        # Build parameterized SQL filters for the local GiftGenie catalogue.
        conditions = [
            "p.status = 'active'",
            "p.stock_quantity > 0"
        ]
        params = {}

        if budget is not None:
            conditions.append("p.price <= :budget")
            params["budget"] = budget

        if occasion_id is not None:
            conditions.append("""
                EXISTS (
                    SELECT 1
                    FROM product_occasions po
                    WHERE po.product_id = p.product_id
                      AND po.occasion_id = :occasion_id
                )
            """)
            params["occasion_id"] = occasion_id

        if relationship_id is not None:
            conditions.append("""
                EXISTS (
                    SELECT 1
                    FROM product_relationships pr
                    WHERE pr.product_id = p.product_id
                      AND pr.relationship_id = :relationship_id
                )
            """)
            params["relationship_id"] = relationship_id

        where_clause = " AND ".join(conditions)

        with engine.connect() as connection:
            rows = connection.execute(
                text(f"""
                    SELECT
                        p.product_id,
                        p.category_id,
                        c.category_name,
                        p.product_name,
                        p.description,
                        p.brand,
                        p.price,
                        p.original_price,
                        p.image_url,
                        p.product_url,
                        p.seller_name,
                        p.stock_quantity,
                        p.status
                    FROM products p
                    LEFT JOIN categories c
                        ON p.category_id = c.category_id
                    WHERE {where_clause}
                    ORDER BY p.created_at DESC
                    LIMIT 100
                """),
                params
            ).mappings().all()

        products = [serialize_product(row) for row in rows]

        # Rank local matches by words in the customer's request.
        # Occasion, recipient and budget are already enforced by SQL filters.
        ignored_words = {
            "the", "and", "for", "with", "that", "this", "gift",
            "gifts", "want", "need", "please", "under", "around",
            "something", "someone", "my", "to", "a", "an", "of"
        }
        keywords = {
            word.lower().strip(".,!?;:()[]{}\"'")
            for word in message.split()
        } - ignored_words

        def local_relevance(product):
            searchable = " ".join(str(product.get(field) or "") for field in (
                "product_name", "description", "brand", "category_name"
            )).lower()
            return sum(1 for word in keywords if word and word in searchable)

        if keywords:
            products.sort(key=local_relevance, reverse=True)

        # Search external shopping results using all available preferences.
        external_query_parts = []
        if message:
            external_query_parts.append(message)
        if occasion_name:
            external_query_parts.append(occasion_name)
        if relationship_name:
            external_query_parts.append(f"gift for {relationship_name}")
        if not external_query_parts:
            external_query_parts.append("gift ideas")

        external_query = " ".join(external_query_parts)
        external_products = []
        external_search_available = False

        if SERPAPI_API_KEY:
            try:
                external_products = search_google_shopping(external_query, budget)
                external_search_available = True
            except Exception:
                app.logger.exception("Google Shopping search failed")
                external_products = []
                external_search_available = False

        # Give Gemini only product facts returned by the catalogue/search APIs.
        local_catalogue = [
            {
                "product_id": product.get("product_id"),
                "product_name": product.get("product_name"),
                "description": product.get("description"),
                "category": product.get("category_name"),
                "brand": product.get("brand"),
                "price": product.get("price"),
                "seller": product.get("seller_name"),
                "product_url": product.get("product_url")
            }
            for product in products[:20]
        ]

        shopping_catalogue = [
            {
                "external_id": product.get("external_id"),
                "product_name": product.get("product_name"),
                "price": product.get("display_price"),
                "seller": product.get("seller_name"),
                "rating": product.get("rating"),
                "reviews": product.get("reviews"),
                "source": product.get("source"),
                "product_url": product.get("product_url")
            }
            for product in external_products[:12]
        ]

        prompt = f"""
You are GiftGenie, a friendly gift recommendation assistant for customers in India.
Help the customer choose a thoughtful and practical gift.

CUSTOMER'S MESSAGE:
{message or "No typed message; use the selected preferences."}

SELECTED BUDGET:
{f"₹{budget:,.2f}" if budget is not None else "Not specified"}

SELECTED OCCASION:
{occasion_name or "Not specified"}

RECIPIENT:
{relationship_name or "Not specified"}

LOCAL PRODUCTS FROM THE GIFTGENIE MYSQL CATALOGUE:
{local_catalogue}

EXTERNAL PRODUCTS FROM GOOGLE SHOPPING:
{shopping_catalogue}

RULES:
- Respect the selected budget and preferences.
- Explain briefly why a product suits the recipient and occasion.
- Use Indian Rupees when discussing prices.
- Only mention product details that appear in the supplied catalogues.
- Never invent product names, prices, ratings, sellers, stock, or URLs.
- Do not claim external product availability is guaranteed.
- If there are no matching products, say so honestly and suggest changing a preference.
- Keep the answer friendly and concise.
"""

        if gemini_client is not None:
            result = gemini_client.models.generate_content(
                model=GEMINI_MODEL,
                contents=prompt
            )
            reply_text = getattr(result, "text", None)
            if not reply_text:
                reply_text = (
                    "I found some possible gifts based on your preferences. "
                    "Please review the product cards below."
                )
        else:
            reply_text = (
                "I found products matching the filters you selected. "
                "Please review the product cards below."
            )

        applied_preferences = {
            "budget": budget,
            "occasion_id": occasion_id,
            "occasion": occasion_name,
            "relationship_id": relationship_id,
            "relationship": relationship_name
        }

        return response(
            "Recommendations generated successfully!",
            True,
            200,
            reply=reply_text,
            products=products[:20],
            external_products=external_products,
            external_search_available=external_search_available,
            applied_preferences=applied_preferences
        )

    except Exception:
        app.logger.exception("GiftGenie hybrid AI chatbot failed")
        return response(
            "Unable to generate recommendations. Please try again.",
            False,
            500
        )


# ==========================================
# 16. USER PROFILE API
# ==========================================

@app.route("/api/profile", methods=["GET", "PUT"])
@jwt_required()
def user_profile():

    user_id = get_current_user_id()

    if user_id is None:
        return response(
            "Invalid login session.",
            False,
            401
        )

    # ======================================
    # GET USER PROFILE
    # ======================================

    if request.method == "GET":

        try:

            with engine.connect() as connection:

                user = connection.execute(
                    text("""
                        SELECT
                            user_id,
                            full_name,
                            email,
                            phone,
                            role,
                            created_at
                        FROM users
                        WHERE user_id = :user_id
                        LIMIT 1
                    """),
                    {"user_id": user_id}
                ).mappings().first()

            if not user:
                return response(
                    "User not found.",
                    False,
                    404
                )

            profile_data = dict(user)

            if profile_data.get("created_at"):
                profile_data["created_at"] = (
                    profile_data["created_at"].isoformat()
                )

            return jsonify({
                "success": True,
                "profile": profile_data
            }), 200

        except Exception:

            app.logger.exception(
                "Fetching user profile failed"
            )

            return response(
                "Unable to load profile.",
                False,
                500
            )

    # ======================================
    # UPDATE USER PROFILE
    # ======================================

    data = request.get_json(silent=True) or {}

    full_name = data.get("full_name", "")
    phone = data.get("phone", "")

    if not isinstance(full_name, str):
        return response(
            "Invalid full name.",
            False,
            400
        )

    if not isinstance(phone, str):
        return response(
            "Invalid phone number.",
            False,
            400
        )

    full_name = full_name.strip()
    phone = phone.strip()

    if not full_name:
        return response(
            "Full name is required.",
            False,
            400
        )

    if len(full_name) > 150:
        return response(
            "Full name cannot exceed 150 characters.",
            False,
            400
        )

    if len(phone) > 15:
        return response(
            "Phone number cannot exceed 15 characters.",
            False,
            400
        )

    try:

        with engine.begin() as connection:

            result = connection.execute(
                text("""
                    UPDATE users
                    SET
                        full_name = :full_name,
                        phone = :phone,
                        updated_at = CURRENT_TIMESTAMP
                    WHERE user_id = :user_id
                """),
                {
                    "full_name": full_name,
                    "phone": phone,
                    "user_id": user_id
                }
            )

            if result.rowcount == 0:
                return response(
                    "User not found.",
                    False,
                    404
                )

            updated_user = connection.execute(
                text("""
                    SELECT
                        user_id,
                        full_name,
                        email,
                        phone,
                        role,
                        created_at
                    FROM users
                    WHERE user_id = :user_id
                    LIMIT 1
                """),
                {"user_id": user_id}
            ).mappings().first()

        if not updated_user:
            return response(
                "Unable to retrieve updated profile.",
                False,
                500
            )

        profile_data = dict(updated_user)

        if profile_data.get("created_at"):
            profile_data["created_at"] = (
                profile_data["created_at"].isoformat()
            )

        return jsonify({
            "success": True,
            "message": "Profile updated successfully!",
            "profile": profile_data
        }), 200

    except Exception:

        app.logger.exception(
            "Updating user profile failed"
        )

        return response(
            "Unable to update profile.",
            False,
            500
        )


# ==========================================
# 17. RUN APPLICATION
# ==========================================

if __name__ == "__main__":

    app.run(
        debug=True,
        host="127.0.0.1",
        port=5000
    )
