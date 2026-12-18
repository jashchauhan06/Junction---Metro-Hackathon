import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import Icon from './Icon';
import { MapSkeleton } from './Skeletons';
import { PLANT_LOCATION } from '../data/dashboardData';

const cache = new Map();
const valid = p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite);
function marker(label, color, selected) {
  const el=document.createElement('div');
  el.className='spare-map-marker';
  const dot=document.createElement('span');
  dot.className='spare-map-dot';
  dot.style.background=color;
  if(selected) dot.style.transform='scale(1.25)';
  const caption=document.createElement('span');
  caption.className='spare-map-label';
  caption.textContent=label;
  el.append(dot,caption);
  return L.divIcon({html:el,className:'spare-map-icon',iconSize:[24,24],iconAnchor:[12,12]});
}

export default function LiveClusterMap({nodes=[],selectedId,onSelectNode,scope='hingna',className='',hubLocation=PLANT_LOCATION}) {
  const container=useRef(null), mapRef=useRef(null), layers=useRef(null), selectRef=useRef(onSelectNode);
  selectRef.current=onSelectNode;
  const [route,setRoute]=useState(null);
  const [state,setState]=useState('idle');
  const [tiles,setTiles]=useState('');
  const [tileState,setTileState]=useState('loading');
  const list=useMemo(()=>nodes.filter(n=>valid(n.coords)),[nodes]);
  const selected=list.find(n=>n.id===selectedId)||list[0];
  const hub=hubLocation.coords, from=selected?.coords;
  const key=from?from.join(',')+'->'+hub.join(','):'';
  const current=route?.key===key?route:null;
  useEffect(()=>{
    if(!from || from[0]===hub[0] && from[1]===hub[1]) {setRoute(null);setState('idle');return;}
    if(cache.has(key)){setRoute(cache.get(key));setState('ready');return;}
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),12000);
    let active=true;
    setRoute(null);setState('loading');
    const url='https://router.project-osrm.org/route/v1/driving/'+from[1]+','+from[0]+';'+hub[1]+','+hub[0]+'?overview=full&geometries=geojson';
    fetch(url,{signal:controller.signal}).then(r=>{if(!r.ok)throw Error();return r.json();}).then(data=>{
      const r=data.routes?.[0];
      if(!r?.geometry?.coordinates?.length||!Number.isFinite(r.distance)||!Number.isFinite(r.duration))throw Error();
      if(!active)return;
      const result={key,coords:r.geometry.coordinates.map(([lng,lat])=>[lat,lng]),km:(r.distance/1000).toFixed(1),minutes:Math.max(1,Math.ceil(r.duration/60))};
      if(cache.size>=100)cache.clear();
      cache.set(key,result);setRoute(result);setState('ready');
    }).catch(()=>{if(active)setState('unavailable');}).finally(()=>clearTimeout(timer));
    return ()=>{active=false;clearTimeout(timer);controller.abort();};
  },[key]);

  useEffect(()=>{
    if(!container.current)return;
    // Tile servers can stall without emitting an error. Release the skeleton
    // so the map and its controls remain usable.
    let hasTiles = false;
    const map = L.map(container.current, {
      center: hub,
      zoom: 13,
      minZoom: 3,
      maxZoom: 19,
      zoomControl: false,
      zoomAnimation: true,
      fadeAnimation: true,
      markerZoomAnimation: true,
      zoomSnap: 0.25,
      zoomDelta: 0.5,
      wheelPxPerZoomLevel: 90,
      wheelDebounceTime: 40,
      inertia: true,
      inertiaDeceleration: 3000,
    });
    mapRef.current=map;
    const loadingTimeout = setTimeout(() => {
      if (mapRef.current === map && !hasTiles) {
        setTileState('unavailable');
        setTiles('Map tiles are taking too long to load. Check your connection.');
      }
    }, 8000);
    layers.current=L.layerGroup().addTo(map);
    const mapsApiKey = import.meta.env.VITE_MAPS_API_KEY?.trim();
    const tileUrl = mapsApiKey
      ? `https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png?key=${encodeURIComponent(mapsApiKey)}`
      : 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';
    const primary=L.tileLayer(tileUrl,{attribution:'&copy; OpenStreetMap &copy; CARTO',maxZoom:19,keepBuffer:4,updateWhenZooming:true}).addTo(map);
    primary.on('tileload',()=>{if(mapRef.current===map){hasTiles=true;clearTimeout(loadingTimeout);setTileState('ready');setTiles('');}});
    let fallback;
    primary.on('tileerror',()=>{
      if(fallback || mapRef.current!==map)return;
      setTiles('Using fallback map tiles');
      fallback=L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'&copy; OpenStreetMap contributors',maxZoom:19}).addTo(map);
      fallback.on('tileerror',()=>{if(mapRef.current===map){setTiles('Map tiles unavailable. Check your connection.');setTileState('unavailable');}});
      fallback.on('tileload',()=>{if(mapRef.current===map){hasTiles=true;clearTimeout(loadingTimeout);setTiles('Using fallback map tiles');setTileState('ready');}});
      primary.remove();
    });
    const resize=new ResizeObserver(()=>{if(mapRef.current===map)map.invalidateSize({animate:false});});
    resize.observe(container.current);
    return ()=>{clearTimeout(loadingTimeout);resize.disconnect();mapRef.current=null;layers.current=null;map.stop();map.remove();};
  },[]);

  const fitAll=(animated=true)=>{
    const map=mapRef.current;
    if(!map)return;
    const bounds=L.latLngBounds([hub,...list.map(n=>n.coords)]);
    const maxZoom=scope==='india'?6:scope==='nagpur'?12:15;
    if(animated){
      map.flyToBounds(bounds,{padding:[35,65],maxZoom,duration:0.45});
    }else{
      map.fitBounds(bounds,{padding:[35,65],maxZoom,animate:false});
    }
  };
  useEffect(()=>{fitAll(false);},[list,scope]);
  useEffect(()=>{
    const group=layers.current;
    if(!group)return;
    group.clearLayers();
    const atHub=from && from[0]===hub[0] && from[1]===hub[1];
    const hubInList=list.some(n=>n.coords[0]===hub[0] && n.coords[1]===hub[1]);
    if(!hubInList)L.marker(hub,{icon:marker(hubLocation.name,'#1e3a8a',false)}).addTo(group);
    if(current)L.polyline(current.coords,{color:'#1e3a8a',weight:5,opacity:0.85}).addTo(group);
    else if(from && !atHub)L.polyline([hub,from],{color:'#64748b',weight:2,dashArray:'5 7'}).addTo(group);
    list.forEach(n=>{
      const color=n.status==='SOS active'?'#ef4444':n.status==='Confirmed stock'?'#16a34a':'#f97316';
      L.marker(n.coords,{icon:marker(n.name,color,n.id===selected?.id),title:n.name,keyboard:true,zIndexOffset:n.id===selected?.id?500:100})
        .addTo(group).on('click',()=>selectRef.current?.(n.id));
    });
  },[list,selected,current,scope]);

  const showRoute=()=>{
    const map=mapRef.current;
    if(!map||!from)return;
    map.flyToBounds(L.latLngBounds(current?.coords||[hub,from]),{padding:[45,65],maxZoom:16,duration:0.45});
  };
  return <div className={`relative isolate overflow-hidden rounded-lg border border-gray-200 ${className}`}>
    <div ref={container} className="absolute inset-0 z-0" aria-label="Interactive industrial map"/>
    {selected && <div className="absolute top-3 left-3 z-[400] bg-white rounded-xl px-3 py-2 shadow-md max-w-[75%]">
      <div className="font-bold text-xs">{selected.name}</div>
      <div className="text-xs text-gray-600">{state==='loading'?'Loading road route…':current?
        `${current.km} km by road · ${current.minutes} min`:state==='unavailable'?'Road route unavailable · dashed line is approximate':selected.area||selected.distance}</div>
      <button className="text-xs font-semibold text-brand-600 mt-1" onClick={showRoute}>Show route</button>
    </div>}
    {tileState==='loading' && <MapSkeleton />}
    {tiles && <div className="absolute bottom-2 left-2 z-[400] bg-white rounded px-2 py-1 text-xs">{tiles}</div>}
    <div className="absolute bottom-7 right-3 z-[400] flex flex-col bg-white rounded-lg shadow border">
      <button aria-label="Zoom in" className="p-2 border-b hover:bg-gray-50 cursor-pointer" onClick={()=>mapRef.current?.zoomIn(0.75,{animate:true})}><Icon name="plus" className="w-4 h-4"/></button>
      <button aria-label="Zoom out" className="p-2 border-b hover:bg-gray-50 cursor-pointer" onClick={()=>mapRef.current?.zoomOut(0.75,{animate:true})}><Icon name="minus" className="w-4 h-4"/></button>
      <button aria-label="Recenter map" className="p-2 hover:bg-gray-50 cursor-pointer" onClick={()=>fitAll(true)}><Icon name="navigation" className="w-4 h-4"/></button>
    </div>
  </div>;
}

