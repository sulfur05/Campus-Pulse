
def split_into_chunks(text, chunk_size=250, overlap=40):
    if chunk_size <= 0 or overlap < 0 or overlap >= chunk_size:
        raise ValueError("Invalid chunk_size or overlap")

    words = text.split()
    chunks = []
    start = 0
    chunk_number = 0

    while start < len(words):
        end = min(start + chunk_size, len(words))

        chunks.append({
            "chunk_number": chunk_number,
            "text": " ".join(words[start:end])
        })

        chunk_number += 1
        start += chunk_size - overlap

    return chunks
