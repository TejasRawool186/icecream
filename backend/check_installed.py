import importlib, sys
mods = ['pdfplumber','docx','markdown_it','httpx','bs4','trafilatura','lxml','github','boto3','rank_bm25']
for m in mods:
    try:
        importlib.import_module(m)
        print(f'OK: {m}')
    except ImportError:
        print(f'MISSING: {m}')
