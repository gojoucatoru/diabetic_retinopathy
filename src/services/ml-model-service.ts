
'use client';

import { InferenceSession, Tensor } from 'onnxruntime-web';
import type { DetectDiabeticRetinopathyInput, DetectDiabeticRetinopathyOutput } from "@/lib/types";

// This module now manages a single, shared instance of the model service
// to avoid re-loading the large model file unnecessarily.

class ModelServiceController {
  private static instance: ModelServiceController;
  private session: InferenceSession | null = null;
  private segmentationSession: InferenceSession | null = null;
  private loadingPromise: Promise<void> | null = null;
  private weights: any = null;

  private constructor() {
    this.loadingPromise = this.init();
  }

  public static getInstance(): Promise<ModelServiceController> {
    if (!ModelServiceController.instance) {
      ModelServiceController.instance = new ModelServiceController();
    }
    return ModelServiceController.instance.loadingPromise!.then(() => ModelServiceController.instance);
  }

  private async init(): Promise<void> {
    try {
      console.log("Initializing ModelService: Loading ONNX models and weights...");
      const modelPath = '/dr_resnet152_cbam_cam.onnx';
      const weightsPath = '/resnet152_cbam_weights.json';
      const segmentationModelPath = '/lesion_segmentation.onnx';

      const [modelResponse, weightsResponse, segmentationResponse] = await Promise.all([
        fetch(modelPath),
        fetch(weightsPath),
        fetch(segmentationModelPath)
      ]);

      if (!modelResponse.ok) throw new Error(`Network error: Failed to fetch model at ${modelPath}`);
      if (!weightsResponse.ok) throw new Error(`Failed to fetch weights from ${weightsPath}`);
      if (!segmentationResponse.ok) throw new Error(`Failed to fetch segmentation model from ${segmentationModelPath}`);
      
      const [modelBuffer, weightsData, segmentationBuffer] = await Promise.all([
        modelResponse.arrayBuffer(),
        weightsResponse.json(),
        segmentationResponse.arrayBuffer()
      ]);
      
      this.weights = this.extractWeights(weightsData, weightsPath);
      
      this.session = await InferenceSession.create(modelBuffer, {
        executionProviders: ['wasm']
      });

      this.segmentationSession = await InferenceSession.create(segmentationBuffer, {
        executionProviders: ['wasm']
      });
      
      console.log("All models and weights loaded successfully.");
    } catch (error) {
      console.error("Failed to initialize ModelService:", error);
      throw error;
    }
  }

  private extractWeights(weightsData: any, weightsPath: string): any[] {
    if (Array.isArray(weightsData)) {
      return weightsData;
    } else if (weightsData && Array.isArray(weightsData.weights)) {
      return weightsData.weights;
    } else if (weightsData && Array.isArray(weightsData.fc_weights)) {
      return weightsData.fc_weights;
    }
    throw new Error(`Could not find a valid weights array in ${weightsPath}.`);
  }

  public async analyzeWithCustomModel(
    input: DetectDiabeticRetinopathyInput
  ): Promise<DetectDiabeticRetinopathyOutput> {
    if (!this.session || !this.weights) {
      throw new Error("ModelService is not initialized. Call getInstance() first.");
    }
    console.log("Starting analysis with pre-loaded model...");

    try {
      const imageTensor = await this.preprocessImageForClassification(input.photoDataUri);

      const feeds: Record<string, Tensor> = {};
      feeds[this.session.inputNames[0]] = imageTensor;

      const outputMap = await this.session.run(feeds);
      const predictions = outputMap[this.session.outputNames[0]];
      const featureMaps = outputMap[this.session.outputNames[1]];

      const { classification, confidence, classIndex } = this.postprocessOutput(predictions);
      
      const camHeatmapDataUri = await this.generateCamHeatmap(featureMaps, classIndex, input.photoDataUri);
      
      const { adjustedSummary, adjustedConfidence } = this.applyMultimodalAdjustments(classification, confidence, input);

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
      throw new Error("The analysis model encountered an error. This can happen if the input image is invalid or your browser is not supported. Please try again or contact support.");
    }
  }
  
  public async segmentLesions(imageDataUri: string): Promise<string> {
    if (!this.segmentationSession) {
      throw new Error("Segmentation model is not initialized.");
    }
    console.log("Starting lesion segmentation...");

    try {
        const imageTensor = await this.preprocessImageForSegmentation(imageDataUri);
        const feeds = { [this.segmentationSession.inputNames[0]]: imageTensor };
        const outputMap = await this.segmentationSession.run(feeds);
        const rawOutput = outputMap[this.segmentationSession.outputNames[0]];
        
        // Post-process the raw output to get the final mask
        const [batch, channels, height, width] = rawOutput.dims;
        const rawData = rawOutput.data as Float32Array;
        const predMask = new Uint8Array(height * width);

        for (let i = 0; i < height * width; i++) {
            let maxVal = -Infinity;
            let maxIndex = 0;
            for (let c = 0; c < channels; c++) {
                const val = rawData[i + c * (height * width)];
                if (val > maxVal) {
                    maxVal = val;
                    maxIndex = c;
                }
            }
            predMask[i] = maxIndex;
        }

        const segmentedImageUri = await this.overlayMask(imageDataUri, predMask, width, height);
        console.log("Lesion segmentation complete.");
        return segmentedImageUri;

    } catch (error) {
        console.error("Error during lesion segmentation:", error);
        throw new Error("Failed to perform lesion segmentation.");
    }
  }
  
  private async overlayMask(originalImageUri: string, predMask: Uint8Array, maskWidth: number, maskHeight: number): Promise<string> {
      const originalImage = new Image();
      await new Promise((resolve, reject) => {
          originalImage.onload = resolve;
          originalImage.onerror = reject;
          originalImage.src = originalImageUri;
      });

      const { width: imgWidth, height: imgHeight } = originalImage;
      const finalCanvas = document.createElement('canvas');
      finalCanvas.width = imgWidth;
      finalCanvas.height = imgHeight;
      const finalCtx = finalCanvas.getContext('2d');
      if (!finalCtx) throw new Error('Could not get final canvas context');

      // 1. Draw the original image first
      finalCtx.drawImage(originalImage, 0, 0, imgWidth, imgHeight);

      // 2. Create the colored mask from the prediction
      const maskCanvas = document.createElement('canvas');
      maskCanvas.width = maskWidth;
      maskCanvas.height = maskHeight;
      const maskCtx = maskCanvas.getContext('2d', { willReadFrequently: true });
      if (!maskCtx) throw new Error('Could not get mask canvas context');
      
      const imageData = maskCtx.createImageData(maskWidth, maskHeight);
      const colors: { [key: number]: [number, number, number] } = {
          1: [255, 0, 0],   // EX (Red)
          2: [0, 255, 0],   // HE (Green)
          3: [255, 255, 0], // MA (Yellow)
          4: [0, 0, 255]    // SE (Blue)
      };

      for (let i = 0; i < predMask.length; i++) {
          const classId = predMask[i];
          const color = colors[classId];
          if (color) { // If classId is 1, 2, 3, or 4
              imageData.data[i * 4] = color[0];
              imageData.data[i * 4 + 1] = color[1];
              imageData.data[i * 4 + 2] = color[2];
              imageData.data[i * 4 + 3] = 150; // Alpha
          }
          // If classId is 0 (background), we do nothing, leaving it transparent
      }
      maskCtx.putImageData(imageData, 0, 0);

      // 3. Overlay the colored mask canvas on top of the original image
      finalCtx.drawImage(maskCanvas, 0, 0, imgWidth, imgHeight);
      
      return finalCanvas.toDataURL();
  }

  private async preprocessImageForSegmentation(imageDataUri: string): Promise<Tensor> {
    const size = 512;
    const image = new Image();
    image.src = imageDataUri;
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = reject;
    });
  
    // 1. Resize the image first
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('Could not get canvas context');
    ctx.drawImage(image, 0, 0, size, size);
    const imgData = ctx.getImageData(0, 0, size, size);
    const { data } = imgData;
  
    // 2. Convert to CHW tensor and scale to [0, 1]
    const float32Data = new Float32Array(3 * size * size);
    const channelSize = size * size;
  
    for (let i = 0; i < channelSize; i++) {
        const r = data[i * 4 + 0];
        const g = data[i * 4 + 1];
        const b = data[i * 4 + 2];

        float32Data[i] = r / 255.0; // R channel
        float32Data[i + channelSize] = g / 255.0; // G channel
        float32Data[i + 2 * channelSize] = b / 255.0; // B channel
    }
  
    return new Tensor('float32', float32Data, [1, 3, size, size]);
  }


  private async preprocessImageForClassification(imageDataUri: string, size: number = 224): Promise<Tensor> {
    const image = new Image();
    image.src = imageDataUri;
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = reject;
    });

    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('Could not get canvas context');
    
    ctx.drawImage(image, 0, 0, size, size);
    let imgData = ctx.getImageData(0, 0, size, size);

    if (size === 224) { // Only apply CLAHE for classification model
        imgData = this.applyClahe(imgData);
    }

    const { data } = imgData;
    const float32Data = new Float32Array(1 * 3 * size * size);
    
    const mean = [0.485, 0.456, 0.406];
    const std = [0.229, 0.224, 0.225];

    for (let i = 0; i < size * size; i++) {
      const r = data[i * 4] / 255;
      const g = data[i * 4 + 1] / 255;
      const b = data[i * 4 + 2] / 255;
      float32Data[i] = (r - mean[0]) / std[0];
      float32Data[i + size * size] = (g - mean[1]) / std[1];
      float32Data[i + 2 * size * size] = (b - mean[2]) / std[2];
    }
    
    return new Tensor('float32', float32Data, [1, 3, size, size]);
  }

  private applyClahe(imgData: ImageData, clipLimit: number = 2.0, tileGridSize: { x: number, y: number } = { x: 8, y: 8 }): ImageData {
    const { width, height, data } = imgData;
    const tileWidth = Math.floor(width / tileGridSize.x);
    const tileHeight = Math.floor(height / tileGridSize.y);
    
    const yuv = new Float32Array(width * height * 3);
    for (let i = 0; i < width * height; i++) {
      const r = data[i * 4], g = data[i * 4 + 1], b = data[i * 4 + 2];
      yuv[i] = 0.299 * r + 0.587 * g + 0.114 * b; // Y
      yuv[i + width * height] = -0.147 * r - 0.289 * g + 0.436 * b; // U
      yuv[i + 2 * width * height] = 0.615 * r - 0.515 * g - 0.100 * b; // V
    }

    const yChannel = yuv.subarray(0, width * height);

    const histograms: number[][] = [];
    for (let ty = 0; ty < tileGridSize.y; ty++) {
      for (let tx = 0; tx < tileGridSize.x; tx++) {
        const hist = new Array(256).fill(0);
        const startX = tx * tileWidth, startY = ty * tileHeight;
        for (let y = 0; y < tileHeight; y++) {
          for (let x = 0; x < tileWidth; x++) {
            const pixelX = startX + x, pixelY = startY + y;
            if (pixelX < width && pixelY < height) {
              hist[Math.round(yChannel[pixelY * width + pixelX])]++;
            }
          }
        }
        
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
          for(let i = 0; i < 256; i++) hist[i] += redist;
        }

        const cdf = new Array(256).fill(0);
        cdf[0] = hist[0];
        for (let i = 1; i < 256; i++) cdf[i] = cdf[i - 1] + hist[i];
        const cdfMin = cdf.find(v => v > 0) || 0;
        const normFactor = (tileWidth * tileHeight) - cdfMin;
        for (let i = 0; i < 256; i++) cdf[i] = Math.max(0, (cdf[i] - cdfMin) / normFactor * 255);
        histograms.push(cdf);
      }
    }

    for (let py = 0; py < height; py++) {
      for (let px = 0; px < width; px++) {
        const tx = px / tileWidth - 0.5, ty = py / tileHeight - 0.5;
        const x1 = Math.floor(tx), y1 = Math.floor(ty);
        const xf = tx - x1, yf = ty - y1;

        const ulIndex = y1 * tileGridSize.x + x1, urIndex = ulIndex + 1;
        const llIndex = ulIndex + tileGridSize.x, lrIndex = llIndex + 1;
        const grayVal = Math.round(yChannel[py * width + px]);

        const ulVal = histograms[ulIndex]?.[grayVal] || 0, urVal = histograms[urIndex]?.[grayVal] || 0;
        const llVal = histograms[llIndex]?.[grayVal] || 0, lrVal = histograms[lrIndex]?.[grayVal] || 0;

        const top = ulVal * (1 - xf) + urVal * xf;
        const bottom = llVal * (1 - xf) + lrVal * xf;
        yChannel[py * width + px] = top * (1 - yf) + bottom * yf;
      }
    }

    const newRgbData = new Uint8ClampedArray(data.length);
    for (let i = 0; i < width * height; i++) {
      const y = yChannel[i], u = yuv[i + width * height], v = yuv[i + 2 * width * height];
      newRgbData[i * 4] = y + 1.140 * v;
      newRgbData[i * 4 + 1] = y - 0.395 * u - 0.581 * v;
      newRgbData[i * 4 + 2] = y + 2.032 * u;
      newRgbData[i * 4 + 3] = 255;
    }

    return new ImageData(newRgbData, width, height);
  }

  private postprocessOutput(output: Tensor): { classification: DetectDiabeticRetinopathyOutput['drClassification'], confidence: number, classIndex: number } {
    const probabilities = output.data as Float32Array;
    const maxLogit = Math.max(...probabilities);
    const exps = probabilities.map(p => Math.exp(p - maxLogit));
    const sumExps = exps.reduce((a, b) => a + b, 0);
    const softmaxProbs = exps.map(p => p / sumExps);
    const maxProb = Math.max(...softmaxProbs);
    const maxIndex = softmaxProbs.indexOf(maxProb);
    const classifications: DetectDiabeticRetinopathyOutput['drClassification'][] = ['No DR', 'Mild', 'Moderate', 'Severe', 'Proliferative'];
    return {
        classification: classifications[maxIndex] || 'No DR',
        confidence: maxProb,
        classIndex: maxIndex,
    };
  }

  private applyMultimodalAdjustments(classification: DetectDiabeticRetinopathyOutput['drClassification'], confidence: number, patientData: DetectDiabeticRetinopathyInput): { adjustedSummary: string, adjustedConfidence: number } {
    let totalRiskFactor = 0;
    const riskReasons: string[] = [], goodReasons: string[] = [];
    const calculateScaledRisk = (value: number, normal: number, high: number, maxRisk: number): number => {
      if (value <= normal) return 0;
      if (value >= high) return maxRisk;
      return maxRisk * ((value - normal) / (high - normal));
    };

    const ageRisk = calculateScaledRisk(patientData.age, 50, 75, 0.05);
    if (ageRisk > 0) { totalRiskFactor += ageRisk; riskReasons.push(`elevated age (${patientData.age})`); }
    else { goodReasons.push(`age within normal range (${patientData.age})`); }

    if (patientData.hba1c) {
        const hba1cValue = parseFloat(patientData.hba1c);
        const hba1cRisk = calculateScaledRisk(hba1cValue, 6.5, 9.5, 0.08);
        if (hba1cRisk > 0) { totalRiskFactor += hba1cRisk; riskReasons.push(`high HbA1c level (${hba1cValue}%)`); }
        else { goodReasons.push(`controlled HbA1c level (${hba1cValue}%)`); }
    }
    if (patientData.bloodPressure) {
        const systolic = parseFloat(patientData.bloodPressure.split('/')[0]);
        const bpRisk = calculateScaledRisk(systolic, 130, 160, 0.06);
        if (bpRisk > 0) { totalRiskFactor += bpRisk; riskReasons.push(`high systolic blood pressure (${systolic} mmHg)`); }
        else { goodReasons.push(`controlled blood pressure (${systolic} mmHg)`); }
    }

    const adjustedConfidence = Math.min(0.99, confidence + totalRiskFactor);
    let summary = `The model analyzed the fundus image and classified it as **${classification}** with a confidence of ${confidence.toFixed(2)}.`;
    if (riskReasons.length > 0) summary += ` The assessment was adjusted based on additional risk factors, including: ${riskReasons.join(', ')}.`;
    if (goodReasons.length > 0) summary += ` The following protective factors are at good levels: ${goodReasons.join(', ')}.`;
    summary += ` Key indicators considered by the model may include microaneurysms, hemorrhages, and neovascularization patterns. Further review by an ophthalmologist is recommended to confirm this automated screening result.`;

    return { adjustedSummary: summary, adjustedConfidence: adjustedConfidence };
  }

  private async generateCamHeatmap(featureMapTensor: Tensor, classIndex: number, originalImageUri: string): Promise<string> {
    const classWeights = this.weights[classIndex];
    if (!classWeights || !Array.isArray(classWeights)) throw new Error(`Weights for classIndex ${classIndex} are missing or invalid.`);

    const [batch, channels, height, width] = featureMapTensor.dims;
    if (classWeights.length !== channels) throw new Error(`Mismatch between weights length (${classWeights.length}) and channels (${channels}).`);
    
    const featureMap = featureMapTensor.data as Float32Array;
    const heatmap = new Float32Array(height * width).fill(0);
    for (let c = 0; c < channels; c++) {
      for (let i = 0; i < height * width; i++) {
        heatmap[i] += classWeights[c] * featureMap[c * height * width + i];
      }
    }

    const max = Math.max(...heatmap), min = Math.min(...heatmap);
    for (let i = 0; i < heatmap.length; i++) heatmap[i] = (heatmap[i] - min) / (max - min);

    const colorize = (v: number): [number, number, number] => {
        const value = Math.max(0, Math.min(1, v));
        let r = 0, g = 0, b = 0;
        if (value < 0.125) { b = 0.5 + 4 * value; }
        else if (value < 0.375) { b = 1; g = 1 + 4 * (value - 0.375); }
        else if (value < 0.625) { b = 1 - 4 * (value - 0.375); g = 1; r = 4 * (value - 0.375); }
        else if (value < 0.875) { g = 1 - 4 * (value - 0.625); r = 1; }
        else { r = 1 - 4 * (value - 0.875); }
        return [r * 255, g * 255, b * 255];
    };
    
    const camCanvas = document.createElement('canvas');
    camCanvas.width = width; camCanvas.height = height;
    const camCtx = camCanvas.getContext('2d');
    if (!camCtx) throw new Error('Could not get canvas context for CAM');
    
    const imageData = camCtx.createImageData(width, height);
    for (let i = 0; i < heatmap.length; i++) {
        const [r, g, b] = colorize(heatmap[i]);
        imageData.data[i * 4] = r; imageData.data[i * 4 + 1] = g;
        imageData.data[i * 4 + 2] = b; imageData.data[i * 4 + 3] = 150;
    }
    camCtx.putImageData(imageData, 0, 0);

    const finalCanvas = document.createElement('canvas');
    const image = new Image();
    await new Promise(resolve => { image.onload = resolve; image.src = originalImageUri; });
    finalCanvas.width = image.width; finalCanvas.height = image.height;
    const finalCtx = finalCanvas.getContext('2d');
    if (!finalCtx) throw new Error('Could not get canvas context for final image');
    
    finalCtx.drawImage(image, 0, 0, image.width, image.height);
    finalCtx.drawImage(camCanvas, 0, 0, image.width, image.height);
    
    return finalCanvas.toDataURL();
  }
}

// Export a singleton instance of the service controller.
export const ModelService = new (class {
  private instancePromise: Promise<ModelServiceController> | null = null;

  getInstance(): Promise<ModelServiceController> {
    if (!this.instancePromise) {
      this.instancePromise = ModelServiceController.getInstance();
    }
    return this.instancePromise;
  }

  async analyzeWithCustomModel(input: DetectDiabeticRetinopathyInput): Promise<DetectDiabeticRetinopathyOutput> {
    const service = await this.getInstance();
    return service.analyzeWithCustomModel(input);
  }

  async segmentLesions(imageDataUri: string): Promise<string> {
    const service = await this.getInstance();
    return service.segmentLesions(imageDataUri);
  }
})();
