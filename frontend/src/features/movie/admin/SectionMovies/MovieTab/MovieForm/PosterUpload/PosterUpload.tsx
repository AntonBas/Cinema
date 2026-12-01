import React, { useRef } from "react";
import { ImagePlus } from "lucide-react";
import { Button } from "@/components/ui/Button/Button";
import styles from "../MovieForm.module.css";

interface PosterUploadProps {
  preview: string;
  required: boolean;
  error?: string;
  onSelect: (file: File) => void;
  onRemove: () => void;
}

export const PosterUpload: React.FC<PosterUploadProps> = ({
  preview,
  required,
  error,
  onSelect,
  onRemove,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onSelect(file);
  };

  const handleRemove = () => {
    onRemove();
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <div className={styles.formGroup}>
      <label htmlFor="movie-form-poster" className={styles.label}>
        Movie Poster {required && <span className={styles.required}>*</span>}
      </label>
      <div className={styles.fileUpload}>
        <input
          id="movie-form-poster"
          type="file"
          ref={fileInputRef}
          onChange={handleChange}
          accept="image/jpeg,image/png,image/webp"
          className={styles.fileInput}
        />
        {preview ? (
          <div className={styles.posterPreview}>
            <img src={preview} alt="Poster preview" />
            <Button
              type="button"
              variant="error"
              size="small"
              onClick={handleRemove}
            >
              Remove Poster
            </Button>
          </div>
        ) : (
          <div className={styles.uploadPlaceholder}>
            <span>
              <ImagePlus size={48} aria-hidden="true" />
            </span>
            <p>Click to upload poster</p>
            <small>Recommended: 800x1200px, JPG/PNG/WebP</small>
          </div>
        )}
      </div>
      {error && <div className={styles.errorText}>{error}</div>}
    </div>
  );
};
