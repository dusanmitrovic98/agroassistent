import { useState, useEffect, useRef } from 'react';
import { Field } from '../types';
import { useApp } from '../context/AppContext';

export const useFields = () => {
  const { addNotification, t } = useApp();
  const [fields, setFields] = useState<Field[]>(() => {
    const saved = localStorage.getItem('mile_fields');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error("Failed to parse fields", e);
      }
    }
    return [];
  });
  const fieldsRef = useRef<Field[]>(fields);

  useEffect(() => {
    fieldsRef.current = fields;
    localStorage.setItem('mile_fields', JSON.stringify(fields));
  }, [fields]);

  const addField = async (newField: Omit<Field, 'id'>) => {
    const field: Field = {
      ...newField,
      id: crypto.randomUUID(),
      status: newField.status || 'idle',
      activities: newField.activities || []
    };
    
    // Optimistic update
    setFields(prev => [...prev, field]);
    addNotification(t('fieldAddedSuccess').replace('{name}', field.name), "success");
    
    // Fetch elevation asynchronously
    try {
      const res = await fetch(`https://api.open-meteo.com/v1/elevation?latitude=${field.latitude}&longitude=${field.longitude}`);
      const data = await res.json();
      if (data.elevation && data.elevation.length > 0) {
        setFields(prev => prev.map(f => f.id === field.id ? { ...f, elevation: data.elevation[0] } : f));
      }
    } catch (err) {
      console.error("Failed to fetch elevation", err);
    }
    
    return field;
  };

  const updateField = (id: string, updates: Partial<Field>) => {
    setFields(prev => prev.map(f => f.id === id ? { ...f, ...updates } : f));
    const field = fields.find(f => f.id === id);
    if (field) {
      addNotification(t('fieldUpdatedSuccess').replace('{name}', updates.name || field.name), "success");
    }
  };

  const deleteField = (id: string) => {
    const field = fields.find(f => f.id === id);
    setFields(prev => prev.filter(f => f.id !== id));
    if (field) {
      addNotification(t('fieldDeletedSuccess').replace('{name}', field.name), "success");
    }
  };

  const clearAllFields = () => {
    setFields([]);
    addNotification(t('allFieldsDeleted'), "success");
  };

  return {
    fields,
    fieldsRef,
    setFields,
    addField,
    updateField,
    deleteField,
    clearAllFields
  };
};
