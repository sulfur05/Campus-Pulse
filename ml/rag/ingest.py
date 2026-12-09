
from pathlib import Path
import re
import pymupdf

try:
    from .chunking import split_into_chunks
except ImportError:
    from chunking import split_into_chunks


# Project directories
BASE_DIR = Path(__file__).resolve().parents[2]
DATA_DIR = BASE_DIR / "data"


def extract_text_from_file(file_path):
    file_path = Path(file_path)

    if file_path.suffix.lower() == ".pdf":
        text = ""
        with pymupdf.open(file_path) as document:
            for page in document:
                text += page.get_text() + "\n"
        return text

    if file_path.suffix.lower() in [".md", ".txt"]:
        return file_path.read_text(encoding="utf-8")

    raise ValueError(f"Unsupported file type: {file_path.suffix}")


def get_source_url(text):
    patterns = [
        r"\*\*(?:Post URL|Source URL|Primary source|Source):\*\*\s*(https?://[^\s)]+)",
        r"^\s*(?:Post URL|Source URL|Primary source|Source)\s*:\s*(https?://\S+)"
    ]

    for pattern in patterns:
        match = re.search(pattern, text, re.IGNORECASE | re.MULTILINE)
        if match:
            return match.group(1).rstrip(").,;")

    return None


def extract_sections(text):
    lines = text.splitlines()
    sections = []
    current_title = None
    current_lines = []
    skipped_document_title = False

    for line in lines:
        heading = re.match(r"^(#{1,2})\s+(.+)", line)

        if heading:
            # Ignore the first H1: it is the document title.
            if len(heading.group(1)) == 1 and not skipped_document_title:
                skipped_document_title = True
                continue

            if current_title is not None:
                sections.append({
                    "title": current_title,
                    "text": "\n".join(current_lines)
                })

            current_title = heading.group(2).strip()
            current_lines = []

        elif current_title is not None:
            current_lines.append(line)

    if current_title is not None:
        sections.append({
            "title": current_title,
            "text": "\n".join(current_lines)
        })

    if not sections and text.strip():
        sections.append({
            "title": "Document content",
            "text": text
        })

    return sections


def should_exclude_section(title):
    title = title.lower()

    excluded_terms = [
        "source details",
        "source metadata",
        "suggested rag",
        "rag usage",
        "usage notes",
        "data-use guidance",
        "classification for campuspulse",
        "campuspulse classification",
        "ingestion metadata",
        "suggested retrieval keywords",
        "retrieval keywords",
        "rag metadata"
    ]

    return any(term in title for term in excluded_terms)


def extract_source_sections(text, source_type, file_path):
    sections = extract_sections(text)
    document_source = get_source_url(text)

    result = []

    for section in sections:
        title = section["title"]
        content = section["text"].strip()

        if not content or should_exclude_section(title):
            continue

        if source_type == "reddit":
            source = document_source

            if not source:
                print(f"WARNING: Reddit URL missing in {file_path.name}")
                continue

        else:
            source = get_source_url(content)

            # Placement statistics came from screenshots,
            # not a webpage with a source URL.
            if "placement_statistics" in file_path.name.lower():
                source = "IIIT Lucknow placement statistics screenshots"

            elif not source and "academic calendar" in title.lower():
                source = "IIIT Lucknow Academic Calendar (July–December 2026)"

            elif not source:
                source = file_path.stem

        result.append({
            "title": title,
            "text": content,
            "source": source,
            "source_type": (
                "reddit_discussion"
                if source_type == "reddit"
                else "official"
            )
        })

    return result

def ingest_file(file_path, chunk_size=250, overlap=40):
    file_path = Path(file_path)

    if not file_path.exists():
        raise FileNotFoundError(file_path)

    text = extract_text_from_file(file_path)

    if not text.strip():
        raise ValueError(f"The file is empty: {file_path.name}")

    source_type = (
        "reddit"
        if "reddit" in file_path.parts
        else "official"
    )

    sections = extract_source_sections(
        text,
        source_type,
        file_path
    )

    all_chunks = []
    chunk_number = 0

    for section in sections:
        chunks = split_into_chunks(
            section["text"],
            chunk_size=chunk_size,
            overlap=overlap
        )

        for chunk in chunks:
            all_chunks.append({
                "chunk_number": chunk_number,
                "text": chunk["text"],
                "source": section["source"],
                "section": section["title"],
                "source_type": section["source_type"]
            })

            chunk_number += 1

    return all_chunks


def ingest_directory():
    all_chunks = []

    for folder in ["official", "reddit"]:
        folder_path = DATA_DIR / folder

        if not folder_path.exists():
            print(f"Folder not found: {folder_path}")
            continue

        for file_path in sorted(folder_path.rglob("*")):
            if file_path.is_file() and file_path.suffix.lower() in [
                ".md", ".txt", ".pdf"
            ]:
                chunks = ingest_file(file_path)
                all_chunks.extend(chunks)

                print(
                    f"{file_path.name}: "
                    f"{len(chunks)} chunks generated"
                )

    return all_chunks


if __name__ == "__main__":
    chunks = ingest_directory()

    print("\nTotal chunks generated:", len(chunks))

    if chunks:
        print("\nSample chunk:")
        print("Text:", chunks[0]["text"][:300])
        print("Source:", chunks[0]["source"])
        print("Section:", chunks[0]["section"])
        print("Type:", chunks[0]["source_type"])
