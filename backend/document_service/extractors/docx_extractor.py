from docx import Document
from io import BytesIO


def extract_docx(file_bytes):
    document = Document(BytesIO(file_bytes))
    extracted_text = []

    for paragraph in document.paragraphs:
        if paragraph.text.strip():
            extracted_text.append(paragraph.text)

    for table in document.tables:
        for row in table.rows:
            extracted_text.append(
                " | ".join(cell.text for cell in row.cells)
            )

    return "\n".join(extracted_text)