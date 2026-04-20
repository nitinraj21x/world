const fs = require('fs');
const path = require('path');
const countryData = require('./src/Components/Earth/country.json');

const flagsDir = path.join(__dirname, 'public', 'images', 'flags');
const sanitizeFilename = (name) => name.replace(/[^a-z0-9]/gi, '_').toLowerCase();

function checkFlags() {
  let totalCountries = 0;
  let flagsExist = 0;
  let missingFlags = [];

  for (const continent of countryData) {
    for (const country of continent.Country) {
      totalCountries++;
      const sanitizedName = sanitizeFilename(country.Name);
      const flagPath = path.join(flagsDir, `${sanitizedName}.png`);
      
      if (fs.existsSync(flagPath)) {
        flagsExist++;
      } else {
        missingFlags.push(country.Name);
      }
    }
  }

  console.log(`\n=== FLAG CHECK SUMMARY ===`);
  console.log(`Total countries: ${totalCountries}`);
  console.log(`Flags downloaded: ${flagsExist}`);
  console.log(`Missing flags: ${missingFlags.length}`);
  
  if (missingFlags.length > 0) {
    console.log(`\nMissing flags for:`);
    missingFlags.forEach(country => console.log(`  - ${country}`));
  } else {
    console.log(`\n✅ ALL FLAGS DOWNLOADED!`);
  }
}

checkFlags();