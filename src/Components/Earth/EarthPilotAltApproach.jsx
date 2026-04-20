import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { feature as topojsonFeature } from 'topojson-client';
import './EarthPilot.css';

import CountryListPanel from './CountryListPanel';
import CountryInfoPanel from './CountryInfoPanel';

const EarthPilot = () => {
  const canvasRef = useRef(null);

  const [leftVisible, setLeftVisible] = useState(false);
  const [rightVisible, setRightVisible] = useState(false);

  const [countriesByCont, setCountriesByCont] = useState(new Map());
  const [allCountries, setAllCountries] = useState([]);
  const [selectedCountry, setSelectedCountry] = useState(null);
  const [neighbors, setNeighbors] = useState([]);

  const projRef = useRef(d3.geoOrthographic().clipAngle(90));
  const autoTimerRef = useRef(null);
  const flyTimerRef = useRef(null);
  const isAnimatingRef = useRef(false);
  const resumeWhenPanelsHiddenRef = useRef(false);

  const featuresRef = useRef([]);

  // 🎯 Fetch topojson + REST Countries
  useEffect(() => {
    Promise.all([
      d3.json('https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json'),
      fetch(
        'https://restcountries.com/v3.1/all?fields=name,cca2,cca3,ccn3,capital,region,population,currencies,flags,borders,latlng'
      ).then(res => res.json())
    ])
      .then(([world, rest]) => {
        if (!Array.isArray(rest)) {
          console.error('REST Countries returned invalid data:', rest);
          return;
        }

        const countryFeatures = topojsonFeature(world, world.objects.countries).features;

        // Attach ISO codes where possible
        countryFeatures.forEach(f => {
          const match = rest.find(c => c.ccn3 === String(f.id) || c.cca3 === f.id);
          if (match) {
            f.properties = {
              name: match.name.common,
              iso2: match.cca2,
              iso3: match.cca3,
              region: match.region,
            };
          }
        });

        featuresRef.current = countryFeatures;

        // Group REST Countries by continent
        const grouped = new Map();
        rest.forEach(c => {
          const cont = c.region || 'Other';
          if (!grouped.has(cont)) grouped.set(cont, []);
          grouped.get(cont).push(c);
        });
        setCountriesByCont(grouped);
        setAllCountries(rest);

        fitProjection();
        startRotate();
      })
      .catch(err => console.error('Data fetch error:', err));
  }, []);

  // 🎯 Fit projection to canvas
  const fitProjection = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    projRef.current
      .translate([rect.width / 2, rect.height / 2])
      .scale((rect.height / 2) * 0.9);
  };

  // 🎯 Rotation
  const startRotate = () => {
    if (!autoTimerRef.current && !isAnimatingRef.current) {
      let lastTime = d3.now();
      autoTimerRef.current = d3.timer(elapsed => {
        const dt = elapsed - lastTime;
        const rotation = projRef.current.rotate();
        rotation[0] -= 0.05 * dt;
        projRef.current.rotate(rotation);
        draw();
        lastTime = elapsed;
      });
    }
  };

  const stopRotate = () => {
    if (autoTimerRef.current) {
      autoTimerRef.current.stop();
      autoTimerRef.current = null;
    }
  };

  const updateRotationStateOnPanelsChange = () => {
    const anyPanelVisible = leftVisible || rightVisible;
    if (anyPanelVisible) {
      stopRotate();
    } else if (!isAnimatingRef.current && resumeWhenPanelsHiddenRef.current) {
      startRotate();
      resumeWhenPanelsHiddenRef.current = false;
    }
  };

  useEffect(() => {
    updateRotationStateOnPanelsChange();
  }, [leftVisible, rightVisible]);

  // 🎯 FlyTo animation
  const flyTo = (location, onEnd = () => {}) => {
    const rotation = projRef.current.rotate();
    const [startLng, startLat] = rotation;
    const [endLng, endLat] = [-location[0], -location[1]];
    const i = d3.interpolate([startLng, startLat], [endLng, endLat]);

    stopRotate();
    isAnimatingRef.current = true;
    resumeWhenPanelsHiddenRef.current = !(leftVisible || rightVisible);

    flyTimerRef.current = d3.timer(elapsed => {
      const t = Math.min(1, elapsed / 800);
      projRef.current.rotate([...i(t), 0]);
      draw();
      if (t === 1) {
        flyTimerRef.current.stop();
        flyTimerRef.current = null;
        isAnimatingRef.current = false;
        onEnd();
        updateRotationStateOnPanelsChange();
      }
    });
  };

  // 🎯 Draw globe
  const draw = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();

    // Scale for HiDPI
    canvas.width = rect.width * window.devicePixelRatio;
    canvas.height = rect.height * window.devicePixelRatio;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

    const path = d3.geoPath(projRef.current, ctx);
    ctx.clearRect(0, 0, rect.width, rect.height);

    // Globe outline
    ctx.beginPath();
    path({ type: 'Sphere' });
    ctx.strokeStyle = '#93c5fd';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Selected country pulse
    if (selectedCountry) {
      const feat = featuresRef.current.find(f => f.properties?.iso3 === selectedCountry.cca3);
      if (feat) {
        ctx.beginPath();
        path(feat);
        const t = Date.now() / 500;
        const alpha = 0.5 + 0.5 * Math.sin(t);
        ctx.fillStyle = 'rgba(34,211,238,0.25)';
        ctx.fill();
        ctx.strokeStyle = `rgba(34,211,238,${alpha})`;
        ctx.lineWidth = 2 + alpha * 1.5;
        ctx.stroke();
      }
    }

    // Neighbors
    neighbors.forEach(n => {
      const feat = featuresRef.current.find(f => f.properties?.iso3 === n.cca3);
      if (feat) {
        ctx.beginPath();
        path(feat);
        ctx.strokeStyle = 'rgba(255,193,7,0.9)';
        ctx.lineWidth = 1.2;
        ctx.setLineDash([4, 3]);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    });
  };

  // 🎯 Country button click
  const onCountryClick = country => {
    setSelectedCountry(country);
    setRightVisible(true);

    const neighs = allCountries.filter(c => country.borders?.includes(c.cca3));
    setNeighbors(neighs);

    if (country.latlng) {
      flyTo([country.latlng[1], country.latlng[0]]);
    }
  };

  // 🎯 Resize listener
  useEffect(() => {
    const handleResize = () => {
      fitProjection();
      draw();
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <div className="ep-stage">
      <canvas id="globe" ref={canvasRef} />

      <nav className="navbar">
        <div className="nav-brand">A Programmatic Globe</div>
        <div className="nav-right">
          <button className="pill" onClick={() => setLeftVisible(v => !v)}>Countries</button>
          <button className="pill" onClick={() => setRightVisible(v => !v)}>Info</button>
        </div>
      </nav>

      <CountryListPanel
        visible={leftVisible}
        onClose={() => setLeftVisible(false)}
        onCountryClick={onCountryClick}
        countriesByCont={countriesByCont}
      />

      <CountryInfoPanel
        visible={rightVisible}
        onClose={() => setRightVisible(false)}
        country={selectedCountry}
        neighbors={neighbors}
      />
    </div>
  );
};

export default EarthPilot;
