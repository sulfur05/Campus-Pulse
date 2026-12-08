from app.database import SessionLocal, init_db
from app.models import User, Complaint


def seed_database():
    init_db()

    db = SessionLocal()

    try:
        # Create mock users
        users_data = [
            {
                "name": "Riya Patil",
                "email": "riya@student.iiitl.ac.in",
                "role": "student"
            },
            {
                "name": "Aarav Sharma",
                "email": "aarav@student.iiitl.ac.in",
                "role": "student"
            },
            {
                "name": "Campus Admin",
                "email": "admin@campuspulse.com",
                "role": "admin"
            }
        ]

        users = {}

        for user_data in users_data:
            user = db.query(User).filter(
                User.email == user_data["email"]
            ).first()

            if not user:
                user = User(**user_data)
                db.add(user)
                db.flush()

            users[user_data["email"]] = user

        db.commit()

        # Create mock complaints
        complaints_data = [
            {
                "student_id": users["riya@student.iiitl.ac.in"].id,
                "title": "Broken lights in library",
                "description": "Lights on the second floor are not working.",
                "category": "Electrical",
                "location": "Central Library, Floor 2",
                "department": "Maintenance",
                "priority": "Medium",
                "status": "Received",
                "confidence": 0.94
            },
            {
                "student_id": users["aarav@student.iiitl.ac.in"].id,
                "title": "Water leakage in hostel",
                "description": "There is water leaking from the bathroom ceiling.",
                "category": "Plumbing",
                "location": "Hostel Block A",
                "department": "Maintenance",
                "priority": "High",
                "status": "In Progress",
                "confidence": 0.89
            },
            {
                "student_id": users["riya@student.iiitl.ac.in"].id,
                "title": "Wi-Fi not working",
                "description": "The Wi-Fi connection keeps disconnecting.",
                "category": "Network",
                "location": "Academic Block",
                "department": "IT Support",
                "priority": "Medium",
                "status": "Resolved",
                "confidence": 0.97
            },
            {
                "student_id": users["aarav@student.iiitl.ac.in"].id,
                "title": "Unclean washrooms",
                "description": "The washrooms near the cafeteria need cleaning.",
                "category": "Sanitation",
                "location": "Cafeteria",
                "department": "Housekeeping",
                "priority": "Low",
                "status": "Under Review",
                "confidence": 0.72
            }
        ]

        for complaint_data in complaints_data:
            existing = db.query(Complaint).filter(
                Complaint.title == complaint_data["title"]
            ).first()

            if not existing:
                db.add(Complaint(**complaint_data))

        db.commit()

        print("Database seeded successfully!")

    except Exception:
        db.rollback()
        raise

    finally:
        db.close()


if __name__ == "__main__":
    seed_database()