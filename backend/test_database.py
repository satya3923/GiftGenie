from database import test_connection

if __name__ == "__main__":
    print("Testing GiftGenie MySQL connection...")

    try:
        result = test_connection()

        if result:
            print("SUCCESS: MySQL connected!")
        else:
            print("FAILED: Could not connect to MySQL.")

    except Exception as e:
        print("Database error:", e)
