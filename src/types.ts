export interface Equipment {
  id: string;
  name: string;
  category: EquipmentCategory;
  width: number;  // in feet
  height: number; // in feet
  color: string;
  icon: string;
}

export type EquipmentCategory =
  | 'strength'
  | 'cardio'
  | 'storage'
  | 'flooring'
  | 'accessories';

export interface PlacedEquipment {
  id: string;
  equipmentId: string;
  x: number;
  y: number;
  rotation: number;
  scaleX: number;
  scaleY: number;
}

export interface GymLayout {
  id: string;
  name: string;
  floorPlanUrl: string | null;
  placedEquipment: PlacedEquipment[];
  canvasWidth: number;
  canvasHeight: number;
  pixelsPerFoot: number;
}
