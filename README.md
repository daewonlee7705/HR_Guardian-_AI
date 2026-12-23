# HR Guardian AI

A browser-based employee relations and handbook review prototype by Daewon Lee.

## Try the workflow
Open **Policy review** and select **Load sample handbook**. Inspect the flagged passages, try a suggested revision and compare the counts. **Regulatory watch** retrieves recent Federal Register publications on demand and matches titles to handbook topics. **About** shows all 28 synthetic checks, including three known mismatches.

## Run locally
Run `python3 -m http.server 8000 --bind 127.0.0.1` from this directory and visit http://127.0.0.1:8000/. This static build can also be served from the root of a GitHub Pages project.

## Scope
Use fictional data only. Cases are session-local. English PDF text is extracted in the browser with PDF.js 5.6.205 (see PDFJS-LICENSE.txt). Rules and suggested language are predefined. No language model runs in the application. Human review is required. This prototype is not a confidential reporting channel or legal advice.

The HR concept and requirements came from Daewon Lee. ChatGPT assisted with implementation, documentation and synthetic tests.
