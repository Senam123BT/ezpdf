// Tool Page Handler
let currentFile = null;
let selectedFormat = null;

// Initialize credits
const CREDITS_KEY = 'ezpdf_credits';
const LAST_RESET_KEY = 'ezpdf_last_reset';
const DAILY_FREE_CREDITS = 3;
const AD_REWARD_CREDITS = 3;

function checkDailyReset() {
  const lastReset = localStorage.getItem(LAST_RESET_KEY);
  const today = new Date().toDateString();
  
  if (lastReset !== today) {
    localStorage.setItem(CREDITS_KEY, DAILY_FREE_CREDITS);
    localStorage.setItem(LAST_RESET_KEY, today);
  }
}

function getCredits() {
  return parseInt(localStorage.getItem(CREDITS_KEY) || DAILY_FREE_CREDITS);
}

function useCredit() {
  const credits = getCredits();
  if (credits > 0) {
    localStorage.setItem(CREDITS_KEY, credits - 1);
    updateCreditsDisplay();
    return true;
  }
  return false;
}

function addCredits(amount) {
  const credits = getCredits();
  localStorage.setItem(CREDITS_KEY, credits + amount);
  updateCreditsDisplay();
}

function updateCreditsDisplay() {
  const credits = getCredits();
  const display = document.getElementById('credits-display');
  if (display) {
    display.textContent = `${credits} Credit${credits !== 1 ? 's' : ''}`;
  }
}

// Initialize
checkDailyReset();
updateCreditsDisplay();

// PDF.js setup
if (window['pdfjs-dist/build/pdf']) {
  window['pdfjs-dist/build/pdf'].GlobalWorkerOptions.workerSrc = 
    'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
}

// File upload handling
const fileInput = document.getElementById('file-input');
const dropZone = document.getElementById('drop-zone');

if (fileInput) {
  fileInput.addEventListener('change', (e) => handleFileSelect(e.target.files[0]));
}

if (dropZone) {
  dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('drag-over');
  });

  dropZone.addEventListener('dragleave', () => {
    dropZone.classList.remove('drag-over');
  });

  dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('drag-over');
    if (e.dataTransfer.files.length > 0) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  });
}

function handleFileSelect(file) {
  if (!file || file.type !== 'application/pdf') {
    alert('Please select a valid PDF file');
    return;
  }

  currentFile = file;
  
  // Show format selection for convert page
  if (window.location.pathname.includes('convert.html')) {
    document.getElementById('upload-section').classList.add('hidden');
    document.getElementById('format-section').classList.remove('hidden');
  } else {
    // For other tools, start processing immediately
    startProcessing();
  }
}

async function startConversion(format) {
  selectedFormat = format;
  
  // Check credits
  if (!useCredit()) {
    document.getElementById('credit-modal').classList.remove('hidden');
    return;
  }

  document.getElementById('format-section').classList.add('hidden');
  document.getElementById('processing-section').classList.remove('hidden');

  try {
    const pdfjsLib = window['pdfjs-dist/build/pdf'];
    const arrayBuffer = await currentFile.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    const numPages = pdf.numPages;

    const results = [];

    for (let i = 1; i <= numPages; i++) {
      updateProgress((i / numPages) * 100, `Processing page ${i} of ${numPages}...`);
      
      const page = await pdf.getPage(i);
      const viewport = page.getViewport({ scale: 2.0 });
      
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d');
      canvas.height = viewport.height;
      canvas.width = viewport.width;
      
      await page.render({
        canvasContext: context,
        viewport: viewport
      }).promise;

      if (format === 'text') {
        const textContent = await page.getTextContent();
        const text = textContent.items.map(item => item.str).join(' ');
        results.push({ type: 'text', content: text, page: i });
      } else {
        const imageType = format === 'jpg' ? 'image/jpeg' : 'image/png';
        const imageData = canvas.toDataURL(imageType, 0.95);
        results.push({ type: 'image', data: imageData, page: i, format });
      }
    }

    showResults(results);
  } catch (error) {
    console.error('Conversion error:', error);
    alert('Failed to convert PDF. Please try again.');
    location.reload();
  }
}

async function startProcessing() {
  // Check credits
  if (!useCredit()) {
    document.getElementById('credit-modal').classList.remove('hidden');
    return;
  }

  document.getElementById('upload-section').classList.add('hidden');
  document.getElementById('processing-section').classList.remove('hidden');

  const toolName = document.title.split(' - ')[0];

  try {
    let result;
    
    if (toolName.includes('Compress')) {
      result = await compressPDF(currentFile);
    } else if (toolName.includes('Merge')) {
      result = await mergePDFs([currentFile]);
    } else if (toolName.includes('Split')) {
      result = await splitPDF(currentFile);
    } else if (toolName.includes('Rotate')) {
      result = await rotatePDF(currentFile);
    } else if (toolName.includes('Protect')) {
      result = await protectPDF(currentFile);
    } else if (toolName.includes('Unlock')) {
      result = await unlockPDF(currentFile);
    } else if (toolName.includes('Watermark')) {
      result = await watermarkPDF(currentFile);
    } else if (toolName.includes('Extract')) {
      result = await extractPages(currentFile);
    } else if (toolName.includes('Organize')) {
      result = await organizePDF(currentFile);
    } else if (toolName.includes('Sign')) {
      result = await signPDF(currentFile);
    }

    if (result) {
      showResults(result);
    }
  } catch (error) {
    console.error('Processing error:', error);
    alert('Failed to process PDF. Please try again.');
    location.reload();
  }
}

async function compressPDF(file) {
  updateProgress(30, 'Loading PDF...');
  const PDFLib = window.PDFLib;
  const arrayBuffer = await file.arrayBuffer();
  const pdfDoc = await PDFLib.PDFDocument.load(arrayBuffer);
  
  updateProgress(70, 'Compressing...');
  const compressedPdfBytes = await pdfDoc.save({
    useObjectStreams: true,
    addDefaultPage: false,
    objectsPerTick: 50,
  });
  
  updateProgress(100, 'Complete!');
  
  const blob = new Blob([compressedPdfBytes], { type: 'application/pdf' });
  const reduction = ((file.size - blob.size) / file.size * 100).toFixed(1);
  
  return [{
    type: 'pdf',
    blob: blob,
    filename: file.name.replace('.pdf', '_compressed.pdf'),
    message: `Size reduced by ${reduction}% (${formatBytes(file.size)} → ${formatBytes(blob.size)})`
  }];
}

async function splitPDF(file) {
  const PDFLib = window.PDFLib;
  const arrayBuffer = await file.arrayBuffer();
  const pdfDoc = await PDFLib.PDFDocument.load(arrayBuffer);
  const numPages = pdfDoc.getPageCount();
  
  const results = [];
  
  for (let i = 0; i < numPages; i++) {
    updateProgress(((i + 1) / numPages) * 100, `Extracting page ${i + 1} of ${numPages}...`);
    
    const newPdf = await PDFLib.PDFDocument.create();
    const [copiedPage] = await newPdf.copyPages(pdfDoc, [i]);
    newPdf.addPage(copiedPage);
    
    const pdfBytes = await newPdf.save();
    const blob = new Blob([pdfBytes], { type: 'application/pdf' });
    
    results.push({
      type: 'pdf',
      blob: blob,
      filename: file.name.replace('.pdf', `_page_${i + 1}.pdf`)
    });
  }
  
  return results;
}

async function rotatePDF(file) {
  updateProgress(30, 'Loading PDF...');
  const PDFLib = window.PDFLib;
  const arrayBuffer = await file.arrayBuffer();
  const pdfDoc = await PDFLib.PDFDocument.load(arrayBuffer);
  
  updateProgress(60, 'Rotating pages...');
  const pages = pdfDoc.getPages();
  pages.forEach(page => {
    page.setRotation(PDFLib.degrees(90));
  });
  
  updateProgress(90, 'Saving...');
  const pdfBytes = await pdfDoc.save();
  const blob = new Blob([pdfBytes], { type: 'application/pdf' });
  
  updateProgress(100, 'Complete!');
  
  return [{
    type: 'pdf',
    blob: blob,
    filename: file.name.replace('.pdf', '_rotated.pdf')
  }];
}

async function extractPages(file) {
  const PDFLib = window.PDFLib;
  const arrayBuffer = await file.arrayBuffer();
  const pdfDoc = await PDFLib.PDFDocument.load(arrayBuffer);
  const numPages = pdfDoc.getPageCount();
  
  // For demo, extract first 3 pages or all if less
  const pagesToExtract = Math.min(3, numPages);
  const newPdf = await PDFLib.PDFDocument.create();
  
  for (let i = 0; i < pagesToExtract; i++) {
    updateProgress(((i + 1) / pagesToExtract) * 100, `Extracting page ${i + 1}...`);
    const [copiedPage] = await newPdf.copyPages(pdfDoc, [i]);
    newPdf.addPage(copiedPage);
  }
  
  const pdfBytes = await newPdf.save();
  const blob = new Blob([pdfBytes], { type: 'application/pdf' });
  
  return [{
    type: 'pdf',
    blob: blob,
    filename: file.name.replace('.pdf', '_extracted.pdf'),
    message: `Extracted first ${pagesToExtract} page(s)`
  }];
}

function updateProgress(percent, message) {
  const progressBar = document.getElementById('progress-bar');
  const progressText = document.getElementById('progress-text');
  const processingMessage = document.getElementById('processing-message');
  
  if (progressBar) progressBar.style.width = `${percent}%`;
  if (progressText) progressText.textContent = `${Math.round(percent)}%`;
  if (processingMessage) processingMessage.textContent = message;
}

function showResults(results) {
  document.getElementById('processing-section').classList.add('hidden');
  document.getElementById('result-section').classList.remove('hidden');
  
  const downloadLinks = document.getElementById('download-links');
  const resultMessage = document.getElementById('result-message');
  
  if (results[0]?.message) {
    resultMessage.textContent = results[0].message;
  } else {
    resultMessage.textContent = `Successfully processed ${results.length} file(s)`;
  }
  
  downloadLinks.innerHTML = '';
  
  results.forEach((result, index) => {
    const linkDiv = document.createElement('div');
    linkDiv.className = 'flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg border border-gray-200 dark:border-gray-600';
    
    if (result.type === 'pdf' || result.type === 'image') {
      const url = result.type === 'pdf' ? URL.createObjectURL(result.blob) : result.data;
      linkDiv.innerHTML = `
        <div class="flex items-center gap-3">
          <span class="material-symbols-outlined text-primary">${result.type === 'pdf' ? 'picture_as_pdf' : 'image'}</span>
          <span class="font-medium">${result.filename || `Page ${result.page}`}</span>
        </div>
        <a href="${url}" download="${result.filename || `page_${result.page}.${result.format || 'pdf'}`}" 
           class="px-4 py-2 rounded-lg bg-primary text-white font-semibold hover:scale-105 transition-transform flex items-center gap-2">
          <span class="material-symbols-outlined">download</span>
          Download
        </a>
      `;
    } else if (result.type === 'text') {
      linkDiv.innerHTML = `
        <div class="flex items-center gap-3">
          <span class="material-symbols-outlined text-primary">text_fields</span>
          <span class="font-medium">Page ${result.page} Text</span>
        </div>
        <button onclick="downloadText('${result.content.replace(/'/g, "\\'")}', 'page_${result.page}.txt')" 
                class="px-4 py-2 rounded-lg bg-primary text-white font-semibold hover:scale-105 transition-transform flex items-center gap-2">
          <span class="material-symbols-outlined">download</span>
          Download
        </button>
      `;
    }
    
    downloadLinks.appendChild(linkDiv);
  });
}

function downloadText(text, filename) {
  const blob = new Blob([text], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function formatBytes(bytes, decimals = 2) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

// Ad watching
document.getElementById('watch-ad-btn')?.addEventListener('click', () => {
  const modal = document.getElementById('credit-modal');
  modal.classList.add('hidden');
  
  // Simulate ad watching
  let progress = 0;
  const interval = setInterval(() => {
    progress += 20;
    if (progress >= 100) {
      clearInterval(interval);
      addCredits(AD_REWARD_CREDITS);
      alert(`You earned ${AD_REWARD_CREDITS} credits!`);
      location.reload();
    }
  }, 1000);
});