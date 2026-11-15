import React, { createContext, useContext, useState, useEffect } from 'react';

interface CompareContextType {
  selectedIds: number[];
  addToCompare: (id: number) => void;
  addCar: (id: number) => void;
  removeFromCompare: (id: number) => void;
  removeCar: (id: number) => void;
  toggleCompare: (id: number) => void;
  clearCompare: () => void;
  isInCompare: (id: number) => boolean;
}

const CompareContext = createContext<CompareContextType | undefined>(undefined);

export const CompareProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [selectedIds, setSelectedIds] = useState<number[]>(() => {
    try {
      const saved = localStorage.getItem('kabuyo_compare_ids');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('kabuyo_compare_ids', JSON.stringify(selectedIds));
    } catch {
      // storage unavailable
    }
  }, [selectedIds]);

  const addToCompare = (id: number) => {
    if (selectedIds.includes(id)) return;
    if (selectedIds.length >= 4) {
      setSelectedIds([...selectedIds.slice(1), id]);
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  const removeFromCompare = (id: number) => {
    setSelectedIds(selectedIds.filter((item) => item !== id));
  };

  const toggleCompare = (id: number) => {
    if (selectedIds.includes(id)) {
      removeFromCompare(id);
    } else {
      addToCompare(id);
    }
  };

  const clearCompare = () => setSelectedIds([]);

  const isInCompare = (id: number) => selectedIds.includes(id);

  return (
    <CompareContext.Provider
      value={{
        selectedIds,
        addToCompare,
        addCar: addToCompare,
        removeFromCompare,
        removeCar: removeFromCompare,
        toggleCompare,
        clearCompare,
        isInCompare,
      }}
    >
      {children}
    </CompareContext.Provider>
  );
};

export const useCompare = () => {
  const context = useContext(CompareContext);
  if (!context) {
    throw new Error('useCompare must be used within a CompareProvider');
  }
  return context;
};

