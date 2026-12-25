const { cityName } = require('./cities.js')

const LABELS = { pending: 'En attente', accepted: 'Acceptée', rejected: 'Refusée', cancelled: 'Annulée' }

const formatDate = date => {
  if (!date) {
    return "Date à définir"
  }
  return new Date(date).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })
}

const formatPrice = price => {
  if (price) {
    return price + ' DH'
  }
  return "Gratuit"
}

const prepareTrip = (trip, currentUser) => {
  const myRequest = trip.requests.find(request => {
    return currentUser && request.passenger && request.passenger._id.toString() === currentUser.id
  })

  const remaining = trip.seats - trip.requests.filter(request => request.status === 'accepted').length
  const isOwner = !!currentUser && trip.driver && trip.driver._id.toString() === currentUser.id

  // priorite : proprio > pas de conducteur > deja demande > complet > pas connecte
  let action = 'request'
  if (isOwner) {
    action = "owner"
  } else if (!trip.driver) {
    action = 'unavailable'
  } else if (myRequest) {
    action = "requested"
  } else if (remaining <= 0) {
    action = 'full'
  } else if (!currentUser) {
    action = "login"
  }

  return {
    _id: trip._id,
    from: cityName(trip.from),
    to: cityName(trip.to),
    dateLabel: formatDate(trip.date),
    priceLabel: formatPrice(trip.price),
    seats: trip.seats,
    accepted: trip.seats - remaining,
    remaining: remaining,

    isComplet: remaining === 0,
    statusLabel: remaining === 0 && 'Complet' || "Ouvert",
    driverName: trip.driver && trip.driver.name || null,
    hasDriver: !!trip.driver,
    isOwner: isOwner,
    action: action,
    myRequestId: myRequest && myRequest._id || null,
    myRequestLabel: myRequest && (LABELS[myRequest.status] || myRequest.status) || null,
    canCancel: !!myRequest && (myRequest.status === 'pending' || myRequest.status === 'accepted') &&
      !!trip.date && new Date(trip.date).getTime() > Date.now(),
    requests: trip.requests.map(request => ({
      _id: request._id,
      name: request.passenger && request.passenger.name || 'Passager',
      email: request.passenger && request.passenger.email || null,
      statusLabel: LABELS[request.status] || request.status,
      isPending: request.status === 'pending',
      canAccept: request.status === 'pending' && remaining > 0
    }))
  }
}

const prepareTrips = (trips, currentUser) => trips.map(trip => prepareTrip(trip, currentUser))

module.exports = { formatDate, formatPrice, prepareTrip, prepareTrips }
