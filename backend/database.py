
from sqlalchemy import create_engine, text
from sqlalchemy.engine import URL
from config import Config

# Create MySQL database connection
DATABASE_URL = URL.create(
    drivername="mysql+pymysql",
    username=Config.DB_USER,
    password=Config.DB_PASSWORD,
    host=Config.DB_HOST,
    port=Config.DB_PORT,
    database=Config.DB_NAME
)

# Create SQLAlchemy engine
engine = create_engine(
    DATABASE_URL,
    pool_pre_ping=True,
    pool_recycle=3600,
    echo=False
)


# Function to test database connection
def test_connection():

    try:
        with engine.connect() as connection:

            result = connection.execute(
                text("SELECT DATABASE()")
            )

            database_name = result.scalar()

            return {
                "success": True,
                "database": database_name,
                "message": "MySQL connected successfully!"
            }

    except Exception as error:

        return {
            "success": False,
            "message": str(error)
        }
