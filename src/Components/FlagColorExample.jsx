import React, { useEffect } from 'react';
import { applyFlagColors, removeFlagColors, getCountryFlagData } from '../utils/flagColorUtils';
import countryData from './Earth/country.json';

const FlagColorExample = ({ selectedCountry }) => {
  useEffect(() => {
    if (selectedCountry) {
      const { flagColors, orientation } = getCountryFlagData(selectedCountry, countryData);
      
      // Apply flag colors to different elements
      applyFlagColors(['.country-title'], 'text', flagColors, orientation);
      applyFlagColors(['.country-background'], 'background', flagColors, orientation);
      applyFlagColors(['.country-border'], 'border', flagColors, orientation);
    }
    
    return () => {
      removeFlagColors();
    };
  }, [selectedCountry]);

  if (!selectedCountry) {
    return <div className="p-4">Select a country to see flag colors applied</div>;
  }

  return (
    <div className="p-6 space-y-4">
      <h1 className="country-title text-3xl font-bold">
        {selectedCountry}
      </h1>
      
      <div className="country-background p-4 rounded-lg text-white">
        <p>Background with flag colors</p>
      </div>
      
      <div className="country-border p-4 rounded-lg">
        <p>Border with flag colors</p>
      </div>
      
      <div className="grid grid-cols-3 gap-4 mt-4">
        <button 
          className="country-background p-3 rounded text-white hover:opacity-80"
          onClick={() => console.log('Button with flag background')}
        >
          Flag Background
        </button>
        
        <button 
          className="country-border p-3 rounded hover:opacity-80"
          onClick={() => console.log('Button with flag border')}
        >
          Flag Border
        </button>
        
        <div className="p-3 rounded bg-gray-100">
          <span className="country-title font-semibold">Flag Text</span>
        </div>
      </div>
    </div>
  );
};

export default FlagColorExample;