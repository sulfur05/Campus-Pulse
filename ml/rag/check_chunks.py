
from ingest import ingest_directory

chunks = ingest_directory()

print("\n--- CHUNK DETAILS ---")

for i, chunk in enumerate(chunks, start=1):
    print(
        i,
        chunk["source_type"],
        "|", chunk["section"],
        "|", chunk["source"],
        "|", len(chunk["text"].split()), "words"
    )
