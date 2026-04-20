const fs = require('fs');
const https = require('https');
const path = require('path');
const countryData = require('./src/Components/Earth/country.json');

const flagsDir = path.join(__dirname, 'public', 'images', 'flags');
const landscapeDir = path.join(__dirname, 'public', 'images', 'landscape');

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
      } else {
        file.close();
        fs.unlink(filepath, () => {});
        reject(new Error(`HTTP ${response.statusCode}`));
      }
    }).on('error', (err) => {
      file.close();
      fs.unlink(filepath, () => {});
      reject(err);
    });
  });
};

const sanitizeFilename = (name) => name.replace(/[^a-z0-9]/gi, '_').toLowerCase();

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
  'france': 'fr', 'french_guiana': 'gf', 'gabon': 'ga', 'gambia': 'gm', 'georgia': 'ge', 'germany': 'de',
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

async function downloadMissing() {
  let downloaded = 0;
  
  for (const continent of countryData) {
    for (const country of continent.Country) {
      const sanitizedName = sanitizeFilename(country.Name);
      
      // Check flag
      const flagPath = path.join(flagsDir, `${sanitizedName}.png`);
      if (!fs.existsSync(flagPath)) {
        const countryCode = countryCodeMap[sanitizedName];
        if (countryCode) {
          try {
            await downloadImage(`https://flagcdn.com/w320/${countryCode}.png`, flagPath);
            console.log(`✓ Flag: ${sanitizedName}.png`);
            downloaded++;
          } catch (error) {
            console.log(`✗ Flag failed: ${country.Name}`);
          }
        }
      }
      
      // Check landscapes
      for (let i = 1; i <= 2; i++) {
        const landscapePath = path.join(landscapeDir, `${sanitizedName}_${i}.jpg`);
        if (!fs.existsSync(landscapePath)) {
          try {
            const seed = country.Name.replace(/\s+/g, '').toLowerCase() + i;
            await downloadImage(`https://picsum.photos/seed/${seed}/800/600`, landscapePath);
            console.log(`✓ Landscape: ${sanitizedName}_${i}.jpg`);
            downloaded++;
          } catch (error) {
            console.log(`✗ Landscape failed: ${country.Name}_${i}`);
          }
        }
        await new Promise(resolve => setTimeout(resolve, 200));
      }
      
      await new Promise(resolve => setTimeout(resolve, 300));
    }
  }
  
  console.log(`\nDownloaded ${downloaded} missing images`);
}

downloadMissing().catch(console.error);