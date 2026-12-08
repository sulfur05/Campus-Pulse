
# CampusPulse - Complaint Intelligence Integration

from .classification import classify_complaint
from .priority import detect_priority
from .duplicate_detection import find_similar_complaints


def analyze_complaint(
    title,
    description,
    location,
    existing_complaints=None,
    created_at=None
):
    """
    Perform complete AI analysis of a student complaint.

    Combines:
    1. Complaint classification
    2. Department recommendation
    3. Priority detection
    4. Duplicate complaint detection

    Returns a structured result for the backend.
    """

    if existing_complaints is None:
        existing_complaints = []

    # Step 1: Classify the complaint
    classification_result = classify_complaint(
        title,
        description,
        location
    )

    # Step 2: Detect complaint priority
    complaint_text = f"{title} {description}"

    priority_result = detect_priority(
        complaint_text
    )

    # Step 3: Find potentially duplicate complaints
    duplicate_result = find_similar_complaints(
        title=title,
        description=description,
        location=location,
        existing_complaints=existing_complaints,
        created_at=created_at
    )

    # Step 4: Combine all results
    result = {
        "category": classification_result["category"],

        "department": classification_result["department"],

        "confidence": classification_result["confidence"],

        "priority": priority_result["priority"],

        "duplicate_found": duplicate_result["duplicate_found"],

        "possible_duplicates": duplicate_result[
            "possible_duplicates"
        ],

        # Backend/admin will decide incident assignment
        "incident_id": None
    }

    return result
