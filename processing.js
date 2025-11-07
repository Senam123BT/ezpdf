// Processing Page Logic with Retry Functionality and Statistics Tracking
import { EnhancedPDFTools } from './enhanced-pdf-tools.js';

class ProcessingPage {
  constructor() {
    this.tools = new EnhancedPDFTools();
    this.processingData = null;
    this.retryCount = 0;
    this.maxRetries = 3;
    this.init();
  }

  init() {
    // Initialize theme
    this.initTheme();
    
    // Get processing data from sessionStorage
    const processingDataStr = sessionStorage.getItem('pdf_processing_data');
    
    if (!processingDataStr) {
      this.showError('No processing data found. Please start from the home page.', false);
      return;
    }

    try {
      this.processingData = JSON.parse(processingDataStr);
      this.displayFileInfo(this.processingData);
      this.startProcessing(this.processingData);
    } catch (error) {
      this.showError('Invalid processing data. Please try again.', false);
    }
  }

  initTheme() {
    const savedTheme = localStorage.getItem('ezpdf_theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    
    if (savedTheme === 'dark' || (!savedTheme && prefersDark)) {
      document.documentElement.classList.add('dark');
      document.querySelector('#theme-toggle .material-symbols-outlined').textContent = 'light_mode';
    }

    document.getElementById('theme-toggle').addEventListener('click', () => {
      const isDark = document.documentElement.classList.toggle('dark');
      localStorage.setItem('ezpdf_theme', isDark ? 'dark' : 'light');
      document.querySelector('#theme-toggle .material-symbols-outlined').textContent = 
        isDark ? 'light_mode' : 'dark_mode';
    });
  }

  displayFileInfo(data) {
    document.getElementById('file-name').textContent = data.fileName;
    document.getElementById('file-size').textContent = this.formatBytes(data.fileSize);
    document.getElementById('tool-name').textContent = this.getToolDisplayName(data.tool);
  }

  getToolDisplayName(tool) {
    const toolNames = {
      'convert-to-images': 'Convert PDF to Images',
      'convert-to-word': 'Convert PDF to Word',
      'convert-to-excel': 'Convert PDF to Excel',
      'convert-to-ppt': 'Convert PDF to PowerPoint',
      'compress': 'Compress PDF',
      'merge': 'Merge PDFs',
      'split': 'Split PDF',
      'rotate': 'Rotate PDF',
      'protect': 'Protect PDF',
      'unlock': 'Unlock PDF',
      'watermark': 'Add Watermark',
      'extract': 'Extract Pages',
      'organize': 'Organize PDF',
      'sign': 'Sign PDF',
      'ocr': 'OCR Text Extraction',
      'add-page-numbers': 'Add Page Numbers',
      'remove-pages': 'Remove Pages',
      'crop': 'Crop Pages',
      'optimize': 'Optimize for Web',
      'repair': 'Repair PDF'
    };
    return toolNames[tool] || tool;
  }

  async startProcessing(data) {
    try {
      // Reset UI to processing state
      this.resetToProcessingState();
      
      // Convert base64 back to file
      const file = await this.base64ToFile(data.fileData, data.fileName);
      
      // Process based on tool
      const result = await this.processFile(file, data.tool, data.options);
      
      // Increment statistics on successful processing
      this.incrementStatistics();
      
      this.showSuccess(result);
      this.retryCount = 0; // Reset retry count on success
      
    } catch (error) {
      console.error('Processing error:', error);
      this.showError(error.message || 'An error occurred during processing.', true);
    }
  }

  incrementStatistics() {
    // Increment PDFs processed counter
    const STATS_KEY = 'ezpdf_statistics';
    const stats = JSON.parse(localStorage.getItem(STATS_KEY) || '{"pdfsProcessedToday": 0, "lastReset": ""}');
    const today = new Date().toDateString();
    
    if (stats.lastReset !== today) {
      stats.pdfsProcessedToday = 1;
      stats.lastReset = today;
    } else {
      stats.pdfsProcessedToday++;
    }
    
    localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  }

  resetToProcessingState() {
    // Show processing spinner
    document.getElementById('processing-spinner').classList.remove('hidden');
    document.getElementById('success-icon').classList.add('hidden');
    document.getElementById('error-icon').classList.add('hidden');
    
    // Reset status text
    document.getElementById('status-title').textContent = 'Processing Your PDF';
    document.getElementById('status-message').textContent = 'Please wait while we process your file...';
    
    // Hide action buttons and error details
    document.getElementById('action-buttons').classList.add('hidden');
    document.getElementById('error-details').classList.add('hidden');
    
    // Reset progress
    this.updateProgress(0);
  }

  async processFile(file, tool, options = {}) {
    const progressCallback = (percent) => {
      this.updateProgress(percent);
    };

    switch (tool) {
      case 'convert-to-images':
        return await this.tools.convertToImages(file, progressCallback);
      case 'convert-to-word':
        return await this.tools.convertToWord(file, progressCallback);
      case 'convert-to-excel':
        return await this.tools.convertToExcel(file, progressCallback);
      case 'convert-to-ppt':
        return await this.tools.convertToPowerPoint(file, progressCallback);
      case 'compress':
        return await this.tools.compressPDF(file, progressCallback);
      case 'merge':
        return await this.tools.mergePDFs(options.files, progressCallback);
      case 'split':
        return await this.tools.splitPDF(file, progressCallback);
      case 'rotate':
        return await this.tools.rotatePDF(file, options.rotation || 90, progressCallback);
      case 'protect':
        return await this.tools.protectPDF(file, options.password, progressCallback);
      case 'unlock':
        return await this.tools.unlockPDF(file, options.password, progressCallback);
      case 'watermark':
        return await this.tools.addWatermark(file, options.text, progressCallback);
      case 'extract':
        return await this.tools.extractPages(file, options.pages, progressCallback);
      case 'organize':
        return await this.tools.organizePDF(file, options.pageOrder, progressCallback);
      case 'ocr':
        return await this.tools.extractTextOCR(file, progressCallback);
      case 'add-page-numbers':
        return await this.tools.addPageNumbers(file, progressCallback);
      case 'remove-pages':
        return await this.tools.removePages(file, options.pages, progressCallback);
      case 'crop':
        return await this.tools.cropPages(file, options.cropBox, progressCallback);
      case 'optimize':
        return await this.tools.optimizeForWeb(file, progressCallback);
      case 'repair':
        return await this.tools.repairPDF(file, progressCallback);
      case 'sign':
        // Sign is not implemented yet, return a placeholder
        throw new Error('Sign PDF feature is coming soon!');
      default:
        throw new Error('Unknown tool: ' + tool);
    }
  }

  updateProgress(percent) {
    const progressBar = document.getElementById('progress-bar');
    const progressText = document.getElementById('progress-text');
    
    progressBar.style.width = `${percent}%`;
    progressText.textContent = `${Math.round(percent)}%`;
  }

  showSuccess(result) {
    // Hide processing spinner
    document.getElementById('processing-spinner').classList.add('hidden');
    
    // Show success icon with animation
    const successIcon = document.getElementById('success-icon');
    successIcon.classList.remove('hidden');
    successIcon.classList.add('checkmark-animation');
    
    // Update status
    document.getElementById('status-title').textContent = 'Processing Complete!';
    document.getElementById('status-message').textContent = 'Your file is ready for download.';
    
    // Show action buttons
    document.getElementById('action-buttons').classList.remove('hidden');
    
    // Setup download button
    const downloadBtn = document.getElementById('download-btn');
    downloadBtn.classList.remove('hidden');
    downloadBtn.onclick = () => this.downloadResult(result);
    
    // Update progress to 100%
    this.updateProgress(100);
  }

  showError(message, showRetry = true) {
    // Hide processing spinner
    document.getElementById('processing-spinner').classList.add('hidden');
    
    // Show error icon with animation
    const errorIcon = document.getElementById('error-icon');
    errorIcon.classList.remove('hidden');
    errorIcon.classList.add('shake-animation');
    
    // Update status
    document.getElementById('status-title').textContent = 'Processing Failed';
    document.getElementById('status-message').textContent = 'An error occurred while processing your file.';
    
    // Show error details
    const errorDetails = document.getElementById('error-details');
    errorDetails.classList.remove('hidden');
    document.getElementById('error-message').textContent = message;
    
    // Show action buttons
    const actionButtons = document.getElementById('action-buttons');
    actionButtons.classList.remove('hidden');
    
    // Add retry button if applicable
    if (showRetry && this.retryCount < this.maxRetries && this.processingData) {
      this.addRetryButton();
    } else if (this.retryCount >= this.maxRetries) {
      // Show message about max retries
      const maxRetriesMsg = document.createElement('p');
      maxRetriesMsg.className = 'text-sm text-red-600 dark:text-red-400 mt-2';
      maxRetriesMsg.textContent = `Maximum retry attempts (${this.maxRetries}) reached. Please try a different file or contact support.`;
      errorDetails.appendChild(maxRetriesMsg);
    }
  }

  addRetryButton() {
    // Check if retry button already exists
    if (document.getElementById('retry-btn')) {
      return;
    }

    const actionButtons = document.getElementById('action-buttons');
    
    // Create retry button
    const retryBtn = document.createElement('button');
    retryBtn.id = 'retry-btn';
    retryBtn.className = 'flex items-center justify-center gap-2 px-6 py-3 bg-orange-500 text-white rounded-lg font-semibold hover:bg-orange-600 transition-all hover:scale-105';
    retryBtn.innerHTML = `
      <span class="material-symbols-outlined">refresh</span>
      Retry (${this.maxRetries - this.retryCount} attempts left)
    `;
    
    retryBtn.onclick = () => {
      this.retryCount++;
      this.startProcessing(this.processingData);
    };
    
    // Insert retry button before the home button
    const homeLink = actionButtons.querySelector('a');
    actionButtons.insertBefore(retryBtn, homeLink);
  }

  downloadResult(result) {
    if (Array.isArray(result.files)) {
      // Multiple files
      result.files.forEach((file, index) => {
        setTimeout(() => {
          this.downloadFile(file.blob, file.name);
        }, index * 100); // Stagger downloads slightly
      });
    } else {
      // Single file
      this.downloadFile(result.blob, result.name);
    }
  }

  downloadFile(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    // Clean up the URL after a short delay
    setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 100);
  }

  async base64ToFile(base64, filename) {
    const response = await fetch(base64);
    const blob = await response.blob();
    return new File([blob], filename, { type: 'application/pdf' });
  }

  formatBytes(bytes, decimals = 2) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
  }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  new ProcessingPage();
});