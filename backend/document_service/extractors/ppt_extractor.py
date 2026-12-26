from pptx import Presentation
from io import BytesIO


def extract_ppt(file_bytes):
    presentation = Presentation(BytesIO(file_bytes))
    extracted_text = []

    for slide_number, slide in enumerate(presentation.slides, start=1):
        slide_text = []

        for shape in slide.shapes:
            if shape.has_text_frame:
                if shape.text.strip():
                    slide_text.append(shape.text)

            if shape.has_table:
                for row in shape.table.rows:
                    slide_text.append(
                        " | ".join(cell.text for cell in row.cells)
                    )

        if slide_text:
            extracted_text.append(
                f"Slide {slide_number}\n" + "\n".join(slide_text)
            )

    return "\n\n".join(extracted_text)