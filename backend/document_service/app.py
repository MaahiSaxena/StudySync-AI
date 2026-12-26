from flask import Flask, request, jsonify
from flask_cors import CORS

from extractors.pdf_extractor import extract_pdf
from extractors.ppt_extractor import extract_ppt
from extractors.docx_extractor import extract_docx

app = Flask(__name__)
CORS(app)

app.config["MAX_CONTENT_LENGTH"] = 15 * 1024 * 1024

EXTRACTORS = {
    ".pdf": extract_pdf,
    ".pptx": extract_ppt,
    ".docx": extract_docx
}


@app.route("/health", methods=["GET"])
def health():
    return jsonify({
        "status": "OK",
        "service": "StudySync Document Intelligence"
    })


@app.route("/api/documents/extract", methods=["POST"])
def extract_document():
    if "file" not in request.files:
        return jsonify({"error": "No file uploaded"}), 400

    file = request.files["file"]

    if not file.filename:
        return jsonify({"error": "No file selected"}), 400

    filename = file.filename.lower()
    extension = "." + filename.rsplit(".", 1)[-1] if "." in filename else ""

    if extension not in EXTRACTORS:
        return jsonify({
            "error": "Unsupported file type. Upload PDF, PPTX or DOCX."
        }), 400

    file_bytes = file.read()

    if not file_bytes:
        return jsonify({"error": "Uploaded file is empty"}), 400

    try:
        extracted_text = EXTRACTORS[extension](file_bytes)

        return jsonify({
            "filename": file.filename,
            "file_type": extension,
            "extracted_text": extracted_text,
            "character_count": len(extracted_text)
        }), 200

    except Exception:
        app.logger.exception("Document extraction failed")
        return jsonify({
            "error": "Could not process the document."
        }), 422


if __name__ == "__main__":
    app.run(port=5001, debug=True)