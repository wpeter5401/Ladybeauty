import { useRef } from "react";
import { Upload, X, Image as ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ImageUploaderProps {
  images: Array<{ id: string; preview: string; uploading?: boolean }>;
  existingImages: string[];
  onAddImages: (files: FileList) => void;
  onRemoveImage: (id: string) => void;
  onRemoveExisting: (url: string) => void;
  maxImages?: number;
  currentImages?: number;
}

export function ImageUploader({
  images,
  existingImages,
  onAddImages,
  onRemoveImage,
  onRemoveExisting,
  maxImages = 8,
  currentImages = 0
}: ImageUploaderProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const totalImages = images.length + existingImages.length;
  const canAddMore = totalImages < maxImages;

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.currentTarget.classList.add("bg-primary/5");
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.currentTarget.classList.remove("bg-primary/5");
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.currentTarget.classList.remove("bg-primary/5");
    if (canAddMore && e.dataTransfer.files) {
      onAddImages(e.dataTransfer.files);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && canAddMore) {
      onAddImages(e.target.files);
      e.target.value = ""; // Reset input
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <label className="text-sm font-medium">Product Images</label>
          <p className="text-xs text-muted-foreground">Add up to {maxImages} images</p>
        </div>
        <span className="text-xs text-muted-foreground">
          {totalImages}/{maxImages}
        </span>
      </div>

      {/* Upload Area */}
      <div
        onClick={() => canAddMore && fileInputRef.current?.click()}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={cn(
          "border-2 border-dashed rounded-xl p-6 sm:p-8 text-center cursor-pointer",
          "transition-colors duration-200 bg-muted/30",
          canAddMore
            ? "border-muted-foreground/30 hover:border-primary hover:bg-primary/5"
            : "border-muted-foreground/10 bg-muted/50 cursor-not-allowed"
        )}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFileSelect}
          disabled={!canAddMore}
          className="hidden"
        />

        <div className="flex flex-col items-center gap-2">
          <Upload className="h-6 w-6 text-muted-foreground" />
          <div>
            <p className="text-sm font-medium">
              {canAddMore ? "Click to upload or drag & drop" : "Maximum images reached"}
            </p>
            <p className="text-xs text-muted-foreground">PNG, JPG, WebP up to 5MB</p>
          </div>
        </div>
      </div>

      {/* Image Grid */}
      {(existingImages.length > 0 || images.length > 0) && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {/* Existing Images */}
          {existingImages.map((url) => (
            <div
              key={url}
              className="relative group aspect-square rounded-xl overflow-hidden bg-muted"
            >
              <img
                src={url}
                alt="Product"
                className="w-full h-full object-cover"
              />
              <button
                onClick={() => onRemoveExisting(url)}
                className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity"
              >
                <X className="h-5 w-5 text-white" />
              </button>
            </div>
          ))}

          {/* New Images */}
          {images.map((image) => (
            <div
              key={image.id}
              className="relative group aspect-square rounded-xl overflow-hidden bg-muted"
            >
              <img
                src={image.preview}
                alt="Preview"
                className="w-full h-full object-cover"
              />
              {image.uploading && (
                <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                </div>
              )}
              {!image.uploading && (
                <button
                  onClick={() => onRemoveImage(image.id)}
                  className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity"
                >
                  <X className="h-5 w-5 text-white" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {totalImages === 0 && (
        <div className="text-center py-8 text-muted-foreground">
          <ImageIcon className="h-8 w-8 mx-auto mb-2 opacity-50" />
          <p className="text-sm">No images yet</p>
        </div>
      )}
    </div>
  );
}
