import React from 'react';
import countryData from './country.json';

// Helper function to normalize country names for matching
const normalizeCountryName = (name) => {
  if (!name) return '';
  const aliases = new Map([
    ['czech republic', 'czechia'], ['cape verde', 'cabo verde'],
    ["ivory coast", "cote d'ivoire"], ['north korea', 'korea (democratic people\'s republic of)'],
    ['south korea', 'korea (republic of)'], ['vatican city', 'holy see'],
    ['são tome and príncipe', 'sao tome and principe'], ['timor-leste', 'timor-leste'],
    ['united states', 'united states of america'], ['palestine', 'palestine'],
    ['russia', 'russia']
  ]);
  
  const base = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const simple = base.replace(/[^a-z0-9]+/g, ' ').replace(/\s+/g, ' ').trim();
  return aliases.get(simple) || simple;
};

// Helper function to determine text color based on background brightness
const getTextColor = (hexColor) => {
  if (!hexColor || hexColor === '#FFFFFF') return '#000000';
  if (hexColor === '#000000') return '#FFFFFF';
  
  const r = parseInt(hexColor.slice(1, 3), 16);
  const g = parseInt(hexColor.slice(3, 5), 16);
  const b = parseInt(hexColor.slice(5, 7), 16);
  const brightness = (r * 299 + g * 587 + b * 114) / 1000;
  
  return brightness > 128 ? '#000000' : '#FFFFFF';
};

// Helper function to get country flag color
const getCountryFlagColor = (countryName) => {
  const normalizedName = normalizeCountryName(countryName);
  
  // Search through all continents for the country
  for (const continent of countryData) {
    const country = continent.Country?.find(c => 
      normalizeCountryName(c.Name) === normalizedName
    );
    
    if (country?.Flag?.flagColors?.[0]) {
      return country.Flag.flagColors[0];
    }
  }
  
  return '#22d3ee'; // Fallback color
};

// Helper function to get country flag URL
const getCountryFlagURL = (countryName) => {
  const normalizedName = normalizeCountryName(countryName);
  
  // Search through all continents for the country
  for (const continent of countryData) {
    const country = continent.Country?.find(c => 
      normalizeCountryName(c.Name) === normalizedName
    );
    
    if (country?.Flag?.flagURL) {
      return country.Flag.flagURL;
    }
  }
  
  return null;
};

const CFlag = ({ countryName, isSelected = false, onClick }) => {
  const flagColor = getCountryFlagColor(countryName);
  const flagURL = getCountryFlagURL(countryName);
  const textColor = getTextColor(flagColor);
  
  const handleClick = () => {
    if (onClick) {
      onClick();
    }
    
    // Update right panel background when country is selected
    const rightPanel = document.getElementById('panel-right');
    if (rightPanel) {
      rightPanel.style.setProperty('--panel-bg-color', `${flagColor}15`);
    }
  };

  return (
    <button
      className={`w-full px-4 py-3 text-left rounded-lg transition-all duration-200 hover:scale-[1.02] hover:shadow-md flex items-center gap-3 ${
        isSelected ? 'ring-2 ring-opacity-50 shadow-lg' : 'hover:shadow-sm'
      }`}
      style={{
        backgroundColor: flagColor,
        color: textColor,
        borderColor: isSelected ? flagColor : 'transparent',
        borderWidth: isSelected ? '2px' : '1px',
        boxShadow: isSelected ? `0 4px 12px ${flagColor}40` : undefined
      }}
      onClick={handleClick}
    >
      {flagURL && (
        <img 
          src={flagURL} 
          alt={`${countryName} flag`} 
          className="w-8 h-6 object-cover rounded border border-gray-300"
        />
      )}
      {countryName}
    </button>
  );
};

export default CFlag;