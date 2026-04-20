// Utility functions for handling country images

/**
 * Get the flag image path for a country
 * @param {string} countryName - The name of the country
 * @returns {string} - The path to the flag image
 */
export const getFlagImagePath = (countryName) => {
  const sanitizedName = countryName.replace(/[^a-z0-9]/gi, '_').toLowerCase();
  return `/images/flags/${sanitizedName}.png`;
};

/**
 * Get the landscape image paths for a country
 * @param {string} countryName - The name of the country
 * @returns {string[]} - Array of paths to landscape images
 */
export const getLandscapeImagePaths = (countryName) => {
  const sanitizedName = countryName.replace(/[^a-z0-9]/gi, '_').toLowerCase();
  return [
    `/images/landscape/${sanitizedName}_1.jpg`,
    `/images/landscape/${sanitizedName}_2.jpg`
  ];
};

/**
 * Check if an image exists by trying to load it
 * @param {string} imagePath - The path to the image
 * @returns {Promise<boolean>} - Promise that resolves to true if image exists
 */
export const imageExists = (imagePath) => {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(true);
    img.onerror = () => resolve(false);
    img.src = imagePath;
  });
};

/**
 * Get all available images for a country
 * @param {string} countryName - The name of the country
 * @returns {Promise<Object>} - Object containing flag and landscape image paths
 */
export const getCountryImages = async (countryName) => {
  const flagPath = getFlagImagePath(countryName);
  const landscapePaths = getLandscapeImagePaths(countryName);
  
  const [flagExists, landscape1Exists, landscape2Exists] = await Promise.all([
    imageExists(flagPath),
    imageExists(landscapePaths[0]),
    imageExists(landscapePaths[1])
  ]);
  
  return {
    flag: flagExists ? flagPath : null,
    landscapes: [
      landscape1Exists ? landscapePaths[0] : null,
      landscape2Exists ? landscapePaths[1] : null
    ].filter(Boolean)
  };
};