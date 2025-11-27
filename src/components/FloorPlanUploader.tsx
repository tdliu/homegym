import { useCallback, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';

pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;

interface FloorPlanUploaderProps {
  onImageLoad: (image: HTMLImageElement, width: number, height: number) => void;
  hasFloorPlan: boolean;
  onClear: () => void;
}

export function FloorPlanUploader({ onImageLoad, hasFloorPlan, onClear }: FloorPlanUploaderProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const processFile = useCallback(
    async (file: File) => {
      setIsLoading(true);
      setError(null);

      try {
        if (file.type === 'application/pdf') {
          // Handle PDF
          const arrayBuffer = await file.arrayBuffer();
          const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
          const page = await pdf.getPage(1);

          const scale = 2; // Higher scale for better quality
          const viewport = page.getViewport({ scale });

          const canvas = document.createElement('canvas');
          const context = canvas.getContext('2d')!;
          canvas.width = viewport.width;
          canvas.height = viewport.height;

          await page.render({
            canvasContext: context,
            viewport: viewport,
            canvas: canvas,
          }).promise;

          const image = new Image();
          image.onload = () => {
            onImageLoad(image, viewport.width, viewport.height);
            setIsLoading(false);
          };
          image.src = canvas.toDataURL();
        } else if (file.type.startsWith('image/')) {
          // Handle image files
          const url = URL.createObjectURL(file);
          const image = new Image();
          image.onload = () => {
            onImageLoad(image, image.width, image.height);
            setIsLoading(false);
            URL.revokeObjectURL(url);
          };
          image.src = url;
        } else {
          setError('Please upload a PDF or image file');
          setIsLoading(false);
        }
      } catch (err) {
        console.error('Error processing file:', err);
        setError('Failed to process file. Please try again.');
        setIsLoading(false);
      }
    },
    [onImageLoad]
  );

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
        processFile(file);
      }
    },
    [processFile]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      const file = e.dataTransfer.files[0];
      if (file) {
        processFile(file);
      }
    },
    [processFile]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
  }, []);

  if (hasFloorPlan) {
    return (
      <div className="floor-plan-status">
        <span className="status-icon">&#x2713;</span>
        <span>Floor plan loaded</span>
        <button className="clear-button" onClick={onClear}>
          Change
        </button>
      </div>
    );
  }

  return (
    <div
      className={`floor-plan-uploader ${isLoading ? 'loading' : ''}`}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
    >
      <input
        type="file"
        accept=".pdf,image/*"
        onChange={handleFileChange}
        id="floor-plan-input"
        className="hidden-input"
      />
      <label htmlFor="floor-plan-input" className="upload-label">
        {isLoading ? (
          <span>Processing...</span>
        ) : (
          <>
            <span className="upload-icon">&#128194;</span>
            <span className="upload-text">Upload Floor Plan</span>
            <span className="upload-hint">PDF or Image</span>
          </>
        )}
      </label>
      {error && <div className="upload-error">{error}</div>}
    </div>
  );
}
