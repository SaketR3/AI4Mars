import { type ReactNode, useEffect, type CSSProperties } from "react";

interface DialogProps {
  isOpen: boolean;
  onClose: () => void;
  children: ReactNode;
  maxWidth?: string;
}

export function CustomDialog({
  isOpen,
  onClose,
  children,
  maxWidth = "48rem",
}: DialogProps) {
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen]);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const overlayStyle: CSSProperties = {
    position: "fixed",
    inset: 0,
    backgroundColor: "rgba(0, 0, 0, 0.75)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 50,
    padding: "1rem",
  };

  const contentStyle: CSSProperties = {
    backgroundColor: "#18181b",
    borderRadius: "0.5rem",
    border: "1px solid #3f3f46",
    width: "100%",
    maxWidth: maxWidth,
    maxHeight: "90vh",
    overflow: "auto",
    position: "relative",
  };

  return (
    <div style={overlayStyle} onClick={onClose}>
      <div style={contentStyle} onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>
  );
}

interface DialogHeaderProps {
  children: ReactNode;
}

export function DialogHeader({ children }: DialogHeaderProps) {
  const style: CSSProperties = {
    padding: "1.5rem",
    paddingBottom: "0",
  };

  return <div style={style}>{children}</div>;
}

interface DialogTitleProps {
  children: ReactNode;
  style?: CSSProperties;
}

export function DialogTitle({ children, style }: DialogTitleProps) {
  const titleStyle: CSSProperties = {
    fontSize: "1.25rem",
    fontWeight: 600,
    color: "#ffffff",
    ...style,
  };

  return <h2 style={titleStyle}>{children}</h2>;
}
