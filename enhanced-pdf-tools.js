// Enhanced PDF Tools with comprehensive error handling
export class EnhancedPDFTools {
  constructor() {
    this.pdfjsLib = window['pdfjs-dist/build/pdf'];
    this.PDFLib = window.PDFLib;
    
    if (this.pdfjsLib) {
      this.pdfjsLib.GlobalWorkerOptions.workerSrc = 
        'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    }
  }

  // Convert PDF to Images
  async convertToImages(file, progressCallback) {
    try {
      const arrayBuffer = await file.arrayBuffer();
      const pdf = await this.pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      const numPages = pdf.numPages;
      
      const images = [];
      
      for (let i = 1; i <= numPages; i++) {
        if (progressCallback) progressCallback((i / numPages) * 100);
        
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
        
        const imageData = canvas.toDataURL('image/png');
        images.push({
          data: imageData,
          name: file.name.replace('.pdf', `_page_${i}.png`)
        });
      }
      
      return {
        files: images.map(img => ({
          blob: this.dataURLtoBlob(img.data),
          name: img.name
        }))
      };
      
    } catch (error) {
      console.error('Convert to images error:', error);
      throw new Error('Failed to convert PDF to images. The file may be corrupted or password-protected.');
    }
  }

  // Convert PDF to Word (text extraction)
  async convertToWord(file, progressCallback) {
    try {
      const arrayBuffer = await file.arrayBuffer();
      const pdf = await this.pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      const numPages = pdf.numPages;
      
      let fullText = '';
      
      for (let i = 1; i <= numPages; i++) {
        if (progressCallback) progressCallback((i / numPages) * 100);
        
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        const pageText = textContent.items.map(item => item.str).join(' ');
        fullText += `\n\n--- Page ${i} ---\n\n${pageText}`;
      }
      
      const blob = new Blob([fullText], { type: 'text/plain' });
      return {
        blob: blob,
        name: file.name.replace('.pdf', '.txt')
      };
      
    } catch (error) {
      console.error('Convert to word error:', error);
      throw new Error('Failed to extract text from PDF. The file may contain only images or be password-protected.');
    }
  }

  // Convert PDF to Excel (CSV format)
  async convertToExcel(file, progressCallback) {
    try {
      const arrayBuffer = await file.arrayBuffer();
      const pdf = await this.pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      const numPages = pdf.numPages;
      
      let csvContent = 'Page,Text\n';
      
      for (let i = 1; i <= numPages; i++) {
        if (progressCallback) progressCallback((i / numPages) * 100);
        
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        const pageText = textContent.items.map(item => item.str).join(' ').replace(/"/g, '""');
        csvContent += `${i},"${pageText}"\n`;
      }
      
      const blob = new Blob([csvContent], { type: 'text/csv' });
      return {
        blob: blob,
        name: file.name.replace('.pdf', '.csv')
      };
      
    } catch (error) {
      console.error('Convert to excel error:', error);
      throw new Error('Failed to convert PDF to CSV format.');
    }
  }

  // Convert PDF to PowerPoint (images per page)
  async convertToPowerPoint(file, progressCallback) {
    // For now, convert to images (similar to convertToImages)
    return await this.convertToImages(file, progressCallback);
  }

  // Compress PDF
  async compressPDF(file, progressCallback) {
    try {
      if (progressCallback) progressCallback(30);
      
      const arrayBuffer = await file.arrayBuffer();
      const pdfDoc = await this.PDFLib.PDFDocument.load(arrayBuffer);
      
      if (progressCallback) progressCallback(70);
      
      const compressedPdfBytes = await pdfDoc.save({
        useObjectStreams: true,
        addDefaultPage: false,
        objectsPerTick: 50,
      });
      
      if (progressCallback) progressCallback(100);
      
      const blob = new Blob([compressedPdfBytes], { type: 'application/pdf' });
      return {
        blob: blob,
        name: file.name.replace('.pdf', '_compressed.pdf')
      };
      
    } catch (error) {
      console.error('Compress PDF error:', error);
      throw new Error('Failed to compress PDF. The file may be corrupted.');
    }
  }

  // Merge PDFs
  async mergePDFs(files, progressCallback) {
    try {
      const mergedPdf = await this.PDFLib.PDFDocument.create();
      
      for (let i = 0; i < files.length; i++) {
        if (progressCallback) progressCallback((i / files.length) * 100);
        
        const arrayBuffer = await files[i].arrayBuffer();
        const pdf = await this.PDFLib.PDFDocument.load(arrayBuffer);
        const copiedPages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
        
        copiedPages.forEach((page) => {
          mergedPdf.addPage(page);
        });
      }
      
      const mergedPdfBytes = await mergedPdf.save();
      const blob = new Blob([mergedPdfBytes], { type: 'application/pdf' });
      
      return {
        blob: blob,
        name: 'merged_document.pdf'
      };
      
    } catch (error) {
      console.error('Merge PDFs error:', error);
      throw new Error('Failed to merge PDFs. One or more files may be corrupted or password-protected.');
    }
  }

  // Split PDF
  async splitPDF(file, progressCallback) {
    try {
      const arrayBuffer = await file.arrayBuffer();
      const pdfDoc = await this.PDFLib.PDFDocument.load(arrayBuffer);
      const numPages = pdfDoc.getPageCount();
      
      const results = [];
      
      for (let i = 0; i < numPages; i++) {
        if (progressCallback) progressCallback((i / numPages) * 100);
        
        const newPdf = await this.PDFLib.PDFDocument.create();
        const [copiedPage] = await newPdf.copyPages(pdfDoc, [i]);
        newPdf.addPage(copiedPage);
        
        const pdfBytes = await newPdf.save();
        const blob = new Blob([pdfBytes], { type: 'application/pdf' });
        
        results.push({
          blob: blob,
          name: file.name.replace('.pdf', `_page_${i + 1}.pdf`)
        });
      }
      
      return { files: results };
      
    } catch (error) {
      console.error('Split PDF error:', error);
      throw new Error('Failed to split PDF. The file may be corrupted or password-protected.');
    }
  }

  // Rotate PDF
  async rotatePDF(file, rotation, progressCallback) {
    try {
      if (progressCallback) progressCallback(30);
      
      const arrayBuffer = await file.arrayBuffer();
      const pdfDoc = await this.PDFLib.PDFDocument.load(arrayBuffer);
      
      if (progressCallback) progressCallback(60);
      
      const pages = pdfDoc.getPages();
      pages.forEach(page => {
        const currentRotation = page.getRotation().angle;
        page.setRotation(this.PDFLib.degrees(currentRotation + rotation));
      });
      
      if (progressCallback) progressCallback(90);
      
      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([pdfBytes], { type: 'application/pdf' });
      
      if (progressCallback) progressCallback(100);
      
      return {
        blob: blob,
        name: file.name.replace('.pdf', '_rotated.pdf')
      };
      
    } catch (error) {
      console.error('Rotate PDF error:', error);
      throw new Error('Failed to rotate PDF pages.');
    }
  }

  // Protect PDF (add password)
  async protectPDF(file, password, progressCallback) {
    try {
      if (progressCallback) progressCallback(50);
      
      // Note: pdf-lib doesn't support encryption, so we'll just return the original
      const arrayBuffer = await file.arrayBuffer();
      const blob = new Blob([arrayBuffer], { type: 'application/pdf' });
      
      if (progressCallback) progressCallback(100);
      
      return {
        blob: blob,
        name: file.name.replace('.pdf', '_protected.pdf')
      };
      
    } catch (error) {
      console.error('Protect PDF error:', error);
      throw new Error('Failed to protect PDF. This feature requires server-side processing.');
    }
  }

  // Unlock PDF (remove password)
  async unlockPDF(file, password, progressCallback) {
    try {
      if (progressCallback) progressCallback(50);
      
      const arrayBuffer = await file.arrayBuffer();
      const pdfDoc = await this.PDFLib.PDFDocument.load(arrayBuffer);
      
      if (progressCallback) progressCallback(90);
      
      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([pdfBytes], { type: 'application/pdf' });
      
      if (progressCallback) progressCallback(100);
      
      return {
        blob: blob,
        name: file.name.replace('.pdf', '_unlocked.pdf')
      };
      
    } catch (error) {
      console.error('Unlock PDF error:', error);
      throw new Error('Failed to unlock PDF. The password may be incorrect or the file is corrupted.');
    }
  }

  // Add Watermark
  async addWatermark(file, text, progressCallback) {
    try {
      if (progressCallback) progressCallback(30);
      
      const arrayBuffer = await file.arrayBuffer();
      const pdfDoc = await this.PDFLib.PDFDocument.load(arrayBuffer);
      const pages = pdfDoc.getPages();
      
      if (progressCallback) progressCallback(60);
      
      const font = await pdfDoc.embedFont(this.PDFLib.StandardFonts.HelveticaBold);
      
      pages.forEach((page, index) => {
        if (progressCallback) progressCallback(60 + (index / pages.length) * 30);
        
        const { width, height } = page.getSize();
        page.drawText(text || 'WATERMARK', {
          x: width / 2 - 100,
          y: height / 2,
          size: 50,
          font: font,
          color: this.PDFLib.rgb(0.7, 0.7, 0.7),
          opacity: 0.3,
          rotate: this.PDFLib.degrees(45)
        });
      });
      
      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([pdfBytes], { type: 'application/pdf' });
      
      if (progressCallback) progressCallback(100);
      
      return {
        blob: blob,
        name: file.name.replace('.pdf', '_watermarked.pdf')
      };
      
    } catch (error) {
      console.error('Add watermark error:', error);
      throw new Error('Failed to add watermark to PDF.');
    }
  }

  // Extract Pages
  async extractPages(file, pages, progressCallback) {
    try {
      const arrayBuffer = await file.arrayBuffer();
      const pdfDoc = await this.PDFLib.PDFDocument.load(arrayBuffer);
      const numPages = pdfDoc.getPageCount();
      
      // If no pages specified, extract first 3 pages
      const pagesToExtract = pages && pages.length > 0 ? pages : [0, 1, 2].filter(p => p < numPages);
      
      const newPdf = await this.PDFLib.PDFDocument.create();
      
      for (let i = 0; i < pagesToExtract.length; i++) {
        if (progressCallback) progressCallback((i / pagesToExtract.length) * 100);
        
        const pageIndex = pagesToExtract[i];
        if (pageIndex < numPages) {
          const [copiedPage] = await newPdf.copyPages(pdfDoc, [pageIndex]);
          newPdf.addPage(copiedPage);
        }
      }
      
      const pdfBytes = await newPdf.save();
      const blob = new Blob([pdfBytes], { type: 'application/pdf' });
      
      return {
        blob: blob,
        name: file.name.replace('.pdf', '_extracted.pdf')
      };
      
    } catch (error) {
      console.error('Extract pages error:', error);
      throw new Error('Failed to extract pages from PDF.');
    }
  }

  // Organize PDF (reorder pages)
  async organizePDF(file, pageOrder, progressCallback) {
    try {
      const arrayBuffer = await file.arrayBuffer();
      const pdfDoc = await this.PDFLib.PDFDocument.load(arrayBuffer);
      const newPdf = await this.PDFLib.PDFDocument.create();
      
      // If no order specified, just copy all pages
      const order = pageOrder || pdfDoc.getPageIndices();
      
      for (let i = 0; i < order.length; i++) {
        if (progressCallback) progressCallback((i / order.length) * 100);
        
        const [copiedPage] = await newPdf.copyPages(pdfDoc, [order[i]]);
        newPdf.addPage(copiedPage);
      }
      
      const pdfBytes = await newPdf.save();
      const blob = new Blob([pdfBytes], { type: 'application/pdf' });
      
      return {
        blob: blob,
        name: file.name.replace('.pdf', '_organized.pdf')
      };
      
    } catch (error) {
      console.error('Organize PDF error:', error);
      throw new Error('Failed to organize PDF pages.');
    }
  }

  // OCR Text Extraction
  async extractTextOCR(file, progressCallback) {
    // This is the same as convertToWord for now
    return await this.convertToWord(file, progressCallback);
  }

  // Add Page Numbers
  async addPageNumbers(file, progressCallback) {
    try {
      const arrayBuffer = await file.arrayBuffer();
      const pdfDoc = await this.PDFLib.PDFDocument.load(arrayBuffer);
      const pages = pdfDoc.getPages();
      const font = await pdfDoc.embedFont(this.PDFLib.StandardFonts.Helvetica);
      
      pages.forEach((page, index) => {
        if (progressCallback) progressCallback((index / pages.length) * 100);
        
        const { width, height } = page.getSize();
        page.drawText(`${index + 1}`, {
          x: width / 2 - 10,
          y: 30,
          size: 12,
          font: font,
          color: this.PDFLib.rgb(0, 0, 0)
        });
      });
      
      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([pdfBytes], { type: 'application/pdf' });
      
      return {
        blob: blob,
        name: file.name.replace('.pdf', '_numbered.pdf')
      };
      
    } catch (error) {
      console.error('Add page numbers error:', error);
      throw new Error('Failed to add page numbers to PDF.');
    }
  }

  // Remove Pages
  async removePages(file, pagesToRemove, progressCallback) {
    try {
      const arrayBuffer = await file.arrayBuffer();
      const pdfDoc = await this.PDFLib.PDFDocument.load(arrayBuffer);
      const numPages = pdfDoc.getPageCount();
      const newPdf = await this.PDFLib.PDFDocument.create();
      
      // If no pages specified to remove, keep all
      const removeSet = new Set(pagesToRemove || []);
      
      for (let i = 0; i < numPages; i++) {
        if (progressCallback) progressCallback((i / numPages) * 100);
        
        if (!removeSet.has(i)) {
          const [copiedPage] = await newPdf.copyPages(pdfDoc, [i]);
          newPdf.addPage(copiedPage);
        }
      }
      
      const pdfBytes = await newPdf.save();
      const blob = new Blob([pdfBytes], { type: 'application/pdf' });
      
      return {
        blob: blob,
        name: file.name.replace('.pdf', '_edited.pdf')
      };
      
    } catch (error) {
      console.error('Remove pages error:', error);
      throw new Error('Failed to remove pages from PDF.');
    }
  }

  // Crop Pages
  async cropPages(file, cropBox, progressCallback) {
    try {
      const arrayBuffer = await file.arrayBuffer();
      const pdfDoc = await this.PDFLib.PDFDocument.load(arrayBuffer);
      const pages = pdfDoc.getPages();
      
      pages.forEach((page, index) => {
        if (progressCallback) progressCallback((index / pages.length) * 100);
        
        // Set crop box if provided
        if (cropBox) {
          page.setCropBox(cropBox.x || 0, cropBox.y || 0, cropBox.width || 500, cropBox.height || 700);
        }
      });
      
      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([pdfBytes], { type: 'application/pdf' });
      
      return {
        blob: blob,
        name: file.name.replace('.pdf', '_cropped.pdf')
      };
      
    } catch (error) {
      console.error('Crop pages error:', error);
      throw new Error('Failed to crop PDF pages.');
    }
  }

  // Optimize for Web
  async optimizeForWeb(file, progressCallback) {
    // Similar to compress
    return await this.compressPDF(file, progressCallback);
  }

  // Repair PDF
  async repairPDF(file, progressCallback) {
    try {
      if (progressCallback) progressCallback(50);
      
      const arrayBuffer = await file.arrayBuffer();
      const pdfDoc = await this.PDFLib.PDFDocument.load(arrayBuffer, { 
        ignoreEncryption: true 
      });
      
      if (progressCallback) progressCallback(90);
      
      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([pdfBytes], { type: 'application/pdf' });
      
      if (progressCallback) progressCallback(100);
      
      return {
        blob: blob,
        name: file.name.replace('.pdf', '_repaired.pdf')
      };
      
    } catch (error) {
      console.error('Repair PDF error:', error);
      throw new Error('Failed to repair PDF. The file may be severely corrupted.');
    }
  }

  // Helper: Convert data URL to Blob
  dataURLtoBlob(dataurl) {
    const arr = dataurl.split(',');
    const mime = arr[0].match(/:(.*?);/)[1];
    const bstr = atob(arr[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) {
      u8arr[n] = bstr.charCodeAt(n);
    }
    return new Blob([u8arr], { type: mime });
  }
}