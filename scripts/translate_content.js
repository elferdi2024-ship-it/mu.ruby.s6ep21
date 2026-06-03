const fs = require('fs');
const path = require('path');

const CONTENT_DIR = 'd:/PROYECTOS/Ruby MU/content';

// List of protected terms (Items, Skills, Classes, Currencies, NPCs, Bosses) that should NOT be translated
const PROTECTED_TERMS = [
  // Classes
  'Dark Wizard', 'Dark Knight', 'Fairy Elf', 'Summoner', 'Magic Gladiator', 'Rage Fighter', 'Dark Lord', 
  'Grow Lancer', 'Rune Wizard', 'Slayer', 'Gun Crusher', 'Light Wizard', 'Lemuria', 'Illusion Knight',
  'Blade Master', 'Grand Master', 'High Elf', 'Dimension Master', 'Dual Master', 'Fist Master', 'Lord Emperor',
  'DW', 'DK', 'FE', 'SU', 'MG', 'RF', 'DL', 'GL', 'RW', 'SL', 'GC', 'IK',
  
  // Currencies / Currencies
  'WCoin', 'WC', 'Ruud', 'Zen', 'HuntP', 'GP', 'wCoins',
  
  // Jewels
  'Jewel of Bless', 'Jewel of Soul', 'Jewel of Life', 'Jewel of Chaos', 'Jewel of Creation', 'Jewel of Harmony', 
  'Jewel of Luck', 'Jewel of Excellent', 'Jewel of Socket', 'Jewels of Bless',
  
  // Item Grades / Sets
  'Bloodangel', 'Darkangel', 'Holyangel', 'Awakening', 'Blue Eye', 'Silver Heart', 'Manticore', 'Brilliant', 'Apocalypse', 'Lightning', 'Temple Guard', 'Imperial',
  'Bloodangel Set', 'Darkangel Set', 'Holyangel Set', 'Awakening Set', 'Blue Eye Set', 'Silver Heart Set', 'Manticore Set', 'Brilliant Set', 'Apocalypse Set', 'Lightning Set', 'Temple Guard Set', 'Imperial Set',
  'Bloodangel Weapon', 'Darkangel Weapon', 'Holyangel Weapon', 'Awakening Weapon', 'Blue Eye Weapon', 'Silver Heart Weapon', 'Manticore Weapon', 'Brilliant Weapon', 'Apocalypse Weapon', 'Lightning Weapon', 'Temple Guard Weapon', 'Imperial Weapon',
  'Blessed Divine', 'Blessed Divine Weapons', 'Gold Fenrir', 'Fenrir',
  'Ghost Horse', 'Ice Dragon', 'Pierce Ryan Lion', 'Shining Tail', 'Leviathan', 'Ur', 'Uriel',
  
  // Skills / Combos
  'Ice Combo', 'Cyclone Combo', 'Arrow Rain Combo', 'Storm Drain Combo', 'Multi Slash Combo', 'Roar Drive Combo', 'Inferno Combo',
  'Twisting Slash', 'Death Stab', 'Ice Storm', 'Decay', 'Cyclone', 'Triple Shot', 'Ice Arrow', 'Multishot', 
  'Drain Life', 'Chain Lightning', 'Red Storm', 'Power Slash', 'Blood Attack', 'Flame Strike', 'Chain Drive', 
  'Dark Side', 'Dragon Roar', 'Fire Scream', 'Chaotic Diseier', 'Fire Burst', 'Chaotic Desier',
  
  // NPCs / Monsters / Bosses
  'Priest James', 'Chaos Goblin', 'Moss Merchant', 'Moss NPC', 'Army NPC', 'Army', 'Goblin',
  'Kundun', 'Selupan', 'Medusa', 'Nightmare', 'Erohim', 'Balrog', 'Hydra', 'Zaikan', 'Gorgon', 'Ice Queen', 'White Wizard',
  'Core Magriffy', 'Lord Silvester', 'Lord of Ferea', 'Boss Nix', 'Nix', 'God of Darkness',
  'Fire Flame Ghost', 'Lunar Rabbit', 'Pouch of Blessing', 'Golden Budge Dragon', 'Golden Rabbit', 'Golden Titan', 
  'Golden Soldier', 'Golden Goblin', 'Golden Derkon', 'Golden Lizard King', 'Golden Vepar', 'Golden Tantalos', 
  'Golden Wheel', 'Golden Dark Knight', 'Golden Devil', 'Golden Stone Golem', 'Golden Crust', 'Golden Satyros', 
  'Golden Twin Tail', 'Golden Iron Knight', 'Golden Napin', 'Great Golden Dragon', 'Boss Cent', 'Boss Eunice'
];

// Compile a regex to match any of the protected terms as whole words (case sensitive)
// Sort by length descending to match longer phrases first (e.g. 'Dark Wizard' before 'DW')
const sortedProtected = [...PROTECTED_TERMS].sort((a, b) => b.length - a.length);
const protectedRegex = new RegExp('\\b(' + sortedProtected.map(t => escapeRegExp(t)).join('|') + ')\\b', 'g');

function escapeRegExp(string) {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Helper to query the translate API
async function translateText(text) {
  if (!text.trim()) return text;
  const url = 'https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=es&dt=t';
  
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({ q: text })
    });
    
    if (!response.ok) throw new Error(`Fetch failed with status ${response.status}`);
    
    const data = await response.json();
    return data[0].map(x => x[0]).join('');
  } catch (error) {
    console.error('Translation request error:', error.message);
    return null;
  }
}

function getMarkdownFiles(dir) {
  let results = [];
  if (!fs.existsSync(dir)) return results;
  const list = fs.readdirSync(dir);
  list.forEach((file) => {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    if (stat && stat.isDirectory()) {
      results = results.concat(getMarkdownFiles(filePath));
    } else if (file.endsWith('.md')) {
      results.push(filePath);
    }
  });
  return results;
}

// Function to translate a single file
async function translateFile(filePath) {
  const relativePath = path.relative(CONTENT_DIR, filePath);
  let content = fs.readFileSync(filePath, 'utf8');
  
  // Quick skip if the file is already in Spanish
  if (content.includes('¿Cómo acceder') || content.includes('Información de Resets') || content.includes('Misiones y Creación')) {
    console.log(`Skipping already translated: ${relativePath}`);
    return;
  }

  console.log(`Processing file: ${relativePath}`);
  
  const placeholders = [];
  let placeholderCount = 0;
  
  function addPlaceholder(val) {
    const key = `___PLACEHOLDER_${placeholderCount++}___`;
    placeholders.push({ key, val });
    return key;
  }

  // 1. Protect GitBook tags: {% ... %}
  content = content.replace(/\{%.*?%\}/g, (match) => addPlaceholder(match));

  // 2. Protect HTML tags: <figure>...</figure>, <img ...>, etc.
  content = content.replace(/<[^>]+>/g, (match) => addPlaceholder(match));

  // 3. Protect Markdown image links: ![alt](url)
  content = content.replace(/!\[.*?\]\(.*?\)/g, (match) => addPlaceholder(match));

  // 4. Protect Markdown links url portion: Keep label open, protect the `(url)` part
  // We match `](url)`
  content = content.replace(/\]\((.*?)\)/g, (match, url) => {
    const key = addPlaceholder(`](${url})`);
    return `___LINK_CLOSE___${key}`;
  });

  // 5. Protect all gaming terms
  content = content.replace(protectedRegex, (match) => addPlaceholder(match));

  // 6. Split text into blocks of ~2000 chars to prevent API overflow
  const blocks = [];
  const lines = content.split('\n');
  let currentBlock = '';
  
  for (const line of lines) {
    if (currentBlock.length + line.length > 1800) {
      blocks.push(currentBlock);
      currentBlock = line + '\n';
    } else {
      currentBlock += line + '\n';
    }
  }
  if (currentBlock) blocks.push(currentBlock);

  // 7. Translate each block
  const translatedBlocks = [];
  for (const block of blocks) {
    const translated = await translateText(block);
    if (translated === null) {
      console.error(`⚠️ Failed to translate block in ${relativePath}. Aborting file.`);
      return;
    }
    translatedBlocks.push(translated);
  }

  let translatedContent = translatedBlocks.join('');

  // 8. Restore protected items in reverse order to resolve nested structures
  // Re-assemble link closing tags first
  translatedContent = translatedContent.replace(/___LINK_CLOSE___\s*(___PLACEHOLDER_\d+___)/g, '$1');

  // Restore placeholders
  for (let i = placeholders.length - 1; i >= 0; i--) {
    const { key, val } = placeholders[i];
    // Use split & join to replace all instances of key
    translatedContent = translatedContent.split(key).join(val);
  }

  // Fix any slight spacing issues introduced by translation around markdown symbols
  translatedContent = translatedContent
    .replace(/\* \*/g, '**') // Fix bold highlights split
    .replace(/\{ %/g, '{%')
    .replace(/% \}/g, '%}')
    .replace(/& #x20;/g, '&#x20;');

  fs.writeFileSync(filePath, translatedContent, 'utf8');
  console.log(`✅ Translated: ${relativePath}`);
}

// Concurrency pool helper
async function translateAll() {
  const files = getMarkdownFiles(CONTENT_DIR);
  console.log(`Starting translation for ${files.length} markdown files...`);
  
  const CONCURRENCY = 10;
  const queue = [...files];
  const activeWorkers = [];

  async function worker() {
    while (queue.length > 0) {
      const file = queue.shift();
      try {
        await translateFile(file);
      } catch (err) {
        console.error(`Error translating file ${file}:`, err.message);
      }
    }
  }

  for (let i = 0; i < CONCURRENCY; i++) {
    activeWorkers.push(worker());
  }

  await Promise.all(activeWorkers);
  console.log("🎉 Translation completed for all files!");
}

translateAll();
