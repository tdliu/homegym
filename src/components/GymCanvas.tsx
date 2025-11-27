import { useRef, useEffect, useState, useCallback } from 'react';
import { Stage, Layer, Rect, Text, Group, Image as KonvaImage, Transformer } from 'react-konva';
import Konva from 'konva';
import type { Equipment, PlacedEquipment } from '../types';
import { equipmentLibrary } from '../data/equipment';
import * as pdfjsLib from 'pdfjs-dist';

// Set the worker source
pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;

interface GymCanvasProps {
  placedEquipment: PlacedEquipment[];
  onUpdateEquipment: (id: string, updates: Partial<PlacedEquipment>) => void;
  onDeleteEquipment: (id: string) => void;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  floorPlanImage: HTMLImageElement | null;
  pixelsPerFoot: number;
  canvasWidth: number;
  canvasHeight: number;
  onDropEquipment: (equipment: Equipment, x: number, y: number) => void;
}

interface EquipmentShapeProps {
  placed: PlacedEquipment;
  equipment: Equipment;
  isSelected: boolean;
  onSelect: () => void;
  onUpdate: (updates: Partial<PlacedEquipment>) => void;
  pixelsPerFoot: number;
}

function EquipmentShape({
  placed,
  equipment,
  isSelected,
  onSelect,
  onUpdate,
  pixelsPerFoot,
}: EquipmentShapeProps) {
  const shapeRef = useRef<Konva.Group>(null);
  const transformerRef = useRef<Konva.Transformer>(null);

  useEffect(() => {
    if (isSelected && transformerRef.current && shapeRef.current) {
      transformerRef.current.nodes([shapeRef.current]);
      transformerRef.current.getLayer()?.batchDraw();
    }
  }, [isSelected]);

  const width = equipment.width * pixelsPerFoot;
  const height = equipment.height * pixelsPerFoot;

  return (
    <>
      <Group
        ref={shapeRef}
        x={placed.x}
        y={placed.y}
        rotation={placed.rotation}
        scaleX={placed.scaleX}
        scaleY={placed.scaleY}
        draggable
        onClick={onSelect}
        onTap={onSelect}
        onDragEnd={(e) => {
          onUpdate({
            x: e.target.x(),
            y: e.target.y(),
          });
        }}
        onTransformEnd={() => {
          const node = shapeRef.current;
          if (node) {
            onUpdate({
              x: node.x(),
              y: node.y(),
              rotation: node.rotation(),
              scaleX: node.scaleX(),
              scaleY: node.scaleY(),
            });
          }
        }}
      >
        <Rect
          width={width}
          height={height}
          fill={equipment.color}
          stroke={isSelected ? '#3182ce' : '#ffffff'}
          strokeWidth={isSelected ? 3 : 1}
          cornerRadius={4}
          shadowColor="black"
          shadowBlur={isSelected ? 10 : 5}
          shadowOpacity={0.3}
          shadowOffset={{ x: 2, y: 2 }}
        />
        <Text
          text={equipment.icon}
          width={width}
          height={height}
          align="center"
          verticalAlign="middle"
          fontSize={Math.min(width, height) * 0.4}
        />
        <Text
          text={equipment.name}
          width={width}
          y={height - 20}
          align="center"
          fontSize={11}
          fill="#ffffff"
          fontStyle="bold"
          shadowColor="black"
          shadowBlur={2}
          shadowOpacity={0.8}
        />
      </Group>
      {isSelected && (
        <Transformer
          ref={transformerRef}
          rotateEnabled={true}
          enabledAnchors={['top-left', 'top-right', 'bottom-left', 'bottom-right']}
          boundBoxFunc={(oldBox, newBox) => {
            // Limit minimum size
            if (newBox.width < 30 || newBox.height < 30) {
              return oldBox;
            }
            return newBox;
          }}
        />
      )}
    </>
  );
}

export function GymCanvas({
  placedEquipment,
  onUpdateEquipment,
  onDeleteEquipment,
  selectedId,
  onSelect,
  floorPlanImage,
  pixelsPerFoot,
  canvasWidth,
  canvasHeight,
  onDropEquipment,
}: GymCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [stageSize, setStageSize] = useState({ width: canvasWidth, height: canvasHeight });

  useEffect(() => {
    const updateSize = () => {
      if (containerRef.current) {
        const container = containerRef.current;
        setStageSize({
          width: Math.max(canvasWidth, container.clientWidth),
          height: Math.max(canvasHeight, container.clientHeight),
        });
      }
    };

    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, [canvasWidth, canvasHeight]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      const data = e.dataTransfer.getData('equipment');
      if (data) {
        const equipment: Equipment = JSON.parse(data);
        const rect = containerRef.current?.getBoundingClientRect();
        if (rect) {
          const x = e.clientX - rect.left;
          const y = e.clientY - rect.top;
          onDropEquipment(equipment, x, y);
        }
      }
    },
    [onDropEquipment]
  );

  // Handle keyboard events for deletion
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId) {
        onDeleteEquipment(selectedId);
      }
      if (e.key === 'Escape') {
        onSelect(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedId, onDeleteEquipment, onSelect]);

  // Draw grid
  const gridLines = [];
  const gridSpacing = pixelsPerFoot;
  for (let i = 0; i <= stageSize.width / gridSpacing; i++) {
    gridLines.push(
      <Rect
        key={`v-${i}`}
        x={i * gridSpacing}
        y={0}
        width={1}
        height={stageSize.height}
        fill="#e2e8f0"
        opacity={0.5}
      />
    );
  }
  for (let i = 0; i <= stageSize.height / gridSpacing; i++) {
    gridLines.push(
      <Rect
        key={`h-${i}`}
        x={0}
        y={i * gridSpacing}
        width={stageSize.width}
        height={1}
        fill="#e2e8f0"
        opacity={0.5}
      />
    );
  }

  return (
    <div
      ref={containerRef}
      className="gym-canvas-container"
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      <Stage
        width={stageSize.width}
        height={stageSize.height}
        onMouseDown={(e) => {
          // Deselect when clicking on empty area
          if (e.target === e.target.getStage()) {
            onSelect(null);
          }
        }}
      >
        {/* Grid layer */}
        <Layer>
          <Rect
            x={0}
            y={0}
            width={stageSize.width}
            height={stageSize.height}
            fill="#f7fafc"
          />
          {gridLines}
        </Layer>

        {/* Floor plan layer */}
        {floorPlanImage && (
          <Layer>
            <KonvaImage
              image={floorPlanImage}
              x={0}
              y={0}
              width={stageSize.width}
              height={stageSize.height}
              opacity={0.7}
            />
          </Layer>
        )}

        {/* Equipment layer */}
        <Layer>
          {placedEquipment.map((placed) => {
            const equipment = equipmentLibrary.find((eq) => eq.id === placed.equipmentId);
            if (!equipment) return null;

            return (
              <EquipmentShape
                key={placed.id}
                placed={placed}
                equipment={equipment}
                isSelected={selectedId === placed.id}
                onSelect={() => onSelect(placed.id)}
                onUpdate={(updates) => onUpdateEquipment(placed.id, updates)}
                pixelsPerFoot={pixelsPerFoot}
              />
            );
          })}
        </Layer>
      </Stage>
    </div>
  );
}
