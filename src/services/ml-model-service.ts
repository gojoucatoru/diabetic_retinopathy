
'use client';

import { InferenceSession, Tensor } from 'onnxruntime-web';
import type { DetectDiabeticRetinopathyInput, DetectDiabeticRetinopathyOutput } from "@/lib/types";

// This function runs entirely in the browser.

/**
 * Applies Contrast Limited Adaptive Histogram Equalization (CLAHE) to an image.
 * This is a JavaScript implementation mirroring the logic from OpenCV's CLAHE
 * to match the preprocessing used during model training.
 * @param {ImageData} imgData - The image data to process.
 * @param {number} clipLimit - The threshold for contrast limiting.
 * @param {object} tileGridSize - The number of tiles in the x and y direction.
 * @returns {ImageData} The processed image data.
 */
function applyClahe(imgData: ImageData, clipLimit: number = 2.0, tileGridSize: { x: number, y: number } = { x: 8, y: 8 }): ImageData {
  const { width, height, data } = imgData;
  const tileWidth = Math.floor(width / tileGridSize.x);
  const tileHeight = Math.floor(height / tileGridSize.y);
  
  // 1. Convert to YUV color space (we only process the Y channel)
  const yuv = new Float32Array(width * height * 3);
  for (let i = 0; i < width * height; i++) {
    const r = data[i * 4];
    const g = data[i * 4 + 1];
    const b = data[i * 4 + 2];
    yuv[i] = 0.299 * r + 0.587 * g + 0.114 * b; // Y
    yuv[i + width * height] = -0.147 * r - 0.289 * g + 0.436 * b; // U
    yuv[i + 2 * width * height] = 0.615 * r - 0.515 * g - 0.100 * b; // V
  }

  const yChannel = yuv.subarray(0, width * height);

  // 2. Create histograms for each tile
  const histograms: number[][] = [];
  for (let ty = 0; ty < tileGridSize.y; ty++) {
    for (let tx = 0; tx < tileGridSize.x; tx++) {
      const hist = new Array(256).fill(0);
      const startX = tx * tileWidth;
      const startY = ty * tileHeight;
      for (let y = 0; y < tileHeight; y++) {
        for (let x = 0; x < tileWidth; x++) {
          const pixelX = startX + x;
          const pixelY = startY + y;
          if (pixelX < width && pixelY < height) {
            const grayVal = Math.round(yChannel[pixelY * width + pixelX]);
            hist[grayVal]++;
          }
        }
      }
      
      // 3. Clip the histogram (the 'CL' in CLAHE)
      if (clipLimit > 0) {
        let excess = 0;
        const limit = (tileWidth * tileHeight) * clipLimit / 256;
        for(let i = 0; i < 256; i++) {
            if (hist[i] > limit) {
                excess += hist[i] - limit;
                hist[i] = limit;
            }
        }
        const redist = excess / 256;
        for(let i = 0; i < 256; i++) {
            hist[i] += redist;
        }
      }

      // 4. Calculate CDF (Cumulative Distribution Function) for the tile
      const cdf = new Array(256).fill(0);
      cdf[0] = hist[0];
      for (let i = 1; i < 256; i++) {
        cdf[i] = cdf[i - 1] + hist[i];
      }
      const cdfMin = cdf.find(v => v > 0) || 0;
      const normFactor = (tileWidth * tileHeight) - cdfMin;
      for (let i = 0; i < 256; i++) {
        cdf[i] = Math.max(0, (cdf[i] - cdfMin) / normFactor * 255);
      }
      histograms.push(cdf);
    }
  }

  // 5. Interpolate values for each pixel
  for (let py = 0; py < height; py++) {
    for (let px = 0; px < width; px++) {
      const tx = px / tileWidth - 0.5;
      const ty = py / tileHeight - 0.5;
      
      const x1 = Math.floor(tx);
      const y1 = Math.floor(ty);
      
      const xf = tx - x1;
      const yf = ty - y1;

      const ulIndex = y1 * tileGridSize.x + x1;
      const urIndex = ulIndex + 1;
      const llIndex = ulIndex + tileGridSize.x;
      const lrIndex = llIndex + 1;

      const grayVal = Math.round(yChannel[py * width + px]);

      const ulVal = histograms[ulIndex]?.[grayVal] || 0;
      const urVal = histograms[urIndex]?.[grayVal] || 0;
      const llVal = histograms[llIndex]?.[grayVal] || 0;
      const lrVal = histograms[lrIndex]?.[grayVal] || 0;

      const top = ulVal * (1 - xf) + urVal * xf;
      const bottom = llVal * (1 - xf) + lrVal * xf;
      const newVal = top * (1 - yf) + bottom * yf;
      
      yChannel[py * width + px] = newVal;
    }
  }

  // 6. Convert back to RGB
  const newRgbData = new Uint8ClampedArray(data.length);
  for (let i = 0; i < width * height; i++) {
    const y = yChannel[i];
    const u = yuv[i + width * height];
    const v = yuv[i + 2 * width * height];
    
    newRgbData[i * 4] = y + 1.140 * v; // R
    newRgbData[i * 4 + 1] = y - 0.395 * u - 0.581 * v; // G
    newRgbData[i * 4 + 2] = y + 2.032 * u; // B
    newRgbData[i * 4 + 3] = 255; // Alpha
  }

  return new ImageData(newRgbData, width, height);
}


// Helper to convert image data URI to a normalized Tensor
async function preprocessImage(imageDataUri: string): Promise<Tensor> {
  const image = new Image();
  image.src = imageDataUri;
  await new Promise((resolve, reject) => {
    image.onload = resolve;
    image.onerror = reject;
  });

  const canvas = document.createElement('canvas');
  const size = 224; // Input size for the model
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Could not get canvas context');
  
  ctx.drawImage(image, 0, 0, size, size);
  let imgData = ctx.getImageData(0, 0, size, size);

  // Step 1: Apply CLAHE as per the training script
  imgData = applyClahe(imgData);

  // Step 2: Normalize the image data as per torchvision standards
  const { data } = imgData;
  const float32Data = new Float32Array(1 * 3 * size * size);
  
  const mean = [0.485, 0.456, 0.406];
  const std = [0.229, 0.224, 0.225];

  for (let i = 0; i < size * size; i++) {
    const r = data[i * 4] / 255;
    const g = data[i * 4 + 1] / 255;
    const b = data[i * 4 + 2] / 255;

    float32Data[i] = (r - mean[0]) / std[0]; // Red channel
    float32Data[i + size * size] = (g - mean[1]) / std[1]; // Green channel
    float32Data[i + 2 * size * size] = (b - mean[2]) / std[2]; // Blue channel
  }
  
  return new Tensor('float32', float32Data, [1, 3, size, size]);
}

// Helper function to apply softmax and get class/confidence from the model output
function postprocessOutput(output: Tensor): { classification: DetectDiabeticRetinopathyOutput['drClassification'], confidence: number, classIndex: number } {
    const probabilities = output.data as Float32Array;
    
    // Softmax to convert logits to probabilities
    const maxLogit = Math.max(...probabilities);
    const exps = probabilities.map(p => Math.exp(p - maxLogit));
    const sumExps = exps.reduce((a, b) => a + b, 0);
    const softmaxProbs = exps.map(p => p / sumExps);

    const maxProb = Math.max(...softmaxProbs);
    const maxIndex = softmaxProbs.indexOf(maxProb);

    const classifications: DetectDiabeticRetinopathyOutput['drClassification'][] = ['No DR', 'Mild', 'Moderate', 'Severe', 'Proliferative'];
    const classification = classifications[maxIndex] || 'No DR';
    
    return {
        classification,
        confidence: maxProb,
        classIndex: maxIndex,
    };
}

/**
 * Applies a more sophisticated, graduated risk assessment based on patient clinical data.
 * @param classification The initial classification from the image model.
 * @param confidence The initial confidence score from the image model.
 * @param patientData The patient's demographic and clinical data.
 * @returns An object containing the adjusted summary and confidence.
 */
function applyMultimodalAdjustments(
    classification: DetectDiabeticRetinopathyOutput['drClassification'],
    confidence: number,
    patientData: DetectDiabeticRetinopathyInput
): { adjustedSummary: string, adjustedConfidence: number } {
    let totalRiskFactor = 0;
    const riskReasons: string[] = [];
    const goodReasons: string[] = [];

    const calculateScaledRisk = (value: number, normal: number, high: number, maxRisk: number): number => {
        if (value <= normal) return 0;
        if (value >= high) return maxRisk;
        return maxRisk * ((value - normal) / (high - normal));
    };

    // --- Age ---
    const ageRisk = calculateScaledRisk(patientData.age, 50, 75, 0.05);
    if (ageRisk > 0) {
        totalRiskFactor += ageRisk;
        riskReasons.push(`elevated age (${patientData.age})`);
    } else {
        goodReasons.push(`age within normal range (${patientData.age})`);
    }

    // --- HbA1c ---
    if (patientData.hba1c) {
        const hba1cValue = parseFloat(patientData.hba1c);
        const hba1cRisk = calculateScaledRisk(hba1cValue, 6.5, 9.5, 0.08);
        if (hba1cRisk > 0) {
            totalRiskFactor += hba1cRisk;
            riskReasons.push(`high HbA1c level (${hba1cValue}%)`);
        } else {
            goodReasons.push(`controlled HbA1c level (${hba1cValue}%)`);
        }
    }

    // --- Blood Pressure ---
    if (patientData.bloodPressure) {
        const systolic = parseFloat(patientData.bloodPressure.split('/')[0]);
        const bpRisk = calculateScaledRisk(systolic, 130, 160, 0.06);
        if (bpRisk > 0) {
            totalRiskFactor += bpRisk;
            riskReasons.push(`high systolic blood pressure (${systolic} mmHg)`);
        } else {
            goodReasons.push(`controlled blood pressure (${systolic} mmHg)`);
        }
    }

    const adjustedConfidence = Math.min(0.99, confidence + totalRiskFactor);

    let summary = `The model analyzed the fundus image and classified it as **${classification}** with a confidence of ${confidence.toFixed(2)}.`;

    if (riskReasons.length > 0) {
        summary += ` The assessment was adjusted based on additional risk factors, including: ${riskReasons.join(', ')}.`;
    }

    if (goodReasons.length > 0) {
        summary += ` The following protective factors are at good levels: ${goodReasons.join(', ')}.`;
    }

    summary += ` Key indicators considered by the model may include microaneurysms, hemorrhages, and neovascularization patterns. Further review by an ophthalmologist is recommended to confirm this automated screening result.`;

    return {
        adjustedSummary: summary,
        adjustedConfidence: adjustedConfidence
    };
}

async function generateCamHeatmap(
  featureMapTensor: Tensor,
  classIndex: number,
  originalImageUri: string
): Promise<string> {
    const weightsPath = '/resnet152_cbam_weights.json';
    const response = await fetch(weightsPath);
    if (!response.ok) {
        throw new Error(`Failed to fetch weights from ${weightsPath}: ${response.statusText}`);
    }
    const weightsData = await response.json();

    // Robustly find the weights array, whether it's the root object or nested.
    let weightsArray;
    if (Array.isArray(weightsData)) {
        weightsArray = weightsData;
    } else if (weightsData && Array.isArray(weightsData.weights)) {
        weightsArray = weightsData.weights;
    } else if (weightsData && Array.isArray(weightsData.fc_weights)) {
        weightsArray = weightsData.fc_weights;
    } else {
        throw new Error(`Could not find a valid weights array in ${weightsPath}.`);
    }

    if (classIndex < 0 || classIndex >= weightsArray.length) {
        throw new Error(`Invalid classIndex ${classIndex} for weights array of length ${weightsArray.length}.`);
    }
    
    const classWeights = weightsArray[classIndex];
    if (!classWeights || !Array.isArray(classWeights)) {
        throw new Error(`Weights for classIndex ${classIndex} are missing or not an array.`);
    }

    const [batch, channels, height, width] = featureMapTensor.dims;
    if (classWeights.length !== channels) {
      throw new Error(`Mismatch between weights length (${classWeights.length}) and feature map channels (${channels}).`);
    }
    const featureMap = featureMapTensor.data as Float32Array;

    const heatmap = new Float32Array(height * width).fill(0);
    for (let c = 0; c < channels; c++) {
        for (let i = 0; i < height * width; i++) {
            heatmap[i] += classWeights[c] * featureMap[c * height * width + i];
        }
    }

    // Normalize the heatmap
    const max = Math.max(...heatmap);
    const min = Math.min(...heatmap);
    for (let i = 0; i < heatmap.length; i++) {
        heatmap[i] = (heatmap[i] - min) / (max - min);
    }

    // Create a color scale (e.g., JET)
    const colorize = (value: number): [number, number, number] => {
        const v = Math.max(0, Math.min(1, value));
        let r = 0, g = 0, b = 0;
        if (v < 0.125) {
            b = 0.5 + 4 * v;
        } else if (v < 0.375) {
            b = 1;
            g = 1 + 4 * (v - 0.375);
        } else if (v < 0.625) {
            b = 1 - 4 * (v - 0.375);
            g = 1;
            r = 4 * (v - 0.375);
        } else if (v < 0.875) {
            g = 1 - 4 * (v - 0.625);
            r = 1;
        } else {
            r = 1 - 4 * (v - 0.875);
        }
        return [r * 255, g * 255, b * 255];
    };
    
    // Render heatmap to a canvas
    const camCanvas = document.createElement('canvas');
    camCanvas.width = width;
    camCanvas.height = height;
    const camCtx = camCanvas.getContext('2d');
    if (!camCtx) throw new Error('Could not get canvas context for CAM');
    
    const imageData = camCtx.createImageData(width, height);
    for (let i = 0; i < heatmap.length; i++) {
        const [r, g, b] = colorize(heatmap[i]);
        imageData.data[i * 4] = r;
        imageData.data[i * 4 + 1] = g;
        imageData.data[i * 4 + 2] = b;
        imageData.data[i * 4 + 3] = 150; // Alpha for overlay
    }
    camCtx.putImageData(imageData, 0, 0);

    // Overlay heatmap on original image
    const finalCanvas = document.createElement('canvas');
    const image = new Image();
    await new Promise(resolve => { image.onload = resolve; image.src = originalImageUri; });
    finalCanvas.width = image.width;
    finalCanvas.height = image.height;
    const finalCtx = finalCanvas.getContext('2d');
    if (!finalCtx) throw new Error('Could not get canvas context for final image');
    
    finalCtx.drawImage(image, 0, 0, image.width, image.height);
    finalCtx.drawImage(camCanvas, 0, 0, image.width, image.height);
    
    return finalCanvas.toDataURL();
}


/**
 * This is the primary integration point for your custom Diabetic Retinopathy detection model.
 * It now runs the model on the client-side using onnxruntime-web.
 *
 * @param input The patient data and fundus image as a Base64-encoded data URI.
 * @returns A promise that resolves to the analysis result from your model.
 */
export async function analyzeWithCustomModel(
  input: DetectDiabeticRetinopathyInput
): Promise<DetectDiabeticRetinopathyOutput> {
  console.log("Initiating client-side analysis...");

  try {
    console.log("Loading ONNX model...");
    // The model path is relative to the root of the domain.
    const modelPath = '/dr_resnet152_cbam_cam.onnx';
    
    // Fetch the model data first
    const response = await fetch(modelPath);
    if (!response.ok) {
        throw new Error(`Network error: Failed to fetch model at ${modelPath}`);
    }
    const modelBuffer = await response.arrayBuffer();
    
    // Create session from the ArrayBuffer
    const session = await InferenceSession.create(modelBuffer, {
        executionProviders: ['wasm'] // Use 'webgl' or 'wasm' for browser
    });
    console.log("Model loaded successfully.");

    console.log("Preprocessing image with CLAHE and Normalization...");
    const imageTensor = await preprocessImage(input.photoDataUri);
    console.log("Image preprocessed and converted to tensor.");

    const feeds: Record<string, Tensor> = {};
    feeds[session.inputNames[0]] = imageTensor;

    console.log("Running model inference...");
    const outputMap = await session.run(feeds);
    const predictions = outputMap[session.outputNames[0]]; // Logits
    const featureMaps = outputMap[session.outputNames[1]]; // Feature Maps for CAM
    console.log("Inference complete.");

    console.log("Postprocessing results...");
    const { classification, confidence, classIndex } = postprocessOutput(predictions);
    
    console.log("Generating CAM heatmap...");
    const camHeatmapDataUri = await generateCamHeatmap(featureMaps, classIndex, input.photoDataUri);
    console.log("CAM heatmap generated.");

    console.log("Applying multimodal adjustments based on patient data...");
    const { adjustedSummary, adjustedConfidence } = applyMultimodalAdjustments(classification, confidence, input);
    console.log("Postprocessing complete.");

    const modelResult: DetectDiabeticRetinopathyOutput = {
      drClassification: classification,
      confidenceScore: adjustedConfidence,
      reportSummary: adjustedSummary,
      camHeatmapDataUri: camHeatmapDataUri,
    };

    console.log("Analysis complete. Result:", modelResult);
    return modelResult;

  } catch (error) {
    console.error("Error during client-side model analysis:", error);
    // Provide a more user-friendly error message
    throw new Error("The analysis model encountered an error. This can happen if the model file is missing, the input image is invalid, or your browser is not supported. Please try again or contact support.");
  }
}
