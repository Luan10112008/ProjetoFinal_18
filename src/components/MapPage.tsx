import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { ArrowUpRight, Crosshair, MapPin, Plus, WifiOff } from 'lucide-react';
import { protocol, type Report } from '../lib/types';
import { Status } from './UI';

export function MapPage({
  reports,
  focus,
  onSelect,
  onCreate,
}: {
  reports: Report[];
  focus?: string;
  onSelect: (r: Report) => void;
  onCreate: () => void;
}) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const [selectedId, setSelectedId] = useState(focus || '');
  const [tileError, setTileError] = useState(false);
  const selected = reports.find((r) => r.id === selectedId);
  useEffect(() => {
    if (!container.current) return;
    const instance = L.map(container.current, {
      zoomControl: false,
      scrollWheelZoom: false,
      attributionControl: true,
    }).setView([-25.434, -49.275], 14);
    map.current = instance;
    instance.attributionControl.setPrefix(false);
    L.control
      .zoom({ position: 'topright', zoomInTitle: 'Aproximar', zoomOutTitle: 'Afastar' })
      .addTo(instance);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>',
    })
      .on('tileerror', () => setTileError(true))
      .on('tileload', () => setTileError(false))
      .addTo(instance);
    reports.forEach((r) => {
      const icon = L.divIcon({
        className: `urban-marker marker-${r.status}`,
        html: '<span><i></i></span>',
        iconSize: [30, 38],
        iconAnchor: [15, 38],
      });
      const tooltip = document.createElement('span');
      tooltip.textContent = r.title;
      L.marker([r.latitude, r.longitude], { icon, title: r.title, alt: `Localização: ${r.title}` })
        .addTo(instance)
        .bindTooltip(tooltip, { direction: 'top', offset: [0, -32] })
        .on('click', () => setSelectedId(r.id));
    });
    const target = reports.find((r) => r.id === focus);
    if (target) instance.setView([target.latitude, target.longitude], 16);
    else if (reports.length)
      instance.fitBounds(L.latLngBounds(reports.map((r) => [r.latitude, r.longitude])), {
        padding: [50, 50],
        maxZoom: 16,
      });
    const observer = new ResizeObserver(() => instance.invalidateSize());
    observer.observe(container.current);
    return () => {
      observer.disconnect();
      instance.remove();
      map.current = null;
    };
  }, [reports, focus]);
  function select(r: Report) {
    setSelectedId(r.id);
    map.current?.flyTo([r.latitude, r.longitude], 16, {
      duration: 0.6,
      animate: !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    });
  }
  return (
    <section className="map-page">
      <div className="section-heading">
        <div>
          <p className="eyebrow purple">TERRITÓRIO URBANO</p>
          <h1>Mapa de ocorrências</h1>
          <p>Explore a localização dos seus registros pela cidade.</p>
        </div>
        <button className="primary-button" onClick={onCreate}>
          <Plus size={17} />
          Nova ocorrência
        </button>
      </div>
      <div className="map-layout">
        <aside className="map-sidebar">
          <div className="map-sidebar-title">
            <MapPin size={17} />
            <strong>Seus registros</strong>
            <span>{reports.length}</span>
          </div>
          {reports.length ? (
            reports.map((r) => (
              <button
                key={r.id}
                className={`map-list-item ${r.id === selectedId ? 'chosen' : ''}`}
                onClick={() => select(r)}
              >
                <img src={r.photo_url} alt="" />
                <span>
                  <small>{protocol(r)}</small>
                  <strong>{r.title}</strong>
                  <span>{r.address}</span>
                </span>
              </button>
            ))
          ) : (
            <p className="empty-note">Crie uma ocorrência para vê-la no mapa.</p>
          )}
        </aside>
        <div className="map-frame">
          <div
            className="map-canvas"
            ref={container}
            role="region"
            aria-label="Mapa interativo das ocorrências"
          />
          <button
            className="map-fit"
            title="Enquadrar todos os registros"
            aria-label="Enquadrar todos os registros"
            onClick={() => {
              setSelectedId('');
              if (reports.length)
                map.current?.fitBounds(
                  L.latLngBounds(reports.map((r) => [r.latitude, r.longitude])),
                  { padding: [50, 50], maxZoom: 16 },
                );
              else map.current?.setView([-25.434, -49.275], 14);
            }}
          >
            <Crosshair size={19} />
          </button>
          {tileError && (
            <div className="map-offline">
              <WifiOff size={15} />
              Mapa de fundo indisponível. Os pontos e registros continuam acessíveis.
            </div>
          )}
          {selected && (
            <div className="map-selection">
              <div>
                <Status value={selected.status} />
                <strong>{selected.title}</strong>
                <small>
                  {selected.latitude.toFixed(5)}, {selected.longitude.toFixed(5)}
                </small>
              </div>
              <button className="secondary-button compact" onClick={() => onSelect(selected)}>
                Detalhes
                <ArrowUpRight size={15} />
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
