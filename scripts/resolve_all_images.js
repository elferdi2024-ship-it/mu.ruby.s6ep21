const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const CONTENT_DIR = path.join(__dirname, '../content');
const IMAGES_DIR = path.join(__dirname, '../public/images');

// Helper to ensure directory exists
function ensureDir(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

// Helper to get extension from content-type or URL
function getExtension(url, contentType) {
  if (contentType) {
    if (contentType.includes('image/png')) return 'png';
    if (contentType.includes('image/jpeg')) return 'jpg';
    if (contentType.includes('image/webp')) return 'webp';
    if (contentType.includes('image/gif')) return 'gif';
    if (contentType.includes('image/svg+xml')) return 'svg';
  }
  const match = url.match(/\.([a-zA-Z0-9]+)(?:[\?#]|$)/);
  return match ? match[1].toLowerCase() : 'png';
}

// Download image and return local relative path
async function downloadImage(url) {
  try {
    let targetUrl = url;
    if (targetUrl.startsWith('//')) {
      targetUrl = 'https:' + targetUrl;
    }

    const hash = crypto.createHash('md5').update(targetUrl).digest('hex');
    const res = await fetch(targetUrl);
    if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
    
    const contentType = res.headers.get('content-type');
    const ext = getExtension(targetUrl, contentType);
    const filename = `${hash}.${ext}`;
    const filePath = path.join(IMAGES_DIR, filename);

    const buffer = Buffer.from(await res.arrayBuffer());
    fs.writeFileSync(filePath, buffer);
    return `/images/${filename}`;
  } catch (error) {
    console.error(`Failed to download image ${url}:`, error.message);
    return null;
  }
}

// Recursively traverse directory for markdown files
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

async function processFile(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  let originalContent = content;
  const relativePath = path.relative(CONTENT_DIR, filePath);
  let changed = false;

  // 1. Replace easy gitbook images: https://muonline-2.gitbook.io/images/xxx.png -> /images/xxx.png
  const easyGitbookRegex = /https:\/\/muonline-2\.gitbook\.io\/images\/([a-zA-Z0-9_\-\.]+)/g;
  if (easyGitbookRegex.test(content)) {
    content = content.replace(easyGitbookRegex, '/images/$1');
    changed = true;
    console.log(`Replaced direct gitbook image paths in ${relativePath}`);
  }

  // 2. Resolve other remote images (e.g. from firebase or elsewhere)
  // Regex to match any http/https URL ending in image extensions or containing gitbook/firebase storage
  // Inside markdown ![alt](url) or HTML <img src="url">
  const mdImgRegex = /!\[(.*?)\]\((https?:\/\/[^\s\)]+)\)/g;
  let match;
  while ((match = mdImgRegex.exec(content)) !== null) {
    const rawUrl = match[2];
    if (rawUrl.startsWith('/images/')) continue; // Already local
    
    console.log(`Downloading external image in ${relativePath}: ${rawUrl}`);
    const localPath = await downloadImage(rawUrl);
    if (localPath) {
      content = content.replace(rawUrl, localPath);
      changed = true;
    }
  }

  const htmlImgRegex = /<img[^>]*src=["'](https?:\/\/[^"']+)["']/gi;
  while ((match = htmlImgRegex.exec(content)) !== null) {
    const rawUrl = match[1];
    if (rawUrl.startsWith('/images/')) continue; // Already local

    console.log(`Downloading external HTML image in ${relativePath}: ${rawUrl}`);
    const localPath = await downloadImage(rawUrl);
    if (localPath) {
      content = content.replace(rawUrl, localPath);
      changed = true;
    }
  }

  // 3. Let's make sure there are no other absolute links to muonline-2.gitbook.io/global-mu
  const absoluteGitbookLinkRegex = /https:\/\/muonline-2\.gitbook\.io\/global-mu\/([^\s\)]+?)\.md/g;
  if (absoluteGitbookLinkRegex.test(content)) {
    content = content.replace(absoluteGitbookLinkRegex, '/$1');
    changed = true;
  }
  const absoluteGitbookLinkRegex2 = /https:\/\/muonline-2\.gitbook\.io\/global-mu\/([^\s\)]+)/g;
  if (absoluteGitbookLinkRegex2.test(content)) {
    content = content.replace(absoluteGitbookLinkRegex2, '/$1');
    changed = true;
  }

  if (changed && content !== originalContent) {
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`Updated images and links in ${relativePath}`);
  }
}

async function run() {
  ensureDir(IMAGES_DIR);
  console.log("Scanning markdown files...");
  const files = getMarkdownFiles(CONTENT_DIR);
  console.log(`Found ${files.length} files to scan.`);
  for (const file of files) {
    await processFile(file);
  }
  console.log("All done!");
}

run();
