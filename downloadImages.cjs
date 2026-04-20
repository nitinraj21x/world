const fs = require('fs');
const https = require('https');
const path = require('path');
const countryData = require('./src/Components/Earth/country.json');

// Create directories if they don't exist
const flagsDir = path.join(__dirname, 'public', 'images', 'flags');
const landscapeDir = path.join(__dirname, 'public', 'images', 'landscape');

if (!fs.existsSync(flagsDir)) fs.mkdirSync(flagsDir, { recursive: true });
if (!fs.existsSync(landscapeDir)) fs.mkdirSync(landscapeDir, { recursive: true });

// Function to download image
const downloadImage = (url, filepath) => {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(filepath);
    https.get(url, (response) => {
      if (response.statusCode === 200) {
        response.pipe(file);
        file.on('finish', () => {
          file.close();
          resolve(filepath);
        });
      } else if (response.statusCode === 301 || response.statusCode === 302) {
        // Handle redirects
        file.close();
        fs.unlink(filepath, () => {});
        downloadImage(response.headers.location, filepath).then(resolve).catch(reject);
      } else {
        file.close();
        fs.unlink(filepath, () => {});
        reject(new Error(`Failed to download ${url}: ${response.statusCode}`));
      }
    }).on('error', (err) => {
      file.close();
      fs.unlink(filepath, () => {});
      reject(err);
    });
  });
};

// Function to sanitize filename
const sanitizeFilename = (name) => {
  return name.replace(/[^a-z0-9]/gi, '_').toLowerCase();
};

// Country code mapping for flags
const countryCodeMap = {
  'afghanistan': 'af', 'albania': 'al', 'algeria': 'dz', 'andorra': 'ad', 'angola': 'ao',
  'antigua_and_barbuda': 'ag', 'argentina': 'ar', 'armenia': 'am', 'australia': 'au', 'austria': 'at',
  'azerbaijan': 'az', 'bahamas': 'bs', 'bahrain': 'bh', 'bangladesh': 'bd', 'barbados': 'bb',
  'belarus': 'by', 'belgium': 'be', 'belize': 'bz', 'benin': 'bj', 'bhutan': 'bt',
  'bolivia': 'bo', 'bosnia_and_herzegovina': 'ba', 'botswana': 'bw', 'brazil': 'br', 'brunei': 'bn',
  'bulgaria': 'bg', 'burkina_faso': 'bf', 'burundi': 'bi', 'cambodia': 'kh', 'cameroon': 'cm',
  'canada': 'ca', 'cape_verde': 'cv', 'central_african_republic': 'cf', 'chad': 'td', 'chile': 'cl',
  'china': 'cn', 'colombia': 'co', 'comoros': 'km', 'democratic_republic_of_the_congo': 'cd', 'republic_of_the_congo': 'cg',
  'costa_rica': 'cr', 'c_te_d_ivoire': 'ci', 'croatia': 'hr', 'cuba': 'cu', 'cyprus': 'cy',
  'czech_republic': 'cz', 'denmark': 'dk', 'djibouti': 'dj', 'dominica': 'dm', 'dominican_republic': 'do',
  'ecuador': 'ec', 'egypt': 'eg', 'el_salvador': 'sv', 'equatorial_guinea': 'gq', 'eritrea': 'er',
  'estonia': 'ee', 'eswatini': 'sz', 'ethiopia': 'et', 'fiji': 'fj', 'finland': 'fi',
  'france': 'fr', 'gabon': 'ga', 'gambia': 'gm', 'georgia': 'ge', 'germany': 'de',
  'ghana': 'gh', 'greece': 'gr', 'grenada': 'gd', 'guatemala': 'gt', 'guinea': 'gn',
  'guinea_bissau': 'gw', 'guyana': 'gy', 'haiti': 'ht', 'honduras': 'hn', 'hungary': 'hu',
  'iceland': 'is', 'india': 'in', 'indonesia': 'id', 'iran': 'ir', 'iraq': 'iq',
  'ireland': 'ie', 'israel': 'il', 'italy': 'it', 'jamaica': 'jm', 'japan': 'jp',
  'jordan': 'jo', 'kazakhstan': 'kz', 'kenya': 'ke', 'kiribati': 'ki', 'north_korea': 'kp',
  'south_korea': 'kr', 'kuwait': 'kw', 'kyrgyzstan': 'kg', 'laos': 'la', 'latvia': 'lv',
  'lebanon': 'lb', 'lesotho': 'ls', 'liberia': 'lr', 'libya': 'ly', 'liechtenstein': 'li',
  'lithuania': 'lt', 'luxembourg': 'lu', 'madagascar': 'mg', 'malawi': 'mw', 'malaysia': 'my',
  'maldives': 'mv', 'mali': 'ml', 'malta': 'mt', 'marshall_islands': 'mh', 'mauritania': 'mr',
  'mauritius': 'mu', 'mexico': 'mx', 'micronesia': 'fm', 'moldova': 'md', 'monaco': 'mc',
  'mongolia': 'mn', 'montenegro': 'me', 'morocco': 'ma', 'mozambique': 'mz', 'myanmar': 'mm',
  'namibia': 'na', 'nauru': 'nr', 'nepal': 'np', 'netherlands': 'nl', 'new_zealand': 'nz',
  'nicaragua': 'ni', 'niger': 'ne', 'nigeria': 'ng', 'north_macedonia': 'mk', 'norway': 'no',
  'oman': 'om', 'pakistan': 'pk', 'palau': 'pw', 'palestine': 'ps', 'panama': 'pa',
  'papua_new_guinea': 'pg', 'paraguay': 'py', 'peru': 'pe', 'philippines': 'ph', 'poland': 'pl',
  'portugal': 'pt', 'qatar': 'qa', 'romania': 'ro', 'russia': 'ru', 'rwanda': 'rw',
  'saint_kitts_and_nevis': 'kn', 'saint_lucia': 'lc', 'saint_vincent_and_the_grenadines': 'vc', 'samoa': 'ws', 'san_marino': 'sm',
  's_o_tom__and_pr_ncipe': 'st', 'saudi_arabia': 'sa', 'senegal': 'sn', 'serbia': 'rs', 'seychelles': 'sc',
  'sierra_leone': 'sl', 'singapore': 'sg', 'slovakia': 'sk', 'slovenia': 'si', 'solomon_islands': 'sb',
  'somalia': 'so', 'south_africa': 'za', 'south_sudan': 'ss', 'spain': 'es', 'sri_lanka': 'lk',
  'sudan': 'sd', 'suriname': 'sr', 'sweden': 'se', 'switzerland': 'ch', 'syria': 'sy',
  'tajikistan': 'tj', 'tanzania': 'tz', 'thailand': 'th', 'timor_leste': 'tl', 'togo': 'tg',
  'tonga': 'to', 'trinidad_and_tobago': 'tt', 'tunisia': 'tn', 'turkey': 'tr', 'turkmenistan': 'tm',
  'tuvalu': 'tv', 'uganda': 'ug', 'ukraine': 'ua', 'united_arab_emirates': 'ae', 'united_kingdom': 'gb',
  'united_states': 'us', 'uruguay': 'uy', 'uzbekistan': 'uz', 'vanuatu': 'vu', 'vatican_city': 'va',
  'venezuela': 've', 'vietnam': 'vn', 'yemen': 'ye', 'zambia': 'zm', 'zimbabwe': 'zw'
};

// Function to get flag URL from REST Countries API
const getFlagUrl = (countryName) => {
  const sanitized = sanitizeFilename(countryName);
  const countryCode = countryCodeMap[sanitized];
  if (countryCode) {
    return `https://flagcdn.com/w320/${countryCode}.png`;
  }
  return null;
};

// Function to get landscape URLs from Picsum (placeholder images)
const getLandscapeUrls = (countryName) => {
  // Using Lorem Picsum for placeholder landscape images
  const seed1 = countryName.replace(/\s+/g, '').toLowerCase() + '1';
  const seed2 = countryName.replace(/\s+/g, '').toLowerCase() + '2';
  
  return [
    `https://picsum.photos/seed/${seed1}/800/600`,
    `https://picsum.photos/seed/${seed2}/800/600`
  ];
};

// Main download function
async function downloadCountryImages() {
  let totalDownloaded = 0;
  let totalFailed = 0;
  let processedCount = 0;

  // Count total countries
  const totalCountries = countryData.reduce((sum, continent) => sum + continent.Country.length, 0);

  for (const continent of countryData) {
    console.log(`\n--- Processing ${continent.Continent} ---`);
    
    for (const country of continent.Country) {
      const countryName = country.Name;
      const sanitizedName = sanitizeFilename(countryName);
      processedCount++;
      
      console.log(`\n[${processedCount}/${totalCountries}] Downloading images for ${countryName}...`);
      
      try {
        // Download flag
        const flagUrl = getFlagUrl(countryName);
        if (flagUrl) {
          const flagPath = path.join(flagsDir, `${sanitizedName}.png`);
          
          try {
            await downloadImage(flagUrl, flagPath);
            console.log(`✓ Flag downloaded: ${sanitizedName}.png`);
            totalDownloaded++;
          } catch (error) {
            console.log(`✗ Flag failed: ${countryName} - ${error.message}`);
            totalFailed++;
          }
        } else {
          console.log(`✗ Flag failed: ${countryName} - No country code mapping found`);
          totalFailed++;
        }
        
        // Download landscape images
        const landscapeUrls = getLandscapeUrls(countryName);
        
        for (let i = 0; i < landscapeUrls.length; i++) {
          const landscapePath = path.join(landscapeDir, `${sanitizedName}_${i + 1}.jpg`);
          
          try {
            await downloadImage(landscapeUrls[i], landscapePath);
            console.log(`✓ Landscape ${i + 1} downloaded: ${sanitizedName}_${i + 1}.jpg`);
            totalDownloaded++;
          } catch (error) {
            console.log(`✗ Landscape ${i + 1} failed: ${countryName} - ${error.message}`);
            totalFailed++;
          }
          
          // Add small delay to avoid overwhelming the server
          await new Promise(resolve => setTimeout(resolve, 500));
        }
        
        // Add delay between countries
        await new Promise(resolve => setTimeout(resolve, 1000));
        
      } catch (error) {
        console.log(`✗ Error processing ${countryName}: ${error.message}`);
        totalFailed++;
      }
    }
  }
  
  console.log(`\n--- Download Summary ---`);
  console.log(`Total images downloaded: ${totalDownloaded}`);
  console.log(`Total images failed: ${totalFailed}`);
  console.log(`Images saved to:`);
  console.log(`- Flags: ${flagsDir}`);
  console.log(`- Landscapes: ${landscapeDir}`);
}

// Start the download process
console.log('Starting image download process...');
console.log('This may take a while as we download images for all countries.');
downloadCountryImages().catch(console.error);