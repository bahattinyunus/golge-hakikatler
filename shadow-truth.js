#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const readline = require('readline');

// ANSI escape codes for colors
const colors = {
    reset: "\x1b[0m",
    red: "\x1b[31m",
    green: "\x1b[32m",
    yellow: "\x1b[33m",
    blue: "\x1b[34m",
    magenta: "\x1b[35m",
    cyan: "\x1b[36m",
    white: "\x1b[37m",
    dim: "\x1b[2m",
    bold: "\x1b[1m",
    italic: "\x1b[3m"
};

const jsonPath = path.join(__dirname, 'data', 'quotes.json');

// Helper to delay (for animations)
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Typing effect in terminal
async function typePrint(text, color = colors.white, speed = 25) {
    process.stdout.write(color);
    for (let char of text) {
        process.stdout.write(char);
        await sleep(speed);
    }
    process.stdout.write(colors.reset);
}

// Print a beautiful ASCII box title
function printHeader() {
    console.clear();
    console.log(`${colors.cyan}${colors.bold}┌────────────────────────────────────────────────────────┐${colors.reset}`);
    console.log(`${colors.cyan}${colors.bold}│                 🌑 GÖLGE HAKİKATLER                    │${colors.reset}`);
    console.log(`${colors.cyan}${colors.bold}│  "Görünenin yalan söylediği, zıddiyetin fısıldadığı"   │${colors.reset}`);
    console.log(`${colors.cyan}${colors.bold}└────────────────────────────────────────────────────────┘${colors.reset}\n`);
}

// Load quotes data safely
function loadData() {
    try {
        const fileContent = fs.readFileSync(jsonPath, 'utf8');
        return JSON.parse(fileContent);
    } catch (e) {
        console.error(`${colors.red}Hata: data/quotes.json bulunamadı veya hasarlı.${colors.reset}`);
        console.error(`${colors.dim}Lütfen komutu proje kök dizininde çalıştırın veya veri dosyasını kontrol edin.${colors.reset}`);
        process.exit(1);
    }
}

// Format and display a quote
async function displayQuote(quote, moduleName) {
    console.log(`\n${colors.yellow}${colors.bold}🌕 YÜZEYDEKİ SÖZ${colors.reset} ${colors.dim}(Kategori: ${moduleName})${colors.reset}`);
    console.log(`${colors.cyan}────────────────────────────────────────────────────────${colors.reset}`);
    await typePrint(`"${quote.quote}"\n`, colors.white, 20);
    console.log(`${colors.italic}${colors.dim}— ${quote.source}${colors.reset}\n`);
    
    const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout
    });

    // Mirroring the "Tersine Oku" flip mechanic of Web UI
    await new Promise(resolve => {
        rl.question(`${colors.magenta}${colors.bold}[Gölge Hakikati İfşa Etmek İçin ENTER'a Basın]${colors.reset}`, () => {
            rl.close();
            resolve();
        });
    });

    console.log(`\n${colors.red}${colors.bold}🌑 GÖLGE HAKİKAT${colors.reset}`);
    console.log(`${colors.red}────────────────────────────────────────────────────────${colors.reset}`);
    await typePrint(`${quote.shadowTruth}\n`, colors.white, 15);
    console.log(`${colors.red}────────────────────────────────────────────────────────${colors.reset}\n`);
}

// Help guidelines
function showHelp() {
    console.log(`${colors.bold}🌑 GÖLGE HAKİKATLER CLI KULLANIM REHBERİ${colors.reset}\n`);
    console.log(`${colors.bold}Kullanım:${colors.reset}`);
    console.log(`  node shadow-truth.js [parametreler]\n`);
    console.log(`${colors.bold}Parametreler:${colors.reset}`);
    console.log("  --random, -r       Rastgele bir gölge hakikat fısıldar.");
    console.log("  --module, -m <id>  Belirtilen modül ID'sinden rastgele bir söz seçer (örn: 01, 07).");
    console.log("  --search, -s <terim> Külliyatta söz, filozof veya gölge hakikat araması yapar.");
    console.log("  --list, -l         Tüm modülleri ve içerik sayılarını listeler.");
    console.log("  --add, -a          Külliyata etkileşimli olarak yeni bir söz ekler.");
    console.log("  --help, -h         Bu yardım kılavuzunu görüntüler.");
    console.log(`  (Parametresiz)     Etkileşimli felsefi menü arayüzünü başlatır.\n`);
}

// Check parameters
async function handleArgs(args, data) {
    const arg = args[0];
    const val = args[1];

    if (arg === '--help' || arg === '-h') {
        showHelp();
        return;
    }

    if (arg === '--add' || arg === '-a') {
        await runAddQuoteWizard(data);
        return;
    }

    if (arg === '--list' || arg === '-l') {
        printHeader();
        console.log(`${colors.bold}Mevcut Modüller Külliyatı:${colors.reset}\n`);
        data.modules.forEach(mod => {
            console.log(`  ${colors.cyan}[${mod.id}]${colors.reset} ${colors.bold}${mod.name}${colors.reset}`);
            console.log(`      ${colors.dim}${mod.description} (${mod.quotes.length} Söz)${colors.reset}`);
        });
        console.log();
        return;
    }

    if (arg === '--random' || arg === '-r') {
        const allQuotes = [];
        data.modules.forEach(m => {
            m.quotes.forEach(q => allQuotes.push({ quote: q, moduleName: m.name }));
        });
        const choice = allQuotes[Math.floor(Math.random() * allQuotes.length)];
        printHeader();
        await displayQuote(choice.quote, choice.moduleName);
        return;
    }

    if ((arg === '--module' || arg === '-m') && val) {
        const mod = data.modules.find(m => m.id === val || m.id === val.padStart(2, '0'));
        if (!mod) {
            console.log(`${colors.red}Hata: Modül '${val}' bulunamadı. Listeyi görmek için -l parametresini kullanın.${colors.reset}`);
            return;
        }
        const choice = mod.quotes[Math.floor(Math.random() * mod.quotes.length)];
        printHeader();
        await displayQuote(choice, mod.name);
        return;
    }

    if ((arg === '--search' || arg === '-s') && val) {
        const results = [];
        const term = val.toLowerCase();
        data.modules.forEach(m => {
            m.quotes.forEach(q => {
                if (q.quote.toLowerCase().includes(term) || q.source.toLowerCase().includes(term) || q.shadowTruth.toLowerCase().includes(term)) {
                    results.push({ quote: q, moduleName: m.name });
                }
            });
        });

        printHeader();
        console.log(`${colors.bold}'${val}' araması için bulunan sonuçlar (${results.length}):${colors.reset}\n`);
        
        if (results.length === 0) {
            console.log(`  ${colors.dim}Külliyatta eşleşen bir sonuç bulunamadı.${colors.reset}\n`);
            return;
        }

        for (let i = 0; i < results.length; i++) {
            const res = results[i];
            console.log(`  ${colors.cyan}[${i + 1}]${colors.reset} "${res.quote.quote.substring(0, 50)}..." — ${colors.bold}${res.quote.source}${colors.reset}`);
        }
        
        console.log();
        const rl = readline.createInterface({
            input: process.stdin,
            output: process.stdout
        });

        rl.question(`${colors.yellow}Görüntülemek istediğiniz numara (Çıkmak için ENTER): ${colors.reset}`, async (num) => {
            rl.close();
            const idx = parseInt(num) - 1;
            if (!isNaN(idx) && idx >= 0 && idx < results.length) {
                printHeader();
                await displayQuote(results[idx].quote, results[idx].moduleName);
            }
        });
        return;
    }

    console.log(`${colors.red}Geçersiz parametre. Rehber için --help kullanın.${colors.reset}`);
}

// Interactive Menu
function runInteractiveMenu(data) {
    const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout
    });

    printHeader();
    console.log(`${colors.bold}Karanlığa hoş geldiniz. Bir yol seçin:${colors.reset}\n`);
    console.log(`  ${colors.cyan}[1]${colors.reset} 🌌 Rastgele Gölge Hakikat Fısılda`);
    console.log(`  ${colors.cyan}[2]${colors.reset} 📂 Kategorilere Göre Külliyata Bak`);
    console.log(`  ${colors.cyan}[3]${colors.reset} 🔍 Külliyatta Arama Yap`);
    console.log(`  ${colors.cyan}[0]${colors.reset} 🚪 Karanlıktan Çık\n`);

    rl.question(`${colors.yellow}${colors.bold}Seçiminiz: ${colors.reset}`, async (choice) => {
        rl.close();
        
        if (choice === '1') {
            const allQuotes = [];
            data.modules.forEach(m => {
                m.quotes.forEach(q => allQuotes.push({ quote: q, moduleName: m.name }));
            });
            const randomQuote = allQuotes[Math.floor(Math.random() * allQuotes.length)];
            printHeader();
            await displayQuote(randomQuote.quote, randomQuote.moduleName);
            promptReturnMenu(data);
        } 
        else if (choice === '2') {
            printHeader();
            console.log(`${colors.bold}Kategoriler:${colors.reset}\n`);
            data.modules.forEach(m => {
                console.log(`  ${colors.cyan}[${m.id}]${colors.reset} ${m.name} (${m.quotes.length} Söz)`);
            });
            console.log(`  ${colors.cyan}[0]${colors.reset} Ana Menüye Dön\n`);

            const rlMod = readline.createInterface({
                input: process.stdin,
                output: process.stdout
            });

            rlMod.question(`${colors.yellow}Modül Seçimi: ${colors.reset}`, async (modId) => {
                rlMod.close();
                if (modId === '0') {
                    runInteractiveMenu(data);
                    return;
                }
                const selectedMod = data.modules.find(m => m.id === modId || m.id === modId.padStart(2, '0'));
                if (!selectedMod) {
                    console.log(`${colors.red}\nGeçersiz modül seçimi.${colors.reset}`);
                    await sleep(1500);
                    runInteractiveMenu(data);
                    return;
                }

                printHeader();
                console.log(`${colors.bold}${selectedMod.name} Söz Listesi:${colors.reset}\n`);
                selectedMod.quotes.forEach((q, index) => {
                    console.log(`  ${colors.cyan}[${index + 1}]${colors.reset} "${q.quote.substring(0, 50)}..." — ${q.source}`);
                });
                console.log(`  ${colors.cyan}[0]${colors.reset} Ana Menüye Dön\n`);

                const rlQuote = readline.createInterface({
                    input: process.stdin,
                    output: process.stdout
                });

                rlQuote.question(`${colors.yellow}Görüntülemek istediğiniz söz: ${colors.reset}`, async (qIdx) => {
                    rlQuote.close();
                    if (qIdx === '0') {
                        runInteractiveMenu(data);
                        return;
                    }
                    const idx = parseInt(qIdx) - 1;
                    if (!isNaN(idx) && idx >= 0 && idx < selectedMod.quotes.length) {
                        printHeader();
                        await displayQuote(selectedMod.quotes[idx], selectedMod.name);
                        promptReturnMenu(data);
                    } else {
                        console.log(`${colors.red}\nGeçersiz seçim.${colors.reset}`);
                        await sleep(1500);
                        runInteractiveMenu(data);
                    }
                });
            });
        } 
        else if (choice === '3') {
            printHeader();
            const rlSearch = readline.createInterface({
                input: process.stdin,
                output: process.stdout
            });

            rlSearch.question(`${colors.yellow}Aramak istediğiniz terim: ${colors.reset}`, async (term) => {
                rlSearch.close();
                if (!term.trim()) {
                    runInteractiveMenu(data);
                    return;
                }
                
                const results = [];
                const searchVal = term.toLowerCase();
                data.modules.forEach(m => {
                    m.quotes.forEach(q => {
                        if (q.quote.toLowerCase().includes(searchVal) || q.source.toLowerCase().includes(searchVal) || q.shadowTruth.toLowerCase().includes(searchVal)) {
                            results.push({ quote: q, moduleName: m.name });
                        }
                    });
                });

                printHeader();
                console.log(`${colors.bold}'${term}' için bulunan sonuçlar (${results.length}):${colors.reset}\n`);
                
                if (results.length === 0) {
                    console.log(`  ${colors.dim}Külliyatta eşleşen bir sonuç bulunamadı.${colors.reset}\n`);
                    promptReturnMenu(data);
                    return;
                }

                results.forEach((res, i) => {
                    console.log(`  ${colors.cyan}[${i + 1}]${colors.reset} "${res.quote.quote.substring(0, 50)}..." — ${colors.bold}${res.quote.source}${colors.reset}`);
                });
                console.log(`  ${colors.cyan}[0]${colors.reset} Ana Menüye Dön\n`);

                const rlChoose = readline.createInterface({
                    input: process.stdin,
                    output: process.stdout
                });

                rlChoose.question(`${colors.yellow}Görüntülemek istediğiniz numara: ${colors.reset}`, async (num) => {
                    rlChoose.close();
                    if (num === '0') {
                        runInteractiveMenu(data);
                        return;
                    }
                    const idx = parseInt(num) - 1;
                    if (!isNaN(idx) && idx >= 0 && idx < results.length) {
                        printHeader();
                        await displayQuote(results[idx].quote, results[idx].moduleName);
                        promptReturnMenu(data);
                    } else {
                        console.log(`${colors.red}\nGeçersiz seçim.${colors.reset}`);
                        await sleep(1500);
                        runInteractiveMenu(data);
                    }
                });
            });
        } 
        else if (choice === '0') {
            console.log(`\n${colors.dim}Gözlerini kapatıp karanlığa dönüyorsun... Hoşça kal.${colors.reset}\n`);
            process.exit(0);
        } 
        else {
            console.log(`${colors.red}\nGeçersiz seçim. Yeniden yükleniyor...${colors.reset}`);
            await sleep(1500);
            runInteractiveMenu(data);
        }
    });
}

// Return to menu helper
function promptReturnMenu(data) {
    const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout
    });
    rl.question(`\n${colors.cyan}[Ana menüye dönmek için ENTER'a basın]${colors.reset}`, () => {
        rl.close();
        runInteractiveMenu(data);
    });
}

// Add Quote Wizard
async function runAddQuoteWizard(data) {
    const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout
    });
    
    const ask = (query) => new Promise(resolve => rl.question(query, resolve));
    
    try {
        printHeader();
        console.log(`${colors.magenta}${colors.bold}🌑 YENİ GÖLGE HAKİKAT EKLEME SİHİRBAZI${colors.reset}\n`);
        
        console.log(`${colors.yellow}Mevcut Modüller:${colors.reset}`);
        data.modules.forEach(m => {
            console.log(`  [${colors.cyan}${m.id}${colors.reset}] ${m.name}`);
        });
        console.log();
        
        let modId = "";
        let mod = null;
        while (!mod) {
            modId = await ask(`${colors.yellow}Hedef Modül ID'si (Örn: 01): ${colors.reset}`);
            modId = modId.trim().padStart(2, '0');
            mod = data.modules.find(m => m.id === modId);
            if (!mod) {
                console.log(`${colors.red}Geçersiz modül ID'si. Tekrar deneyin.${colors.reset}`);
            }
        }
        
        console.log(`\n${colors.green}Seçilen Modül: ${mod.name}${colors.reset}\n`);
        
        const quote = (await ask(`${colors.cyan}Söz / Alıntı (Tırnaksız): ${colors.reset}`)).trim();
        if (!quote) throw new Error("Söz boş olamaz.");
        
        const source = (await ask(`${colors.cyan}Kaynak (Örn: Marcus Aurelius): ${colors.reset}`)).trim();
        if (!source) throw new Error("Kaynak boş olamaz.");
        
        const surface = (await ask(`${colors.cyan}Yüzeydeki Görüntü (Yanılsama): ${colors.reset}`)).trim();
        if (!surface) throw new Error("Yüzeydeki görüntü boş olamaz.");
        
        const shadowTruth = (await ask(`${colors.cyan}Gölge Hakikat (Gerçek): ${colors.reset}`)).trim();
        if (!shadowTruth) throw new Error("Gölge hakikat boş olamaz.");
        
        // Find corresponding markdown file in data/
        const dataDir = path.join(__dirname, 'data');
        const files = fs.readdirSync(dataDir);
        const targetFilename = files.find(f => f.startsWith(modId + '-'));
        
        if (!targetFilename) {
            throw new Error(`Modüle ait markdown dosyası (${modId}-*.md) bulunamadı.`);
        }
        
        const filePath = path.join(dataDir, targetFilename);
        
        // Build markdown quote content
        const markdownAppend = `\n\n### "${quote}"\n* **Kaynak:** ${source}\n* **Yüzeydeki Görüntü:** ${surface}\n* **Gölge Hakikat:** ${shadowTruth}`;
        
        // Append to file
        fs.appendFileSync(filePath, markdownAppend, 'utf8');
        console.log(`\n${colors.green}✔ Söz başarıyla ${targetFilename} dosyasına eklendi.${colors.reset}`);
        
        // Automatically sync JSON
        console.log(`${colors.dim}Külliyat senkronize ediliyor...${colors.reset}`);
        const { sync } = require('./sync-quotes');
        sync();
        
        console.log(`${colors.green}✔ Külliyat (quotes.json) başarıyla güncellendi.${colors.reset}\n`);
    } catch (e) {
        console.error(`\n${colors.red}Hata: ${e.message}${colors.reset}\n`);
    } finally {
        rl.close();
    }
}

// Main entry
async function main() {
    const data = loadData();
    const args = process.argv.slice(2);

    if (args.length > 0) {
        await handleArgs(args, data);
    } else {
        runInteractiveMenu(data);
    }
}

main();
