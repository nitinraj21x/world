import React, { useState, useEffect } from 'react';
import { getFlagImagePath, getLandscapeImagePaths } from '../utils/imageUtils';

const CountryImageGallery = ({ countryName }) => {
  const [images, setImages] = useState({
    flag: null,
    landscapes: []
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadImages = () => {
      const flagPath = getFlagImagePath(countryName);
      const landscapePaths = getLandscapeImagePaths(countryName);
      
      setImages({
        flag: flagPath,
        landscapes: landscapePaths
      });
      setLoading(false);
    };

    if (countryName) {
      loadImages();
    }
  }, [countryName]);

  if (loading) {
    return <div className="text-center p-4">Loading images...</div>;
  }

  return (
    <div className="country-image-gallery p-4">
      <h2 className="text-2xl font-bold mb-4">{countryName}</h2>
      
      {/* Flag Section */}
      <div className="flag-section mb-6">
        <h3 className="text-lg font-semibold mb-2">Flag</h3>
        <div className="flag-container">
          <img
            src={images.flag}
            alt={`Flag of ${countryName}`}
            className="w-32 h-auto border border-gray-300 rounded shadow-md"
            onError={(e) => {
              e.target.style.display = 'none';
            }}
          />
        </div>
      </div>

      {/* Landscapes Section */}
      <div className="landscapes-section">
        <h3 className="text-lg font-semibold mb-2">Landscapes</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {images.landscapes.map((landscapePath, index) => (
            <div key={index} className="landscape-item">
              <img
                src={landscapePath}
                alt={`${countryName} landscape ${index + 1}`}
                className="w-full h-48 object-cover rounded-lg shadow-md hover:shadow-lg transition-shadow"
                onError={(e) => {
                  e.target.style.display = 'none';
                }}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default CountryImageGallery;