import { useState, useCallback, useRef } from 'react';
import { v4 as uuidv4 } from 'uuid';
import type { Equipment, PlacedEquipment } from './types';
import { equipmentLibrary } from './data/equipment';
import { EquipmentSidebar } from './components/EquipmentSidebar';
import { GymCanvas } from './components/GymCanvas';
import { LayoutOutput } from './components/LayoutOutput';
import { FloorPlanUploader } from './components/FloorPlanUploader';
import './App.css';

const DEFAULT_PIXELS_PER_FOOT = 30;
const DEFAULT_CANVAS_WIDTH = 900;
const DEFAULT_CANVAS_HEIGHT = 700;

function App() {
  const [placedEquipment, setPlacedEquipment] = useState<PlacedEquipment[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [floorPlanImage, setFloorPlanImage] = useState<HTMLImageElement | null>(null);
  const [canvasWidth, setCanvasWidth] = useState(DEFAULT_CANVAS_WIDTH);
  const [canvasHeight, setCanvasHeight] = useState(DEFAULT_CANVAS_HEIGHT);
  const [pixelsPerFoot, setPixelsPerFoot] = useState(DEFAULT_PIXELS_PER_FOOT);
  const [layoutName, setLayoutName] = useState('My Home Gym');
  const [showOutput, setShowOutput] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);

  const handleAddEquipment = useCallback((equipment: Equipment) => {
    const newPlaced: PlacedEquipment = {
      id: uuidv4(),
      equipmentId: equipment.id,
      x: 100 + Math.random() * 200,
      y: 100 + Math.random() * 200,
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
    };
    setPlacedEquipment((prev) => [...prev, newPlaced]);
    setSelectedId(newPlaced.id);
  }, []);

  const handleDropEquipment = useCallback((equipment: Equipment, x: number, y: number) => {
    const newPlaced: PlacedEquipment = {
      id: uuidv4(),
      equipmentId: equipment.id,
      x: x - (equipment.width * DEFAULT_PIXELS_PER_FOOT) / 2,
      y: y - (equipment.height * DEFAULT_PIXELS_PER_FOOT) / 2,
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
    };
    setPlacedEquipment((prev) => [...prev, newPlaced]);
    setSelectedId(newPlaced.id);
  }, []);

  const handleUpdateEquipment = useCallback((id: string, updates: Partial<PlacedEquipment>) => {
    setPlacedEquipment((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...updates } : item))
    );
  }, []);

  const handleDeleteEquipment = useCallback((id: string) => {
    setPlacedEquipment((prev) => prev.filter((item) => item.id !== id));
    setSelectedId(null);
  }, []);

  const handleFloorPlanLoad = useCallback(
    (image: HTMLImageElement, width: number, height: number) => {
      setFloorPlanImage(image);
      // Adjust canvas size to match floor plan
      const maxWidth = 1200;
      const maxHeight = 900;
      const scale = Math.min(maxWidth / width, maxHeight / height, 1);
      setCanvasWidth(width * scale);
      setCanvasHeight(height * scale);
    },
    []
  );

  const handleClearFloorPlan = useCallback(() => {
    setFloorPlanImage(null);
    setCanvasWidth(DEFAULT_CANVAS_WIDTH);
    setCanvasHeight(DEFAULT_CANVAS_HEIGHT);
  }, []);

  const handleExport = useCallback(() => {
    const layoutData = {
      name: layoutName,
      exportDate: new Date().toISOString(),
      canvasSize: { width: canvasWidth, height: canvasHeight },
      pixelsPerFoot,
      equipment: placedEquipment.map((placed) => {
        const equipment = equipmentLibrary.find((eq) => eq.id === placed.equipmentId);
        return {
          name: equipment?.name || 'Unknown',
          category: equipment?.category || 'unknown',
          position: {
            x: (placed.x / pixelsPerFoot).toFixed(1),
            y: (placed.y / pixelsPerFoot).toFixed(1),
          },
          size: {
            width: ((equipment?.width || 0) * placed.scaleX).toFixed(1),
            height: ((equipment?.height || 0) * placed.scaleY).toFixed(1),
          },
          rotation: placed.rotation,
        };
      }),
    };

    const blob = new Blob([JSON.stringify(layoutData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${layoutName.replace(/\s+/g, '-').toLowerCase()}-layout.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [layoutName, canvasWidth, canvasHeight, pixelsPerFoot, placedEquipment]);

  const selectedEquipment = selectedId
    ? placedEquipment.find((p) => p.id === selectedId)
    : null;
  const selectedEquipmentData = selectedEquipment
    ? equipmentLibrary.find((eq) => eq.id === selectedEquipment.equipmentId)
    : null;

  return (
    <div className="app">
      <header className="app-header">
        <h1>Home Gym Designer</h1>
        <div className="header-controls">
          <input
            type="text"
            value={layoutName}
            onChange={(e) => setLayoutName(e.target.value)}
            className="layout-name-input"
            placeholder="Layout name..."
          />
          <FloorPlanUploader
            onImageLoad={handleFloorPlanLoad}
            hasFloorPlan={!!floorPlanImage}
            onClear={handleClearFloorPlan}
          />
          <div className="scale-control">
            <label>Scale:</label>
            <input
              type="range"
              min="15"
              max="50"
              value={pixelsPerFoot}
              onChange={(e) => setPixelsPerFoot(Number(e.target.value))}
            />
            <span>{pixelsPerFoot}px/ft</span>
          </div>
          <button
            className={`toggle-output-btn ${showOutput ? 'active' : ''}`}
            onClick={() => setShowOutput(!showOutput)}
          >
            {showOutput ? 'Hide' : 'Show'} Summary
          </button>
        </div>
      </header>

      <div className="app-content">
        <EquipmentSidebar onAddEquipment={handleAddEquipment} />

        <main className="main-area">
          {selectedEquipmentData && selectedEquipment && (
            <div className="selection-toolbar">
              <span className="selected-name">
                {selectedEquipmentData.icon} {selectedEquipmentData.name}
              </span>
              <span className="selected-position">
                Position: ({(selectedEquipment.x / pixelsPerFoot).toFixed(1)}',{' '}
                {(selectedEquipment.y / pixelsPerFoot).toFixed(1)}')
              </span>
              <span className="selected-rotation">
                Rotation: {selectedEquipment.rotation.toFixed(0)}°
              </span>
              <button
                className="rotate-btn"
                onClick={() =>
                  handleUpdateEquipment(selectedId!, {
                    rotation: (selectedEquipment.rotation + 90) % 360,
                  })
                }
              >
                Rotate 90°
              </button>
              <button
                className="delete-btn"
                onClick={() => handleDeleteEquipment(selectedId!)}
              >
                Delete
              </button>
            </div>
          )}

          <div ref={stageRef} className="canvas-wrapper">
            <GymCanvas
              placedEquipment={placedEquipment}
              onUpdateEquipment={handleUpdateEquipment}
              onDeleteEquipment={handleDeleteEquipment}
              selectedId={selectedId}
              onSelect={setSelectedId}
              floorPlanImage={floorPlanImage}
              pixelsPerFoot={pixelsPerFoot}
              canvasWidth={canvasWidth}
              canvasHeight={canvasHeight}
              onDropEquipment={handleDropEquipment}
            />
          </div>

          <div className="canvas-info">
            <span>
              Canvas: {(canvasWidth / pixelsPerFoot).toFixed(0)}' x{' '}
              {(canvasHeight / pixelsPerFoot).toFixed(0)}' | Grid: 1' squares
            </span>
            <span className="hint">
              Click to select | Drag to move | Delete/Backspace to remove
            </span>
          </div>
        </main>

        {showOutput && (
          <LayoutOutput
            placedEquipment={placedEquipment}
            layoutName={layoutName}
            onExport={handleExport}
            pixelsPerFoot={pixelsPerFoot}
          />
        )}
      </div>
    </div>
  );
}

export default App;
