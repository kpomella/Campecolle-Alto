import { InspectionItemReading } from '../types';

export const DEFAULT_INFRASTRUCTURE_ITEMS: Omit<InspectionItemReading, 'status' | 'reading' | 'notes' | 'photoUrls'>[] = [
  {
    id: 'propane_tank',
    label: '1. Propane Tank System',
    labelIt: '1. Serbatoio GPL',
    criteria: 'Check main tank gauge reading (%) and valve seal',
  },
  {
    id: 'water_meter',
    label: '2. Communal Water Meter',
    labelIt: '2. Contatore Idrico Condominiale',
    criteria: 'Water consumption reading (m³) and flow check',
  },
  {
    id: 'water_tank_autoclave',
    label: '3. Water Tank & Autoclave',
    labelIt: '3. Cisterna & Autoclave',
    criteria: 'Water clarity, pump pressure & autoclave check',
  },
  {
    id: 'septic_drainage',
    label: '4. Septic Tank & Drainage',
    labelIt: '4. Fossa Settica & Scarichi',
    criteria: 'Sludge level, overflow lines & drainage flow',
  },
  {
    id: 'driveway_lights',
    label: '5. Driveway & Parking Lights',
    labelIt: '5. Illuminazione Viale & Parcheggio',
    criteria: 'Check external pole fixtures & timers/photocells',
  },
  {
    id: 'security_cameras',
    label: '6. Security Camera System',
    labelIt: '6. Sistema Telecamere Sicurezza',
    criteria: 'Verify recording status, clean lenses & field of view',
  },
  {
    id: 'retaining_walls',
    label: '7. Retaining Walls & Grounds',
    labelIt: '7. Muri di Contenimento & Terreno',
    criteria: 'Check structural stability, soil movement & weep holes',
  },
  {
    id: 'front_gate',
    label: '8. Front Gate & Perimeter Fence',
    labelIt: '8. Cancello Automatico & Recinzione',
    criteria: 'Motorized gate operation, photocells & fence security',
  },
  {
    id: 'external_units',
    label: '9. External Unit Integrity (1–14)',
    labelIt: '9. Integrità Esterna Unità (1–14)',
    criteria: 'Visual check of roofs, shutters, storm damage & doors',
  },
  {
    id: 'post_storm',
    label: '10. Post-Storm Walkthrough Protocol',
    labelIt: '10. Controllo Post-Temporale (24–48h)',
    criteria: 'Walkthrough within 24–48h of storm: roof tiles, limbs, pumps',
  },
  {
    id: 'utility_enclosures',
    label: '11. Utility Enclosures & Keys',
    labelIt: '11. Locali Tecnici & Chiavi',
    criteria: 'Verify pump house, gas, and electric cabinets locked',
  },
  {
    id: 'road_gutters',
    label: '12. Shallow Road Drainage Gutters',
    labelIt: '12. Canalette Stradali di Scolo',
    criteria: 'Check shallow roadside gutters clear of gravel & leaves',
  },
];

export const DEFAULT_POOL_ITEMS: Omit<InspectionItemReading, 'status' | 'reading' | 'notes' | 'photoUrls'>[] = [
  {
    id: 'pool_chemistry',
    label: '1. Pool Water Chemistry',
    labelIt: '1. Chimica Acqua Piscina',
    criteria: 'pH reading (7.2–7.6), free chlorine (1.0–1.5 ppm), water clarity',
  },
  {
    id: 'pool_filtration',
    label: '2. Filtration & Plant Room',
    labelIt: '2. Filtrazione & Locale Impianti',
    criteria: 'Pump pressure normal, skimmer baskets clean, sand filter backwashed',
  },
  {
    id: 'pool_heating',
    label: '3. Water Heating System (26°C)',
    labelIt: '3. Riscaldamento Acqua (26°C)',
    criteria: 'Heater operating at 26°C target, intake clear, controls secured',
  },
  {
    id: 'pool_deck',
    label: '4. Pool Deck & Surroundings',
    labelIt: '4. Bordo Piscina & Doccia',
    criteria: 'Deck swept, power-washed, shower & drainage working properly',
  },
  {
    id: 'pool_furniture',
    label: '5. Furniture, Umbrellas & Storage',
    labelIt: '5. Lettini, Ombrelloni & Deposito',
    criteria: 'Sunbeds clean (no stains), tied umbrellas, stackable beds stowed',
  },
  {
    id: 'pool_safety',
    label: '6. Physical Safety Equipment Audit',
    labelIt: '6. Verifica Dotazioni di Sicurezza',
    criteria: 'Life ring mounted with 15m line, First Aid Kit stocked, signage legible',
  },
];
