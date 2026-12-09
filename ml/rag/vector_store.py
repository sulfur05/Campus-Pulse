
from pathlib import Path

import chromadb
from sentence_transformers import SentenceTransformer

from ingest import ingest_directory


# Project paths
BASE_DIR = Path(__file__).resolve().parent
DB_PATH = BASE_DIR / "chroma_db"


# Connect to ChromaDB
client = chromadb.PersistentClient(path=str(DB_PATH))

collection = client.get_or_create_collection(
    name="campus_documents"
)


# Load embedding model
model = SentenceTransformer("BAAI/bge-base-en-v1.5")


def store_documents():
    # Get chunks from official and Reddit files
    chunks = ingest_directory()

    if not chunks:
        print("No documents found to store.")
        return

    # Generate embeddings for all chunks
    texts = [chunk["text"] for chunk in chunks]
    embeddings = model.encode(texts).tolist()

    # Create unique, repeatable IDs
    ids = [f"campus_chunk_{i}" for i in range(len(chunks))]

    # Prepare metadata
    metadatas = [
        {
            "source": chunk["source"],
            "section": chunk["section"],
            "source_type": chunk["source_type"],
            "chunk_number": chunk["chunk_number"]
        }
        for chunk in chunks
    ]

    # Clear old chunks before rebuilding the collection
    existing_ids = collection.get()["ids"]

    if existing_ids:
        collection.delete(ids=existing_ids)

    # Store or update chunks
    collection.upsert(
        ids=ids,
        documents=texts,
        embeddings=embeddings,
        metadatas=metadatas
    )

    print("\nDocuments stored successfully!")
    print("Chunks processed:", len(chunks))
    print("Total documents in ChromaDB:", collection.count())


if __name__ == "__main__":
    store_documents()
