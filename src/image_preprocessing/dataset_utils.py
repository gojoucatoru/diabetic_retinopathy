# dataset_utils.py
import cv2
import numpy as np
from PIL import Image
from torchvision import datasets

def apply_clahe(img):
    img = np.array(img)
    if img.ndim == 2:
        img = cv2.cvtColor(img, cv2.COLOR_GRAY2RGB)
    img_yuv = cv2.cvtColor(img, cv2.COLOR_RGB2YUV)
    clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8,8))
    img_yuv[:,:,0] = clahe.apply(img_yuv[:,:,0])
    img_out = cv2.cvtColor(img_yuv, cv2.COLOR_YUV2RGB)
    return Image.fromarray(img_out)

class CLAHEImageFolder(datasets.ImageFolder):
    def __getitem__(self, idx):
        path, target = self.samples[idx]
        image = self.loader(path)
        image = apply_clahe(image)
        if self.transform:
            image = self.transform(image)
        if self.target_transform:
            target = self.target_transform(target)
        return image, target
