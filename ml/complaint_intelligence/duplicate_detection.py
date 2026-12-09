
# CampusPulse - Duplicate Complaint Detection

from datetime import datetime, timedelta

from sentence_transformers import SentenceTransformer
from sklearn.metrics.pairwise import cosine_similarity


# Initial configuration

MODEL_NAME = "all-MiniLM-L6-v2"

SIMILARITY_THRESHOLD = 0.80

TIME_WINDOW_HOURS = 24

# Load the model only once
_model = None


def get_embedding_model():
    """Load and reuse the sentence embedding model."""

    global _model

    if _model is None:
        _model = SentenceTransformer(MODEL_NAME)

    return _model


def get_field(complaint, field, default=None):
    """Read a field from a dictionary or an object."""

    if isinstance(complaint, dict):
        return complaint.get(field, default)

    return getattr(complaint, field, default)


def normalize_location(location):
    """Normalize location for comparison."""

    if not isinstance(location, str):
        return ""

    return " ".join(location.lower().strip().split())


def parse_datetime(value):
    """Convert a datetime string into a datetime object."""

    if isinstance(value, datetime):
        return value

    if isinstance(value, str):
        try:
            return datetime.fromisoformat(
                value.replace("Z", "+00:00")
            )
        except ValueError:
            return None

    return None


def is_within_time_window(new_time, old_time):
    """Check whether two complaint times are within 24 hours."""

    # If timestamps are unavailable, don't reject based on time.
    if new_time is None or old_time is None:
        return True

    # Avoid comparing timezone-aware and naive datetimes
    if (new_time.tzinfo is None) != (old_time.tzinfo is None):
        return False

    difference = abs(new_time - old_time)

    return difference <= timedelta(hours=TIME_WINDOW_HOURS)


def find_similar_complaints(
    title,
    description,
    location,
    existing_complaints,
    created_at=None
):
    """
    Find potentially duplicate complaints.

    Compares complaint text using sentence embeddings,
    location and reporting time.

    Does not automatically confirm or merge duplicates.
    """

    if not all(
        isinstance(value, str) and value.strip()
        for value in [title, description, location]
    ):
        return {
            "duplicate_found": False,
            "possible_duplicates": []
        }

    if not existing_complaints:
        return {
            "duplicate_found": False,
            "possible_duplicates": []
        }

    new_location = normalize_location(location)

    new_text = f"{title.strip()}. {description.strip()}"

    new_time = parse_datetime(created_at)

    # Filter complaints before generating embeddings
    candidate_complaints = []
    candidate_texts = []

    for complaint in existing_complaints:

        old_id = get_field(complaint, "id")

        old_title = get_field(complaint, "title", "")
        old_description = get_field(
            complaint, "description", ""
        )

        old_location = normalize_location(
            get_field(complaint, "location", "")
        )

        old_time = parse_datetime(
            get_field(complaint, "created_at")
        )

        # Skip complaints without matching locations
        if not old_location or old_location != new_location:
            continue

        # Check reporting time
        if not is_within_time_window(new_time, old_time):
            continue

        if not isinstance(old_title, str):
            old_title = ""

        if not isinstance(old_description, str):
            old_description = ""

        old_text = f"{old_title.strip()}. {old_description.strip()}"

        if not old_title.strip() and not old_description.strip():
            continue

        candidate_complaints.append(complaint)
        candidate_texts.append(old_text)

    if not candidate_complaints:
        return {
            "duplicate_found": False,
            "possible_duplicates": []
        }

    # Generate all embeddings together
    model = get_embedding_model()

    embeddings = model.encode(
        [new_text] + candidate_texts,
        normalize_embeddings=True
    )

    new_embedding = embeddings[0:1]
    old_embeddings = embeddings[1:]

    # Calculate similarity in one operation
    similarities = cosine_similarity(
        new_embedding,
        old_embeddings
    )[0]

    possible_duplicates = []

    for complaint, similarity in zip(
        candidate_complaints, similarities
    ):

        if similarity >= SIMILARITY_THRESHOLD:

            possible_duplicates.append({
                "complaint_id": get_field(complaint, "id"),
                "similarity": round(float(similarity), 3),
                "existing_incident_id": get_field(
                    complaint, "incident_id"
                )
            })

    # Show highest similarity first
    possible_duplicates.sort(
        key=lambda item: item["similarity"],
        reverse=True
    )

    return {
        "duplicate_found": len(possible_duplicates) > 0,
        "possible_duplicates": possible_duplicates
    }
