/**
 * Apply flag colors as CSS styles to specified class names
 * @param {string[]} classNames - Array of CSS class names (e.g., [".country-title", ".desc-body"])
 * @param {string} target - Where colors apply: "text", "background", or "border"
 * @param {string[]} flagColors - Array of hex color values
 * @param {string} orientation - "horizontal", "vertical", or "complex"
 */
export const applyFlagColors = (classNames, target, flagColors, orientation) => {
  if (!classNames || !flagColors || flagColors.length === 0) return;

  // Generate gradient or single color
  let colorValue;
  if (flagColors.length === 1 || orientation === 'complex') {
    colorValue = flagColors[0];
  } else {
    const direction = orientation === 'horizontal' ? 'to bottom' : 'to right';
    colorValue = `linear-gradient(${direction}, ${flagColors.join(', ')})`;
  }

  // Generate CSS rules based on target
  let cssRules = '';
  
  classNames.forEach(className => {
    switch (target) {
      case 'text':
        if (flagColors.length === 1 || orientation === 'complex') {
          cssRules += `
            ${className} {
              color: ${colorValue};
            }
          `;
        } else {
          cssRules += `
            ${className} {
              background: ${colorValue};
              -webkit-background-clip: text;
              background-clip: text;
              -webkit-text-fill-color: transparent;
              color: transparent;
            }
          `;
        }
        break;
        
      case 'background':
        cssRules += `
          ${className} {
            background: ${colorValue};
          }
        `;
        break;
        
      case 'border':
        if (flagColors.length === 1 || orientation === 'complex') {
          cssRules += `
            ${className} {
              border: 2px solid ${colorValue};
            }
          `;
        } else {
          cssRules += `
            ${className} {
              border: 2px solid;
              border-image: ${colorValue} 1;
            }
          `;
        }
        break;
    }
  });

  // Apply styles to document
  const styleId = `flag-colors-${Date.now()}`;
  let styleElement = document.getElementById(styleId);
  
  if (!styleElement) {
    styleElement = document.createElement('style');
    styleElement.id = styleId;
    document.head.appendChild(styleElement);
  }
  
  styleElement.textContent = cssRules;
};

/**
 * Remove previously applied flag color styles
 */
export const removeFlagColors = () => {
  const styleElements = document.querySelectorAll('style[id^="flag-colors-"]');
  styleElements.forEach(element => element.remove());
};

/**
 * Normalize country names for consistent matching
 * @param {string} name - Country name to normalize
 * @returns {string} - Normalized country name
 */
export const normalizeCountryName = (name) => {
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

/**
 * Get flag colors and orientation for a country
 * @param {string} countryName - Name of the country
 * @param {Array} countryData - Country data array
 * @returns {Object} - {flagColors, orientation}
 */
export const getCountryFlagData = (countryName, countryData) => {
  const normalizedName = normalizeCountryName(countryName);
  
  for (const continent of countryData) {
    const country = continent.Country?.find(c => 
      normalizeCountryName(c.Name) === normalizedName
    );
    
    if (country?.Flag) {
      return {
        flagColors: country.Flag.flagColors || ['#CCCCCC'],
        orientation: country.Flag.orientation || 'complex'
      };
    }
  }
  
  return {
    flagColors: ['#CCCCCC'],
    orientation: 'complex'
  };
};