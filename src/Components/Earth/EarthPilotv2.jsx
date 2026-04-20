import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { feature as topojsonFeature, mesh as topojsonMesh } from 'topojson-client';
import countryData from './country.json';
import './EarthPilot.css';

// Minimal versor utility for shortest-path globe rotations
// Source adapted from Mike Bostock's versor (public domain)
const versor = {
  fromEuler: ([λ, φ, γ]) => {
    λ *= Math.PI / 180; φ *= Math.PI / 180; γ *= Math.PI / 180;
    const sl = Math.sin(λ / 2), cl = Math.cos(λ / 2);
    const sp = Math.sin(φ / 2), cp = Math.cos(φ / 2);
    const sg = Math.sin(γ / 2), cg = Math.cos(γ / 2);
    return [
      cl * cp * cg + sl * sp * sg,
      sl * cp * cg - cl * sp * sg,
      cl * sp * cg + sl * cp * sg,
      cl * cp * sg - sl * sp * cg
    ];
  },
  toEuler: ([w, x, y, z]) => {
    // Returns [λ, φ, γ] in degrees
    const test = 2 * (w * y - z * x);
    const φ = Math.asin(Math.max(-1, Math.min(1, test)));
    const λ = Math.atan2(2 * (w * x + y * z), 1 - 2 * (x * x + y * y));
    const γ = Math.atan2(2 * (w * z + x * y), 1 - 2 * (y * y + z * z));
    return [λ * 180 / Math.PI, φ * 180 / Math.PI, γ * 180 / Math.PI];
  },
  multiply: (a, b) => [
    a[0]*b[0] - a[1]*b[1] - a[2]*b[2] - a[3]*b[3],
    a[0]*b[1] + a[1]*b[0] + a[2]*b[3] - a[3]*b[2],
    a[0]*b[2] - a[1]*b[3] + a[2]*b[0] + a[3]*b[1],
    a[0]*b[3] + a[1]*b[2] - a[2]*b[1] + a[3]*b[0]
  ],
  invert: ([w, x, y, z]) => [w, -x, -y, -z],
  slerp: (a, b) => {
    let ax = a[0], ay = a[1], az = a[2], aw = a[3];
    let bx = b[0], by = b[1], bz = b[2], bw = b[3];
    let d = ax * bx + ay * by + az * bz + aw * bw;
    if (d < 0) { d = -d; bx = -bx; by = -by; bz = -bz; bw = -bw; }
    if (d > 0.9995) {
      return t => {
        const k = 1 - t;
        const q = [k*ax + t*bx, k*ay + t*by, k*az + t*bz, k*aw + t*bw];
        const s = 1 / Math.hypot(q[0], q[1], q[2], q[3]);
        return [q[0]*s, q[1]*s, q[2]*s, q[3]*s];
      };
    }
    const θ = Math.acos(Math.max(-1, Math.min(1, d)));
    const s = 1 / Math.sin(θ);
    return t => {
      const A = Math.sin((1 - t) * θ) * s;
      const B = Math.sin(t * θ) * s;
      return [ax*A + bx*B, ay*A + by*B, az*A + bz*B, aw*A + bw*B];
    };
  }
};

const EarthPilot = () => {
  const canvasRef = useRef(null);
  const tooltipRef = useRef(null);

  const [leftVisible, setLeftVisible] = useState(false);
  const [rightVisible, setRightVisible] = useState(false);

  const selectedCountryRef = useRef(null);

  const landRef = useRef(null);
  const bordersMeshRef = useRef(null);
  const featuresRef = useRef([]);

  const continentOrderRef = useRef([]);
  const continentMetaRef = useRef(new Map());
  const countryDetailByNameRef = useRef(new Map());
  const continentToFeaturesRef = useRef(new Map());

  const projRef = useRef(d3.geoOrthographic().clipAngle(90));
  const autoTimerRef = useRef(null);
  const flyTimerRef = useRef(null);
  const isAnimatingRef = useRef(false);
  const resumeWhenPanelsHiddenRef = useRef(false);

  const hoveredRef = useRef(null);

  const aliasRef = useRef(new Map([
    ['czech republic','czechia'], ['cape verde','cabo verde'],
    ["ivory coast","cote d'ivoire"], ['north korea','korea (democratic people\'s republic of)'],
    ['south korea','korea (republic of)'], ['vatican city','holy see'],
    ['são tome and príncipe','sao tome and principe'], ['timor-leste','timor-leste'],
    ['united states','united states of america'], ['palestine','palestine'],
    ['russia','russia']
  ]));
  const norm = s => {
    if (!s) return '';
    const base = s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
    const simple = base.replace(/[^a-z0-9]+/g,' ').replace(/\s+/g,' ').trim();
    return aliasRef.current.get(simple) || simple;
  };

  // Rotation
  const startRotate = () => {
    stopRotate();
    autoTimerRef.current = d3.timer(() => {
      const r = projRef.current.rotate();
      projRef.current.rotate([r[0] + 0.05, r[1], r[2]]);
      draw();
    });
  };
  const stopRotate = () => {
    if (autoTimerRef.current) {
      autoTimerRef.current.stop();
      autoTimerRef.current = null;
    }
  };
  const panelsOpen = () => leftVisible || rightVisible;
  const updateRotationStateOnPanelsChange = () => {
    if (!panelsOpen() && resumeWhenPanelsHiddenRef.current && !flyTimerRef.current) {
      startRotate();
      resumeWhenPanelsHiddenRef.current = false;
    }
  };

  const flyTo = (lon, lat) => {
    if (flyTimerRef.current) {
      flyTimerRef.current.stop();
      flyTimerRef.current = null;
    }
    stopRotate();
    isAnimatingRef.current = true;
    resumeWhenPanelsHiddenRef.current = true;

    const startRotation = projRef.current.rotate();
    const endRotation = [-lon, -lat, 0];

    const t0 = performance.now();
    flyTimerRef.current = d3.timer(now => {
      const elapsed = now - t0;
      const t = Math.min(1, elapsed / 500); // 0.5s transition
      const easedT = d3.easeCubicOut(t);

      const rotation = [
        startRotation[0] + (endRotation[0] - startRotation[0]) * easedT,
        startRotation[1] + (endRotation[1] - startRotation[1]) * easedT,
        startRotation[2] + (endRotation[2] - startRotation[2]) * easedT
      ];
      projRef.current.rotate(rotation);
      draw();

      if (t >= 1) {
        flyTimerRef.current.stop();
        flyTimerRef.current = null;
        isAnimatingRef.current = false;
        updateRotationStateOnPanelsChange();
      }
    });
  };

  // Draw
  const draw = () => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    const w = rect.width;
    const h = rect.height;
    const path = d3.geoPath(projRef.current, ctx);

    ctx.clearRect(0, 0, w, h);

    // land outlines
    ctx.beginPath(); path(landRef.current);
    ctx.strokeStyle = '#e5e7eb'; ctx.lineWidth = 0.6; ctx.stroke();

    // borders
    ctx.beginPath(); path(bordersMeshRef.current);
    ctx.strokeStyle = 'rgba(229,231,235,0.6)'; ctx.lineWidth = 0.4; ctx.stroke();



    // selected country highlight
    const selected = selectedCountryRef.current;
    if (selected) {
      ctx.beginPath(); path(selected);
      ctx.fillStyle = 'rgba(34,211,238,0.25)'; ctx.fill();
      ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 1.5; ctx.stroke();
    }

    // hover
    const hv = hoveredRef.current;
    if (hv) {
      ctx.beginPath(); path(hv);
      ctx.fillStyle = 'rgba(96,165,250,0.18)'; ctx.fill();
    }

    // globe rim
    ctx.beginPath(); path({ type: 'Sphere' });
    ctx.strokeStyle = '#93c5fd'; ctx.lineWidth = 3; ctx.stroke();
  };

  // DPR-correct resize, keep projection centered in CSS pixels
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

  const onContinentClick = contName => {
    const feats = continentToFeaturesRef.current.get(contName) || [];
    if (feats.length) {
      const list = document.getElementById('ep-countryList');
      if (list) {
        list.innerHTML = '';
        feats.slice().sort((a,b)=>a.properties.name.localeCompare(b.properties.name))
          .forEach(f => {
            const nm = norm(f.properties.name);
            const info = countryDetailByNameRef.current.get(nm);
            const label = info?.Name || f.properties.name;
            const btn = document.createElement('button');
            btn.className = 'item-btn';
            btn.textContent = label;
            btn.addEventListener('click', () => onCountryButtonClick(f, info));
            list.appendChild(btn);
          });
      }
      setLeftVisible(true);
    }
  };

  const onCountryButtonClick = (feature, info) => {
    selectedCountryRef.current = feature;
    const [lon, lat] = d3.geoCentroid(feature);
    flyTo(lon, lat);

    const desc = document.getElementById('ep-descriptionContent');
    if (desc) {
      if (info) {
        desc.innerHTML = `
          <div class="desc-wrap">
            <div class="desc-title">${info.Name}</div>
            <div class="desc-body">Capital: ${info.Capital || '—'}</div>
            <div class="desc-body">Population: ${info.Population?.toLocaleString() || '—'}</div>
            <div class="desc-body">Currency: ${info.Currency || '—'}</div>
            <div class="desc-body">Area: ${info.Area || '—'}</div>
            <div class="desc-body">GDP: ${info.GDP || '—'}</div>
            <div class="desc-body">Famous For: ${info.FamousFor || '—'}</div>
            <div class="desc-body muted" style="max-width:44ch">${info.Description || ''}</div>
          </div>
        `;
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

    // Drag
    const drag = d3.drag()
      .on('start', () => stopRotate())
      .on('drag', (e) => {
        const r = projRef.current.rotate();
        const k = 75 / projRef.current.scale();
        projRef.current.rotate([r[0] + e.dx * k, r[1] - e.dy * k, r[2]]);
        draw();
      })
      .on('end', () => { if (!panelsOpen()) startRotate(); });
    d3.select(canvas).call(drag);

    // Hover + tooltip
    const onMove = (e) => {
      const coords = projRef.current.invert([e.offsetX, e.offsetY]);
      const feats = featuresRef.current;
      hoveredRef.current = coords ? feats.find(f => d3.geoContains(f, coords)) : null;
      if (hoveredRef.current) {
        tooltip.style.display = 'block';
        tooltip.style.left = (e.pageX + 10) + 'px';
        tooltip.style.top  = (e.pageY + 10) + 'px';
        tooltip.textContent = hoveredRef.current.properties.name;
      } else {
        tooltip.style.display = 'none';
      }
      if (!isAnimatingRef.current) draw();
    };
    const onLeave = () => {
      hoveredRef.current = null;
      tooltip.style.display = 'none';
      draw();
    };
    canvas.addEventListener('mousemove', onMove);
    canvas.addEventListener('mouseleave', onLeave);

    // Click: country on globe
    const onClick = () => {
      const hovered = hoveredRef.current;
      if (!hovered) return;
      const nm = norm(hovered.properties.name);
      const info = countryDetailByNameRef.current.get(nm);

      const desc = document.getElementById('ep-descriptionContent');
      if (desc && info) {
        desc.innerHTML = `
          <div class="desc-wrap">
            <div class="desc-title">${info.Name}</div>
            <div class="desc-body">Capital: ${info.Capital || '—'}</div>
            <div class="desc-body">Population: ${info.Population?.toLocaleString() || '—'}</div>
            <div class="desc-body">Currency: ${info.Currency || '—'}</div>
            <div class="desc-body">Area: ${info.Area || '—'}</div>
            <div class="desc-body">GDP: ${info.GDP || '—'}</div>
            <div class="desc-body">Famous For: ${info.FamousFor || '—'}</div>
            <div class="desc-body muted" style="max-width:44ch">${info.Description || ''}</div>
          </div>
        `;
        setRightVisible(true);
      }
    };
    canvas.addEventListener('click', onClick);

    // Load data
    Promise.all([
      d3.json('https://cdn.jsdelivr.net/npm/world-atlas@2/land-110m.json'),
      d3.json('https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json'),
      d3.json('https://cdn.jsdelivr.net/npm/world-countries/countries.json')
    ]).then(([landT, cntT, worldMeta]) => {
      landRef.current = topojsonFeature(landT, landT.objects.land);
      bordersMeshRef.current = topojsonMesh(cntT, cntT.objects.countries, (a, b) => a !== b);
      const countryFeatures = topojsonFeature(cntT, cntT.objects.countries).features;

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

      // Build from local country.json
      continentOrderRef.current = countryData.map(block => block.Continent);
      countryData.forEach(block => {
        const contName = block.Continent;
        continentMetaRef.current.set(contName, {
          Area: block.Area,
          ContinentDesc: block.ContinentDesc
        });
        (block.Country || []).forEach(c => {
          countryDetailByNameRef.current.set(norm(c.Name), c);
        });
      });

      const ctf = new Map();
      countryData.forEach(block => {
        const contName = block.Continent;
        const feats = [];
        (block.Country || []).forEach(c => {
          const feat = featureByName.get(norm(c.Name));
          if (feat) feats.push(feat);
        });
        ctf.set(contName, feats);
      });
      continentToFeaturesRef.current = ctf;

      // Build navbar from JSON order
      const bar = document.getElementById('ep-continentBar');
      if (bar) {
        bar.innerHTML = '';
        continentOrderRef.current.forEach(name => {
          const b = document.createElement('button');
          b.className = 'nav-btn';
          b.textContent = name;
          b.dataset.key = name;
          b.addEventListener('click', () => onContinentClick(name));
          bar.appendChild(b);
        });
      }

      // Initial layout and rotate
      // Ensure CSS layout is ready before sizing
      requestAnimationFrame(resize);
      startRotate();
    });

    // Resize
    const onResize = () => resize();
    window.addEventListener('resize', onResize);

    // Cleanup
    return () => {
      d3.select(canvas).on('.drag', null);
      canvas.removeEventListener('mousemove', onMove);
      canvas.removeEventListener('mouseleave', onLeave);
      canvas.removeEventListener('click', onClick);
      window.removeEventListener('resize', onResize);
      stopRotate();
      if (flyTimerRef.current) { flyTimerRef.current.stop(); flyTimerRef.current = null; }
      isAnimatingRef.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Pause/resume when panels change
  useEffect(() => {
    if (leftVisible || rightVisible) {
      resumeWhenPanelsHiddenRef.current = true;
      stopRotate();
    } else {
      updateRotationStateOnPanelsChange();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leftVisible, rightVisible]);

  return (
    <div className="ep-stage">
      <canvas id="globe" ref={canvasRef} />
      <div id="tooltip" ref={tooltipRef} />

      {/* Fixed Navbar */}
      <nav className="navbar">
        <div className="nav-brand">A Programmatic Globe</div>
        <div className="nav-actions" id="ep-continentBar" />
        <div className="nav-right">
          <span className="pill">Drag to rotate</span>
          <button className="pill" onClick={() => setLeftVisible(v => !v)}>Countries</button>
          <button className="pill" onClick={() => setRightVisible(v => !v)}>Info</button>
        </div>
      </nav>

      {/* Left: Countries */}
      <section className={`panel ${leftVisible ? 'visible' : ''}`} id="panel-left" style={{transition: 'transform 0.5s cubic-bezier(0.68, -0.55, 0.265, 1.55)'}}>
        <button className="close-btn" onClick={() => setLeftVisible(false)} aria-label="Close countries panel">
          Close
        </button>
        <div className="panel-header">Countries</div>
        <div className="panel-content">
          <div className="inner">
            <div className="grid-buttons" id="ep-countryList">
              <span className="muted">Choose a continent to list its countries</span>
            </div>
          </div>
        </div>
      </section>

      {/* Right: Description */}
      <aside className={`panel ${rightVisible ? 'visible' : ''}`} id="panel-right" style={{transition: 'transform 0.5s cubic-bezier(0.68, -0.55, 0.265, 1.55)'}}>
        <button className="close-btn" onClick={() => setRightVisible(false)} aria-label="Close description panel">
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
