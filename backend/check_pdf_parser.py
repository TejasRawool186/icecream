import sys
sys.path.insert(0, '.')
from app.ingestion.pdf_parser import parse_pdf

# Test error path: garbage bytes should raise ValueError
try:
    parse_pdf(b"not a pdf", "test.pdf")
    print("ERROR: should have raised ValueError")
except ValueError as e:
    print(f"Error path OK: {e}")

print("PDF parser import and error path OK")
