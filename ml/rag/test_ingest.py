
from ingest import extract_text_from_pdf
from chunking import split_into_chunks

pdf_path = "sample.pdf"

text = extract_text_from_pdf(pdf_path)

chunks = split_into_chunks(text)

print("PDF extraction successful!")
print("Total characters:", len(text))
print("Total chunks:", len(chunks))

if chunks:
    print("\nFirst chunk:")
    print(chunks[0])
