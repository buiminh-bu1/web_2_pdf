const puppeteer = require('puppeteer');
const path = require('path');
const PDFMerger = require('pdf-merger-js');

async function convertUrlsToPdf(urls, outputDir = __dirname, merge = false) {
  const generatedFiles = [];
  
  if (!urls || urls.length === 0) {
    console.log('Please provide at least one URL.');
    return generatedFiles;
  }

  console.log('Launching browser...');
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox'] // Useful for some server environments
  });

  try {
    for (const url of urls) {
      try {
        console.log(`Processing: ${url}`);
        const page = await browser.newPage();
        
        // Navigate to the URL
        await page.goto(url, { waitUntil: 'networkidle2', timeout: 60000 });

        // Generate a filename based on the page title
        let title = await page.title();
        // Sanitize filename
        title = title.replace(/[^a-z0-9]/gi, '_').toLowerCase().substring(0, 100);
        
        // Fallback if title is empty
        if (!title) {
            try {
                const urlObj = new URL(url);
                title = urlObj.hostname.replace(/[^a-z0-9]/gi, '_') + '_' + Date.now();
            } catch (e) {
                title = 'document_' + Date.now();
            }
        }
        
        const filename = `${title}.pdf`;
        const outputPath = path.join(outputDir, filename);

        // Create PDF
        await page.pdf({
          path: outputPath,
          format: 'A4',
          printBackground: true,
          margin: {
            top: '20px',
            bottom: '20px',
            left: '20px',
            right: '20px'
          }
        });

        console.log(`Successfully created: ${filename}`);
        generatedFiles.push({ url, path: outputPath, filename });
        await page.close();
      } catch (error) {
        console.error(`Failed to convert ${url}:`, error.message);
      }
    }
  } catch (err) {
      console.error("An error occurred:", err);
  } finally {
    await browser.close();
    console.log('Done.');
  }

  if (merge && generatedFiles.length > 1) {
      try {
          const merger = new PDFMerger();
          for (const file of generatedFiles) {
              await merger.add(file.path);
          }
          
          const mergedFilename = `merged_${Date.now()}.pdf`;
          const mergedPath = path.join(outputDir, mergedFilename);
          
          await merger.save(mergedPath);
          console.log(`Successfully merged into: ${mergedFilename}`);
          
          // Return only the merged file
          return [{ url: 'merged', path: mergedPath, filename: mergedFilename }];
      } catch (error) {
          console.error('Error merging PDFs:', error);
          // If merge fails, return original files
          return generatedFiles;
      }
  }
  
  return generatedFiles;
}

// Check if run directly
if (require.main === module) {
    const urls = process.argv.slice(2);
    if (urls.length > 0) {
        convertUrlsToPdf(urls);
    } else {
        console.log('Usage: node converter.js <url1> <url2> ...');
    }
}

module.exports = { convertUrlsToPdf };
