const fs = require('fs');
const path = require('path');
const countryData = require('./src/Components/Earth/country.json');

const flagsDir = path.join(__dirname, 'public', 'images', 'flags');
const landscapeDir = path.join(__dirname, 'public', 'images', 'landscape');

const sanitizeFilename = (name) => name.replace(/[^a-z0-9]/gi, '_').toLowerCase();

function checkImages() {
  let totalCountries = 0;
  let missingFlags = [];
  let missingLandscapes = [];
  let completeCountries = 0;

  for (const continent of countryData) {
    for (const country of continent.Country) {
      totalCountries++;
      const sanitizedName = sanitizeFilename(country.Name);
      
      // Check flag
      const flagPath = path.join(flagsDir, `${sanitizedName}.png`);
      const flagExists = fs.existsSync(flagPath);
      
      // Check landscapes
      const landscape1Path = path.join(landscapeDir, `${sanitizedName}_1.jpg`);
      const landscape2Path = path.join(landscapeDir, `${sanitizedName}_2.jpg`);
      const landscape1Exists = fs.existsSync(landscape1Path);
      const landscape2Exists = fs.existsSync(landscape2Path);
      
      if (!flagExists) {
        missingFlags.push(country.Name);
      }
      if (!landscape1Exists) {
        missingLandscapes.push(`${country.Name}_1`);
      }
      if (!landscape2Exists) {
        missingLandscapes.push(`${country.Name}_2`);
      }
      
      if (flagExists && landscape1Exists && landscape2Exists) {
        completeCountries++;
      }
    }
  }

  console.log(`\n=== IMAGE CHECK SUMMARY ===`);
  console.log(`Total countries: ${totalCountries}`);
  console.log(`Complete countries (1 flag + 2 landscapes): ${completeCountries}`);
  console.log(`Missing flags: ${missingFlags.length}`);
  console.log(`Missing landscapes: ${missingLandscapes.length}`);
  
  if (missingFlags.length > 0) {
    console.log(`\nMissing flags for:`);
    missingFlags.forEach(country => console.log(`  - ${country}`));
  }
  
  if (missingLandscapes.length > 0) {
    console.log(`\nMissing landscapes for:`);
    missingLandscapes.forEach(landscape => console.log(`  - ${landscape}`));
  }
  
  if (completeCountries === totalCountries) {
    console.log(`\n✅ ALL IMAGES COMPLETE!`);
  } else {
    console.log(`\n❌ ${totalCountries - completeCountries} countries missing images`);
  }
}

checkImages();