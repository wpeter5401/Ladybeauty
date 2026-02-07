import { useState, useCallback } from "react";
import { useToast } from "@/hooks/use-toast";

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const MAX_IMAGES = 8;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

interface ImageFile {
  id: string;
  file: File;
  preview: string;
  uploading: boolean;
  error?: string;
}

/**
 * Custom hook for managing multiple image uploads
 * Supports up to 8 images with validation
 */
export function useImageUpload(initialImages: string[] = []) {
  const [images, setImages] = useState<ImageFile[]>([]);
  const [existingImages, setExistingImages] = useState<string[]>(initialImages);
  const { toast } = useToast();

  const validateFile = useCallback((file: File): string | null => {
    if (!ALLOWED_TYPES.includes(file.type)) {
      return "Only JPEG, PNG, and WebP images are allowed";
    }
    if (file.size > MAX_FILE_SIZE) {
      return "Image size must be less than 5MB";
    }
    return null;
  }, []);

  const addImages = useCallback((files: FileList) => {
    const fileArray = Array.from(files);
    const totalImages = images.length + existingImages.length + fileArray.length;

    if (totalImages > MAX_IMAGES) {
      toast({
        title: "Too many images",
        description: `Maximum ${MAX_IMAGES} images allowed. You have ${images.length + existingImages.length} existing images.`,
        variant: "destructive"
      });
      return;
    }

    fileArray.forEach((file) => {
      const error = validateFile(file);
      if (error) {
        toast({
          title: "Invalid image",
          description: `${file.name}: ${error}`,
          variant: "destructive"
        });
        return;
      }

      const id = Math.random().toString(36).substr(2, 9);
      const preview = URL.createObjectURL(file);

      setImages(prev => [...prev, {
        id,
        file,
        preview,
        uploading: false
      }]);
    });
  }, [images.length, existingImages.length, validateFile, toast]);

  const removeImage = useCallback((id: string) => {
    setImages(prev => {
      const image = prev.find(img => img.id === id);
      if (image) {
        URL.revokeObjectURL(image.preview);
      }
      return prev.filter(img => img.id !== id);
    });
  }, []);

  const removeExistingImage = useCallback((url: string) => {
    setExistingImages(prev => prev.filter(img => img !== url));
  }, []);

  const uploadImages = useCallback(async (uploadFn: (file: File) => Promise<string>) => {
    const uploadedUrls: string[] = [];

    for (const image of images) {
      try {
        setImages(prev => prev.map(img =>
          img.id === image.id ? { ...img, uploading: true } : img
        ));

        const url = await uploadFn(image.file);
        uploadedUrls.push(url);

        setImages(prev => prev.filter(img => img.id !== image.id));
      } catch (error) {
        setImages(prev => prev.map(img =>
          img.id === image.id
            ? { ...img, uploading: false, error: "Upload failed" }
            : img
        ));
      }
    }

    return uploadedUrls;
  }, [images]);

  const getAllImages = useCallback((): string[] => {
    return [...existingImages, ...images.map(img => img.preview)];
  }, [existingImages, images]);

  const reset = useCallback(() => {
    images.forEach(img => URL.revokeObjectURL(img.preview));
    setImages([]);
    setExistingImages(initialImages);
  }, [images, initialImages]);

  return {
    images,
    existingImages,
    addImages,
    removeImage,
    removeExistingImage,
    uploadImages,
    getAllImages,
    reset,
    totalImages: images.length + existingImages.length,
    canAddMore: images.length + existingImages.length < MAX_IMAGES
  };
}
