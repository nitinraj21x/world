import React, { useEffect, useState } from 'react';

const CountryInfoPanel = ({ visible, onClose, country, neighbors }) => {
  const [weather, setWeather] = useState(null);
  const [bgUrl, setBgUrl] = useState(null);

  // Weather
  useEffect(() => {
    if (!country) return;
    const fetchWeather = async () => {
      try {
        const city = country.capital?.[0];
        if (!city) return;

        const apiKey = import.meta.env.VITE_OPENWEATHER_KEY;
        if (!apiKey) {
          console.warn('Missing OpenWeather API key');
          return;
        }

        const res = await fetch(
          `https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${apiKey}&units=metric`
        );
        if (!res.ok) return;
        const data = await res.json();
        setWeather({
          temp: data.main?.temp,
          desc: data.weather?.[0]?.description,
        });
      } catch (err) {
        console.error('Weather fetch error', err);
      }
    };
    fetchWeather();
  }, [country]);

  // Background
  useEffect(() => {
    if (!country) return;
    const fetchBg = async () => {
      try {
        const unsplashKey = import.meta.env.VITE_UNSPLASH_KEY;
        if (!unsplashKey) {
          console.warn('Missing Unsplash API key');
          return;
        }

        const res = await fetch(
          `https://api.unsplash.com/photos/random?query=${encodeURIComponent(
            country.name.common
          )} landscape&client_id=${unsplashKey}`
        );
        if (!res.ok) return;
        const data = await res.json();
        setBgUrl(data.urls?.small);
      } catch (err) {
        console.error('Unsplash fetch error', err);
      }
    };
    fetchBg();
  }, [country]);

  if (!country) return null;

  return (
    <section
      className={`panel ${visible ? 'visible' : ''}`}
      id="panel-right"
      style={{
        backgroundImage: bgUrl ? `url(${bgUrl})` : undefined,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      <button className="close-btn" onClick={onClose}>Close</button>
      <div className="panel-header">{country.name.common}</div>
      <div className="panel-content">
        <div className="inner">
          <p><b>Capital:</b> {country.capital?.[0] || '—'}</p>
          <p><b>Region:</b> {country.region}</p>
          <p><b>Population:</b> {country.population?.toLocaleString()}</p>
          {weather && (
            <p>
              <b>Weather:</b> {weather.temp}°C, {weather.desc}
            </p>
          )}
          {neighbors && neighbors.length > 0 && (
            <p><b>Neighbors:</b> {neighbors.map(n => n.name.common).join(', ')}</p>
          )}
        </div>
      </div>
    </section>
  );
};

export default CountryInfoPanel;
