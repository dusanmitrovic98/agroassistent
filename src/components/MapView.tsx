import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents, LayersControl, WMSTileLayer, FeatureGroup, Polygon, ZoomControl } from 'react-leaflet';
import { EditControl } from 'react-leaflet-draw';
import L from 'leaflet';
import * as turf from '@turf/turf';
import { Search, Loader2, Sprout, Monitor, MapPin, X, Plus, ThermometerSun, Droplets, Mountain, Calculator, BookOpen, StickyNote, Save, Check } from 'lucide-react';
import { Field, FieldStatus, FieldActivity } from '../types';
import { useApp } from '../context/AppContext';
import { cn } from '../lib/utils';
import 'leaflet/dist/leaflet.css';
import 'leaflet-draw/dist/leaflet.draw.css';

// Fix Leaflet icons
const icon = 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png';
const iconShadow = 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({
    iconUrl: icon,
    shadowUrl: iconShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41]
});

L.Marker.prototype.options.icon = DefaultIcon;

interface MapViewProps {
  fields: Field[];
  onAddField: (field: Omit<Field, 'id'>) => void;
  onUpdateField: (id: string, field: Partial<Field>) => void;
  onDeleteField: (id: string) => void;
  onClearAllFields: () => void;
}

const MapController = ({ selectedField, searchCoords }: { selectedField: Field | null, searchCoords: [number, number] | null }) => {
  const map = useMap();
  
  useEffect(() => {
    if (selectedField) {
      map.setView([selectedField.latitude, selectedField.longitude], 15, { animate: true });
    }
  }, [selectedField, map]);

  useEffect(() => {
    if (searchCoords) {
      map.setView(searchCoords, 13, { animate: true });
    }
  }, [searchCoords, map]);

  return null;
};

const MapResizer = () => {
  const map = useMap();
  useEffect(() => {
    setTimeout(() => {
      map.invalidateSize();
    }, 100);
  }, [map]);
  return null;
};

const getStatusColor = (status?: FieldStatus) => {
  if (!status) return '#22c55e';
  switch(status.toLowerCase()) {
    case 'ready': 
    case 'spremno':
      return '#eab308'; // yellow
    case 'planted': 
    case 'posejano':
      return '#8b5cf6'; // purple
    case 'warning': 
    case 'upozorenje':
      return '#ef4444'; // red
    case 'idle':
    case 'u pripremi':
      return '#22c55e'; // green
    default: return '#3b82f6'; // blue for custom
  }
};

const getStatusLabel = (status: FieldStatus | undefined, t: any) => {
  if (!status) return t('statusIdle');
  const s = status.toLowerCase();
  if (s === 'ready' || s === 'spremno') return t('statusReady');
  if (s === 'planted' || s === 'posejano') return t('statusPlanted');
  if (s === 'warning' || s === 'upozorenje') return t('statusWarning');
  if (s === 'idle' || s === 'u pripremi') return t('statusIdle');
  return status;
};

export const MapView = ({ fields, onAddField, onUpdateField, onDeleteField, onClearAllFields }: MapViewProps) => {
  const { t, addNotification } = useApp();
  const [selectedField, setSelectedField] = useState<Field | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [searchCoords, setSearchCoords] = useState<[number, number] | null>(null);
  
  const [isAddFieldModalOpen, setIsAddFieldModalOpen] = useState(false);
  const [isEditFieldModalOpen, setIsEditFieldModalOpen] = useState(false);
  const [isClearAllModalOpen, setIsClearAllModalOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [clearConfirmationText, setClearConfirmationText] = useState("");
  const [newFieldCoords, setNewFieldCoords] = useState<{ lat: number, lng: number, polygon?: [number, number][], area?: number, elevation?: number } | null>(null);
  const [editingField, setEditingField] = useState<Field | null>(null);
  
  const [fieldWeather, setFieldWeather] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'info' | 'calc' | 'diary' | 'notes'>('info');
  const [newActivity, setNewActivity] = useState("");
  const [editingNotes, setEditingNotes] = useState("");
  const [isSavingNotes, setIsSavingNotes] = useState(false);
  const [editingStatus, setEditingStatus] = useState("");
  const [isEditingStatus, setIsEditingStatus] = useState(false);

  useEffect(() => {
    if (selectedField) {
      setEditingNotes(selectedField.notes || "");
      setEditingStatus(selectedField.status || "");
    }
  }, [selectedField]);

  useEffect(() => {
    if (selectedField) {
      fetch(`https://api.open-meteo.com/v1/forecast?latitude=${selectedField.latitude}&longitude=${selectedField.longitude}&current=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,soil_temperature_10cm,soil_moisture_10_to_27cm&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max&timezone=auto`)
        .then(res => res.json())
        .then(data => setFieldWeather(data))
        .catch(console.error);
    } else {
      setFieldWeather(null);
    }
  }, [selectedField]);

  const handleMapSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    
    setIsSearching(true);
    try {
      const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(searchQuery)}&count=1&language=en&format=json`);
      const data = await res.json();
      if (data.results && data.results.length > 0) {
        const { latitude, longitude } = data.results[0];
        setSearchCoords([latitude, longitude]);
      } else {
        addNotification(t('locationNotFound'), "error");
      }
    } catch (err) {
      addNotification(t('searchError'), "error");
    } finally {
      setIsSearching(false);
    }
  };

  const calculateMaterials = (crop: string, area: number) => {
    const c = crop.toLowerCase();
    if (c.includes('pšenica') || c.includes('zito') || c.includes('žito')) {
      return { seed: area * 250, npk: area * 300, yield: area * 6 };
    } else if (c.includes('kukuruz')) {
      return { seed: area * 25, npk: area * 250, yield: area * 9 };
    } else if (c.includes('soja')) {
      return { seed: area * 100, npk: area * 200, yield: area * 3.5 };
    }
    return { seed: area * 100, npk: area * 200, yield: area * 5 }; // default
  };

  const handleAddActivity = (e: React.FormEvent, fieldId: string) => {
    e.preventDefault();
    if (!newActivity.trim()) return;
    
    const field = fields.find(f => f.id === fieldId);
    if (!field) return;

    const activity: FieldActivity = {
      id: crypto.randomUUID(),
      date: new Date().toISOString().split('T')[0],
      type: 'Rad',
      description: newActivity
    };
    
    onUpdateField(field.id, {
      activities: [...(field.activities || []), activity]
    });
    
    setNewActivity("");
  };

  return (
    <div className="flex h-full w-full relative overflow-hidden">
      {/* Sidebar for Fields */}
      <div className={cn(
        "fixed md:relative inset-y-0 left-0 w-80 bg-white border-r border-gray-100 shadow-lg z-[1001] md:z-[1000] h-full transition-transform duration-300 ease-in-out md:translate-x-0 flex flex-col",
        isSidebarOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="p-4 border-b border-gray-100 bg-gray-50 flex justify-between items-center">
          <div>
            <h2 className="font-bold text-[#2d3a1d] text-lg">{t('myFields')}</h2>
            <p className="text-xs text-gray-500 mt-1">{t('clickMapToAdd')}</p>
          </div>
          <div className="flex items-center gap-2">
            {fields.length > 0 && (
              <button 
                onClick={() => setIsClearAllModalOpen(true)}
                className="text-xs bg-red-100 hover:bg-red-200 text-red-700 px-2 py-1 rounded"
              >
                {t('clearAll')}
              </button>
            )}
            <button 
              onClick={() => setIsSidebarOpen(false)}
              className="md:hidden text-gray-400 hover:text-gray-600"
            >
              <X size={20} />
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-2 space-y-2 no-scrollbar">
          {fields.length === 0 ? (
            <div className="text-center p-4 text-sm text-gray-500">
              {t('noFields')}
            </div>
          ) : (
            fields.map(field => (
              <div
                key={field.id}
                onClick={() => {
                  setSelectedField(field);
                  if (window.innerWidth < 768) setIsSidebarOpen(false);
                }}
                className={cn(
                  "w-full text-left p-3 rounded-xl transition-all border cursor-pointer",
                  selectedField?.id === field.id 
                    ? "bg-green-50 border-green-200 shadow-sm" 
                    : "bg-white border-gray-100 hover:border-green-200 hover:bg-gray-50"
                )}
              >
                <div className="flex justify-between items-start">
                  <div className="font-bold text-[#2d3a1d]">{field.name}</div>
                  <div 
                    className="w-3 h-3 rounded-full mt-1" 
                    style={{ backgroundColor: getStatusColor(field.status) }}
                    title={getStatusLabel(field.status, t)}
                  />
                </div>
                <div className="flex items-center gap-3 mt-2 text-xs text-gray-600">
                  <span className="flex items-center gap-1"><Sprout size={12} className="text-green-600"/> {field.crop}</span>
                  <span className="flex items-center gap-1"><Monitor size={12} className="text-blue-600"/> {field.area} ha</span>
                </div>
                <div className="mt-3 flex gap-2">
                  <button 
                    onClick={(e) => { e.stopPropagation(); setEditingField(field); setIsEditFieldModalOpen(true); }}
                    className="text-xs bg-gray-100 hover:bg-gray-200 text-gray-700 px-3 py-1 rounded-lg transition-colors"
                  >
                    {t('edit')}
                  </button>
                  <button 
                    onClick={(e) => { 
                      e.stopPropagation(); 
                      onDeleteField(field.id);
                    }}
                    className="text-xs bg-red-50 hover:bg-red-100 text-red-700 px-3 py-1 rounded-lg transition-colors"
                  >
                    {t('delete')}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Mobile Sidebar Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/20 backdrop-blur-sm z-[1000] md:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      <div className="flex-1 relative h-full">
        {/* Mobile Sidebar Toggle */}
        <button
          onClick={() => setIsSidebarOpen(true)}
          className="absolute bottom-6 left-4 z-[1000] md:hidden bg-white p-3 rounded-full shadow-2xl border border-gray-200 text-[#2d3a1d] hover:bg-gray-50 transition-all flex items-center gap-2 active:scale-95"
        >
          <Sprout size={20} className="text-green-600" />
          <span className="text-sm font-bold pr-1">{t('toggleFields')}</span>
        </button>

        {/* Search Bar Overlay */}
        <div className="absolute top-3 md:top-4 left-14 md:left-1/2 right-4 md:right-auto md:-translate-x-1/2 z-[1000] md:w-full md:max-w-md flex gap-2 transition-all">
          <form onSubmit={handleMapSearch} className="flex-1 flex bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
            <input 
              type="text" 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('searchPlaceholder')}
              className="flex-1 px-3 py-2 md:px-4 md:py-3 text-sm outline-none"
            />
            <button 
              type="submit" 
              disabled={isSearching} 
              className="px-3 md:px-4 bg-gray-50 hover:bg-gray-100 border-l border-gray-200 flex items-center justify-center text-gray-600 transition-colors"
            >
              {isSearching ? <Loader2 size={18} className="animate-spin" /> : <Search size={18} />}
            </button>
          </form>
        </div>

        <MapContainer 
          center={[44.0165, 21.0059]} 
          zoom={7} 
          zoomControl={false}
          className="w-full h-full z-0"
        >
          <ZoomControl position="bottomright" />
          <LayersControl position="bottomright">
            <LayersControl.BaseLayer checked name="Satelit (Esri)">
              <TileLayer
                url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
                attribution='&copy; <a href="https://www.esri.com/">Esri</a>'
              />
            </LayersControl.BaseLayer>
            <LayersControl.BaseLayer name="Ulice (OSM)">
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              />
            </LayersControl.BaseLayer>
          </LayersControl>

          <MapResizer />
          <MapController selectedField={selectedField} searchCoords={searchCoords} />
          
          <FeatureGroup>
            <EditControl
              position='topleft'
              onCreated={(e: any) => {
                const layer = e.layer;
                if (layer instanceof L.Polygon) {
                  const latlngs = layer.getLatLngs()[0] as L.LatLng[];
                  const polygonCoords = latlngs.map(ll => [ll.lat, ll.lng] as [number, number]);
                  // Calculate center for the marker
                  const bounds = layer.getBounds();
                  const center = bounds.getCenter();
                  
                  // Calculate area using turf
                  const turfCoords = latlngs.map(ll => [ll.lng, ll.lat]);
                  turfCoords.push([latlngs[0].lng, latlngs[0].lat]); // Close the polygon
                  const poly = turf.polygon([turfCoords]);
                  const areaSqMeters = turf.area(poly);
                  const areaHectares = Number((areaSqMeters / 10000).toFixed(2));
                  
                  setNewFieldCoords({ lat: center.lat, lng: center.lng, polygon: polygonCoords, area: areaHectares });
                  setIsAddFieldModalOpen(true);
                  
                  // Remove the drawn layer because we will render it from state
                  layer.remove();
                } else if (layer instanceof L.Marker) {
                  const latlng = layer.getLatLng();
                  setNewFieldCoords({ lat: latlng.lat, lng: latlng.lng, polygon: undefined });
                  setIsAddFieldModalOpen(true);
                  layer.remove();
                }
              }}
              draw={{
                rectangle: false,
                circle: false,
                circlemarker: false,
                marker: true,
                polyline: false,
                polygon: {
                  allowIntersection: false,
                  drawError: {
                    color: '#e1e100',
                    message: '<strong>Oh snap!<strong> you can\'t draw that!'
                  },
                  shapeOptions: {
                    color: '#22c55e'
                  }
                }
              }}
            />
          </FeatureGroup>
          
          {fields.map(field => (
            <React.Fragment key={field.id}>
              {field.polygon && (
                <Polygon 
                  positions={field.polygon} 
                  pathOptions={{ color: selectedField?.id === field.id ? '#16a34a' : '#22c55e', weight: 2, fillColor: '#22c55e', fillOpacity: 0.2 }} 
                  eventHandlers={{
                    click: () => setSelectedField(field)
                  }}
                />
              )}
              <Marker 
                position={[field.latitude, field.longitude]}
                eventHandlers={{
                  click: () => setSelectedField(field)
                }}
              >
              <Popup className="custom-popup">
                <div className="p-0 min-w-[280px] max-w-[320px]">
                  <div className="bg-[#2d3a1d] text-white p-3 pr-8 rounded-t-lg flex justify-between items-center relative">
                    <h3 className="font-bold text-lg truncate pr-2">{field.name}</h3>
                    <div 
                      className="px-2 py-1 rounded text-[10px] font-bold whitespace-nowrap shrink-0"
                      style={{ backgroundColor: getStatusColor(field.status) }}
                    >
                      {getStatusLabel(field.status, t)}
                    </div>
                  </div>
                  
                  <div className="flex border-b border-gray-200">
                    <button 
                      onClick={(e) => { e.stopPropagation(); setActiveTab('info'); }}
                      className={cn("flex-1 py-2 text-xs font-bold flex justify-center items-center gap-1", activeTab === 'info' ? "text-green-600 border-b-2 border-green-600" : "text-gray-500")}
                    >
                      <MapPin size={14}/> {t('tabInfo')}
                    </button>
                    <button 
                      onClick={(e) => { e.stopPropagation(); setActiveTab('calc'); }}
                      className={cn("flex-1 py-2 text-xs font-bold flex justify-center items-center gap-1", activeTab === 'calc' ? "text-green-600 border-b-2 border-green-600" : "text-gray-500")}
                    >
                      <Calculator size={14}/> {t('tabCalc')}
                    </button>
                    <button 
                      onClick={(e) => { e.stopPropagation(); setActiveTab('diary'); }}
                      className={cn("flex-1 py-2 text-xs font-bold flex justify-center items-center gap-1", activeTab === 'diary' ? "text-green-600 border-b-2 border-green-600" : "text-gray-500")}
                    >
                      <BookOpen size={14}/> {t('tabDiary')}
                    </button>
                    <button 
                      onClick={(e) => { e.stopPropagation(); setActiveTab('notes'); }}
                      className={cn("flex-1 py-2 text-xs font-bold flex justify-center items-center gap-1", activeTab === 'notes' ? "text-green-600 border-b-2 border-green-600" : "text-gray-500")}
                    >
                      <StickyNote size={14}/> {t('notes')}
                    </button>
                  </div>

                  <div className="p-3 max-h-[300px] overflow-y-auto">
                    {activeTab === 'info' && (
                      <div className="space-y-3">
                        <div className="grid grid-cols-2 gap-2 text-sm">
                          <div className="bg-gray-50 p-2 rounded">
                            <div className="text-gray-500 text-xs flex items-center gap-1"><Sprout size={12}/> {t('crop')}</div>
                            <div className="font-bold">{field.crop}</div>
                          </div>
                          <div className="bg-gray-50 p-2 rounded">
                            <div className="text-gray-500 text-xs flex items-center gap-1"><Monitor size={12}/> {t('areaHa')}</div>
                            <div className="font-bold">{field.area} ha</div>
                          </div>
                          {field.elevation && (
                            <div className="bg-gray-50 p-2 rounded col-span-2">
                              <div className="text-gray-500 text-xs flex items-center gap-1"><Mountain size={12}/> {t('elevation')}</div>
                              <div className="font-bold">{field.elevation} m</div>
                            </div>
                          )}
                        </div>
                        
                        {fieldWeather && fieldWeather.current && (
                          <div className="space-y-2">
                            <div className="bg-blue-50 p-2 rounded border border-blue-100">
                              <h4 className="text-xs font-bold text-blue-800 mb-2 flex items-center gap-1"><ThermometerSun size={12}/> {t('agroMeteoCurrent')}</h4>
                              <div className="grid grid-cols-2 gap-2 text-xs">
                                <div>{t('air')}: <span className="font-bold">{fieldWeather.current.temperature_2m}°C</span></div>
                                <div>{t('soil')}: <span className="font-bold">{fieldWeather.current.soil_temperature_10cm}°C</span></div>
                                <div>{t('soilMoisture')}: <span className="font-bold">{fieldWeather.current.soil_moisture_10_to_27cm} m³/m³</span></div>
                                <div>{t('precipitation')}: <span className="font-bold">{fieldWeather.current.precipitation} mm</span></div>
                              </div>
                            </div>
                            
                            {fieldWeather.daily && (
                              <div className="bg-white p-2 rounded border border-gray-100 shadow-sm">
                                <h4 className="text-xs font-bold text-gray-700 mb-2">{t('forecast3Days')}</h4>
                                <div className="space-y-1">
                                  {[0, 1, 2].map(i => (
                                    <div key={i} className="flex justify-between text-[10px] items-center border-b border-gray-50 last:border-0 pb-1 last:pb-0">
                                      <span className="text-gray-500 w-16">{new Date(fieldWeather.daily.time[i]).toLocaleDateString('sr-RS', { weekday: 'short', day: 'numeric' })}</span>
                                      <span className="font-medium">{fieldWeather.daily.temperature_2m_min[i]}° / {fieldWeather.daily.temperature_2m_max[i]}°</span>
                                      <span className="text-blue-600 flex items-center gap-0.5"><Droplets size={10}/> {fieldWeather.daily.precipitation_probability_max[i]}%</span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                        
                        <div className="pt-2 border-t border-gray-100">
                          <button 
                            onClick={() => { setEditingField(field); setIsEditFieldModalOpen(true); }}
                            className="w-full text-xs bg-gray-100 text-gray-700 px-3 py-2 rounded-lg text-center font-bold hover:bg-gray-200 transition-colors"
                          >
                            {t('edit')}
                          </button>
                        </div>
                      </div>
                    )}

                    {activeTab === 'calc' && (
                      <div className="space-y-3">
                        <div className="text-xs text-gray-600 mb-2">{t('estimatedNeedsFor')} {field.area} ha ({field.crop}):</div>
                        {(() => {
                          const calc = calculateMaterials(field.crop, field.area);
                          return (
                            <div className="space-y-2">
                              <div className="flex justify-between items-center bg-gray-50 p-2 rounded">
                                <span className="text-sm font-medium">{t('seed')}</span>
                                <span className="font-bold text-green-700">{calc.seed.toFixed(0)} kg</span>
                              </div>
                              <div className="flex justify-between items-center bg-gray-50 p-2 rounded">
                                <span className="text-sm font-medium">{t('npkFertilizer')}</span>
                                <span className="font-bold text-blue-700">{calc.npk.toFixed(0)} kg</span>
                              </div>
                              <div className="flex justify-between items-center bg-yellow-50 p-2 rounded border border-yellow-200 mt-2">
                                <span className="text-sm font-medium">{t('expectedYield')}</span>
                                <span className="font-bold text-yellow-700">{calc.yield.toFixed(1)} t</span>
                              </div>
                            </div>
                          );
                        })()}
                      </div>
                    )}

                    {activeTab === 'diary' && (
                      <div className="space-y-3">
                        <form onSubmit={(e) => handleAddActivity(e, field.id)} className="flex gap-2">
                          <input 
                            type="text" 
                            value={newActivity}
                            onChange={(e) => setNewActivity(e.target.value)}
                            placeholder={t('newActivity')} 
                            className="flex-1 border border-gray-200 rounded p-1.5 text-xs outline-none"
                          />
                          <button type="submit" className="bg-green-600 text-white p-1.5 rounded hover:bg-green-700">
                            <Plus size={14}/>
                          </button>
                        </form>
                        <div className="space-y-2">
                          {field.activities && field.activities.length > 0 ? (
                            field.activities.slice().reverse().map(act => (
                              <div key={act.id} className="bg-gray-50 p-2 rounded text-xs border-l-2 border-green-500">
                                <div className="text-gray-500 mb-1">{act.date}</div>
                                <div>{act.description}</div>
                              </div>
                            ))
                          ) : (
                            <div className="text-center text-xs text-gray-500 py-4">{t('noRecordedActivities')}</div>
                          )}
                        </div>
                      </div>
                    )}

                    {activeTab === 'notes' && (
                      <div className="space-y-3">
                        <div className="flex justify-between items-center mb-1">
                          <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">{t('notes')}</label>
                          {editingNotes !== (selectedField.notes || "") && (
                            <button 
                              onClick={() => {
                                onUpdateField(selectedField.id, { notes: editingNotes });
                                setIsSavingNotes(true);
                                setTimeout(() => setIsSavingNotes(false), 2000);
                              }}
                              className="text-[10px] bg-green-600 text-white px-2 py-0.5 rounded flex items-center gap-1"
                            >
                              {isSavingNotes ? <Check size={10}/> : <Save size={10}/>}
                              {isSavingNotes ? t('saved') : t('save')}
                            </button>
                          )}
                        </div>
                        <textarea 
                          value={editingNotes}
                          onChange={(e) => setEditingNotes(e.target.value)}
                          placeholder={t('notesPlaceholder') || 'Unesite beleške...'}
                          className="w-full border border-gray-200 rounded-lg p-2 text-sm outline-none focus:ring-2 focus:ring-green-500/20 min-h-[120px] resize-none bg-gray-50/50"
                        />
                        
                        <div className="pt-2 border-t border-gray-100">
                          <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 block">{t('status')}</label>
                          <div className="flex gap-2">
                            {isEditingStatus ? (
                              <div className="flex-1 flex gap-1">
                                <input 
                                  type="text"
                                  value={editingStatus}
                                  onChange={(e) => setEditingStatus(e.target.value)}
                                  className="flex-1 border border-gray-200 rounded p-1.5 text-xs outline-none"
                                  placeholder="Novi status..."
                                  autoFocus
                                />
                                <button 
                                  onClick={() => {
                                    onUpdateField(selectedField.id, { status: editingStatus });
                                    setIsEditingStatus(false);
                                  }}
                                  className="bg-green-600 text-white p-1.5 rounded"
                                >
                                  <Check size={14}/>
                                </button>
                              </div>
                            ) : (
                              <div className="flex-1 flex justify-between items-center bg-gray-50 p-2 rounded border border-gray-100">
                                <span className="text-xs font-medium">{getStatusLabel(selectedField.status, t)}</span>
                                <button 
                                  onClick={() => setIsEditingStatus(true)}
                                  className="text-[10px] text-green-600 font-bold hover:underline"
                                >
                                  {t('change')}
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </Popup>
            </Marker>
            </React.Fragment>
          ))}
        </MapContainer>
      </div>

      {/* Add Field Modal */}
      {isAddFieldModalOpen && newFieldCoords && (
        <div className="fixed inset-0 z-[2000] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-[#2d3a1d]">{t('addNewField')}</h3>
              <button onClick={() => setIsAddFieldModalOpen(false)} className="text-gray-400 hover:text-gray-600"><X size={24} /></button>
            </div>
            <form onSubmit={(e) => {
              e.preventDefault();
              const formData = new FormData(e.currentTarget);
              onAddField({
                name: formData.get('name') as string,
                crop: formData.get('crop') as string,
                area: parseFloat(formData.get('area') as string),
                status: (formData.get('customStatus') as string) || (formData.get('status') as string),
                latitude: newFieldCoords.lat,
                longitude: newFieldCoords.lng,
                polygon: newFieldCoords.polygon,
                notes: formData.get('notes') as string
              });
              setIsAddFieldModalOpen(false);
            }} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('fieldName')}</label>
                <input name="name" required className="w-full border border-gray-200 rounded-lg p-2.5 outline-none focus:ring-2 focus:ring-green-500/20" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('crop')}</label>
                  <input name="crop" required className="w-full border border-gray-200 rounded-lg p-2.5 outline-none focus:ring-2 focus:ring-green-500/20" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('areaHa')}</label>
                  <input name="area" type="number" step="0.01" defaultValue={newFieldCoords.area || ''} required className="w-full border border-gray-200 rounded-lg p-2.5 outline-none focus:ring-2 focus:ring-green-500/20" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('status')}</label>
                <div className="flex flex-col gap-2">
                  <select name="status" defaultValue="idle" className="w-full border border-gray-200 rounded-lg p-2.5 outline-none focus:ring-2 focus:ring-green-500/20">
                    <option value="idle">{t('statusIdle')}</option>
                    <option value="planted">{t('statusPlanted')}</option>
                    <option value="warning">{t('statusWarning')}</option>
                    <option value="ready">{t('statusReady')}</option>
                  </select>
                  <input 
                    name="customStatus" 
                    placeholder={t('customStatusPlaceholder')} 
                    className="w-full border border-gray-200 rounded-lg p-2.5 outline-none focus:ring-2 focus:ring-green-500/20"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('notes')}</label>
                <textarea name="notes" className="w-full border border-gray-200 rounded-lg p-2.5 outline-none focus:ring-2 focus:ring-green-500/20" rows={3} />
              </div>
              <button type="submit" className="w-full bg-green-600 text-white font-bold py-3 rounded-xl hover:bg-green-700 transition-colors">
                {t('save')}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Edit Field Modal */}
      {isEditFieldModalOpen && editingField && (
        <div className="fixed inset-0 z-[2000] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-[#2d3a1d]">{t('editField')}</h3>
              <button onClick={() => setIsEditFieldModalOpen(false)} className="text-gray-400 hover:text-gray-600"><X size={24} /></button>
            </div>
            <form onSubmit={(e) => {
              e.preventDefault();
              const formData = new FormData(e.currentTarget);
              onUpdateField(editingField.id, {
                name: formData.get('name') as string,
                crop: formData.get('crop') as string,
                area: parseFloat(formData.get('area') as string),
                status: (formData.get('customStatus') as string) || (formData.get('status') as string),
                notes: formData.get('notes') as string
              });
              setIsEditFieldModalOpen(false);
            }} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('fieldName')}</label>
                <input name="name" defaultValue={editingField.name} required className="w-full border border-gray-200 rounded-lg p-2.5 outline-none focus:ring-2 focus:ring-green-500/20" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('crop')}</label>
                  <input name="crop" defaultValue={editingField.crop} required className="w-full border border-gray-200 rounded-lg p-2.5 outline-none focus:ring-2 focus:ring-green-500/20" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('areaHa')}</label>
                  <input name="area" type="number" step="0.1" defaultValue={editingField.area} required className="w-full border border-gray-200 rounded-lg p-2.5 outline-none focus:ring-2 focus:ring-green-500/20" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('status')}</label>
                <div className="flex flex-col gap-2">
                  <select name="status" defaultValue={editingField.status || 'idle'} className="w-full border border-gray-200 rounded-lg p-2.5 outline-none focus:ring-2 focus:ring-green-500/20">
                    <option value="idle">{t('statusIdle')}</option>
                    <option value="planted">{t('statusPlanted')}</option>
                    <option value="warning">{t('statusWarning')}</option>
                    <option value="ready">{t('statusReady')}</option>
                  </select>
                  <input 
                    name="customStatus" 
                    placeholder={t('customStatusPlaceholder')} 
                    className="w-full border border-gray-200 rounded-lg p-2.5 outline-none focus:ring-2 focus:ring-green-500/20"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('notes')}</label>
                <textarea name="notes" defaultValue={editingField.notes} className="w-full border border-gray-200 rounded-lg p-2.5 outline-none focus:ring-2 focus:ring-green-500/20" rows={3} />
              </div>
              <button type="submit" className="w-full bg-green-600 text-white font-bold py-3 rounded-xl hover:bg-green-700 transition-colors">
                {t('saveChanges')}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Clear All Confirmation Modal */}
      {isClearAllModalOpen && (
        <div className="fixed inset-0 z-[2000] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-red-600">{t('deleteAllFields')}</h3>
              <button onClick={() => { setIsClearAllModalOpen(false); setClearConfirmationText(""); }} className="text-gray-400 hover:text-gray-600">
                <X size={24} />
              </button>
            </div>
            <p className="text-gray-600 mb-4" dangerouslySetInnerHTML={{ __html: t('deleteAllConfirmText').replace(/OBRISI|DELETE/g, (match: string) => `<strong>${match}</strong>`) }} />
            <input
              type="text"
              value={clearConfirmationText}
              onChange={(e) => setClearConfirmationText(e.target.value)}
              placeholder={t('typeObrisi')}
              className="w-full border border-gray-200 rounded-lg p-2.5 outline-none focus:ring-2 focus:ring-red-500/20 mb-6"
            />
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => { setIsClearAllModalOpen(false); setClearConfirmationText(""); }}
                className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-xl transition-colors font-medium"
              >
                {t('cancel')}
              </button>
              <button
                onClick={() => {
                  onClearAllFields();
                  setIsClearAllModalOpen(false);
                  setClearConfirmationText("");
                }}
                disabled={clearConfirmationText !== (t('deleteAllConfirmText').includes('DELETE') ? 'DELETE' : 'OBRISI')}
                className="px-4 py-2 bg-red-600 text-white rounded-xl hover:bg-red-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {t('clearAll')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
