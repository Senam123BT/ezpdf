// Credit System Management
class CreditSystem {
  constructor() {
    this.CREDITS_KEY = 'ezpdf_credits';
    this.LAST_RESET_KEY = 'ezpdf_last_reset';
    this.DAILY_FREE_CREDITS = 3;
    this.AD_REWARD_CREDITS = 3;
    this.init();
  }

  init() {
    this.checkDailyReset();
    this.updateDisplay();
  }

  checkDailyReset() {
    const lastReset = localStorage.getItem(this.LAST_RESET_KEY);
    const today = new Date().toDateString();
    
    if (lastReset !== today) {
      localStorage.setItem(this.CREDITS_KEY, this.DAILY_FREE_CREDITS);
      localStorage.setItem(this.LAST_RESET_KEY, today);
    }
  }

  getCredits() {
    return parseInt(localStorage.getItem(this.CREDITS_KEY) || this.DAILY_FREE_CREDITS);
  }

  useCredit() {
    const credits = this.getCredits();
    if (credits > 0) {
      localStorage.setItem(this.CREDITS_KEY, credits - 1);
      this.updateDisplay();
      return true;
    }
    return false;
  }

  addCredits(amount) {
    const credits = this.getCredits();
    localStorage.setItem(this.CREDITS_KEY, credits + amount);
    this.updateDisplay();
  }

  refundCredit() {
    this.addCredits(1);
  }

  updateDisplay() {
    const credits = this.getCredits();
    const displays = document.querySelectorAll('#credits-display, #credits-display-mobile');
    displays.forEach(display => {
      display.textContent = `${credits} Credit${credits !== 1 ? 's' : ''}`;
      display.classList.add('count-up');
      setTimeout(() => display.classList.remove('count-up'), 800);
    });
  }
}

// Dark Mode Management
class ThemeManager {
  constructor() {
    this.THEME_KEY = 'ezpdf_theme';
    this.init();
  }

  init() {
    // Get saved theme or system preference
    const savedTheme = localStorage.getItem(this.THEME_KEY);
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    
    // Determine initial theme
    let isDark = false;
    if (savedTheme === 'dark') {
      isDark = true;
    } else if (savedTheme === 'light') {
      isDark = false;
    } else if (prefersDark) {
      isDark = true;
    }
    
    // Apply theme immediately to prevent flash
    this.setDarkMode(isDark, false);
    
    // Attach event listeners
    this.attachEventListeners();
    
    // Listen for system theme changes
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
      if (!localStorage.getItem(this.THEME_KEY)) {
        this.setDarkMode(e.matches, false);
      }
    });
  }

  setDarkMode(isDark, animate = true) {
    const html = document.documentElement;
    const toggleButtons = document.querySelectorAll('#theme-toggle, #theme-toggle-mobile');
    
    if (isDark) {
      html.classList.add('dark');
      localStorage.setItem(this.THEME_KEY, 'dark');
      toggleButtons.forEach(btn => {
        const icon = btn.querySelector('.material-symbols-outlined');
        if (icon) {
          icon.textContent = 'light_mode';
        }
      });
    } else {
      html.classList.remove('dark');
      localStorage.setItem(this.THEME_KEY, 'light');
      toggleButtons.forEach(btn => {
        const icon = btn.querySelector('.material-symbols-outlined');
        if (icon) {
          icon.textContent = 'dark_mode';
        }
      });
    }
    
    // Add transition class for smooth animation
    if (animate) {
      html.style.transition = 'background-color 0.3s ease, color 0.3s ease';
      setTimeout(() => {
        html.style.transition = '';
      }, 300);
    }
  }

  toggle() {
    const isDark = document.documentElement.classList.contains('dark');
    this.setDarkMode(!isDark, true);
    
    // Show feedback toast
    if (window.toast) {
      window.toast.show(`${!isDark ? 'Dark' : 'Light'} mode enabled`, 'info');
    }
  }

  attachEventListeners() {
    const toggleButtons = document.querySelectorAll('#theme-toggle, #theme-toggle-mobile');
    toggleButtons.forEach(btn => {
      btn.addEventListener('click', () => this.toggle());
    });
  }
}

// Toast Notification System
class ToastManager {
  show(message, type = 'info') {
    const toast = document.getElementById('toast');
    const icon = document.getElementById('toast-icon');
    const messageEl = document.getElementById('toast-message');
    
    if (!toast || !icon || !messageEl) return;
    
    const colors = {
      success: 'bg-gradient-to-r from-green-500 to-emerald-600 text-white',
      error: 'bg-gradient-to-r from-red-500 to-pink-600 text-white',
      warning: 'bg-gradient-to-r from-orange-500 to-yellow-600 text-white',
      info: 'bg-gradient-to-r from-blue-500 to-cyan-600 text-white'
    };
    
    toast.className = `fixed bottom-4 right-4 z-50 max-w-sm w-full mx-4 p-4 rounded-xl shadow-2xl backdrop-blur-sm ${colors[type] || colors.info}`;
    
    const icons = {
      success: 'check_circle',
      error: 'error',
      warning: 'warning',
      info: 'info'
    };
    
    icon.textContent = icons[type] || 'info';
    messageEl.textContent = message;
    
    toast.classList.remove('hidden');
    toast.classList.add('fade-in');
    
    setTimeout(() => {
      toast.classList.add('hidden');
    }, 5000);
  }
}

// Modal Management
class ModalManager {
  showCreditModal() {
    const modal = document.getElementById('credit-modal');
    if (modal) {
      modal.classList.remove('hidden');
      modal.classList.add('fade-in');
    }
  }

  hideCreditModal() {
    const modal = document.getElementById('credit-modal');
    if (modal) {
      modal.classList.add('hidden');
    }
  }
}

// File Upload Management with Preview
class FileManager {
  constructor() {
    this.files = [];
    this.init();
  }

  init() {
    const fileInput = document.getElementById('file-input');
    const dropZone = document.getElementById('drop-zone');

    if (!fileInput || !dropZone) return;

    // Click to upload
    dropZone.addEventListener('click', () => {
      fileInput.click();
    });

    fileInput.addEventListener('change', (e) => this.handleFiles(e.target.files));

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
      this.handleFiles(e.dataTransfer.files);
    });
  }

  async handleFiles(fileList) {
    const pdfFiles = Array.from(fileList).filter(file => file.type === 'application/pdf');
    
    if (pdfFiles.length === 0) {
      window.toast.show('Please select valid PDF files', 'error');
      return;
    }

    this.files = pdfFiles;
    await this.displayFiles();
    window.toast.show(`${pdfFiles.length} file(s) uploaded successfully!`, 'success');
  }

  async displayFiles() {
    const fileListEl = document.getElementById('file-list');
    if (!fileListEl) return;
    
    fileListEl.innerHTML = '';

    for (let i = 0; i < this.files.length; i++) {
      const file = this.files[i];
      const fileItem = document.createElement('div');
      fileItem.className = 'file-item fade-in glass-card p-4 rounded-xl border border-white/30';
      
      // Generate preview thumbnail
      const preview = await this.generatePreview(file);
      
      fileItem.innerHTML = `
        <div class="flex items-center gap-4 flex-1">
          <div class="w-16 h-20 rounded-lg overflow-hidden bg-white/20 flex items-center justify-center">
            ${preview ? `<img src="${preview}" alt="PDF preview" class="w-full h-full object-cover"/>` : '<span class="material-symbols-outlined text-primary text-3xl">picture_as_pdf</span>'}
          </div>
          <div class="flex-1 min-w-0">
            <p class="text-sm text-white font-semibold truncate mb-1">${file.name}</p>
            <p class="text-xs text-gray-300">${this.formatFileSize(file.size)}</p>
            <div class="mt-2 flex gap-2">
              <span class="px-2 py-1 text-xs rounded-full bg-primary/20 text-primary font-medium">PDF</span>
              <span class="px-2 py-1 text-xs rounded-full bg-green-500/20 text-green-400 font-medium">Ready</span>
            </div>
          </div>
        </div>
        <button onclick="window.fileManager.removeFile(${i})" class="text-white/60 hover:text-red-400 transition-all hover:scale-110 p-2">
          <span class="material-symbols-outlined">close</span>
        </button>
      `;
      fileListEl.appendChild(fileItem);
    }
  }

  async generatePreview(file) {
    try {
      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      const page = await pdf.getPage(1);
      
      const scale = 0.5;
      const viewport = page.getViewport({ scale });
      
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d');
      canvas.height = viewport.height;
      canvas.width = viewport.width;
      
      await page.render({
        canvasContext: context,
        viewport: viewport
      }).promise;
      
      return canvas.toDataURL();
    } catch (error) {
      console.error('Error generating preview:', error);
      return null;
    }
  }

  removeFile(index) {
    this.files.splice(index, 1);
    this.displayFiles();
    if (this.files.length === 0) {
      window.toast.show('All files removed', 'info');
    }
  }

  formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  }

  getFiles() {
    return this.files;
  }

  clearFiles() {
    this.files = [];
    this.displayFiles();
  }
}

// Counter Animation
class CounterAnimator {
  constructor() {
    this.counters = [];
  }

  init() {
    const counterElements = document.querySelectorAll('[data-counter]');
    counterElements.forEach(el => {
      const target = parseInt(el.getAttribute('data-counter'));
      this.counters.push({ element: el, target, current: 0 });
    });

    // Start animation when counters are in viewport
    this.observeCounters();
  }

  observeCounters() {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const counter = this.counters.find(c => c.element === entry.target);
          if (counter && counter.current === 0) {
            this.animateCounter(counter);
          }
        }
      });
    }, { threshold: 0.5 });

    this.counters.forEach(counter => {
      observer.observe(counter.element);
    });
  }

  animateCounter(counter) {
    const duration = 2000;
    const steps = 60;
    const increment = counter.target / steps;
    const stepDuration = duration / steps;

    let step = 0;
    const timer = setInterval(() => {
      step++;
      counter.current = Math.min(Math.floor(increment * step), counter.target);
      counter.element.textContent = counter.current.toLocaleString();
      counter.element.classList.add('count-up');

      if (counter.current >= counter.target) {
        clearInterval(timer);
        setTimeout(() => counter.element.classList.remove('count-up'), 800);
      }
    }, stepDuration);
  }
}

// Ad System
class AdSystem {
  watchAd() {
    window.modal.hideCreditModal();
    
    // Show loading toast
    window.toast.show('Loading ad...', 'info');
    
    // Simulate ad duration (5 seconds)
    setTimeout(() => {
      window.credits.addCredits(window.credits.AD_REWARD_CREDITS);
      window.toast.show(`You earned ${window.credits.AD_REWARD_CREDITS} credits!`, 'success');
    }, 5000);
  }
}

// Keyboard shortcuts
class KeyboardShortcuts {
  init() {
    document.addEventListener('keydown', (e) => {
      // Ctrl/Cmd + U: Upload files
      if ((e.ctrlKey || e.metaKey) && e.key === 'u') {
        e.preventDefault();
        document.getElementById('file-input')?.click();
      }
      
      // Ctrl/Cmd + D: Toggle dark mode
      if ((e.ctrlKey || e.metaKey) && e.key === 'd') {
        e.preventDefault();
        window.theme.toggle();
      }
      
      // Escape: Close modals
      if (e.key === 'Escape') {
        window.modal.hideCreditModal();
      }
    });
  }
}

// Initialize all systems
document.addEventListener('DOMContentLoaded', () => {
  // Set PDF.js worker
  if (typeof pdfjsLib !== 'undefined') {
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  }

  // Initialize global instances
  window.credits = new CreditSystem();
  window.theme = new ThemeManager();
  window.toast = new ToastManager();
  window.modal = new ModalManager();
  window.fileManager = new FileManager();
  window.adSystem = new AdSystem();
  window.counterAnimator = new CounterAnimator();
  window.keyboardShortcuts = new KeyboardShortcuts();

  // Initialize counter animations
  window.counterAnimator.init();
  
  // Initialize keyboard shortcuts
  window.keyboardShortcuts.init();

  // Mobile menu toggle
  const mobileMenuBtn = document.getElementById('mobile-menu-btn');
  const mobileMenu = document.getElementById('mobile-menu');
  
  if (mobileMenuBtn && mobileMenu) {
    mobileMenuBtn.addEventListener('click', () => {
      mobileMenu.classList.toggle('hidden');
    });
  }

  // Credit modal buttons
  const watchAdBtn = document.getElementById('watch-ad-btn');
  const closeModalBtn = document.getElementById('close-modal-btn');
  
  if (watchAdBtn) {
    watchAdBtn.addEventListener('click', () => {
      window.adSystem.watchAd();
    });
  }
  
  if (closeModalBtn) {
    closeModalBtn.addEventListener('click', () => {
      window.modal.hideCreditModal();
    });
  }

  // Tool card click handlers with enhanced feedback
  document.querySelectorAll('.tool-card').forEach(card => {
    card.addEventListener('click', () => {
      const tool = card.dataset.tool;
      card.classList.add('scale-95');
      setTimeout(() => {
        card.classList.remove('scale-95');
        handleToolClick(tool);
      }, 150);
    });
    
    // Add hover sound effect (optional)
    card.addEventListener('mouseenter', () => {
      card.style.transform = 'translateY(-8px) scale(1.02)';
    });
    
    card.addEventListener('mouseleave', () => {
      card.style.transform = '';
    });
  });

  // Smooth scroll for anchor links
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
      e.preventDefault();
      const target = document.querySelector(this.getAttribute('href'));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  // Add scroll reveal animations
  const observerOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -50px 0px'
  };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('slide-up');
        observer.unobserve(entry.target);
      }
    });
  }, observerOptions);

  document.querySelectorAll('.tool-card, .feature-card, .testimonial-card').forEach(el => {
    observer.observe(el);
  });
});

// Handle tool selection and redirect to processing page with error handling
async function handleToolClick(tool) {
  const files = window.fileManager.getFiles();
  
  if (files.length === 0) {
    window.toast.show('Please upload a PDF file first', 'error');
    return;
  }

  // Check if tool requires multiple files
  if (tool === 'merge' && files.length < 2) {
    window.toast.show('Please upload at least 2 PDF files to merge', 'error');
    return;
  }

  // Check credits
  if (!window.credits.useCredit()) {
    window.modal.showCreditModal();
    return;
  }

  // Show loading animation
  window.toast.show('Preparing your file...', 'info');

  try {
    // Convert file to base64 for storage
    const file = files[0];
    const reader = new FileReader();
    
    reader.onerror = function() {
      window.toast.show('Failed to read file. Please try again.', 'error');
      window.credits.refundCredit(); // Refund credit on error
    };
    
    reader.onload = function(e) {
      try {
        const processingData = {
          tool: tool,
          fileName: file.name,
          fileSize: file.size,
          fileData: e.target.result,
          options: {}
        };

        // Add special options for certain tools
        if (tool === 'merge') {
          processingData.options.files = files;
        } else if (tool === 'rotate') {
          processingData.options.rotation = 90;
        } else if (tool === 'watermark') {
          processingData.options.text = 'WATERMARK';
        } else if (tool === 'extract') {
          processingData.options.pages = [1];
        } else if (tool === 'remove-pages') {
          processingData.options.pages = [];
        } else if (tool === 'crop') {
          processingData.options.cropBox = { x: 0, y: 0, width: 500, height: 700 };
        }

        // Store processing data in sessionStorage
        sessionStorage.setItem('pdf_processing_data', JSON.stringify(processingData));

        // Redirect to processing page
        window.location.href = 'processing.html';
      } catch (error) {
        console.error('Error preparing data:', error);
        window.toast.show('Failed to prepare file data. Please try again.', 'error');
        window.credits.refundCredit(); // Refund credit on error
      }
    };

    reader.readAsDataURL(file);

  } catch (error) {
    console.error('Error preparing file:', error);
    window.toast.show('Failed to prepare file. Please try again.', 'error');
    window.credits.refundCredit(); // Refund credit on error
  }
}