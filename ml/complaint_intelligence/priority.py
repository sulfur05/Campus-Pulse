
# CampusPulse - Complaint Priority Detection

# Fixed priority levels
PRIORITIES = {
    "P1": "Critical",
    "P2": "High",
    "P3": "Medium",
    "P4": "Low"
}

# Complaints requiring immediate human attention
CRITICAL_KEYWORDS = [
    "fire", "smoke", "gas leak", "electric shock",
    "sparking wire", "exposed live wire",
    "physical assault", "medical emergency",
    "serious injury", "building collapse",
    "active security threat"
]

# Major issues affecting multiple people
# Major issues and Wi-Fi/internet problems
HIGH_KEYWORDS = [
    "entire building", "whole hostel", "entire hostel",
    "campus-wide", "campus wide",
    "multiple buildings", "multiple blocks",
    "complete power failure", "no water supply",
    "major drainage problem", "sewage overflow",
    "entire department", "whole department",
    "department-wide", "department wide",
    "all students", "multiple departments",
    "network outage", "internet outage",

    # Wi-Fi and internet issues are always High priority
    "wifi", "wi-fi", "wi fi",
    "internet not working", "internet is not working",
    "no internet", "slow internet",
    "internet connectivity", "wifi issue",
    "wifi not working", "wifi is not working",
    "wifi keeps disconnecting",
    "unstable wifi", "unstable internet"
]

# Minor requests and cosmetic issues
LOW_KEYWORDS = [
    "suggestion", "request for new",
    "minor furniture repair", "cosmetic issue",
    "general feedback", "notice board repainting",
    "needs repainting", "minor painting",
    "minor decoration", "small cosmetic repair"
]


def detect_priority(text, affected_scope="individual"):
    """
    Recommend complaint priority based on severity and impact.

    affected_scope can be:
    individual, multiple_people, or entire_building.
    """

    text = text.lower().strip()

    if not text:
        return {
            "priority_id": "P3",
            "priority": "Medium",
            "requires_immediate_attention": False,
            "reason": "Complaint description is empty."
        }

    # P1: Critical safety or emergency situations
    if any(keyword in text for keyword in CRITICAL_KEYWORDS):
        return {
            "priority_id": "P1",
            "priority": "Critical",
            "requires_immediate_attention": True,
            "reason": "Potential emergency or serious safety risk."
        }

    # P2: Major issues affecting multiple people
    if (
        any(keyword in text for keyword in HIGH_KEYWORDS)
        or affected_scope in ["multiple_people", "entire_building"]
    ):
        return {
            "priority_id": "P2",
            "priority": "High",
            "requires_immediate_attention": False,
            "reason": "Major issue potentially affecting multiple people."
        }

    # P4: Minor requests and suggestions
    if any(keyword in text for keyword in LOW_KEYWORDS):
        return {
            "priority_id": "P4",
            "priority": "Low",
            "requires_immediate_attention": False,
            "reason": "Minor request or general suggestion."
        }

    # P3: Default priority
    return {
        "priority_id": "P3",
        "priority": "Medium",
        "requires_immediate_attention": False,
        "reason": "Regular complaint requiring attention."
    }
