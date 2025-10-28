// ======= SCROLL SPY FOR AUTO MENU SWITCH =======
const sections = document.querySelectorAll('.pane');
const navTabs = document.querySelectorAll('.tab');

window.addEventListener('scroll', () => {
    let scrollPos = window.scrollY + window.innerHeight / 3;

    sections.forEach(section => {
        if (scrollPos >= section.offsetTop && scrollPos < section.offsetTop + section.offsetHeight) {
            const id = section.id;
            navTabs.forEach(tab => tab.classList.toggle('active', tab.dataset.target === id));
        }
    });
});

// ======= LEAFLET MAP =======
const map = L.map('map').setView([-6.2088, 106.8456], 11);

// Basemap
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap contributors'
}).addTo(map);

// Layer groups
const markersLayer = L.layerGroup().addTo(map);
let heatLayer = null;

// ======= LOAD MARKERS =======
async function loadMarkers(url) {
    try {
        const res = await fetch(url);
        if (!res.ok) throw new Error("Gagal memuat data fasum");
        const geojson = await res.json();

        markersLayer.clearLayers();

        L.geoJSON(geojson, {
            pointToLayer: (feature, latlng) => L.circleMarker(latlng, {
                radius: 8, fillColor: '#ff7b00', color: '#fff', weight: 1, fillOpacity: 0.9
            }),
            onEachFeature: (feature, layer) => {
                const p = feature.properties;
                layer.bindPopup(`<strong>${p.nama_fasum}</strong><br>Energi: ${p.energi_kwh ?? '-'} kWh<br>Unit Piezo: ${p.unit_piezo ?? '-'}`);
            }
        }).addTo(markersLayer);
    } catch (err) { console.error(err); }
}

// ======= LOAD HEATMAP =======
async function loadHeat(url) {
    try {
        const res = await fetch(url);
        if (!res.ok) throw new Error("Gagal memuat data heatmap");
        const geojson = await res.json();

        const heatPoints = geojson.features.map(f => {
            const [lng, lat] = f.geometry.coordinates;
            const pop = f.properties.populasi;
            return [lat, lng, Math.max(0.1, pop / 22000)];
        });

        heatLayer = L.heatLayer(heatPoints, { 
            radius: 55, 
            blur: 35, 
            minOpacity: 0.4, 
            gradient: { 0.2: 'blue', 0.4: 'lime', 0.6: 'orange', 0.8: 'red' } 
        });
        const chkHeat = document.getElementById('chkHeat');
        if (chkHeat && chkHeat.checked) heatLayer.addTo(map);
    } catch (err) { console.error(err); }
}

// ======= OVERLAY CONTROL =======
const overlayControls = L.control({ position: 'topright' });
overlayControls.onAdd = function () {
    const div = L.DomUtil.create('div', 'overlay-control card');
    div.innerHTML = `<label><input type="checkbox" id="chkMarker" checked> Marker Fasum</label><br>
                     <label><input type="checkbox" id="chkHeat" checked> Heatmap Populasi</label>`;
    return div;
};
overlayControls.addTo(map);

// Toggle checkbox
document.addEventListener('change', e => {
    if (e.target.id === 'chkMarker') e.target.checked ? map.addLayer(markersLayer) : map.removeLayer(markersLayer);
    if (e.target.id === 'chkHeat' && heatLayer) e.target.checked ? map.addLayer(heatLayer) : map.removeLayer(heatLayer);
});

// ======= LEGEND =======
const legend = L.control({ position: 'bottomright' });
legend.onAdd = function () {
    const div = L.DomUtil.create('div', 'leaflet-control legend');
    div.innerHTML = `<strong>Legenda</strong><br>
    <span style="color:#ff7b00;">●</span> Fasilitas umum (marker)<br>
    <span style="color:red;">■</span> Daerah sangat padat<br>
    <span style="color:orange;">■</span> Daerah padat<br>
    <span style="color:lime;">■</span> Daerah sedang<br>
    <span style="color:blue;">■</span> Daerah rendah`;
    return div;
};
legend.addTo(map);

// ======= GEOLOCATION =======
if ('geolocation' in navigator) {
    navigator.geolocation.getCurrentPosition(pos => {
        const { latitude, longitude } = pos.coords;
        L.circleMarker([latitude, longitude], { 
            radius: 8, fillColor: '#007bff', color: '#fff', weight: 1, fillOpacity: 0.9 
        })
            .addTo(map)
            .bindPopup("Lokasi kamu sekarang");
    }, err => console.warn('Gagal ambil lokasi', err));
}

// ======= LOAD DATA =======
loadMarkers('data/fasum_points.geojson');
loadHeat('data/population_heat.geojson');

// ======= CHART.JS DI HOME =======
const ctx = document.getElementById('energyChart');
if (ctx) {
    new Chart(ctx, {
        type: 'bar',
        data: {
            labels: ['Jakarta Pusat', 'Jakarta Timur', 'Jakarta Selatan', 'Jakarta Barat', 'Jakarta Utara'],
            datasets: [{
                label: 'Potensi Energi (kWh/minggu)',
                data: [420, 380, 350, 310, 290],
                backgroundColor: ['#6cc57c', '#8ddca4', '#a7e9b9', '#bdf0cc', '#d8f3dc']
            }]
        },
        options: {
            plugins: {
                legend: { display: false },
                title: {
                    display: true,
                    text: 'Perkiraan Potensi Energi Piezoelectric di DKI Jakarta',
                    font: { size: 14 }
                }
            },
            scales: { y: { beginAtZero: true } }
        }
    });
}

// ======= ANIMASI FADE-IN SAAT SCROLL =======
const panes = document.querySelectorAll('.pane');
const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) entry.target.classList.add('visible');
    });
}, { threshold: 0.2 });
panes.forEach(pane => observer.observe(pane));

// ======= NAVBAR GANTI WARNA SAAT SCROLL =======
window.addEventListener('scroll', () => {
    const topbar = document.querySelector('.topbar');
    if (window.scrollY > 80) topbar.classList.add('scrolled');
    else topbar.classList.remove('scrolled');
});

// ======= KLIK MENU LANGSUNG SCROLL HALUS KE SECTION =======
navTabs.forEach(tab => {
    tab.addEventListener('click', e => {
        e.preventDefault();
        const targetId = tab.dataset.target;
        const targetSection = document.getElementById(targetId);
        if (targetSection) {
            window.scrollTo({
                top: targetSection.offsetTop - 70,
                behavior: 'smooth'
            });
        }
    });
});

// ======= SCROLL TO TOP BUTTON =======
const scrollBtn = document.createElement('button');
scrollBtn.id = 'scrollTopBtn';
scrollBtn.innerHTML = '⬆';
document.body.appendChild(scrollBtn);

scrollBtn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
});

window.addEventListener('scroll', () => {
    scrollBtn.style.display = window.scrollY > 300 ? 'block' : 'none';
});
