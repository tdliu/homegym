import type { PlacedEquipment } from '../types';
import { equipmentLibrary, categoryLabels } from '../data/equipment';

interface LayoutOutputProps {
  placedEquipment: PlacedEquipment[];
  layoutName: string;
  onExport: () => void;
  pixelsPerFoot: number;
}

export function LayoutOutput({
  placedEquipment,
  layoutName,
  onExport,
  pixelsPerFoot,
}: LayoutOutputProps) {
  // Group equipment by category
  const groupedEquipment = placedEquipment.reduce((acc, placed) => {
    const equipment = equipmentLibrary.find((eq) => eq.id === placed.equipmentId);
    if (equipment) {
      const category = equipment.category;
      if (!acc[category]) {
        acc[category] = [];
      }
      acc[category].push({ placed, equipment });
    }
    return acc;
  }, {} as Record<string, { placed: PlacedEquipment; equipment: typeof equipmentLibrary[0] }[]>);

  // Calculate totals
  const totalItems = placedEquipment.length;
  const totalArea = placedEquipment.reduce((sum, placed) => {
    const equipment = equipmentLibrary.find((eq) => eq.id === placed.equipmentId);
    if (equipment) {
      return sum + equipment.width * equipment.height * placed.scaleX * placed.scaleY;
    }
    return sum;
  }, 0);

  const formatPosition = (placed: PlacedEquipment) => {
    const xFeet = (placed.x / pixelsPerFoot).toFixed(1);
    const yFeet = (placed.y / pixelsPerFoot).toFixed(1);
    return `(${xFeet}', ${yFeet}')`;
  };

  return (
    <div className="layout-output">
      <div className="layout-header">
        <h2>Layout Summary</h2>
        <span className="layout-name">{layoutName}</span>
      </div>

      <div className="layout-stats">
        <div className="stat">
          <span className="stat-value">{totalItems}</span>
          <span className="stat-label">Items</span>
        </div>
        <div className="stat">
          <span className="stat-value">{totalArea.toFixed(0)}</span>
          <span className="stat-label">sq ft used</span>
        </div>
        <div className="stat">
          <span className="stat-value">{Object.keys(groupedEquipment).length}</span>
          <span className="stat-label">Categories</span>
        </div>
      </div>

      {totalItems === 0 ? (
        <div className="empty-state">
          <p>No equipment added yet.</p>
          <p>Click or drag equipment from the sidebar to add it to your gym.</p>
        </div>
      ) : (
        <div className="equipment-summary">
          {Object.entries(groupedEquipment).map(([category, items]) => (
            <div key={category} className="category-group">
              <h3>{categoryLabels[category]}</h3>
              <ul>
                {items.map(({ placed, equipment }) => (
                  <li key={placed.id}>
                    <span className="item-icon">{equipment.icon}</span>
                    <span className="item-name">{equipment.name}</span>
                    <span className="item-size">
                      {(equipment.width * placed.scaleX).toFixed(1)}' x{' '}
                      {(equipment.height * placed.scaleY).toFixed(1)}'
                    </span>
                    <span className="item-position">{formatPosition(placed)}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}

      <div className="export-section">
        <button className="export-button" onClick={onExport}>
          Export Layout
        </button>
      </div>
    </div>
  );
}
