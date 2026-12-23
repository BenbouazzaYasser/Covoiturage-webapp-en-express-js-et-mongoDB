// Helpers côté serveur : toute la logique d'affichage vit ici,
// pour que les templates EJS ne contiennent presque que du HTML.

const LABELS = { pending: 'En attente', accepted: 'Acceptée', rejected: 'Refusée' }

function formatDate(date) {
    if (!date) {
        return 'Date à définir'
    }
    return new Date(date).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })
}

function formatPrice(price) {
    if (!price) {
        return 'Gratuit'
    }
    return price + ' DH'
}

// Transforme un trajet (document Mongoose) en objet simple déjà prêt à afficher :
// compteurs, libellés traduits, et l'action à proposer dans la liste publique.
function prepareTrip(trip, currentUser) {
    const userId = currentUser ? currentUser.id : null

    let accepted = 0
    let myRequest = null
    for (let i = 0; i < trip.requests.length; i++) {
        const request = trip.requests[i]
        if (request.status === 'accepted') {
            accepted = accepted + 1
        }
        if (userId && request.passenger && request.passenger._id.toString() === userId) {
            myRequest = request
        }
    }

    const remaining = trip.seats - accepted
    const isOwner = !!(userId && trip.driver && trip.driver._id.toString() === userId)

    let action = 'request'
    if (isOwner) {
        action = 'owner'
    } else if (!trip.driver) {
        action = 'unavailable'
    } else if (myRequest) {
        action = 'requested'
    } else if (remaining <= 0) {
        action = 'full'
    } else if (!currentUser) {
        action = 'login'
    }

    return {
        _id: trip._id,
        from: trip.from,
        to: trip.to,
        dateLabel: formatDate(trip.date),
        priceLabel: formatPrice(trip.price),
        seats: trip.seats,
        accepted: accepted,
        remaining: remaining,
        isComplet: remaining === 0,
        statusLabel: remaining === 0 ? 'Complet' : 'Ouvert',
        driverName: trip.driver ? trip.driver.name : null,
        hasDriver: !!trip.driver,
        isOwner: isOwner,
        action: action,
        myRequestLabel: myRequest ? (LABELS[myRequest.status] || myRequest.status) : null,
        requests: trip.requests.map(function (request) {
            return {
                _id: request._id,
                name: request.passenger ? request.passenger.name : 'Passager',
                email: request.passenger ? request.passenger.email : null,
                statusLabel: LABELS[request.status] || request.status,
                isPending: request.status === 'pending',
                canAccept: request.status === 'pending' && remaining > 0
            }
        })
    }
}

function prepareTrips(trips, currentUser) {
    return trips.map(function (trip) {
        return prepareTrip(trip, currentUser)
    })
}

module.exports = { formatDate, formatPrice, prepareTrip, prepareTrips }
