
# CampusPulse - Extended Complaint Intelligence Tests

import unittest
from unittest.mock import patch

from .classification import classify_complaint
from .priority import detect_priority
from .duplicate_detection import find_similar_complaints
from .complaint_intelligence import analyze_complaint


# --------------------------------------------------
# 1. COMPLAINT CLASSIFICATION TESTS
# --------------------------------------------------

class TestExtendedClassification(unittest.TestCase):

    def test_all_complaint_categories(self):

        test_cases = [
            (
                "WiFi issue",
                "Cannot connect to the college internet",
                "Library",
                "Connectivity & Internet",
                "IT Department"
            ),
            (
                "Hostel room allocation",
                "I have not received my hostel room allotment",
                "Hostel",
                "Hostel Services",
                "Hostel Administration"
            ),
            (
                "Projector issue",
                "The classroom projector is not working",
                "Classroom",
                "Classroom Infrastructure",
                "Academic Infrastructure / Maintenance"
            ),
            (
                "Dirty washroom",
                "The hostel washrooms are not being cleaned",
                "Hostel",
                "Sanitation & Cleanliness",
                "Housekeeping / Sanitation"
            ),
            (
                "Fan not working",
                "The classroom fan is not working",
                "Classroom",
                "Electrical Issues",
                "Electrical Maintenance"
            ),
            (
                "Water leakage",
                "There is a water leakage in the bathroom",
                "Hostel",
                "Water & Plumbing",
                "Plumbing / Maintenance"
            ),
            (
                "Certificate issue",
                "I am unable to obtain my bonafide certificate",
                "Administration Office",
                "Administration & Documentation",
                "Academic Administration"
            ),
            (
                "Incorrect fee",
                "I have been charged an incorrect semester fee",
                "Accounts Office",
                "Fees & Finance",
                "Accounts / Finance"
            ),
            (
                "Security issue",
                "Unauthorized people are entering the campus",
                "Main Gate",
                "Safety & Security",
                "Campus Security"
            )
        ]

        for title, description, location, category, department in test_cases:

            with self.subTest(category=category):

                result = classify_complaint(
                    title, description, location
                )

                self.assertEqual(result["category"], category)
                self.assertEqual(result["department"], department)

    def test_unknown_complaint(self):

        result = classify_complaint(
            "General issue",
            "Something is wrong",
            "Library"
        )

        self.assertEqual(
            result["category"],
            "Other / Unclassified"
        )

        self.assertLess(result["confidence"], 0.40)


# --------------------------------------------------
# 2. PRIORITY DETECTION TESTS
# --------------------------------------------------

class TestExtendedPriority(unittest.TestCase):

    def test_critical_complaints(self):

        complaints = [
            "There is a fire in the hostel",
            "An exposed live wire is present in the corridor",
            "There is a gas leak in the laboratory",
            "A student has suffered a serious injury"
        ]

        for complaint in complaints:

            with self.subTest(complaint=complaint):

                result = detect_priority(complaint)

                self.assertEqual(result["priority"], "Critical")
                self.assertTrue(
                    result["requires_immediate_attention"]
                )

    def test_high_priority_complaints(self):

        complaints = [
            "WiFi is not working for me in my room",
            "No water supply in the entire hostel",
            "WiFi unavailable across the entire department",
            "Complete power failure in the building",
            "Sewage overflow in multiple blocks"
        ]

        for complaint in complaints:

            with self.subTest(complaint=complaint):

                result = detect_priority(complaint)

                self.assertEqual(result["priority"], "High")

    def test_medium_priority_complaints(self):

        complaints = [
            "The classroom projector is not working",
            "My hostel room light is not working"
        ]

        for complaint in complaints:

            with self.subTest(complaint=complaint):

                result = detect_priority(complaint)

                self.assertEqual(result["priority"], "Medium")

    def test_low_priority_complaints(self):

        complaints = [
            "The classroom notice board needs repainting",
            "Suggestion for a new notice board",
            "There is a minor furniture repair needed"
        ]

        for complaint in complaints:

            with self.subTest(complaint=complaint):

                result = detect_priority(complaint)

                self.assertEqual(result["priority"], "Low")

    def test_affected_scope(self):

        result = detect_priority(
            "The classroom projector is not working",
            affected_scope="multiple_people"
        )

        self.assertEqual(result["priority"], "High")

    def test_empty_complaint(self):

        result = detect_priority("")

        self.assertEqual(result["priority"], "Medium")


# --------------------------------------------------
# 3. DUPLICATE DETECTION TESTS
# --------------------------------------------------

class TestExtendedDuplicateDetection(unittest.TestCase):

    def setUp(self):

        self.existing_complaints = [
            {
                "id": 12,
                "title": "WiFi not working",
                "description": "Unable to connect to campus internet",
                "location": "Library",
                "created_at": "2026-12-08T10:00:00"
            }
        ]

    def test_same_complaint_duplicate(self):

        result = find_similar_complaints(
            "WiFi not working",
            "Unable to connect to campus internet",
            "Library",
            self.existing_complaints,
            "2026-12-08T12:00:00"
        )

        self.assertTrue(result["duplicate_found"])
        self.assertEqual(
            result["possible_duplicates"][0]["complaint_id"],
            12
        )

    def test_similar_complaint_different_wording(self):

        result = find_similar_complaints(
            "Internet connection issue",
            "Cannot connect to the college WiFi network",
            "Library",
            self.existing_complaints,
            "2026-12-08T12:00:00"
        )

        self.assertTrue(result["duplicate_found"])

    def test_different_location_not_duplicate(self):

        result = find_similar_complaints(
            "WiFi not working",
            "Unable to connect to campus internet",
            "Hostel",
            self.existing_complaints,
            "2026-12-08T12:00:00"
        )

        self.assertFalse(result["duplicate_found"])

    def test_complaint_outside_time_window(self):

        result = find_similar_complaints(
            "WiFi not working",
            "Unable to connect to campus internet",
            "Library",
            self.existing_complaints,
            "2026-12-09T12:00:00"
        )

        self.assertFalse(result["duplicate_found"])

    def test_no_existing_complaints(self):

        result = find_similar_complaints(
            "WiFi issue",
            "Internet is not working",
            "Library",
            [],
            "2026-12-08T12:00:00"
        )

        self.assertFalse(result["duplicate_found"])
        self.assertEqual(result["possible_duplicates"], [])

    def test_different_complaint_not_duplicate(self):

        result = find_similar_complaints(
            "Hostel food quality",
            "The food served in the mess is not good",
            "Library",
            self.existing_complaints,
            "2026-12-08T12:00:00"
        )

        self.assertFalse(result["duplicate_found"])


# --------------------------------------------------
# 4. COMPLETE MODULE INTEGRATION TEST
# --------------------------------------------------

class TestExtendedIntegration(unittest.TestCase):

    @patch(
        "ml.complaint_intelligence.complaint_intelligence.find_similar_complaints"
    )
    def test_complete_complaint_analysis(self, mock_duplicates):

        mock_duplicates.return_value = {
            "duplicate_found": True,
            "possible_duplicates": [
                {
                    "complaint_id": 12,
                    "similarity": 0.91,
                    "existing_incident_id": None
                }
            ]
        }

        result = analyze_complaint(
            title="WiFi not working",
            description="Unable to connect to campus internet",
            location="Library"
        )

        self.assertEqual(
            result["category"],
            "Connectivity & Internet"
        )

        self.assertEqual(
            result["department"],
            "IT Department"
        )

        self.assertIn("priority", result)
        self.assertIn("confidence", result)

        self.assertTrue(result["duplicate_found"])

        self.assertEqual(
            result["possible_duplicates"][0]["complaint_id"],
            12
        )

        self.assertIn("incident_id", result)


if __name__ == "__main__":
    unittest.main()
