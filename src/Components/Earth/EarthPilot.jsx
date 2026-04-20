import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { feature as topojsonFeature, mesh as topojsonMesh } from 'topojson-client';
import countryData from './country.json';
import { applyFlagColors, removeFlagColors, getCountryFlagData, normalizeCountryName } from '../../utils/flagColorUtils';
import './EarthPilot.css';

// Helper function for color conversion
const hexToRgba = (hex, alpha) => {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
};

const EarthPilot = () => {
  const canvasRef = useRef(null);
  const tooltipRef = useRef(null);

  const [leftVisible, setLeftVisible] = useState(false);
  const [rightVisible, setRightVisible] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filteredCountries, setFilteredCountries] = useState([]);

  const selectedCountryRef = useRef(null);
  const landRef = useRef(null);
  const bordersMeshRef = useRef(null);
  const featuresRef = useRef([]);
  const continentOrderRef = useRef([]);
  const countryDetailByNameRef = useRef(new Map());
  const continentToFeaturesRef = useRef(new Map());

  const projRef = useRef(d3.geoOrthographic().clipAngle(90));
  const flyTimerRef = useRef(null);
  const isAnimatingRef = useRef(false);
  const hoveredRef = useRef(null);
  const isDraggingRef = useRef(false);
  const lastMouseRef = useRef([0, 0]);
  const dragStartRef = useRef([0, 0]);

  // Use centralized normalization from flagColorUtils
  const norm = normalizeCountryName;



  // Animate globe to specific country coordinates in 0.5s
  const flyTo = (location, onEnd = () => {}) => {
    // Stop any existing animation
    if (flyTimerRef.current) {
      flyTimerRef.current.stop();
      flyTimerRef.current = null;
    }

    const rotation = projRef.current.rotate();
    const [startLng, startLat] = rotation;
    const [endLng, endLat] = [-location[0], -location[1]];
    const i = d3.interpolate([startLng, startLat], [endLng, endLat]);

    isAnimatingRef.current = true;

    flyTimerRef.current = d3.timer(function(elapsed) {
      const t = Math.min(1, elapsed / 500);
      projRef.current.rotate([...i(t), 0]);
      draw();
      if (t === 1) {
        if (flyTimerRef.current) {
          flyTimerRef.current.stop();
          flyTimerRef.current = null;
        }
        isAnimatingRef.current = false;
        onEnd();
      }
    });
  };

  // Get country flag color
  const getCountryColor = (feature) => {
    if (!feature) return '#22d3ee';
    const nm = norm(feature.properties.name);
    const info = countryDetailByNameRef.current.get(nm);
    return info?.flagColor || '#22d3ee';
  };



  // Render the globe and all visual elements
  const draw = () => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    const path = d3.geoPath(projRef.current, ctx);

    ctx.clearRect(0, 0, rect.width, rect.height);

    // Draw land outlines
    ctx.beginPath(); path(landRef.current);
    ctx.strokeStyle = '#e5e7eb'; ctx.lineWidth = 0.6; ctx.stroke();

    // Draw country borders
    ctx.beginPath(); path(bordersMeshRef.current);
    ctx.strokeStyle = 'rgba(229,231,235,0.6)'; ctx.lineWidth = 0.4; ctx.stroke();

    // Highlight selected country
    const selected = selectedCountryRef.current;
    if (selected) {
      const flagColor = getCountryColor(selected);
      ctx.beginPath(); path(selected);
      ctx.fillStyle = hexToRgba(flagColor, 0.25); ctx.fill();
      ctx.strokeStyle = flagColor; ctx.lineWidth = 1.5; ctx.stroke();
    }

    // Show hover effect
    const hv = hoveredRef.current;
    if (hv) {
      const flagColor = getCountryColor(hv);
      ctx.beginPath(); path(hv);
      ctx.fillStyle = hexToRgba(flagColor, 0.18); ctx.fill();
    }

    // Draw globe rim
    ctx.beginPath(); path({ type: 'Sphere' });
    ctx.strokeStyle = '#93c5fd'; ctx.lineWidth = 3; ctx.stroke();
  };

  // Handle canvas resize with device pixel ratio correction
  const resize = () => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;

    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const s = Math.min(rect.width, rect.height) / 2.1;
    projRef.current
      .scale(s)
      .translate([rect.width / 2, rect.height / 2]);

    draw();
  };

  // Handle continent button clicks - populate country list
  const onContinentClick = contName => {
    const feats = continentToFeaturesRef.current.get(contName) || [];
    if (feats.length) {
      const sortedFeats = feats.slice().sort((a,b)=>a.properties.name.localeCompare(b.properties.name));
      const countries = sortedFeats.map(f => {
        const nm = norm(f.properties.name);
        const info = countryDetailByNameRef.current.get(nm);
        return {
          feature: f,
          info,
          name: info?.Name || f.properties.name,
          normalizedName: nm,
          flagColor: info?.flagColor || '#22d3ee',
          flagURL: info?.flagURL || ''
        };
      });
      setFilteredCountries(countries);
      setSearchTerm('');
      setLeftVisible(true);
    }
  };

  // Handle search input with memoized country list
  const allCountriesRef = useRef([]);
  
  const handleSearch = (term) => {
    setSearchTerm(term);
    if (!term.trim()) {
      setFilteredCountries([]);
      return;
    }
    
    const lowerTerm = term.toLowerCase();
    const filtered = allCountriesRef.current.filter(country => 
      country.name.toLowerCase().includes(lowerTerm)
    );
    setFilteredCountries(filtered.sort((a,b) => a.name.localeCompare(b.name)));
  };

  // Generate country description HTML
  const generateCountryDescription = (info) => {
    const flagImage = info.flagURL ? 
      `<img src="${info.flagURL}" alt="${info.Name} flag" style="width: 320px; height: auto; margin: 16px 0; border-radius: 4px; box-shadow: 0 2px 8px rgba(0,0,0,0.1);" />` : 
      '';
    
    return `
      <div class="desc-wrap">
        <div class="desc-title">${info.Name}</div>
        ${flagImage}
        <div class="desc-body">Capital: ${info.Capital || '—'}</div>
        <div class="desc-body">Population: ${info.Population?.toLocaleString() || '—'}</div>
        <div class="desc-body">Currency: ${info.Currency || '—'}</div>
        <div class="desc-body">Area: ${info.Area || '—'}</div>
        <div class="desc-body">GDP: ${info.GDP || '—'}</div>
        <div class="desc-body">Famous For: ${info.FamousFor || '—'}</div>
        <div class="desc-body muted" style="max-width:44ch">${info.Description || ''}</div>
      </div>
    `;
  };

  // Handle country selection - shared logic for button clicks and globe clicks
  const selectCountry = (feature, info) => {
    selectedCountryRef.current = feature;
    const [lon, lat] = d3.geoCentroid(feature);
    flyTo([lon, lat]);

    // Update CSS custom properties for dynamic theming
    const flagColor = getCountryColor(feature);
    document.documentElement.style.setProperty('--country-color-light', hexToRgba(flagColor, 0.15));
    document.documentElement.style.setProperty('--country-color-border', hexToRgba(flagColor, 0.3));

    // Apply flag colors using utility
    const countryName = info?.Name || feature.properties.name;
    const { flagColors, orientation } = getCountryFlagData(countryName, countryData);
    
    // Apply to right panel text
    applyFlagColors(['.desc-title', '.desc-body'], 'text', flagColors, orientation);
    
    // Apply to panel borders
    applyFlagColors(['#panel-left', '#panel-right'], 'border', flagColors, orientation);

    const desc = document.getElementById('ep-descriptionContent');
    if (desc) {
      if (info) {
        desc.innerHTML = generateCountryDescription(info);
      } else {
        const name = feature.properties.name;
        desc.innerHTML = `
          <div class="desc-wrap">
            <div class="desc-title">${name}</div>
            <div class="desc-body muted">Details not found in country.json</div>
          </div>
        `;
      }
    }
    setRightVisible(true);
  };





  useEffect(() => {
    const canvas = canvasRef.current;
    const tooltip = tooltipRef.current;



    // Handle mouse movement for hover effects, tooltip, and dragging
    const onMove = (e) => {
      if (isDraggingRef.current) {
        const [mx, my] = [e.offsetX, e.offsetY];
        const [lx, ly] = lastMouseRef.current;
        const rotation = projRef.current.rotate();
        rotation[0] += (mx - lx) * 0.5;
        rotation[1] -= (my - ly) * 0.5;
        rotation[1] = Math.max(-90, Math.min(90, rotation[1]));
        projRef.current.rotate(rotation);
        lastMouseRef.current = [mx, my];
        draw();
      } else {
        const coords = projRef.current.invert([e.offsetX, e.offsetY]);
        hoveredRef.current = coords ? featuresRef.current.find(f => d3.geoContains(f, coords)) : null;
        
        if (hoveredRef.current) {
          tooltip.style.display = 'block';
          tooltip.style.left = (e.pageX + 10) + 'px';
          tooltip.style.top = (e.pageY + 10) + 'px';
          tooltip.textContent = hoveredRef.current.properties.name;
          canvas.style.cursor = 'pointer';
        } else {
          tooltip.style.display = 'none';
          canvas.style.cursor = 'grab';
        }
        
        if (!isAnimatingRef.current) draw();
      }
    };

    // Handle mouse down to start dragging
    const onDown = (e) => {
      isDraggingRef.current = true;
      lastMouseRef.current = dragStartRef.current = [e.offsetX, e.offsetY];
      canvas.style.cursor = 'grabbing';
    };

    // Handle mouse up - stop dragging or handle click
    const onUp = (e) => {
      const wasDragging = isDraggingRef.current;
      isDraggingRef.current = false;
      canvas.style.cursor = 'grab';
      
      // Check if it was a click (minimal movement)
      if (wasDragging) {
        const [sx, sy] = dragStartRef.current;
        const [ex, ey] = [e.offsetX, e.offsetY];
        const distance = Math.sqrt((ex - sx) ** 2 + (ey - sy) ** 2);
        
        if (distance < 5) { // Click threshold
          const coords = projRef.current.invert([ex, ey]);
          if (coords) {
            const clicked = featuresRef.current.find(f => d3.geoContains(f, coords));
            if (clicked) {
              const nm = norm(clicked.properties.name);
              const info = countryDetailByNameRef.current.get(nm);
              selectCountry(clicked, info);
            }
          }
        }
      }
    };

    // Handle mouse leave to hide tooltip and stop dragging
    const onLeave = () => {
      hoveredRef.current = null;
      tooltip.style.display = 'none';
      isDraggingRef.current = false;
      canvas.style.cursor = 'grab';
      draw();
    };



    canvas.addEventListener('mousemove', onMove);
    canvas.addEventListener('mousedown', onDown);
    canvas.addEventListener('mouseup', onUp);
    canvas.addEventListener('mouseleave', onLeave);
    canvas.style.cursor = 'grab';

    // Load and process geographic data
    Promise.all([
      d3.json('https://cdn.jsdelivr.net/npm/world-atlas@2/land-110m.json'),
      d3.json('https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json'),
      d3.json('https://cdn.jsdelivr.net/npm/world-countries/countries.json')
    ]).then(([landT, cntT, worldMeta]) => {
      // Process topojson data
      landRef.current = topojsonFeature(landT, landT.objects.land);
      bordersMeshRef.current = topojsonMesh(cntT, cntT.objects.countries, (a, b) => a !== b);
      const countryFeatures = topojsonFeature(cntT, cntT.objects.countries).features;

      // Enhance features with metadata
      const metaByCcn3 = new Map(worldMeta.map(d => [d.ccn3?.padStart(3,'0'), d]));
      countryFeatures.forEach(f => {
        const m = metaByCcn3.get(String(f.id).padStart(3,'0')) || {};
        f.properties = {
          name: m.name?.common || 'Unknown',
          region: m.region || 'Other'
        };
      });
      featuresRef.current = countryFeatures;

      const featureByName = new Map(countryFeatures.map(f => [norm(f.properties.name), f]));

      // Process local country data efficiently
      continentOrderRef.current = countryData.map(block => block.Continent);
      const ctf = new Map();
      const allCountries = [];
      
      countryData.forEach(block => {
        const feats = [];
        (block.Country || []).forEach(c => {
          // Set flagColor property from Flag data
          c.flagColor = c.Flag?.flagColors?.[0] || '#22d3ee';
          c.flagURL = c.Flag?.flagURL || '';
          countryDetailByNameRef.current.set(norm(c.Name), c);
          const feat = featureByName.get(norm(c.Name));
          if (feat) {
            feats.push(feat);
            // Build complete country list for search
            allCountries.push({
              feature: feat,
              info: c,
              name: c.Name,
              normalizedName: norm(c.Name),
              flagColor: c.flagColor || '#22d3ee',
              flagURL: c.flagURL || ''
            });
          }
        });
        ctf.set(block.Continent, feats);
      });
      continentToFeaturesRef.current = ctf;
      allCountriesRef.current = allCountries;

      // Build continent navigation bar
      const bar = document.getElementById('ep-continentBar');
      if (bar) {
        bar.innerHTML = continentOrderRef.current.map(name => 
          `<button class="nav-btn" data-continent="${name}">${name}</button>`
        ).join('');
        
        const handleContinentClick = (e) => {
          if (e.target.dataset.continent) {
            onContinentClick(e.target.dataset.continent);
          }
        };
        bar.addEventListener('click', handleContinentClick);
        
        // Store reference for cleanup
        bar._handleContinentClick = handleContinentClick;
      }

      // Initialize layout
      requestAnimationFrame(resize);
    });

    // Setup resize listener
    const onResize = () => resize();
    window.addEventListener('resize', onResize);

    // Cleanup function
    return () => {
      if (canvas) {
        canvas.removeEventListener('mousemove', onMove);
        canvas.removeEventListener('mousedown', onDown);
        canvas.removeEventListener('mouseup', onUp);
        canvas.removeEventListener('mouseleave', onLeave);
      }
      window.removeEventListener('resize', onResize);
      if (flyTimerRef.current) { 
        flyTimerRef.current.stop(); 
        flyTimerRef.current = null; 
      }
      // Clean up continent bar event listener
      const bar = document.getElementById('ep-continentBar');
      if (bar && bar._handleContinentClick) {
        bar.removeEventListener('click', bar._handleContinentClick);
        delete bar._handleContinentClick;
      }
    };
  }, []);



  return (
    <div className="ep-stage">
      <canvas id="globe" ref={canvasRef} />
      <div id="tooltip" ref={tooltipRef} />

      {/* Fixed Navbar */}
      <nav className="navbar">
        <div className="nav-brand">EARTH</div>
        <div className="nav-actions" id="ep-continentBar" />        
      </nav>

      {/* Left Panel: Countries */}
      <section className={`panel ${leftVisible ? 'visible' : ''}`} id="panel-left" style={{transition: 'transform 0.5s cubic-bezier(0.68, -0.55, 0.265, 1.55)'}}>
        <button className="close-btn" onClick={() => {
          setLeftVisible(false);
          removeFlagColors();
        }} aria-label="Close countries panel">
          Close
        </button>
        <div className="panel-header">Countries</div>
        <div className="panel-content">
          <div className="search-container">
            <input 
              type="text" 
              className="search-input" 
              placeholder="Search countries..." 
              value={searchTerm}
              onChange={(e) => handleSearch(e.target.value)}
            />
          </div>
          <div className="countries-scroll">
            {filteredCountries.length > 0 ? (
              filteredCountries.map((country, index) => (
                <button 
                  key={index}
                  className="country-item" 
                  style={{
                    '--btn-color': country.flagColor,
                    '--btn-color-light': hexToRgba(country.flagColor, 0.1),
                    '--btn-color-border': hexToRgba(country.flagColor, 0.2)
                  }}
                  onClick={() => selectCountry(country.feature, country.info)}
                >
                  {country.flagURL && (
                    <img 
                      src={country.flagURL} 
                      alt={`${country.name} flag`}
                      style={{
                        width: '20px',
                        height: '15px',
                        objectFit: 'cover',
                        borderRadius: '2px'
                      }}
                    />
                  )}
                  <span>{country.name}</span>
                </button>
              ))
            ) : (
              <span className="muted">Choose a continent or search for countries</span>
            )}
          </div>
        </div>
      </section>

      {/* Right Panel: Description */}
      <aside className={`panel ${rightVisible ? 'visible' : ''}`} id="panel-right" style={{transition: 'transform 0.5s cubic-bezier(0.68, -0.55, 0.265, 1.55)'}}>
        <button className="close-btn" onClick={() => {
          setRightVisible(false);
          removeFlagColors();
        }} aria-label="Close description panel">
          Close
        </button>
        <div className="panel-header">Description</div>
        <div className="panel-content">
          <div className="inner">
            <div className="desc-wrap" id="ep-descriptionContent">
              <div className="desc-title">Explore the world</div>
              <div className="desc-body">Select a continent or a country to see more details here.</div>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
};

export default EarthPilot;