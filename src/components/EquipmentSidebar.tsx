import { useState } from 'react';
import type { Equipment, EquipmentCategory } from '../types';
import { equipmentLibrary, categoryLabels, categoryColors } from '../data/equipment';

interface EquipmentSidebarProps {
  onAddEquipment: (equipment: Equipment) => void;
}

export function EquipmentSidebar({ onAddEquipment }: EquipmentSidebarProps) {
  const [selectedCategory, setSelectedCategory] = useState<EquipmentCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const categories: (EquipmentCategory | 'all')[] = [
    'all',
    'strength',
    'cardio',
    'storage',
    'flooring',
    'accessories',
  ];

  const filteredEquipment = equipmentLibrary.filter((eq) => {
    const matchesCategory = selectedCategory === 'all' || eq.category === selectedCategory;
    const matchesSearch = eq.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="equipment-sidebar">
      <h2>Equipment Library</h2>

      <input
        type="text"
        placeholder="Search equipment..."
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        className="search-input"
      />

      <div className="category-tabs">
        {categories.map((cat) => (
          <button
            key={cat}
            className={`category-tab ${selectedCategory === cat ? 'active' : ''}`}
            onClick={() => setSelectedCategory(cat)}
            style={{
              borderColor: cat !== 'all' ? categoryColors[cat] : undefined,
              backgroundColor: selectedCategory === cat && cat !== 'all' ? categoryColors[cat] : undefined,
            }}
          >
            {cat === 'all' ? 'All' : categoryLabels[cat]}
          </button>
        ))}
      </div>

      <div className="equipment-list">
        {filteredEquipment.map((equipment) => (
          <div
            key={equipment.id}
            className="equipment-card"
            onClick={() => onAddEquipment(equipment)}
            draggable
            onDragStart={(e) => {
              e.dataTransfer.setData('equipment', JSON.stringify(equipment));
            }}
          >
            <div
              className="equipment-preview"
              style={{ backgroundColor: equipment.color }}
            >
              <span className="equipment-icon">{equipment.icon}</span>
            </div>
            <div className="equipment-info">
              <span className="equipment-name">{equipment.name}</span>
              <span className="equipment-size">
                {equipment.width}' x {equipment.height}'
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
