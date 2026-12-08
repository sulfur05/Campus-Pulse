
# CampusPulse - Complaint Categories and Department Mapping

# Fixed complaint categories with unique IDs

CATEGORIES = {
    "C01": {
        "name": "Connectivity & Internet",
        "examples": [
            "Wi-Fi not working",
            "Internet connection unavailable",
            "Network issues"
        ]
    },

    "C02": {
        "name": "Hostel Services",
        "examples": [
            "Room allocation issues",
            "Warden-related complaints",
            "Hostel facility issues"
        ]
    },

    "C03": {
        "name": "Classroom Infrastructure",
        "examples": [
            "Broken desks",
            "Projector not working",
            "Classroom fan or AC not working"
        ]
    },

    "C04": {
        "name": "Sanitation & Cleanliness",
        "examples": [
            "Dirty washrooms",
            "Garbage not collected",
            "Poor cleanliness"
        ]
    },

    "C05": {
        "name": "Electrical Issues",
        "examples": [
            "Power failure",
            "Lights not working",
            "Faulty electrical switches"
        ]
    },

    "C06": {
        "name": "Water & Plumbing",
        "examples": [
            "Water leakage",
            "No water supply",
            "Drainage problems"
        ]
    },

    "C07": {
        "name": "Administration & Documentation",
        "examples": [
            "ID card issues",
            "Transcript requests",
            "Certificate-related problems"
        ]
    },

    "C08": {
        "name": "Fees & Finance",
        "examples": [
            "Fee payment issues",
            "Payment receipt problems",
            "Scholarship-related queries"
        ]
    },

    "C09": {
        "name": "Safety & Security",
        "examples": [
            "Unauthorized campus access",
            "Security concerns",
            "Unsafe campus conditions"
        ]
    },

    "C10": {
        "name": "Other / Unclassified",
        "examples": [
            "Complaints not covered by other categories"
        ]
    }
}


# Fixed department IDs and names

DEPARTMENTS = {
    "D01": "IT Department",
    "D02": "Hostel Administration",
    "D03": "Academic Infrastructure / Maintenance",
    "D04": "Housekeeping / Sanitation",
    "D05": "Electrical Maintenance",
    "D06": "Plumbing / Maintenance",
    "D07": "Academic Administration",
    "D08": "Accounts / Finance",
    "D09": "Campus Security",
    "D10": "General Administration"
}


# Maps each complaint category to its responsible department

CATEGORY_TO_DEPARTMENT = {
    "C01": "D01",
    "C02": "D02",
    "C03": "D03",
    "C04": "D04",
    "C05": "D05",
    "C06": "D06",
    "C07": "D07",
    "C08": "D08",
    "C09": "D09",
    "C10": "D10"
}


def get_department(category_id):
    """Return the department assigned to a complaint category."""

    department_id = CATEGORY_TO_DEPARTMENT.get(category_id)

    if department_id is None:
        return None

    return DEPARTMENTS[department_id]
