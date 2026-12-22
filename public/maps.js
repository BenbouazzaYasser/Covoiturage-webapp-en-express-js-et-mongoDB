let mapElement = document.getElementById('map')

if (mapElement) {
    let map = L.map('map', { scrollWheelZoom: false }).setView([46.6, 2.4], 5)

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    }).addTo(map)

    // Add a city here if the demo uses another one.
    let cities = {
        'paris': [48.8566, 2.3522],
        'lyon': [45.7640, 4.8357],
        'marseille': [43.2965, 5.3698],
        'toulouse': [43.6047, 1.4442],
        'nice': [43.7102, 7.2620],
        'nantes': [47.2184, -1.5536],
        'montpellier': [43.6108, 3.8767],
        'strasbourg': [48.5734, 7.7521],
        'bordeaux': [44.8378, -0.5792],
        'lille': [50.6292, 3.0573],
        'rennes': [48.1173, -1.6778],
        'reims': [49.2583, 4.0317],
        'toulon': [43.1242, 5.9280],
        'grenoble': [45.1885, 5.7245],
        'dijon': [47.3220, 5.0415],
        'angers': [47.4784, -0.5632],
        'nimes': [43.8367, 4.3601],
        'clermont-ferrand': [45.7772, 3.0870],
        'le mans': [48.0061, 0.1996],
        'aix-en-provence': [43.5297, 5.4474]
    }

    let tripElements = document.querySelectorAll('[data-from][data-to]')
    let shownCities = {}
    let points = []

    // Add one marker per city and return its coordinates.
    function addCity(name) {
        let key = name.trim().toLowerCase()
        let point = cities[key]
        if (!point) {
            return null
        }
        if (!shownCities[key]) {
            L.marker(point).addTo(map).bindPopup(name)
            shownCities[key] = true
            points.push(point)
        }
        return point
    }

    for (let i = 0; i < tripElements.length; i++) {
        let from = addCity(tripElements[i].dataset.from)
        let to = addCity(tripElements[i].dataset.to)
        if (from && to) {
            L.polyline([from, to], {
                color: '#c9a97b',
                weight: 2,
                dashArray: '6 6'
            }).addTo(map)
        }
    }

    if (points.length > 0) {
        map.fitBounds(points, { padding: [30, 30] })
    }
}
