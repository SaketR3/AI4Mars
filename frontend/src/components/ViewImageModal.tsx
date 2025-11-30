import * as React from "react";
import { type CSSProperties } from "react";
import { CustomDialog } from "./CustomDialog";
import { CustomButton } from "./CustomButton";

interface ViewImageModalProps {
  isOpen: boolean;
  onClose: () => void;
  imageUrl: string;
  onDelete: () => void;
}

export function ViewImageModal({
  isOpen,
  onClose,
  imageUrl,
  onDelete,
}: ViewImageModalProps) {
  const handleDelete = () => {
    onDelete();
    onClose();
  };

  const closeButtonStyle: CSSProperties = {
    position: "absolute",
    top: "1rem",
    right: "1rem",
    zIndex: 10,
    backgroundColor: "rgba(0, 0, 0, 0.6)",
    border: "none",
    borderRadius: "9999px",
    padding: "0.5rem",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    transition: "background-color 0.2s ease",
  };

  const closeButtonHoverStyle: CSSProperties = {
    backgroundColor: "rgba(0, 0, 0, 0.8)",
  };

  const [isCloseHovered, setIsCloseHovered] = React.useState(false);

  const imageStyle: CSSProperties = {
    width: "100%",
    height: "auto",
    maxHeight: "70vh",
    objectFit: "contain",
    display: "block",
  };

  const footerStyle: CSSProperties = {
    padding: "1.5rem",
    backgroundColor: "#18181b",
    borderTop: "1px solid #3f3f46",
  };

  const trashIconStyle: CSSProperties = {
    width: "1rem",
    height: "1rem",
    marginRight: "0.5rem",
  };

  return (
    <CustomDialog isOpen={isOpen} onClose={onClose} maxWidth="64rem">
      <div style={{ position: "relative" }}>
        <button
          onClick={onClose}
          style={{
            ...closeButtonStyle,
            ...(isCloseHovered ? closeButtonHoverStyle : {}),
          }}
          onMouseEnter={() => setIsCloseHovered(true)}
          onMouseLeave={() => setIsCloseHovered(false)}
        >
          <svg
            style={{ width: "1.25rem", height: "1.25rem", color: "#ffffff" }}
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
        <img src={imageUrl} alt="Mars rover photo" style={imageStyle} />
        <div style={footerStyle}>
          <CustomButton onClick={handleDelete} variant="destructive" fullWidth>
            <svg
              style={trashIconStyle}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
              />
            </svg>
            Delete Image
          </CustomButton>
        </div>
      </div>
    </CustomDialog>
  );
}
