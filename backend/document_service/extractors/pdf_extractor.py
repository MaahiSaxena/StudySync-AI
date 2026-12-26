import fitz
import io


def extract_pdf(file_bytes):
    text = []

    with fitz.open(stream=file_bytes, filetype="pdf") as pdf:
        for page_number, page in enumerate(pdf, start=1):
            page_text = page.get_text()
            if page_text.strip():
                text.append(f"Page {page_number}\n{page_text}")

    return "\n\n".join(text)