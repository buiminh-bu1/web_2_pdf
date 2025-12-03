const express = require('express');
const path = require('path');
const fs = require('fs');
const os = require('os');
const archiver = require('archiver');
const { convertUrlsToPdf } = require('./converter');

const app = express();
const PORT = process.env.PORT || 1000;

app.use(express.static('public'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.post('/convert', async (req, res) => {
    const urls = req.body.urls;
    const merge = req.body.merge === true;
    
    if (!urls || !Array.isArray(urls) || urls.length === 0) {
        return res.status(400).json({ error: 'No URLs provided' });
    }

    // Create a temporary directory
    const tempDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'web2pdf-'));
    
    try {
        console.log(`Processing ${urls.length} URLs in ${tempDir} (Merge: ${merge})`);
        const files = await convertUrlsToPdf(urls, tempDir, merge);

        if (files.length === 0) {
            return res.status(500).json({ error: 'Failed to generate any PDFs' });
        }

        if (files.length === 1) {
            // Single file - download directly
            const file = files[0];
            res.download(file.path, file.filename, (err) => {
                if (err) {
                    console.error('Error sending file:', err);
                }
                // Cleanup
                fs.rm(tempDir, { recursive: true, force: true }, (rmErr) => {
                    if (rmErr) console.error('Error cleaning up temp dir:', rmErr);
                });
            });
        } else {
            // Multiple files - zip them
            const archive = archiver('zip', {
                zlib: { level: 9 } // Sets the compression level.
            });

            res.attachment('converted_pdfs.zip');

            archive.on('error', (err) => {
                console.error('Archiver error:', err);
                res.status(500).send({ error: err.message });
            });

            archive.on('end', () => {
                console.log('Archive wrote %d bytes', archive.pointer());
                // Cleanup after zip is sent
                fs.rm(tempDir, { recursive: true, force: true }, (rmErr) => {
                    if (rmErr) console.error('Error cleaning up temp dir:', rmErr);
                });
            });

            archive.pipe(res);

            for (const file of files) {
                archive.file(file.path, { name: file.filename });
            }

            await archive.finalize();
        }

    } catch (error) {
        console.error('Conversion error:', error);
        res.status(500).json({ error: 'Internal server error during conversion' });
        // Try to cleanup if error
        fs.rm(tempDir, { recursive: true, force: true }, () => {});
    }
});

app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});
