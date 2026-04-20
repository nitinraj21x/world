const CountryListPanel = ({ visible, onClose, onCountryClick, countriesByCont }) => {
  return (
    <section className={`panel ${visible ? 'visible' : ''}`} id="panel-left">
      <button className="close-btn" onClick={onClose}>Close</button>
      <div className="panel-header">Countries</div>
      <div className="panel-content">
        <div className="inner">
          {[...countriesByCont.entries()].map(([cont, list]) => (
            <div key={cont}>
              <h4>{cont}</h4>
              {list
                .sort((a, b) => a.name.common.localeCompare(b.name.common))
                .map(c => (
                  <button
                    key={c.cca3}
                    className="item-btn flex items-center gap-2"
                    onClick={() => onCountryClick(c)}
                  >
                    <img
                      src={c.flags?.png || c.flags?.svg}
                      alt={`${c.name.common} flag`}
                      width="24"
                      className="rounded shadow"
                    />
                    {c.name.common}
                  </button>
                ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default CountryListPanel;
