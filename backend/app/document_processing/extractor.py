import unicodedata
from dataclasses import dataclass
from typing import Mapping


@dataclass(frozen=True)
class PreparedDocument:
    document_id: str
    title: str
    text: str
    metadata: Mapping[str, str]


def extract_pdf_text(pdf_data: bytes) -> str:
    if not pdf_data:
        raise ValueError("PDF content must not be empty.")
    raise NotImplementedError("PDF text extraction is not implemented yet.")


def clean_text(text: str) -> str:
    normalized = unicodedata.normalize("NFKC", text)
    normalized = "".join(
        character
        for character in normalized
        if character in "\n\t"
        or not unicodedata.category(character).startswith("C")
    )
    paragraphs = [" ".join(line.split()) for line in normalized.splitlines()]
    return "\n\n".join(paragraph for paragraph in paragraphs if paragraph)


def prepare_document(
    document_id: str,
    title: str,
    text: str,
    metadata: Mapping[str, str] | None = None,
) -> PreparedDocument:
    cleaned_text = clean_text(text)
    if not document_id.strip():
        raise ValueError("document_id must not be empty.")
    if not title.strip():
        raise ValueError("title must not be empty.")
    if not cleaned_text:
        raise ValueError("Document text must not be empty.")

    return PreparedDocument(
        document_id=document_id.strip(),
        title=title.strip(),
        text=cleaned_text,
        metadata=dict(metadata or {}),
    )
