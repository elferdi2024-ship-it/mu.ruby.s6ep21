const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const BASE_URL = 'https://muonline-2.gitbook.io/global-mu';
const CONTENT_DIR = path.join(__dirname, '../content');
const IMAGES_DIR = path.join(__dirname, '../public/images');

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

async function resolvePageImages(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');

  // Find all file IDs in the markdown (e.g. /files/aB1ftx89fwCXpvgXN6h0)
  const fileIdRegex = /\/files\/([a-zA-Z0-9_\-]+)/g;
  let match;
  const fileIds = [];
  while ((match = fileIdRegex.exec(content)) !== null) {
    fileIds.push(match[0]); // e.g. "/files/aB1ftx89fwCXpvgXN6h0"
  }

  if (fileIds.length === 0) return;

  const relativePath = path.relative(CONTENT_DIR, filePath);
  // Reconstruct the GitBook live HTML URL for this page
  // e.g. server-information.md -> https://muonline-2.gitbook.io/global-mu
  // e.g. newbie-guide/starter-useful-tips.md -> https://muonline-2.gitbook.io/global-mu/newbie-guide/starter-useful-tips
  const pagePathName = relativePath.replace(/\.md$/, '').replace(/\\/g, '/');
  const livePageUrl = pagePathName === 'server-information' 
    ? BASE_URL 
    : `${BASE_URL}/${pagePathName}`;

  console.log(`\nResolving ${fileIds.length} broken images for: ${relativePath}`);
  console.log(`Fetching HTML from: ${livePageUrl}`);

  try {
    const htmlRes = await fetch(livePageUrl);
    if (!htmlRes.ok) throw new Error(`HTTP status ${htmlRes.status}`);
    const html = await htmlRes.text();

    // Strip header and sidebar to isolate article content images
    let contentHtml = html;
    const headerEnd = contentHtml.indexOf('</header>');
    if (headerEnd !== -1) contentHtml = contentHtml.substring(headerEnd);
    const asideEnd = contentHtml.indexOf('</aside>');
    if (asideEnd !== -1) contentHtml = contentHtml.substring(asideEnd);

    // Extract all image URLs in the content area
    // Match either src="URL" inside img tags
    const imgRegex = /<img[^>]*src=["']([^"']+)["']/gi;
    const resolvedUrls = [];
    let imgMatch;
    while ((imgMatch = imgRegex.exec(contentHtml)) !== null) {
      const url = imgMatch[1];
      // Skip layout/avatar/icon SVGs or relative logos
      if (url.includes('logo.png') || url.startsWith('data:')) continue;
      resolvedUrls.push(url.replace(/&amp;/g, '&'));
    }

    console.log(`Found ${resolvedUrls.length} rendered images in HTML.`);

    // Match relative file references to HTML image URLs by index
    // GitBook compiles them in sequence
    let replacedCount = 0;
    for (let i = 0; i < fileIds.length; i++) {
      const fileId = fileIds[i];
      const htmlUrl = resolvedUrls[i];
      if (!htmlUrl) {
        console.warn(`Could not find matching HTML image for index ${i} (${fileId})`);
        continue;
      }

      console.log(`Mapping ${fileId} -> HTML Image index ${i}`);
      const localPath = await downloadImage(htmlUrl);
      if (localPath) {
        // Replace in Markdown
        content = content.replace(new RegExp(fileId, 'g'), localPath);
        replacedCount++;
      }
    }

    if (replacedCount > 0) {
      fs.writeFileSync(filePath, content, 'utf8');
      console.log(`Success! Updated ${replacedCount} images in ${relativePath}`);
    }
  } catch (error) {
    console.error(`Failed to resolve images for ${relativePath}:`, error.message);
  }
}

async function run() {
  if (!fs.existsSync(IMAGES_DIR)) {
    fs.mkdirSync(IMAGES_DIR, { recursive: true });
  }

  console.log("Scanning local markdown files for broken relative image paths (/files/*)...");
  const files = getMarkdownFiles(CONTENT_DIR);
  console.log(`Found ${files.length} markdown files to inspect.`);

  for (const file of files) {
    await resolvePageImages(file);
  }

  console.log("\nImage resolution completed!");
}

run();
