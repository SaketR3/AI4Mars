import { useState, useEffect, type CSSProperties } from "react";
import { StarBackground } from "./components/StarBackground";
import { ViewImageModal } from "./components/ViewImageModal";
import { UploadModal } from "./components/UploadModal";
import { CustomButton } from "./components/CustomButton";
import useSWRMutation from "swr/mutation";

interface Photo {
  _id: string;
  url: string;
  type: "original" | "segmented";
}

interface BackendPhotoData {
  _id: string;
  content_type: string;
  image_data: string;
  filename: string;
}

export default function App() {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [selectedPhoto, setSelectedPhoto] = useState<Photo | null>(null);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [hoveredPhotoId, setHoveredPhotoId] = useState<string | null>(null);

  async function retrievePhotos(url: RequestInfo | URL) {
    const response = await fetch(url);
    return response.json();
  }

  const { trigger: photoTrigger } = useSWRMutation(
    `http://localhost:8000/photos`,
    retrievePhotos
  );

  useEffect(() => {
    const fetchAndProcessPhotos = async () => {
      try {
        const photosResult = await photoTrigger();

        if (!photosResult || !photosResult.photos) {
          throw new Error("Could not retrieve photos");
        }

        const formattedPhotos: Photo[] = photosResult.photos.map(
          (photo: BackendPhotoData) => ({
            _id: photo._id,
            url: `data:${photo.content_type};base64,${photo.image_data}`,
            type: "original",
          })
        );

        setPhotos(formattedPhotos);
      } catch (e) {
        console.error(e);
      }
    };

    fetchAndProcessPhotos();
  }, []);

  const handleUploadComplete = (
    originalUrl: string,
    segmentedUrl: string,
    newId: any
  ) => {
    const originalPhoto: Photo = {
      _id: newId,
      url: originalUrl,
      type: "original",
    };
    const segmentedPhoto: Photo = {
      _id: `segmented-${Date.now()}`,
      url: segmentedUrl,
      type: "segmented",
    };
    setPhotos([...photos, originalPhoto, segmentedPhoto]);
  };

  async function deletePhoto(
    url: RequestInfo | URL,
    { arg }: { arg: { photoId: string } }
  ) {
    const { photoId } = arg;
    const response = await fetch(`${url}/${photoId}`, {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      throw new Error(`Didn't delete photo: ${response.statusText}`);
    }

    return response.json();
  }

  const { trigger: deletePhotoTrigger } = useSWRMutation(
    "http://localhost:8000/photos",
    deletePhoto
  );

  const handleDeletePhoto = async (photoId: string) => {
    setPhotos(photos.filter((p) => p._id !== photoId));

    // MADHAV YOUR IMAGE DELETING CODE CAN GO IN (& AROUND) HERE
    // PLEASE USE useSWRMutation!

    try {
      await deletePhotoTrigger({ photoId });
    } catch (error) {
      // Restore the photo in the UI
      console.error("Didn't delete photo:", error);
      // Refetch photos to restore correct state
      try {
        const photosResult = await photoTrigger();
        if (photosResult && photosResult.photos) {
          const formattedPhotos: Photo[] = photosResult.photos.map(
            (photo: BackendPhotoData) => ({
              _id: photo._id,
              url: `data:${photo.content_type};base64,${photo.image_data}`,
              type: "original",
            })
          );
          setPhotos(formattedPhotos);
        }
      } catch (fetchError) {
        console.error("Didn't restore photos after delete error:", fetchError);
      }
    }
  };

  const containerStyle: CSSProperties = {
    minHeight: "100vh",
    position: "relative",
  };

  const contentStyle: CSSProperties = {
    position: "relative",
    zIndex: 10,
    maxWidth: "1280px",
    margin: "0 auto",
    padding: "2rem 1rem",
  };

  const headerStyle: CSSProperties = {
    marginBottom: "2rem",
  };

  const headerFlexStyle: CSSProperties = {
    display: "flex",
    flexDirection: "column",
    gap: "1rem",
  };

  const headerFlexMdStyle: CSSProperties = {
    ...headerFlexStyle,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  };

  const h1Style: CSSProperties = {
    marginBottom: "0.5rem",
    color: "#ffffff",
    fontFamily: "var(--font-titillium)",
  };

  const subtitleStyle: CSSProperties = {
    color: "#a1a1aa",
  };

  const emptyStateStyle: CSSProperties = {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    padding: "5rem 0",
    textAlign: "center",
  };

  const emptyIconStyle: CSSProperties = {
    width: "5rem",
    height: "5rem",
    marginBottom: "1.5rem",
    borderRadius: "9999px",
    backgroundColor: "#27272a",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  };

  const gridStyle: CSSProperties = {
    display: "grid",
    gridTemplateColumns: "repeat(1, 1fr)",
    gap: "1rem",
  };

  const photoCardStyle: CSSProperties = {
    position: "relative",
    aspectRatio: "1",
    borderRadius: "0.5rem",
    overflow: "hidden",
    cursor: "pointer",
    border: "1px solid #3f3f46",
    transition: "all 0.3s ease",
  };

  const photoCardHoverStyle: CSSProperties = {
    borderColor: "#71717a",
    transform: "scale(1.05)",
  };

  const imageStyle: CSSProperties = {
    width: "100%",
    height: "100%",
    objectFit: "cover",
  };

  const overlayStyle: CSSProperties = {
    position: "absolute",
    inset: 0,
    background: "linear-gradient(to top, rgba(0, 0, 0, 0.8), transparent)",
    opacity: 0,
    transition: "opacity 0.3s ease",
  };

  const overlayVisibleStyle: CSSProperties = {
    ...overlayStyle,
    opacity: 1,
  };

  const overlayTextStyle: CSSProperties = {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    padding: "1rem",
    color: "#ffffff",
    fontSize: "0.875rem",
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

  const uploadIconStyle: CSSProperties = {
    width: "1rem",
    height: "1rem",
    marginRight: "0.5rem",
  };

  const imageIconStyle: CSSProperties = {
    width: "2.5rem",
    height: "2.5rem",
    color: "#52525b",
  };

  const getGridStyle = (): CSSProperties => {
    const base = { ...gridStyle };
    if (window.innerWidth >= 640) {
      base.gridTemplateColumns = "repeat(2, 1fr)";
      base.gap = "1.5rem";
    }
    if (window.innerWidth >= 1024) {
      base.gridTemplateColumns = "repeat(3, 1fr)";
    }
    if (window.innerWidth >= 1280) {
      base.gridTemplateColumns = "repeat(4, 1fr)";
    }
    return base;
  };

  const [windowWidth, setWindowWidth] = useState(window.innerWidth);

  React.useEffect(() => {
    const handleResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  return (
    <div style={containerStyle}>
      <StarBackground />

      <div style={contentStyle}>
        <header style={headerStyle}>
          <div style={windowWidth >= 768 ? headerFlexMdStyle : headerFlexStyle}>
            <div>
              <h1 style={h1Style}>Mars Rover Photo Library</h1>
              <p style={subtitleStyle}>For the NASA Autonomous Rover Team</p>
            </div>
            <CustomButton
              onClick={() => setIsUploadModalOpen(true)}
              style={{ width: windowWidth < 768 ? "100%" : "auto" }}
            >
              <svg
                style={uploadIconStyle}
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
              Upload Photo
            </CustomButton>
          </div>
        </header>

        {photos.length === 0 ? (
          <div style={emptyStateStyle}>
            <div style={emptyIconStyle}>
              <svg
                style={imageIconStyle}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
            </div>
            <h2 style={{ marginBottom: "0.5rem", color: "#ffffff" }}>
              No photos yet
            </h2>
            <p style={{ color: "#a1a1aa", marginBottom: "1.5rem" }}>
              Upload your first Mars rover photo to get started
            </p>
            <CustomButton onClick={() => setIsUploadModalOpen(true)}>
              <svg
                style={uploadIconStyle}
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
              Upload Photo
            </CustomButton>
          </div>
        ) : (
          <div style={getGridStyle()}>
            {photos.map((photo) => (
              <div
                key={photo._id}
                onClick={() => setSelectedPhoto(photo)}
                style={{
                  ...photoCardStyle,
                  ...(hoveredPhotoId === photo._id ? photoCardHoverStyle : {}),
                }}
                onMouseEnter={() => setHoveredPhotoId(photo._id)}
                onMouseLeave={() => setHoveredPhotoId(null)}
              >
                <img
                  src={photo.url}
                  alt="Mars rover photo"
                  style={{
                    ...imageStyle,
                    ...(photo.type === "segmented"
                      ? {
                          filter:
                            "hue-rotate(120deg) saturate(2) brightness(0.9)",
                        }
                      : {}),
                  }}
                />
                <div
                  style={
                    hoveredPhotoId === photo._id
                      ? overlayVisibleStyle
                      : overlayStyle
                  }
                >
                  <div style={overlayTextStyle}>
                    <p>
                      {photo.type === "segmented" ? "Segmented" : "Original"}
                    </p>
                  </div>
                </div>
                {photo.type === "segmented" && (
                  <div style={badgeStyle}>Segmented</div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {selectedPhoto && (
        <ViewImageModal
          isOpen={!!selectedPhoto}
          onClose={() => setSelectedPhoto(null)}
          imageUrl={selectedPhoto.url}
          onDelete={() => handleDeletePhoto(selectedPhoto._id)}
        />
      )}

      <UploadModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        onUploadComplete={handleUploadComplete}
      />
    </div>
  );
}

import * as React from "react";
