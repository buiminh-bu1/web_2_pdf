# Web to PDF Converter

A simple Node.js tool to convert one or multiple web pages into PDF files using Puppeteer.

## Setup

1.  Ensure you have Node.js installed.
2.  Install dependencies:
    ```bash
    npm install
    ```

## Usage

### Web Interface (Recommended)

1.  Start the server:
    ```bash
    node server.js
    ```
2.  Open your browser and go to [http://localhost:3000](http://localhost:3000).
3.  Enter URLs (one per line) and click "Convert to PDF".
    -   Single URL: Downloads the PDF directly.
    -   Multiple URLs: Downloads a ZIP file containing all PDFs.

### Command Line Interface

Run the script with one or more URLs as arguments:

```bash
node converter.js <url1> <url2> ...
```

### Examples

Convert a single URL:
```bash
node converter.js https://example.com
```

Convert multiple URLs:
```bash
node converter.js https://example.com https://google.com https://github.com
```

The PDF files will be saved in the current directory, named after the page titles.
