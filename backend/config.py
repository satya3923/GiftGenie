
import os
from dotenv import load_dotenv

# Load environment variables from backend/.env
load_dotenv()

class Config:

    SECRET_KEY = os.getenv("SECRET_KEY")

    # MySQL configuration
    DB_HOST = os.getenv("DB_HOST", "localhost")
    DB_PORT = int(os.getenv("DB_PORT", 3307))
    DB_USER = os.getenv("DB_USER", "root")
    DB_PASSWORD = os.getenv("DB_PASSWORD", "")
    DB_NAME = os.getenv("DB_NAME", "giftgenie_db")

    # Google Gemini configuration
    GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
