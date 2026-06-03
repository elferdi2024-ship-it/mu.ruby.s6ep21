const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const BASE_URL = 'https://muonline-2.gitbook.io/global-mu';
const SITEMAP_URL = `${BASE_URL}/sitemap.md`;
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
    // Decode GitBook proxied URLs
    if (url.includes('~gitbook/image?url=')) {
      const urlParam = new URL(url).searchParams.get('url');
      if (urlParam) {
        targetUrl = decodeURIComponent(urlParam);
      }
    }

    // Resolve protocol relative URLs
    if (targetUrl.startsWith('//')) {
      targetUrl = 'https:' + targetUrl;
    }

    // Hash the URL to create a unique, safe filename
    const hash = crypto.createHash('md5').update(targetUrl).digest('hex');
    
    console.log(`Fetching image: ${targetUrl.substring(0, 80)}...`);
    const res = await fetch(targetUrl);
    if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
    
    const contentType = res.headers.get('content-type');
    const ext = getExtension(targetUrl, contentType);
    const filename = `${hash}.${ext}`;
    const filePath = path.join(IMAGES_DIR, filename);

    // Save file
    const buffer = Buffer.from(await res.arrayBuffer());
    fs.writeFileSync(filePath, buffer);
    return `/images/${filename}`;
  } catch (error) {
    console.error(`Failed to download image ${url}:`, error.message);
    return url; // Keep original on failure
  }
}

// Download and parse single markdown page
async function processPage(pageUrl, localSubPath) {
  const localFilePath = path.join(CONTENT_DIR, localSubPath);
  ensureDir(path.dirname(localFilePath));

  console.log(`Downloading: ${pageUrl}`);
  try {
    const res = await fetch(pageUrl);
    if (!res.ok) {
      console.error(`Error fetching page ${pageUrl}: ${res.status}`);
      return;
    }
    let content = await res.text();

    // 1. Remove Agent Instructions footer
    const agentInstructionsIndex = content.indexOf('# Agent Instructions: Querying This Documentation');
    if (agentInstructionsIndex !== -1) {
      content = content.substring(0, agentInstructionsIndex).trim();
    }

    // 2. Download and replace images
    // Regex matches: ![alt](url)
    const mdImageRegex = /!\[(.*?)\]\((.*?)\)/g;
    let match;
    const imagesToDownload = [];
    while ((match = mdImageRegex.exec(content)) !== null) {
      imagesToDownload.push(match[2]);
    }

    // Regex matches: <img ... src="url"
    const htmlImageRegex = /<img[^>]*src=["'](.*?)["']/g;
    while ((match = htmlImageRegex.exec(content)) !== null) {
      imagesToDownload.push(match[1]);
    }

    // Remove duplicates
    const uniqueImages = [...new Set(imagesToDownload)];
    for (const imgUrl of uniqueImages) {
      let resolvedUrl = imgUrl;
      // Resolve root-relative URLs
      if (imgUrl.startsWith('/') && !imgUrl.startsWith('//')) {
        resolvedUrl = `https://muonline-2.gitbook.io${imgUrl}`;
      }
      
      const localPath = await downloadImage(resolvedUrl);
      // Escape special regex characters in the image URL for global replace
      const escapedUrl = imgUrl.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
      content = content.replace(new RegExp(escapedUrl, 'g'), localPath);
    }

    // 3. Rewrite absolute GitBook links to local links
    // e.g., https://muonline-2.gitbook.io/global-mu/server-information/combo-skills-guide.md -> /server-information/combo-skills-guide
    const absoluteLinkRegex = new RegExp(`https:\\/\\/muonline-2\\.gitbook\\.io\\/global-mu\\/([^\\s\\)]+?)\\.md`, 'g');
    content = content.replace(absoluteLinkRegex, '/$1');

    // Rewrite GitBook root link
    content = content.replace(/https:\/\/muonline-2\.gitbook\.io\/global-mu/g, '/');

    // Rewrite relative markdown links to extensionless
    // e.g., (../newbie-guide/starter-useful-tips.md) -> (../newbie-guide/starter-useful-tips)
    content = content.replace(/\(([^)]+)\.md\)/g, '($1)');

    fs.writeFileSync(localFilePath, content, 'utf8');
    console.log(`Saved: ${localSubPath}`);
  } catch (error) {
    console.error(`Failed to process page ${pageUrl}:`, error);
  }
}

async function run() {
  ensureDir(CONTENT_DIR);
  ensureDir(IMAGES_DIR);

  console.log(`Fetching sitemap from ${SITEMAP_URL}...`);
  try {
    const sitemapRes = await fetch(SITEMAP_URL);
    if (!sitemapRes.ok) throw new Error(`Failed to fetch sitemap: ${sitemapRes.status}`);
    const sitemapContent = await sitemapRes.text();

    // Extract all markdown links: e.g., https://muonline-2.gitbook.io/global-mu/server-information.md
    const linkRegex = /https:\/\/muonline-2\.gitbook\.io\/global-mu\/([^\s)]+\.md)/g;
    let match;
    const pages = [];
    while ((match = linkRegex.exec(sitemapContent)) !== null) {
      pages.push({
        url: match[0],
        subPath: match[1]
      });
    }

    // Also manually include the home page which points to server-information.md
    // because pathnames are mapping root to server-information
    pages.push({
      url: `${BASE_URL}/server-information.md`,
      subPath: 'server-information.md'
    });

    // Remove duplicates
    const uniquePages = Array.from(new Map(pages.map(p => [p.subPath, p])).values());

    console.log(`Found ${uniquePages.length} pages to download.`);
    
    // Process pages sequentially to avoid rate limiting
    for (const page of uniquePages) {
      await processPage(page.url, page.subPath);
    }

    console.log('Scraping completed successfully!');
  } catch (error) {
    console.error('Scraper run failed:', error);
  }
}

run();
