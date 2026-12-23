let mapElement = document.getElementById('map')

if (mapElement) {
    let map = L.map('map', { scrollWheelZoom: false }).setView([32.5, -6.2], 6)

    // Fonds OpenStreetMap standard, assombris et teintés en vert via CSS.
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    }).addTo(map)

    // Épingle SVG nette (aucune image externe requise).
    let pinSvg = '<svg xmlns="http://www.w3.org/2000/svg" width="30" height="30" viewBox="0 0 24 24" aria-hidden="true">' +
        '<path d="M12 1.8a7.2 7.2 0 0 0-7.2 7.2C4.8 14.4 12 22.2 12 22.2s7.2-7.8 7.2-13.2A7.2 7.2 0 0 0 12 1.8z" fill="#2fbf9b" stroke="#ffffff" stroke-width="1.4"/>' +
        '<circle cx="12" cy="9" r="2.9" fill="#ffffff"/>' +
        '</svg>'
    let markerIcon = L.divIcon({
        className: 'trip-marker',
        html: pinSvg,
        iconSize: [30, 30],
        iconAnchor: [15, 28],
        popupAnchor: [0, -26]
    })

    // Add a city here if the demo uses another one.
    let cities = {
        'casablanca': [33.5731, -7.5898],
        'rabat': [34.0209, -6.8417],
        'marrakech': [31.6295, -7.9811],
        'agadir': [30.4278, -9.5981],
        'tanger': [35.7595, -5.8340],
        'fès': [34.0333, -5.0003],
        'fes': [34.0333, -5.0003],
        'meknès': [33.8935, -5.5473],
        'meknes': [33.8935, -5.5473],
        'oujda': [34.6814, -1.9086],
        'kénitra': [34.2610, -6.5802],
        'kenitra': [34.2610, -6.5802],
        'tétouan': [35.5708, -5.3683],
        'tetouan': [35.5708, -5.3683],
        'essaouira': [31.5085, -9.7595],
        'chefchaouen': [35.1688, -5.2636],
        'larache': [35.1931, -6.1612],
        'mohammedia': [33.6867, -7.3833],
        'el jadida': [33.2316, -8.5007],
        'béni mellal': [32.3377, -6.3500],
        'beni mellal': [32.3377, -6.3500],
        'khouribga': [32.8816, -6.9064],
        'taza': [34.2133, -4.0100],
        'nador': [35.1681, -2.9334],
        'laâyoune': [27.1253, -13.1625],
        'laayoune': [27.1253, -13.1625],
        'dakhla': [23.6975, -15.9363],
        'errachidia': [31.9335, -4.4246],
        'ouarzazate': [30.9335, -6.9370],
        'safi': [32.2932, -9.2373],
        'al hoceima': [35.2460, -3.9347],
        'ifrane': [33.4364, -5.1396],
        'ksar el kebir': [35.0050, -5.9043],
        'taroudant': [30.4700, -8.8700],
        'tiznit': [29.7000, -9.7300],
        'guelmim': [28.9870, -10.0550],
        'tan-tan': [28.4430, -11.1010],
        'boujdour': [26.1250, -14.4800]
    }

    let tripElements = document.querySelectorAll('[data-from][data-to]')
    let radiusInput = document.getElementById('radius')
    let radiusLabel = document.getElementById('radius-label')
    let radiusInfo = document.getElementById('radius-info')
    let radiusReset = document.getElementById('radius-reset')

    let tripLayer = L.layerGroup().addTo(map)
    let filterLayer = L.layerGroup().addTo(map)
    let filterCenter = null

    let defaultInfo = 'Cliquez sur la carte pour filtrer les trajets autour d\'un point.'

    function cityPoint(name) {
        let key = name.trim().toLowerCase()
        if (cities[key]) {
            return cities[key]
        }
        return null
    }

    function distanceKm(center, coords) {
        return center.distanceTo(L.latLng(coords[0], coords[1])) / 1000
    }

    // A trip matches when its departure OR arrival is inside the radius.
    // Trips with unknown cities stay visible since we cannot locate them.
    function tripMatches(trip) {
        if (!filterCenter) {
            return true
        }
        let radiusKm = Number(radiusInput.value)
        let from = cityPoint(trip.dataset.from)
        let to = cityPoint(trip.dataset.to)
        if (!from && !to) {
            return true
        }
        if (from && distanceKm(filterCenter, from) <= radiusKm) {
            return true
        }
        if (to && distanceKm(filterCenter, to) <= radiusKm) {
            return true
        }
        return false
    }

    function escapeHtml(text) {
        return String(text || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
    }

    // Popup d'une ville : toutes les infos des trajets qui la touchent.
    function popupHtml(name) {
        let key = name.trim().toLowerCase()
        let html = '<div class="map-popup"><div class="map-popup-title">' + escapeHtml(name) + '</div>'
        let count = 0

        for (let i = 0; i < tripElements.length; i++) {
            let element = tripElements[i]
            let fromKey = (element.dataset.from || '').trim().toLowerCase()
            let toKey = (element.dataset.to || '').trim().toLowerCase()
            if (fromKey !== key && toKey !== key) {
                continue
            }
            count = count + 1
            html += '<div class="map-popup-trip">' +
                '<div class="map-popup-route">' + escapeHtml(element.dataset.from) + ' → ' + escapeHtml(element.dataset.to) + '</div>' +
                '<div class="map-popup-meta">' + escapeHtml(element.dataset.date) +
                (element.dataset.driver ? ' · Conducteur : ' + escapeHtml(element.dataset.driver) : '') + '</div>' +
                '<div class="map-popup-meta">Prix : ' + escapeHtml(element.dataset.price) +
                ' · Places : ' + escapeHtml(element.dataset.remaining) + ' / ' + escapeHtml(element.dataset.seatsTotal) + '</div>' +
                '<a href="#" class="map-popup-link" data-trip-link="' + escapeHtml(element.dataset.tripId) + '">Voir le trajet</a>' +
                '</div>'
        }

        if (count === 0) {
            html += '<div class="map-popup-meta">Aucun trajet</div>'
        }
        html += '</div>'
        return html
    }

    function addCityToMap(name, points, shownCities) {
        let point = cityPoint(name)
        if (!point) {
            return null
        }
        let key = name.trim().toLowerCase()
        if (!shownCities[key]) {
            L.marker(point, { icon: markerIcon }).addTo(tripLayer).bindPopup(popupHtml(name))
            shownCities[key] = true
            points.push(point)
        }
        return point
    }

    // Marqueurs toujours visibles, sans lignes entre les villes :
    // seul le filtre par rayon masque/affiche les cartes de la liste.
    function renderTrips() {
        tripLayer.clearLayers()
        let points = []
        let shownCities = {}
        let visibleCount = 0

        for (let i = 0; i < tripElements.length; i++) {
            let element = tripElements[i]
            let matches = tripMatches(element)
            element.hidden = !matches
            if (matches) {
                visibleCount = visibleCount + 1
            }

            addCityToMap(element.dataset.from, points, shownCities)
            addCityToMap(element.dataset.to, points, shownCities)
        }

        return { points: points, visibleCount: visibleCount }
    }

    function updateFilter(fitMap) {
        filterLayer.clearLayers()

        if (!filterCenter) {
            radiusInput.disabled = true
            radiusReset.disabled = true
            radiusLabel.textContent = 'Choisissez un point sur la carte'
            radiusInfo.textContent = defaultInfo
            let result = renderTrips()
            if (fitMap && result.points.length > 0) {
                map.fitBounds(result.points, { padding: [30, 30] })
            }
            return
        }

        let radiusKm = Number(radiusInput.value)
        radiusInput.disabled = false
        radiusReset.disabled = false
        radiusLabel.textContent = radiusKm + ' km'

        L.circle(filterCenter, {
            radius: radiusKm * 1000,
            color: '#8cc49a',
            weight: 2,
            fillColor: '#6ea97b',
            fillOpacity: 0.16
        }).addTo(filterLayer)
        L.circleMarker(filterCenter, {
            radius: 5,
            color: '#f5f8f4',
            weight: 2,
            fillColor: '#6ea97b',
            fillOpacity: 1
        }).addTo(filterLayer)

        let result = renderTrips()
        let countText
        if (result.visibleCount === 0) {
            countText = 'Aucun trajet dans un rayon de ' + radiusKm + ' km.'
        } else if (result.visibleCount === 1) {
            countText = '1 trajet dans un rayon de ' + radiusKm + ' km.'
        } else {
            countText = result.visibleCount + ' trajets dans un rayon de ' + radiusKm + ' km.'
        }
        radiusInfo.textContent = countText

        if (fitMap) {
            map.fitBounds(filterLayer.getBounds(), { padding: [20, 20], maxZoom: 8 })
        }
    }

    // Lien « Voir le trajet » dans une popup : défile jusqu'à la carte et la surligne.
    // Capture : Leaflet arrête la propagation des clics dans les popups.
    mapElement.addEventListener('click', function (event) {
        let link = event.target.closest('[data-trip-link]')
        if (!link) {
            return
        }
        event.preventDefault()
        event.stopPropagation()
        let card = document.getElementById('trip-' + link.getAttribute('data-trip-link'))
        if (!card) {
            return
        }
        card.hidden = false
        map.closePopup()
        card.scrollIntoView({ behavior: 'smooth', block: 'center' })
        card.classList.add('trip-highlight')
        setTimeout(function () {
            card.classList.remove('trip-highlight')
        }, 3200)
    }, true)

    map.on('click', function (event) {
        filterCenter = event.latlng
        updateFilter(true)
    })

    radiusInput.addEventListener('input', function () {
        if (filterCenter) {
            updateFilter(false)
        }
    })

    radiusReset.addEventListener('click', function () {
        filterCenter = null
        updateFilter(true)
    })

    updateFilter(true)
}
