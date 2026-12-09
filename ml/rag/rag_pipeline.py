
import os
import re
from pathlib import Path

import chromadb
from dotenv import load_dotenv
from groq import Groq
from sentence_transformers import SentenceTransformer


# Load environment variables
BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")


embedding_model = None
client = None
collection = None
groq_client = None


def get_collection():
    global client, collection

    if collection is None:
        client = chromadb.PersistentClient(
            path=str(BASE_DIR / "chroma_db")
        )
        collection = client.get_or_create_collection(
            name="campus_documents"
        )

    return collection


def get_embedding_model():
    global embedding_model

    if embedding_model is None:
        embedding_model = SentenceTransformer("BAAI/bge-base-en-v1.5")

    return embedding_model


def get_groq_client():
    global groq_client

    if groq_client is None:
        api_key = os.getenv("GROQ_API_KEY")
        if not api_key:
            raise RuntimeError(
                "GROQ_API_KEY is not configured. Set it in the environment "
                "or in ml/rag/.env."
            )
        groq_client = Groq(api_key=api_key)

    return groq_client


def answer_question(message: str) -> dict:
    message = message.strip()
    if not message:
        return {"answer": "Please enter a question.", "sources": []}

    # Check whether the knowledge base contains documents
    active_collection = get_collection()
    collection_count = active_collection.count()
    if collection_count == 0:
        return {
            "answer": "The campus knowledge base is currently empty.",
            "sources": []
        }

    # 1. Generate question embedding
    question_embedding = get_embedding_model().encode(
        "Represent this sentence for searching relevant passages: "
        + message
    ).tolist()

    # 2. Retrieve relevant documents
    results = active_collection.query(
        query_embeddings=[question_embedding],
        n_results=min(3, collection_count)
    )

    documents = results["documents"][0]
    metadatas = results["metadatas"][0]
    distances = results["distances"][0]

    # 3. Filter weak matches
    filtered_results = [
        (document, metadata, distance)
        for document, metadata, distance
        in zip(documents, metadatas, distances)
        if distance < 0.9
    ]

    if not filtered_results:
        return {
            "answer": "I couldn't find sufficiently relevant information in the campus documents.",
            "sources": []
        }

    documents = [item[0] for item in filtered_results]
    metadatas = [item[1] for item in filtered_results]

    # 4. Prepare context
    context_parts = []

    for document, metadata in zip(documents, metadatas):
        context_parts.append(
            f"Section: {metadata.get('section', 'Unknown')}\n"
            f"Source type: {metadata.get('source_type', 'Unknown')}\n"
            f"Source: {metadata.get('source', 'Unknown')}\n"
            f"Content: {document}"
        )

    context = "\n\n".join(context_parts)

    # 5. Generate answer using Groq
    response = get_groq_client().chat.completions.create(
        model="openai/gpt-oss-20b",
        messages=[
            {
                "role": "system",
                "content": (
                    "You are CampusPulse, a campus information assistant. "
                    "Answer using only the supplied context. "
                    "Prioritize official sources for factual campus information. "
                    "Clearly identify Reddit content as student discussions "
                    "or personal experiences, not verified official facts. "
                    "If sources conflict, mention the disagreement. "
                    "If the context does not contain the answer, "
                    "say you don't have enough information. "
                    "Include a Sources section at the end. "
                    "Use only source names and URLs explicitly provided "
                    "in the context. "
                    "Never invent or guess a URL. "
                    "Do not cite sources that do not support your answer."
                )
            },
            {
                "role": "user",
                "content": (
                    f"Context:\n{context}\n\n"
                    f"Question:\n{message}"
                )
            }
        ],
        temperature=0.2
    )

    answer = response.choices[0].message.content

    # 6. Collect unique sources from filtered chunks
    retrieved_sources = list(dict.fromkeys(
        metadata["source"]
        for metadata in metadatas
        if metadata and metadata.get("source")
    ))

    # Keep sources explicitly mentioned in the generated answer
    # Normalize text to handle different hyphen characters
    def normalize_source(value):
        value = value.lower()
        value = re.sub(r"[\u2010-\u2015\u2212]", "-", value)
        return value


    normalized_answer = normalize_source(answer)

    # Return only sources explicitly mentioned in the answer
    sources = [
        source
        for source in retrieved_sources
        if normalize_source(source) in normalized_answer
    ]

    # 7. Return backend-compatible response
    return {
        "answer": answer,
        "sources": sources
    }
