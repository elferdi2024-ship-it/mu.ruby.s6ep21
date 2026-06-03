const fs = require('fs');
const path = require('path');

const CONTENT_DIR = path.join(__dirname, '../content');
const PUBLIC_DIR = path.join(__dirname, '../public');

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

function verifyImages() {
  const files = getMarkdownFiles(CONTENT_DIR);
  console.log(`Found ${files.length} markdown files to analyze.`);
  
  let totalImagesFound = 0;
  let missingImages = [];
  let zeroByteImages = [];

  files.forEach((file) => {
    const content = fs.readFileSync(file, 'utf8');
    const relativePath = path.relative(CONTENT_DIR, file);
    
    // Check markdown images: ![alt](/images/hash.png) or similar
    const mdImgRegex = /!\[.*?\]\((.*?)\)/g;
    let match;
    while ((match = mdImgRegex.exec(content)) !== null) {
      const imgPath = match[1];
      if (imgPath.startsWith('/') || imgPath.startsWith('http')) {
        totalImagesFound++;
        checkImage(imgPath, relativePath, missingImages, zeroByteImages);
      }
    }

    // Check HTML images: <img src="/images/hash.png"> or similar
    const htmlImgRegex = /<img[^>]*src=["']([^"']+)["']/gi;
    while ((match = htmlImgRegex.exec(content)) !== null) {
      const imgPath = match[1];
      totalImagesFound++;
      checkImage(imgPath, relativePath, missingImages, zeroByteImages);
    }
  });

  console.log(`\n--- Verification Results ---`);
  console.log(`Total image references checked: ${totalImagesFound}`);
  console.log(`Missing images on disk: ${missingImages.length}`);
  console.log(`Empty (0-byte) images: ${zeroByteImages.length}`);
  
  if (missingImages.length > 0) {
    console.log(`\n❌ MISSING IMAGES:`);
    missingImages.forEach((img) => {
      console.log(`- ${img.path} (referenced in: ${img.file})`);
    });
  }

  if (zeroByteImages.length > 0) {
    console.log(`\n⚠️ EMPTY (0-BYTE) IMAGES:`);
    zeroByteImages.forEach((img) => {
      console.log(`- ${img.path} (referenced in: ${img.file})`);
    });
  }
  
  if (missingImages.length === 0 && zeroByteImages.length === 0) {
    console.log(`\n✅ All images exist and are valid!`);
  }
}

function checkImage(imgPath, refFile, missingList, zeroByteList) {
  // If it's a external image, log it
  if (imgPath.startsWith('http')) {
    missingList.push({ path: imgPath + ' (Remote Link)', file: refFile });
    return;
  }

  // Resolve path relative to public folder
  const fullPath = path.join(PUBLIC_DIR, imgPath);
  if (!fs.existsSync(fullPath)) {
    missingList.push({ path: imgPath, file: refFile });
  } else {
    const stat = fs.statSync(fullPath);
    if (stat.size === 0) {
      zeroByteList.push({ path: imgPath, file: refFile });
    }
  }
}

verifyImages();
