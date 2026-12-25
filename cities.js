// Shared list of cities.
const CITIES = [
  { name: 'Casablanca' },
  { name: 'Rabat' },
  { name: 'Marrakech' },
  { name: 'Agadir' },
  { name: 'Tanger' },
  { name: 'Fès' },
  { name: 'Meknès' },
  { name: 'Oujda' },
  { name: 'Kénitra' },
  { name: 'Tétouan' },
  { name: 'Essaouira' },
  { name: 'Chefchaouen' },
  { name: 'Larache' },
  { name: 'Mohammedia' },
  { name: 'El Jadida' },
  { name: 'Béni Mellal' },
  { name: 'Khouribga' },
  { name: 'Taza' },
  { name: 'Nador' },
  { name: 'Laâyoune' },
  { name: 'Dakhla' },
  { name: 'Errachidia' },
  { name: 'Ouarzazate' },
  { name: 'Safi' },
  { name: 'Al Hoceima' },
  { name: 'Ifrane' },
  { name: 'Ksar El Kebir' },
  { name: 'Taroudant' },
  { name: 'Tiznit' },
  { name: 'Guelmim' },
  { name: 'Tan-Tan' },
  { name: 'Boujdour' }
]

// " Fès ", "fes" and "FES" all normalise to the same key.
const normalizeCityName = name => {
  if (!name) {
    return ''
  }
  return String(name)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
}

const byNormalizedName = new Map(CITIES.map(city => [normalizeCityName(city.name), city]))

const findCity = name => byNormalizedName.get(normalizeCityName(name)) || null

const cityName = name => {
  if (findCity(name)) {
    return findCity(name).name
  }
  return name
}

module.exports = { CITIES, normalizeCityName, findCity, cityName }
