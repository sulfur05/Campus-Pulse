
# CampusPulse - ML-based Complaint Classification

from sentence_transformers import SentenceTransformer
from sklearn.metrics.pairwise import cosine_similarity

from .complaint_categories import (
    CATEGORIES,
    DEPARTMENTS,
    CATEGORY_TO_DEPARTMENT
)


MODEL_NAME = "all-MiniLM-L6-v2"

# Minimum similarity required to assign a category.
# This is an initial threshold and will be evaluated later.
CLASSIFICATION_THRESHOLD = 0.40

# Minimum difference between the top two category scores
CLASSIFICATION_MARGIN = 0.05

# Descriptions representing each complaint category

CATEGORY_DESCRIPTIONS = {
    "C01": (
        "Internet and Wi-Fi connectivity problems in any campus "
        "location including hostels, hostel rooms, classrooms, "
        "library, laboratories and offices. Includes Wi-Fi not "
        "working, slow internet, frequent disconnections, weak "
        "Wi-Fi signals, network outages, router problems and "
        "unstable internet connectivity."
    ),

    "C02": (
        "Hostel accommodation and management problems including "
        "room allocation, room changes, hostel maintenance, "
        "hostel facilities, hostel administration and accommodation "
        "related issues, excluding internet and Wi-Fi connectivity."
    ),

    "C03": (
        "Classroom infrastructure problems involving desks, "
        "chairs, benches, blackboards, projectors, "
        "screens and classroom equipment."
    ),

    "C04": (
        "Sanitation and cleanliness problems involving dirty "
        "washrooms, unclean corridors, garbage, waste disposal "
        "and housekeeping."
    ),

    "C05": (
        "Electrical problems involving fans, lights, switches, "
        "wiring, power supply, electrical sockets, short circuits "
        "and electrical equipment."
    ),

    "C06": (
        "Water supply and plumbing problems involving water "
        "shortages, leaking taps, broken pipes, drainage, "
        "bathroom plumbing and sewage."
    ),

    "C07": (
        "Student administrative and academic documentation issues "
        "including bonafide certificates, obtaining certificates, "
        "character certificates, transcripts, student ID cards, "
        "document verification, student records, enrollment records, "
        "and delays in receiving official college documents."
    ),

    "C08": (
        "Financial and fee-related problems involving tuition "
        "fees, incorrect charges, refunds, scholarships, "
        "payments and account transactions."
    ),

    "C09": (
        "Campus safety and security problems involving "
        "unauthorized entry, theft, harassment, security guards, "
        "unsafe areas and suspicious activities."
    ),

    "C10": (
        "Other unrelated or unclassified college complaints "
        "that do not clearly belong to any defined category."
    )
}



# Load model only once
_model = None
_category_embeddings = None


def get_model():
    """Load and reuse the Sentence Transformer model."""

    global _model

    if _model is None:
        _model = SentenceTransformer(MODEL_NAME)

    return _model


def get_category_embeddings():
    """Generate and cache category description embeddings."""

    global _category_embeddings

    if _category_embeddings is None:
        model = get_model()

        category_ids = list(CATEGORY_DESCRIPTIONS.keys())

        descriptions = [
            CATEGORY_DESCRIPTIONS[category_id]
            for category_id in category_ids
        ]

        embeddings = model.encode(
            descriptions,
            normalize_embeddings=True
        )

        _category_embeddings = {
            category_id: embedding
            for category_id, embedding
            in zip(category_ids, embeddings)
        }

    return _category_embeddings


def classify_complaint(title, description, location):
    """
    Classify a complaint using semantic similarity.

    Returns category, department and similarity-based
    confidence indicator.
    """

    if not all(
        isinstance(value, str) and value.strip()
        for value in [title, description, location]
    ):
        return {
            "category": CATEGORIES["C10"]["name"],
            "department": DEPARTMENTS["D10"],
            "confidence": 0.0
        }

    # Location is not used to decide complaint category.
    complaint_text = f"{title.strip()}. {description.strip()}"

    model = get_model()

    complaint_embedding = model.encode(
        [complaint_text],
        normalize_embeddings=True
    )

    category_embeddings = get_category_embeddings()

    category_ids = list(category_embeddings.keys())

    embeddings = [
        category_embeddings[category_id]
        for category_id in category_ids
    ]

    similarities = cosine_similarity(
        complaint_embedding,
        embeddings
    )[0]

    # Sort categories by similarity score
    sorted_indices = similarities.argsort()[::-1]

    best_index = sorted_indices[0]
    second_index = sorted_indices[1]

    best_category = category_ids[best_index]

    best_score = float(similarities[best_index])
    second_score = float(similarities[second_index])

    # Calculate the difference between the top two scores
    score_margin = best_score - second_score

    # Send uncertain complaints for manual review
    if (
        best_score < CLASSIFICATION_THRESHOLD
        or (
            best_category != "C10"
            and score_margin < CLASSIFICATION_MARGIN
        )
    ):
        return {
            "category": CATEGORIES["C10"]["name"],
            "department": DEPARTMENTS["D10"],
            "confidence": round(best_score, 3)
        }

    department_id = CATEGORY_TO_DEPARTMENT[best_category]

    return {
        "category": CATEGORIES[best_category]["name"],
        "department": DEPARTMENTS[department_id],
        "confidence": round(best_score, 3)
    }
