import { useApp } from '../context/AppContext';
import { Field } from '../types';

export const useToolHandlers = (fieldsRef: React.MutableRefObject<Field[]>, setFields: React.Dispatch<React.SetStateAction<Field[]>>) => {
  const { language, t, setLocation, setExecutingTool } = useApp();

  const handleFunctionCall = async (call: any) => {
    const { name, args } = call;
    setExecutingTool(name);
    
    try {
      if (name === "get_location") {
        try {
          const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 10000 });
          });
          const loc = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
          setLocation(loc);
          return { 
            status: "success", 
            location: loc, 
            message: language === 'sr' ? `Korisnik se nalazi na koordinatama: ${loc.latitude}, ${loc.longitude}.` : `User is at coordinates: ${loc.latitude}, ${loc.longitude}.`
          };
        } catch (err: any) {
          console.error("Geolocation error:", err.message || err, "Code:", err.code);
          let errorMsg = t('locationDenied');
          if (err.code === 1) errorMsg = language === 'sr' ? "Korisnik je odbio pristup lokaciji (Permission Denied)." : "User denied location access (Permission Denied).";
          else if (err.code === 2) errorMsg = language === 'sr' ? "Lokacija nije dostupna (Position Unavailable)." : "Location unavailable (Position Unavailable).";
          else if (err.code === 3) errorMsg = language === 'sr' ? "Vreme za dobijanje lokacije je isteklo (Timeout)." : "Location request timed out (Timeout).";
          
          return { 
            status: "error", 
            message: errorMsg + (language === 'sr' ? " Zamoli korisnika da ti kaže ime mesta (grad, opština) kako bi mogao da koristiš alat 'search_location'." : " Ask the user for the place name (city, municipality) to use the 'search_location' tool.")
          };
        }
      }

      if (name === "get_weather") {
        try {
          const { latitude, longitude } = args;
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 10000);
          const response = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,rain,showers,snowfall,weather_code,cloud_cover,pressure_msl,surface_pressure,wind_speed_10m,wind_direction_10m,wind_gusts_10m&hourly=temperature_2m,relative_humidity_2m,precipitation_probability,precipitation,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_sum,precipitation_probability_max&timezone=auto`, { signal: controller.signal });
          clearTimeout(timeoutId);
          const data = await response.json();
          return { status: "success", weather: data };
        } catch (err) {
          return { status: "error", message: t('weatherError') };
        }
      }

      if (name === "search_location") {
        try {
          const { query } = args;
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 10000);
          const response = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=5&language=sr&format=json`, { signal: controller.signal });
          clearTimeout(timeoutId);
          const data = await response.json();
          if (data.results && data.results.length > 0) {
            return { status: "success", results: data.results };
          } else {
            return { status: "error", message: t('locationNotFound') };
          }
        } catch (err) {
          return { status: "error", message: t('locationSearchError') };
        }
      }

      if (name === "get_fuel_prices") {
        try {
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 10000);
          const response = await fetch('https://www.cenagoriva.com/api/prices', { signal: controller.signal });
          clearTimeout(timeoutId);
          if (!response.ok) throw new Error('API request failed');
          const data = await response.json();
          return { status: "success", prices: data };
        } catch (err) {
          return {
            status: "error",
            message: language === 'sr' ? "Podaci o cenama goriva trenutno nisu dostupni." : "Fuel price data is currently unavailable."
          };
        }
      }

      if (name === "list_fuel_stations") {
        try {
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 10000);
          const response = await fetch('https://www.cenagoriva.com/api/prices', { signal: controller.signal });
          clearTimeout(timeoutId);
          if (!response.ok) throw new Error('API request failed');
          const data = await response.json();
          
          const stationMap: Record<string, any> = {
            "nis": { slug: "nis", name: "NIS Petrol", logo: "🔴", prices: {} },
            "mol": { slug: "mol", name: "MOL", logo: "🟢", prices: {} },
            "omv": { slug: "omv", name: "OMV", logo: "🔵", prices: {} },
            "eko": { slug: "eko", name: "EKO", logo: "🟡", prices: {} },
            "lukoil": { slug: "lukoil", name: "Lukoil", logo: "🔴", prices: {} },
            "euro_petrol": { slug: "euro_petrol", name: "Euro Petrol", logo: "🔵", prices: {} },
            "knez_petrol": { slug: "knez_petrol", name: "Knez Petrol", logo: "🔴", prices: {} },
            "avia": { slug: "avia", name: "AVIA", logo: "🔴", prices: {} },
            "art_petrol": { slug: "art_petrol", name: "Art Petrol", logo: "⚫", prices: {} },
            "morava_gas": { slug: "morava_gas", name: "Morava Gas", logo: "🔵", prices: {} },
          };

          if (data.prices) {
            for (const [fuelType, fuelData] of Object.entries(data.prices)) {
              if ((fuelData as any).stations) {
                for (const [stationSlug, price] of Object.entries((fuelData as any).stations)) {
                  if (!stationMap[stationSlug]) {
                    stationMap[stationSlug] = { slug: stationSlug, name: stationSlug.replace('_', ' ').toUpperCase(), logo: "⛽", prices: {} };
                  }
                  stationMap[stationSlug].prices[fuelType] = price;
                }
              }
            }
          }

          const stations = Object.values(stationMap).filter(s => Object.keys(s.prices).length > 0);

          return { 
            status: "success", 
            stations: stations,
            lastUpdated: data.lastUpdated
          };
        } catch (err) {
          return {
            status: "error",
            message: language === 'sr' ? "Podaci o benzinskim pumpama trenutno nisu dostupni." : "Fuel station data is currently unavailable."
          };
        }
      }

      if (name === "get_current_time") {
        return {
          status: "success",
          time: new Date().toLocaleTimeString(language === 'sr' ? 'sr-RS' : 'en-US'),
          date: new Date().toLocaleDateString(language === 'sr' ? 'sr-RS' : 'en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
        };
      }

      if (name === "update_field") {
        const { field_id, name: newName, crop: newCrop, area: newArea, notes: newNotes } = args;
        const currentFields = fieldsRef.current;
        const fieldIndex = currentFields.findIndex(f => f.id === field_id);
        if (fieldIndex === -1) return { status: "error", message: t('fieldNotFound') };
        
        const updatedField = { ...currentFields[fieldIndex] };
        if (newName) updatedField.name = newName;
        if (newCrop) updatedField.crop = newCrop;
        if (newArea) updatedField.area = newArea;
        if (newNotes) updatedField.notes = newNotes;
        
        setFields(prev => prev.map(f => f.id === field_id ? updatedField : f));
        
        return { 
          status: "success", 
          message: language === 'sr' ? `Njiva "${updatedField.name}" je uspešno ažurirana.` : `Field "${updatedField.name}" updated successfully.`,
          field: updatedField
        };
      }

      if (name === "get_fields") {
        return { 
          status: "success", 
          fields: fieldsRef.current 
        };
      }

      if (name === "delete_field") {
        const { field_id } = args;
        const currentFields = fieldsRef.current;
        const field = currentFields.find(f => f.id === field_id);
        if (!field) return { status: "error", message: t('fieldNotFound') };
        
        setFields(prev => prev.filter(f => f.id !== field_id));
        
        return { 
          status: "success", 
          message: language === 'sr' ? `Njiva "${field.name}" je uspešno obrisana.` : `Field "${field.name}" deleted successfully.`
        };
      }

      if (name === "add_field") {
        const { name: fName, crop, area, latitude, longitude, notes } = args;
        const newField: Field = {
          id: crypto.randomUUID(),
          name: fName,
          crop,
          area,
          latitude,
          longitude,
          notes
        };
        
        setFields(prev => [...prev, newField]);
        
        return { 
          status: "success", 
          message: language === 'sr' ? `Njiva "${newField.name}" je uspešno dodata.` : `Field "${newField.name}" added successfully.`,
          field: newField
        };
      }

      if (name === "add_field_activity") {
        const { field_id, date, type, description } = args;
        const currentFields = fieldsRef.current;
        const fieldIndex = currentFields.findIndex(f => f.id === field_id);
        if (fieldIndex === -1) return { status: "error", message: t('fieldNotFound') };
        
        const field = currentFields[fieldIndex];
        const newActivity = {
          id: crypto.randomUUID(),
          date,
          type,
          description
        };
        
        const updatedField = {
          ...field,
          activities: [...(field.activities || []), newActivity]
        };
        
        setFields(prev => prev.map(f => f.id === field_id ? updatedField : f));
        
        return { 
          status: "success", 
          message: language === 'sr' ? `Aktivnost uspešno dodata za njivu "${field.name}".` : `Activity added successfully for field "${field.name}".`,
          activity: newActivity
        };
      }

      if (name === "control_loop") {
        const { continueLoop, thought } = args;
        return { status: "success", continueLoop, thought };
      }

      return { status: "error", message: "Unknown tool call" };
    } catch (err) {
      console.error("Tool handler error:", err);
      return { status: "error", message: "Error executing tool" };
    } finally {
      setExecutingTool(null);
    }
  };

  return { handleFunctionCall };
};
