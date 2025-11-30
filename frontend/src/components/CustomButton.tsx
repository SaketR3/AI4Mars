import { type ReactNode, type CSSProperties } from "react";

interface ButtonProps {
  onClick?: () => void;
  children: ReactNode;
  variant?: "primary" | "destructive";
  fullWidth?: boolean;
  style?: CSSProperties;
  type?: "button" | "submit" | "reset";
}

export function CustomButton({
  onClick,
  children,
  variant = "primary",
  fullWidth = false,
  style,
  type = "button",
}: ButtonProps) {
  const baseStyle: CSSProperties = {
    padding: "0.625rem 1.5rem",
    borderRadius: "0.5rem",
    fontWeight: 500,
    fontSize: "1rem",
    cursor: "pointer",
    border: "none",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    transition: "background-color 0.2s ease",
    width: fullWidth ? "100%" : "auto",
  };

  const variantStyles: Record<string, CSSProperties> = {
    primary: {
      backgroundColor: "#2563eb",
      color: "#ffffff",
    },
    destructive: {
      backgroundColor: "#dc2626",
      color: "#ffffff",
    },
  };

  const hoverStyles: Record<string, CSSProperties> = {
    primary: {
      backgroundColor: "#1d4ed8",
    },
    destructive: {
      backgroundColor: "#b91c1c",
    },
  };

  const [isHovered, setIsHovered] = React.useState(false);

  return (
    <button
      type={type}
      onClick={onClick}
      style={{
        ...baseStyle,
        ...variantStyles[variant],
        ...(isHovered ? hoverStyles[variant] : {}),
        ...style,
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {children}
    </button>
  );
}

import * as React from "react";
