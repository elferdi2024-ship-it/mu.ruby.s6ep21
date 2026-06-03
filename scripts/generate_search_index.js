const fs = require('fs');
const path = require('path');

const PROJECT_DIR = path.join(__dirname, '..');
const CONTENT_DIR = path.join(PROJECT_DIR, 'content');
const SITE_CONFIG_PATH = path.join(PROJECT_DIR, 'src/config/site.config.ts');
const OUTPUT_PATH = path.join(PROJECT_DIR, 'public/search-index.json');

// Helper to recursively get markdown files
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

// Clean markdown/HTML to plain text
function cleanToPlainText(markdown) {
  return markdown
    // Remove custom GitBook tags
    .replace(/\{%.*?%\}/g, ' ')
    // Remove HTML tags
    .replace(/<[^>]*>/g, ' ')
    // Remove markdown links but keep text [label](url) -> label
    .replace(/\[(.*?)\]\(.*?\)/g, '$1')
    // Remove markdown image tags ![alt](url) -> ''
    .replace(/!\[.*?\]\(.*?\)/g, '')
    // Remove bold/italic markers
    .replace(/[\*_~`#\-]/g, ' ')
    // Clean whitespace
    .replace(/\s+/g, ' ')
    .trim();
}

function generateSearchIndex() {
  console.log("Generating search index...");
  
  // 1. Read navigation structure from site.config.ts to match groups
  const siteConfigContent = fs.readFileSync(SITE_CONFIG_PATH, 'utf8');
  
  // Parse navigation array manually using regex
  // Find items and their routes/titles
  const navItems = [];
  
  // We want to map routes (paths) to their titles and group names
  // We'll read the siteConfig structure
  // To be safe and precise, we can load site.config.ts by executing it if possible, 
  // but a clean regex parser is fast and doesn't require compiling typescript.
  
  // Find group definitions
  const groupRegex = /groupTitle:\s*["']([^"']+)["'][\s\S]*?items:\s*\[([\s\S]*?)\]/g;
  let groupMatch;
  while ((groupMatch = groupRegex.exec(siteConfigContent)) !== null) {
    const groupTitle = groupMatch[1];
    const itemsText = groupMatch[2];
    
    // Find all { title: "...", path: "..." } inside the items list
    const itemRegex = /{\s*title:\s*["']([^"']+)["']\s*,\s*path:\s*["']([^"']+)["']\s*}/g;
    let itemMatch;
    while ((itemMatch = itemRegex.exec(itemsText)) !== null) {
      navItems.push({
        title: itemMatch[1],
        path: itemMatch[2],
        group: groupTitle
      });
    }
  }
  
  console.log(`Found ${navItems.length} routes in siteConfig navigation.`);

  const searchIndex = [];

  navItems.forEach((navItem) => {
    // Determine markdown file path
    // Route path (e.g. /server-information/stage-system) maps to content/server-information/stage-system.md
    // Route path /server-information maps to content/server-information.md
    const relativePath = navItem.path === '/' ? 'index' : navItem.path.substring(1);
    const filePath = path.join(CONTENT_DIR, relativePath) + '.md';
    
    if (fs.existsSync(filePath)) {
      const markdown = fs.readFileSync(filePath, 'utf8');
      const plainText = cleanToPlainText(markdown);
      
      searchIndex.push({
        title: navItem.title,
        path: navItem.path,
        group: navItem.group,
        content: plainText
      });
    } else {
      console.warn(`Content file not found for route: ${navItem.path} (expected: ${filePath})`);
    }
  });

  // Write search-index.json
  fs.writeFileSync(OUTPUT_PATH, JSON.stringify(searchIndex, null, 2), 'utf8');
  console.log(`Search index successfully written to ${OUTPUT_PATH} (${searchIndex.length} items).`);
}

generateSearchIndex();
