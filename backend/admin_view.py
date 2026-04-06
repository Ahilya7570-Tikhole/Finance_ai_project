import sqlite3
import os
from datetime import datetime

# Path to the database
DB_PATH = os.path.join(os.path.dirname(__file__), 'instance', 'spendiq.db')

def get_connection():
    return sqlite3.connect(DB_PATH)

def view_users():
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT id, username, email FROM user")
    users = cursor.fetchall()
    print("\n=== Registered Users ===")
    print(f"{'ID':<5} {'Username':<20} {'Email':<30}")
    print("-" * 60)
    for user in users:
        print(f"{user[0]:<5} {user[1]:<20} {user[2]:<30}")
    conn.close()

def view_reports():
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT id, user_id, filename, created_at FROM report")
    reports = cursor.fetchall()
    print("\n=== Generated Reports ===")
    print(f"{'ID':<5} {'User ID':<10} {'Filename':<30} {'Created At':<20}")
    print("-" * 70)
    for report in reports:
        print(f"{report[0]:<5} {report[1]:<10} {report[2]:<30} {report[3]:<20}")
    conn.close()

def view_feedback():
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT id, name, email, message, created_at FROM feedback")
    feedbacks = cursor.fetchall()
    print("\n=== User Feedback ===")
    print(f"{'ID':<5} {'Name':<20} {'Email':<30} {'Message':<40} {'Date':<20}")
    print("-" * 120)
    for fb in feedbacks:
        # Truncate message for better display
        msg = fb[3][:37] + "..." if len(fb[3]) > 37 else fb[3]
        print(f"{fb[0]:<5} {str(fb[1]):<20} {fb[2]:<30} {msg:<40} {fb[4]:<20}")
    conn.close()

if __name__ == "__main__":
    if not os.path.exists(DB_PATH):
        print(f"Error: Database not found at {DB_PATH}")
    else:
        view_users()
        view_reports()
        view_feedback()
