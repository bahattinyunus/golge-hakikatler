const fs = require('fs');
const path = require('path');

const dataDir = path.join(__dirname, 'data');
const jsonPath = path.join(dataDir, 'quotes.json');

function parseMarkdownFile(filePath) {
    const content = fs.readFileSync(filePath, 'utf8');
    
    // Normalize newlines
    const normalizedContent = content.replace(/\r\n/g, '\n');
    
    // Split by quote headers: "### " at the start of a line or after a newline
    const parts = normalizedContent.split(/\n###\s*/);
    
    // The first part is the header & description
    const headerPart = parts[0];
    const lines = headerPart.split('\n');
    let id = '';
    let name = '';
    let descriptionLines = [];
    
    for (let line of lines) {
        line = line.trim();
        if (line.startsWith('#')) {
            const match = line.match(/^#\s*(\d+)\.\s*(.*)/);
            if (match) {
                id = match[1];
                name = match[2];
            } else {
                // Fallback if formatting is slightly different (e.g. no dot)
                const fallbackMatch = line.match(/^#\s*(\d+)\s*-?\s*(.*)/);
                if (fallbackMatch) {
                    id = fallbackMatch[1];
                    name = fallbackMatch[2];
                }
            }
        } else if (line && !line.startsWith('<!--') && !line.startsWith('#')) {
            descriptionLines.push(line);
        }
    }
    
    const description = descriptionLines.join(' ');
    
    const quotes = [];
    for (let i = 1; i < parts.length; i++) {
        const quotePart = parts[i];
        const quoteLines = quotePart.split('\n');
        
        // The first line contains the quote (with double quotes)
        const quoteLine = quoteLines[0].trim();
        // Remove surrounding quotes if they exist
        let quote = quoteLine;
        if (quote.startsWith('"') && quote.endsWith('"')) {
            quote = quote.substring(1, quote.length - 1);
        } else if (quote.startsWith('“') && quote.endsWith('”')) {
            quote = quote.substring(1, quote.length - 1);
        }
        
        let source = '';
        let surface = '';
        let shadowTruth = '';
        
        for (let line of quoteLines) {
            line = line.trim();
            
            // Extract Source
            const sourceMatch = line.match(/^\*\s*\*\*Kaynak:\*\*\s*(.*)/i);
            if (sourceMatch) {
                source = sourceMatch[1].trim();
                continue;
            }
            
            // Extract Surface Meaning
            const surfaceMatch = line.match(/^\*\s*\*\*Yüzeydeki (?:Görüntü|Anlam)[^:]*:\*\*\s*(.*)/i);
            if (surfaceMatch) {
                surface = surfaceMatch[1].trim();
                continue;
            }
            
            // Extract Shadow Truth
            const shadowMatch = line.match(/^\*\s*\*\*Gölge Hakikat[^:]*:\*\*\s*(.*)/i);
            if (shadowMatch) {
                shadowTruth = shadowMatch[1].trim();
                continue;
            }
        }
        
        if (quote) {
            quotes.push({
                quote,
                source,
                surface,
                shadowTruth
            });
        }
    }
    
    return {
        id,
        name,
        description,
        quotes
    };
}

function sync() {
    console.log("Parsing markdown files in data/...");
    const files = fs.readdirSync(dataDir);
    const mdFiles = files.filter(f => f.match(/^\d+-.*\.md$/)).sort();
    
    const modules = [];
    for (const file of mdFiles) {
        const filePath = path.join(dataDir, file);
        try {
            const modData = parseMarkdownFile(filePath);
            if (modData.id && modData.name) {
                modules.push(modData);
                console.log(`Parsed: Module ${modData.id} - ${modData.name} (${modData.quotes.length} quotes)`);
            }
        } catch (e) {
            console.error(`Error parsing file ${file}:`, e);
        }
    }
    
    const jsonOutput = {
        project: "Gölge Hakikatler",
        description: "Görünenin yalan söylediği, zıddiyetin gerçeği fısıldadığı yer.",
        modules
    };
    
    fs.writeFileSync(jsonPath, JSON.stringify(jsonOutput, null, 2), 'utf8');
    console.log(`Successfully generated: data/quotes.json`);
}

// Export for use in other scripts
if (require.main === module) {
    sync();
} else {
    module.exports = { sync };
}
