// app.js
// Image Upscaler con comparación interactiva
// Mejora x4 manteniendo el tamaño original con slider de comparación

(() => {
  // ==============================
  // Configuración global
  // ==============================

  const SCALE_FACTOR = 4; // x4
  const DOM_IDS = {
    fileInput: 'fileInput',
    uploadArea: 'uploadArea',
    sharpenStrength: 'sharpenStrength',
    canvas: 'canvas',
    comparisonContainer: 'comparisonContainer',
    imageWrapper: 'imageWrapper',
    originalImage: 'originalImage',
    upscaledImage: 'upscaledImage',
    sliderControl: 'sliderControl',
    controls: 'controls',
    infoBox: 'infoBox',
    downloadBtn: 'downloadBtn',
    resetBtn: 'resetBtn',
    originalSize: 'originalSize',
    originalRes: 'originalRes',
    upscaledRes: 'upscaledRes'
  };

  /**
   * Estado de la aplicación
   */
  const state = {
    originalImage: null,
    originalFile: null,
    sharpenStrength: 1,
    ctx: null,
    canvas: null,
    sliderPosition: 50,
    isDragging: false
  };

  // ==============================
  // Inicialización
  // ==============================

  document.addEventListener('DOMContentLoaded', initApp);

  function initApp() {
    const elements = getElements();
    if (!validateElements(elements)) return;

    const ctx = elements.canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) {
      console.error('No se pudo obtener el contexto 2D del canvas.');
      return;
    }

    state.canvas = elements.canvas;
    state.ctx = ctx;
    state.sharpenStrength = parseInt(elements.sharpenSelect.value, 10);

    setupEventListeners(elements);
  }

  function getElements() {
    return {
      fileInput: document.getElementById(DOM_IDS.fileInput),
      uploadArea: document.getElementById(DOM_IDS.uploadArea),
      sharpenSelect: document.getElementById(DOM_IDS.sharpenStrength),
      canvas: document.getElementById(DOM_IDS.canvas),
      comparisonContainer: document.getElementById(DOM_IDS.comparisonContainer),
      imageWrapper: document.getElementById(DOM_IDS.imageWrapper),
      originalImg: document.getElementById(DOM_IDS.originalImage),
      upscaledImg: document.getElementById(DOM_IDS.upscaledImage),
      sliderControl: document.getElementById(DOM_IDS.sliderControl),
      controls: document.getElementById(DOM_IDS.controls),
      infoBox: document.getElementById(DOM_IDS.infoBox),
      downloadBtn: document.getElementById(DOM_IDS.downloadBtn),
      resetBtn: document.getElementById(DOM_IDS.resetBtn)
    };
  }

  function validateElements(elements) {
    for (const [key, element] of Object.entries(elements)) {
      if (!element) {
        console.error(`Elemento no encontrado: ${key}`);
        return false;
      }
    }
    return true;
  }

  // ==============================
  // Event Listeners
  // ==============================

  function setupEventListeners(elements) {
    // Upload area click
    elements.uploadArea.addEventListener('click', () => {
      elements.fileInput.click();
    });

    // File input change
    elements.fileInput.addEventListener('change', (event) => {
      handleFileChange(event, elements);
    });

    // Drag and drop
    elements.uploadArea.addEventListener('dragover', (e) => {
      e.preventDefault();
      elements.uploadArea.classList.add('dragover');
    });

    elements.uploadArea.addEventListener('dragleave', () => {
      elements.uploadArea.classList.remove('dragover');
    });

    elements.uploadArea.addEventListener('drop', (e) => {
      e.preventDefault();
      elements.uploadArea.classList.remove('dragover');
      const file = e.dataTransfer.files[0];
      if (file && file.type.startsWith('image/')) {
        handleFile(file, elements);
      }
    });

    // Sharpen change
    elements.sharpenSelect.addEventListener('change', (event) => {
      handleSharpenChange(event, elements);
    });

    // Slider control
    setupSliderControl(elements);

    // Download button
    elements.downloadBtn.addEventListener('click', () => {
      downloadUpscaledImage();
    });

    // Reset button
    elements.resetBtn.addEventListener('click', () => {
      resetApp(elements);
    });
  }

  function setupSliderControl(elements) {
    const slider = elements.sliderControl;
    const wrapper = elements.imageWrapper;

    const startDrag = (e) => {
      state.isDragging = true;
      e.preventDefault();
    };

    const stopDrag = () => {
      state.isDragging = false;
    };

    const onDrag = (e) => {
      if (!state.isDragging) return;
      
      const rect = wrapper.getBoundingClientRect();
      const x = (e.clientX || e.touches[0].clientX) - rect.left;
      const percentage = Math.max(0, Math.min(100, (x / rect.width) * 100));
      
      updateSliderPosition(percentage, elements);
    };

    // Mouse events
    slider.addEventListener('mousedown', startDrag);
    document.addEventListener('mouseup', stopDrag);
    document.addEventListener('mousemove', onDrag);

    // Touch events
    slider.addEventListener('touchstart', startDrag);
    document.addEventListener('touchend', stopDrag);
    document.addEventListener('touchmove', onDrag);

    // Click on wrapper
    wrapper.addEventListener('click', (e) => {
      if (e.target === slider || slider.contains(e.target)) return;
      
      const rect = wrapper.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const percentage = (x / rect.width) * 100;
      
      updateSliderPosition(percentage, elements);
    });
  }

  function updateSliderPosition(percentage, elements) {
    state.sliderPosition = percentage;
    elements.sliderControl.style.left = `${percentage}%`;
    elements.originalImg.style.clipPath = `inset(0 ${100 - percentage}% 0 0)`;
  }

  // ==============================
  // File handling
  // ==============================

  function handleFileChange(event, elements) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    handleFile(file, elements);
  }

  function handleFile(file, elements) {
    state.originalFile = file;
    
    // Mostrar tamaño del archivo
    const sizeInMB = (file.size / (1024 * 1024)).toFixed(2);
    document.getElementById(DOM_IDS.originalSize).textContent = `${sizeInMB} MB`;

    loadImageFromFile(file)
      .then((img) => {
        state.originalImage = img;
        state.sharpenStrength = parseInt(elements.sharpenSelect.value, 10);
        
        // Mostrar resolución original
        document.getElementById(DOM_IDS.originalRes).textContent = `${img.width} x ${img.height}px`;
        document.getElementById(DOM_IDS.upscaledRes).textContent = `${img.width * SCALE_FACTOR} x ${img.height * SCALE_FACTOR}px`;
        
        processImage(elements);
      })
      .catch((err) => {
        console.error('Error cargando imagen:', err);
        alert('Error al cargar la imagen. Por favor, intenta con otro archivo.');
      });
  }

  function handleSharpenChange(event, elements) {
    const newStrength = parseInt(event.target.value, 10);
    state.sharpenStrength = newStrength;

    if (state.originalImage) {
      processImage(elements);
    }
  }

  // ==============================
  // Image processing
  // ==============================

  function processImage(elements) {
    const { originalImage, canvas, ctx, sharpenStrength } = state;
    if (!originalImage || !canvas || !ctx) return;

    const originalWidth = originalImage.width;
    const originalHeight = originalImage.height;

    // 1. Crear imagen en alta resolución (x4)
    const hiResWidth = originalWidth * SCALE_FACTOR;
    const hiResHeight = originalHeight * SCALE_FACTOR;

    canvas.width = hiResWidth;
    canvas.height = hiResHeight;

    // 2. Upscaling usando Edge-Directed Interpolation
    performEdgeDirectedUpscale(originalImage, canvas, ctx, originalWidth, originalHeight, hiResWidth, hiResHeight);

    // 3. Aplicar sharpening solo si el usuario lo solicita
    if (sharpenStrength > 0) {
      applyAdaptiveSharpen(canvas, ctx, sharpenStrength);
    }

    // 4. Mostrar comparación
    displayComparison(canvas, elements);
  }

  function performEdgeDirectedUpscale(img, canvas, ctx, origW, origH, targetW, targetH) {
    // Paso 1: Obtener datos de la imagen original
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = origW;
    tempCanvas.height = origH;
    const tempCtx = tempCanvas.getContext('2d');
    tempCtx.drawImage(img, 0, 0);
    const srcData = tempCtx.getImageData(0, 0, origW, origH);
    const src = srcData.data;

    // Paso 2: Crear imagen destino
    canvas.width = targetW;
    canvas.height = targetH;
    const dstData = ctx.createImageData(targetW, targetH);
    const dst = dstData.data;

    const scaleX = targetW / origW;
    const scaleY = targetH / origH;

    // Paso 3: Interpolación dirigida por bordes
    for (let y = 0; y < targetH; y++) {
      for (let x = 0; x < targetW; x++) {
        // Mapear coordenadas al espacio original
        const srcX = x / scaleX;
        const srcY = y / scaleY;
        
        // Obtener píxeles vecinos
        const x0 = Math.floor(srcX);
        const y0 = Math.floor(srcY);
        const x1 = Math.min(x0 + 1, origW - 1);
        const y1 = Math.min(y0 + 1, origH - 1);
        
        // Factores de interpolación
        const fx = srcX - x0;
        const fy = srcY - y0;

        const idx = (px, py) => (py * origW + px) * 4;
        const dstIdx = (y * targetW + x) * 4;

        // Obtener 4 píxeles vecinos más cercanos
        const p00 = [src[idx(x0, y0)], src[idx(x0, y0) + 1], src[idx(x0, y0) + 2]];
        const p10 = [src[idx(x1, y0)], src[idx(x1, y0) + 1], src[idx(x1, y0) + 2]];
        const p01 = [src[idx(x0, y1)], src[idx(x0, y1) + 1], src[idx(x0, y1) + 2]];
        const p11 = [src[idx(x1, y1)], src[idx(x1, y1) + 1], src[idx(x1, y1) + 2]];

        // Detectar dirección del borde
        const dx = Math.abs(p10[0] - p00[0]) + Math.abs(p10[1] - p00[1]) + Math.abs(p10[2] - p00[2]);
        const dy = Math.abs(p01[0] - p00[0]) + Math.abs(p01[1] - p00[1]) + Math.abs(p01[2] - p00[2]);

        // Interpolación adaptativa según la dirección del borde
        for (let c = 0; c < 3; c++) {
          let value;
          
          if (dx < dy) {
            // Borde vertical - interpolar horizontalmente
            const top = p00[c] * (1 - fx) + p10[c] * fx;
            const bottom = p01[c] * (1 - fx) + p11[c] * fx;
            value = top * (1 - fy) + bottom * fy;
          } else if (dy < dx) {
            // Borde horizontal - interpolar verticalmente
            const left = p00[c] * (1 - fy) + p01[c] * fy;
            const right = p10[c] * (1 - fy) + p11[c] * fy;
            value = left * (1 - fx) + right * fx;
          } else {
            // Sin borde claro - interpolación bilineal estándar
            const top = p00[c] * (1 - fx) + p10[c] * fx;
            const bottom = p01[c] * (1 - fx) + p11[c] * fx;
            value = top * (1 - fy) + bottom * fy;
          }

          dst[dstIdx + c] = clampToByte(value);
        }
        dst[dstIdx + 3] = 255; // Alpha
      }
    }

    ctx.putImageData(dstData, 0, 0);
  }

  function applyAdaptiveSharpen(canvas, ctx, strength) {
    const width = canvas.width;
    const height = canvas.height;
    const imageData = ctx.getImageData(0, 0, width, height);
    const data = imageData.data;
    const original = new Uint8ClampedArray(data);

    // Kernel de sharpen suave
    const kernel = [
      0, -1,  0,
     -1,  5, -1,
      0, -1,  0
    ];

    const idx = (x, y, c) => ((y * width + x) * 4 + c);
    const amount = 0.3 * strength; // Reducir intensidad

    // Aplicar solo cada 2 píxeles para optimizar
    for (let y = 1; y < height - 1; y += 1) {
      for (let x = 1; x < width - 1; x += 1) {
        for (let c = 0; c < 3; c++) {
          // Calcular gradiente local
          const gx = Math.abs(original[idx(x+1, y, c)] - original[idx(x-1, y, c)]);
          const gy = Math.abs(original[idx(x, y+1, c)] - original[idx(x, y-1, c)]);
          const gradient = gx + gy;

          // Solo aplicar sharpen en áreas con detalle (no en áreas planas)
          if (gradient > 10) {
            let sum = 0;
            let k = 0;
            for (let ky = -1; ky <= 1; ky++) {
              for (let kx = -1; kx <= 1; kx++) {
                sum += original[idx(x + kx, y + ky, c)] * kernel[k++];
              }
            }
            const sharpened = original[idx(x, y, c)] + (sum - original[idx(x, y, c)]) * amount;
            data[idx(x, y, c)] = clampToByte(sharpened);
          }
        }
      }
    }

    ctx.putImageData(imageData, 0, 0);
  }

  function displayComparison(processedCanvas, elements) {
    const originalImg = elements.originalImg;
    const upscaledImg = elements.upscaledImg;

    // Crear canvas de la imagen original al mismo tamaño que la mejorada para comparación justa
    const origCanvas = document.createElement('canvas');
    origCanvas.width = processedCanvas.width;
    origCanvas.height = processedCanvas.height;
    const origCtx = origCanvas.getContext('2d');
    origCtx.imageSmoothingEnabled = true;
    origCtx.imageSmoothingQuality = 'high';
    origCtx.drawImage(state.originalImage, 0, 0, processedCanvas.width, processedCanvas.height);

    // Crear preview a 2x para mejor visualización de las mejoras
    const previewScale = 2;
    const previewWidth = state.originalImage.width * previewScale;
    const previewHeight = state.originalImage.height * previewScale;

    // Canvas para preview original (2x sin mejoras)
    const previewOrigCanvas = document.createElement('canvas');
    previewOrigCanvas.width = previewWidth;
    previewOrigCanvas.height = previewHeight;
    const previewOrigCtx = previewOrigCanvas.getContext('2d');
    previewOrigCtx.imageSmoothingEnabled = true;
    previewOrigCtx.imageSmoothingQuality = 'high';
    previewOrigCtx.drawImage(state.originalImage, 0, 0, previewWidth, previewHeight);

    // Canvas para preview mejorado (extraer región central a 2x del 4x)
    const previewUpscaledCanvas = document.createElement('canvas');
    previewUpscaledCanvas.width = previewWidth;
    previewUpscaledCanvas.height = previewHeight;
    const previewUpscaledCtx = previewUpscaledCanvas.getContext('2d');
    previewUpscaledCtx.imageSmoothingEnabled = false; // Mantener nitidez
    // Tomar el centro del canvas 4x y mostrarlo a escala 2x
    previewUpscaledCtx.drawImage(
      processedCanvas,
      0, 0, previewWidth * 2, previewHeight * 2, // Fuente: área central del 4x
      0, 0, previewWidth, previewHeight          // Destino: 2x
    );

    // Mostrar imágenes en preview 2x
    originalImg.src = previewOrigCanvas.toDataURL('image/png');
    upscaledImg.src = previewUpscaledCanvas.toDataURL('image/png');

    // Guardar canvas procesado completo (4x) para descarga
    state.processedCanvas = processedCanvas;

    // Mostrar controles y comparación
    elements.uploadArea.style.display = 'none';
    elements.controls.style.display = 'flex';
    elements.comparisonContainer.classList.add('active');
    elements.infoBox.classList.add('active');

    // Resetear slider
    updateSliderPosition(50, elements);
  }

  // ==============================
  // Sharpen filter - Unsharp Mask
  // ==============================

  function applyUnsharpMask(canvas, ctx, strength) {
    const width = canvas.width;
    const height = canvas.height;

    // Obtener imagen original
    const originalData = ctx.getImageData(0, 0, width, height);
    const original = new Uint8ClampedArray(originalData.data);

    // Crear versión borrosa (Gaussian Blur)
    const blurred = applyGaussianBlur(canvas, ctx);

    // Unsharp mask: Original + amount * (Original - Blurred)
    const amount = 0.5 + (strength * 0.3); // 0.5 a 1.1
    const data = originalData.data;

    for (let i = 0; i < data.length; i += 4) {
      for (let c = 0; c < 3; c++) {
        const diff = original[i + c] - blurred[i + c];
        data[i + c] = clampToByte(original[i + c] + amount * diff);
      }
    }

    ctx.putImageData(originalData, 0, 0);
  }

  function applyGaussianBlur(canvas, ctx) {
    const width = canvas.width;
    const height = canvas.height;
    const imageData = ctx.getImageData(0, 0, width, height);
    const data = imageData.data;
    const original = new Uint8ClampedArray(data);

    // Kernel Gaussiano 5x5 simple
    const kernel = [
      1, 4, 6, 4, 1,
      4, 16, 24, 16, 4,
      6, 24, 36, 24, 6,
      4, 16, 24, 16, 4,
      1, 4, 6, 4, 1
    ];
    const kernelSum = 256;
    const side = 5;
    const halfSide = 2;

    const idx = (x, y, c) => ((y * width + x) * 4 + c);

    // Aplicar blur solo en pasos para optimizar
    const step = 2; // Procesar cada 2 píxeles

    for (let y = halfSide; y < height - halfSide; y += step) {
      for (let x = halfSide; x < width - halfSide; x += step) {
        for (let c = 0; c < 3; c++) {
          let sum = 0;
          let k = 0;

          for (let ky = -halfSide; ky <= halfSide; ky++) {
            for (let kx = -halfSide; kx <= halfSide; kx++) {
              const px = x + kx;
              const py = y + ky;
              sum += original[idx(px, py, c)] * kernel[k++];
            }
          }

          data[idx(x, y, c)] = sum / kernelSum;
        }
      }
    }

    return data;
  }

  function applySharpen(canvas, ctx, strength) {
    const width = canvas.width;
    const height = canvas.height;

    const imageData = ctx.getImageData(0, 0, width, height);
    const data = imageData.data;
    const original = new Uint8ClampedArray(data);

    const kernel = createSharpenKernel(strength);
    const side = 3;
    const halfSide = Math.floor(side / 2);

    const idx = (x, y, c) => ((y * width + x) * 4 + c);

    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        for (let c = 0; c < 3; c++) {
          let sum = 0;
          let k = 0;

          for (let ky = -halfSide; ky <= halfSide; ky++) {
            for (let kx = -halfSide; kx <= halfSide; kx++) {
              const px = x + kx;
              const py = y + ky;
              const val = original[idx(px, py, c)];
              sum += val * kernel[k++];
            }
          }

          data[idx(x, y, c)] = clampToByte(sum);
        }
        data[idx(x, y, 3)] = original[idx(x, y, 3)];
      }
    }

    ctx.putImageData(imageData, 0, 0);
  }

  function createSharpenKernel(strength) {
    const centerValue = 4 + strength;
    return [
      0,  -1,           0,
     -1,  centerValue, -1,
      0,  -1,           0
    ];
  }

  function clampToByte(value) {
    return value < 0 ? 0 : value > 255 ? 255 : value;
  }

  // ==============================
  // Utilities
  // ==============================

  function loadImageFromFile(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();

      img.onload = () => {
        URL.revokeObjectURL(url);
        resolve(img);
      };

      img.onerror = (err) => {
        URL.revokeObjectURL(url);
        reject(err);
      };

      img.src = url;
    });
  }

  function downloadUpscaledImage() {
    if (!state.processedCanvas) return;

    const link = document.createElement('a');
    const timestamp = new Date().getTime();
    link.download = `upscaled-image-${timestamp}.png`;
    link.href = state.processedCanvas.toDataURL('image/png');
    link.click();
  }

  function resetApp(elements) {
    state.originalImage = null;
    state.originalFile = null;
    state.processedCanvas = null;
    state.sliderPosition = 50;

    elements.fileInput.value = '';
    elements.uploadArea.style.display = 'block';
    elements.controls.style.display = 'none';
    elements.comparisonContainer.classList.remove('active');
    elements.infoBox.classList.remove('active');
    elements.originalImg.src = '';
    elements.upscaledImg.src = '';
    
    document.getElementById(DOM_IDS.originalSize).textContent = '-';
    document.getElementById(DOM_IDS.originalRes).textContent = '-';
    document.getElementById(DOM_IDS.upscaledRes).textContent = '-';
  }
})();