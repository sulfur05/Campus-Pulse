import chromadb
from pathlib import Path
import rag_pipeline

# Create a separate empty test database
test_db = Path(__file__).resolve().parent / "empty_test_db"

client = chromadb.PersistentClient(path=str(test_db))

test_collection = client.get_or_create_collection(
    name="campus_documents"
)

# Temporarily connect the pipeline to the empty collection
rag_pipeline.collection = test_collection

print("Database count:", test_collection.count())

result = rag_pipeline.answer_question(
    "What are the library opening hours?"
)

print("Result:", result)

client.delete_collection("campus_documents")