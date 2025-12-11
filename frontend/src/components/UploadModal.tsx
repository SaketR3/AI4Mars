import * as React from "react";
import { useState, useRef, type CSSProperties } from "react";
import { CustomDialog, DialogHeader, DialogTitle } from "./CustomDialog";
import { CustomButton } from "./CustomButton";
import useSWRMutation from "swr/mutation";

interface UploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUploadComplete: (
    originalUrl: string,
    segmentedUrl: string,
    originalId: string,
    segmentedId: string
  ) => void;
}

export function UploadModal({
  isOpen,
  onClose,
  onUploadComplete,
}: UploadModalProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [segmentedUrl, setSegmentedUrl] = useState<string>("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [isCloseHovered, setIsCloseHovered] = React.useState(false);
  const [originalPhotoId, setOriginalPhotoId] = useState<string>("");
  const [segmentedPhotoId, setSegmentedPhotoId] = useState<string>("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function uploadImage(url: string, { arg }: { arg: { file: File } }) {
    const formData = new FormData();
    formData.append("file", arg.file);

    const response = await fetch(url, {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      throw new Error("Didn't upload image");
    }

    return response.json();
  }

  async function predictImage(url: string, { arg }: { arg: { file: File } }) {
    const formData = new FormData();
    formData.append("file", arg.file);

    const response = await fetch(url, {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      throw new Error("Didn't segment image");
    }

    // IMPORTANT: Return blob, not JSON
    return response.blob();
  }

  const { trigger: uploadTrigger } = useSWRMutation(
    "http://localhost:8000/upload-image/",
    uploadImage
  );

  const { trigger: predictTrigger } = useSWRMutation(
    "http://localhost:8000/predict",
    predictImage
  );

  const handleFileSelect = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
      setSegmentedUrl("");
      setIsProcessing(true);

      try {
        // STEP 1: Upload Original Image to DB
        const uploadRes = await uploadTrigger({ file });
        if (uploadRes && uploadRes.file_id) {
          setOriginalPhotoId(uploadRes.file_id);
        }

        // STEP 2: Send Original to /predict to get Segmented BLOB
        const segmentedBlob = await predictTrigger({ file });
        const segUrl = URL.createObjectURL(segmentedBlob);
        setSegmentedUrl(segUrl);

        // STEP 3: Upload Segmented Blob to DB as a new file
        // Create a File object from the Blob to match the upload interface
        const segmentedFile = new File(
          [segmentedBlob],
          `segmented_${file.name}`,
          { type: "image/png" }
        );

        const segUploadRes = await uploadTrigger({ file: segmentedFile });
        if (segUploadRes && segUploadRes.file_id) {
          setSegmentedPhotoId(segUploadRes.file_id);
        }
      } catch (error) {
        console.error("Error processing image:", error);
      } finally {
        setIsProcessing(false);
      }
    }
  };

  const handleUpload = () => {
    // Only proceed if we have both URLs and both Database IDs
    if (previewUrl && segmentedUrl && originalPhotoId && segmentedPhotoId) {
      onUploadComplete(
        previewUrl,
        segmentedUrl,
        originalPhotoId,
        segmentedPhotoId
      );
      handleClose();
    }
  };

  const handleClose = () => {
    setSelectedFile(null);
    setPreviewUrl("");
    setSegmentedUrl("");
    setOriginalPhotoId("");
    setSegmentedPhotoId("");
    setIsProcessing(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    onClose();
  };

  const contentStyle: CSSProperties = {
    padding: "1rem 0",
  };

  const uploadAreaStyle: CSSProperties = {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
    height: "10rem",
    border: "2px dashed #52525b",
    borderRadius: "0.5rem",
    cursor: "pointer",
    transition: "border-color 0.2s ease",
    backgroundColor: "rgba(39, 39, 42, 0.5)",
  };

  const uploadAreaHoverStyle: CSSProperties = {
    borderColor: "#71717a",
  };

  const gridStyle: CSSProperties = {
    display: "grid",
    gridTemplateColumns: "1fr",
    gap: "1rem",
    marginBottom: "1.5rem",
  };

  const gridStyleMd: CSSProperties = {
    ...gridStyle,
    gridTemplateColumns: "1fr 1fr",
  };

  const imagePreviewStyle: CSSProperties = {
    width: "100%",
    height: "16rem",
    objectFit: "cover",
    borderRadius: "0.5rem",
    border: "1px solid #3f3f46",
  };

  const processingContainerStyle: CSSProperties = {
    width: "100%",
    height: "16rem",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#27272a",
    borderRadius: "0.5rem",
    border: "1px solid #3f3f46",
  };

  const segmentedImageContainerStyle: CSSProperties = {
    position: "relative",
  };

  const badgeStyle: CSSProperties = {
    position: "absolute",
    top: "0.5rem",
    right: "0.5rem",
    backgroundColor: "#16a34a",
    color: "#ffffff",
    padding: "0.25rem 0.5rem",
    borderRadius: "0.25rem",
    fontSize: "0.75rem",
  };

  const sectionHeaderStyle: CSSProperties = {
    marginBottom: "0.5rem",
    fontSize: "0.875rem",
    color: "#a1a1aa",
    fontFamily: "var(--font-titillium)",
  };

  const closeButtonStyle: CSSProperties = {
    padding: "0.25rem",
    borderRadius: "9999px",
    cursor: "pointer",
    backgroundColor: "transparent",
    border: "none",
    transition: "background-color 0.2s ease",
  };

  const closeButtonHoverStyle: CSSProperties = {
    backgroundColor: "#27272a",
  };

  const spinnerStyle: CSSProperties = {
    width: "2rem",
    height: "2rem",
    marginBottom: "0.5rem",
    color: "#3b82f6",
    animation: "spin 1s linear infinite",
  };

  const [isUploadAreaHovered, setIsUploadAreaHovered] = React.useState(false);

  return (
    <CustomDialog isOpen={isOpen} onClose={handleClose} maxWidth="64rem">
      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
      <DialogHeader>
        <DialogTitle
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontFamily: "var(--font-titillium)",
          }}
        >
          <span>Upload Mars Rover Photo</span>
          <button
            onClick={handleClose}
            style={{
              ...closeButtonStyle,
              ...(isCloseHovered ? closeButtonHoverStyle : {}),
            }}
            onMouseEnter={() => setIsCloseHovered(true)}
            onMouseLeave={() => setIsCloseHovered(false)}
          >
            <svg
              style={{ width: "1.25rem", height: "1.25rem" }}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </DialogTitle>
      </DialogHeader>

      <div style={{ padding: "0 1.5rem 1.5rem" }}>
        <div style={contentStyle}>
          <div style={{ marginBottom: "1.5rem" }}>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileSelect}
              style={{ display: "none" }}
              id="file-upload"
            />
            <label
              htmlFor="file-upload"
              style={{
                ...uploadAreaStyle,
                ...(isUploadAreaHovered ? uploadAreaHoverStyle : {}),
              }}
              onMouseEnter={() => setIsUploadAreaHovered(true)}
              onMouseLeave={() => setIsUploadAreaHovered(false)}
            >
              <svg
                style={{
                  width: "3rem",
                  height: "3rem",
                  marginBottom: "0.5rem",
                  color: "#a1a1aa",
                }}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                />
              </svg>
              <p style={{ color: "#a1a1aa" }}>Click to select an image</p>
              {selectedFile && (
                <p
                  style={{
                    marginTop: "0.5rem",
                    fontSize: "0.875rem",
                    color: "#71717a",
                  }}
                >
                  {selectedFile.name}
                </p>
              )}
            </label>
          </div>

          {previewUrl && (
            <div style={window.innerWidth >= 768 ? gridStyleMd : gridStyle}>
              <div>
                <h3 style={sectionHeaderStyle}>Original Image</h3>
                <img
                  src={previewUrl}
                  alt="Original"
                  style={imagePreviewStyle}
                />
              </div>
              <div>
                <h3 style={sectionHeaderStyle}>Segmented Image</h3>
                {isProcessing ? (
                  <div style={processingContainerStyle}>
                    <div style={{ textAlign: "center" }}>
                      <svg style={spinnerStyle} fill="none" viewBox="0 0 24 24">
                        <circle
                          style={{ opacity: 0.25 }}
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        />
                        <path
                          style={{ opacity: 0.75 }}
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        />
                      </svg>
                      <p style={{ fontSize: "0.875rem", color: "#a1a1aa" }}>
                        Processing segmentation...
                      </p>
                    </div>
                  </div>
                ) : segmentedUrl ? (
                  <div style={segmentedImageContainerStyle}>
                    <img
                      src={segmentedUrl}
                      alt="Segmented"
                      style={imagePreviewStyle}
                    />
                    <div style={badgeStyle}>Segmented</div>
                  </div>
                ) : null}
              </div>
            </div>
          )}

          {segmentedUrl && !isProcessing && (
            <CustomButton onClick={handleUpload} fullWidth>
              Add to Library
            </CustomButton>
          )}
        </div>
      </div>
    </CustomDialog>
  );
}
