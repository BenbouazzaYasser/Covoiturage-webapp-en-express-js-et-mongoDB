const express = require('express')
require('dotenv').config()
const mongoose = require("mongoose")
const jwt = require('jsonwebtoken')
const cookieParser = require('cookie-parser')
const bcrypt = require('bcryptjs')
const User = require('./User.js')
const Trip = require("./Trip.js")
const Rating = require("./Rating.js")
const { prepareTrips, formatDate, formatPrice } = require('./helpers.js')
const { CITIES, findCity, cityName } = require('./cities.js')
const nunjucks = require("nunjucks")

const app = express()

nunjucks.configure('views', {
  autoescape: true,
  express: app,
  noCache: process.env.NODE_ENV !== 'production'
})

app.set('view engine', 'njk')
app.use(express.static("public"))
app.use(express.urlencoded({ extended: true }))
app.use(cookieParser())

mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('Connection to database'))
  .catch(error => console.log("Database connection failed:", error.message))

// compte les demandes acceptees pour un trajet
const countAccepted = trip => trip.requests.filter(request => request.status === 'accepted').length

const requireLogin = (req, res, next) => {
  if (!req.cookies.token) {
    return res.redirect('/login')
  }
  try {
    req.user = jwt.verify(req.cookies.token, process.env.JWT_SECRET)
    next()
  } catch (err) {
    res.clearCookie('token')
    return res.redirect("/login")
  }
}

const optionalUser = (req, res, next) => {
  req.user = null
  if (req.cookies.token) {
    try {
      req.user = jwt.verify(req.cookies.token, process.env.JWT_SECRET)
    } catch (error) {
      res.clearCookie("token")
    }
  }
  next()
}

const parseDay = value => {
  if (value.length !== 10 || value[4] !== '-' || value[7] !== '-') {
    return null
  }
  if (isNaN(new Date(value + 'T00:00:00').getTime())) {
    return null
  }
  return new Date(value + 'T00:00:00')
}

const dayRange = value => {
  if (parseDay(value) < new Date()) {
    return {
      $gte: new Date(),
      $lt: new Date(parseDay(value).getFullYear(), parseDay(value).getMonth(), parseDay(value).getDate() + 1)
    }
  }
  return {
    $gte: parseDay(value),
    $lt: new Date(parseDay(value).getFullYear(), parseDay(value).getMonth(), parseDay(value).getDate() + 1)
  }
}

const searchError = req => {
  if (req.query.from && !findCity(req.query.from)) {
    return 'Ville de départ invalide.'
  }
  if (req.query.to && !findCity(req.query.to)) {
    return 'Ville d’arrivée invalide.'
  }
  if (req.query.date && !parseDay(req.query.date)) {
    return 'Date invalide.'
  }
  if (req.query.maxPrice && (isNaN(Number(req.query.maxPrice)) || Number(req.query.maxPrice) < 0)) {
    return 'Prix maximum invalide.'
  }
  return null
}

const signupValues = req => ({ name: req.body.name.trim(), email: req.body.email.trim() })

const isTripDriver = (trip, userId) => !!trip.driver && trip.driver.equals(userId)

const isAcceptedPassenger = (trip, userId) => trip.requests.some(request =>
  request.status === 'accepted' && request.passenger && request.passenger.equals(userId))

const averageScore = stats => {
  if (stats.length > 0) {
    return Math.round(stats[0].average * 10) / 10
  }
  return null
}

const ratingCount = stats => {
  if (stats.length > 0) {
    return stats[0].count
  }
  return 0
}

const passengerRateTargets = (trip, ratings) => {
  if (!trip.driver) {
    return []
  }
  return [{
    id: trip.driver._id,
    name: trip.driver.name,
    rated: ratings.some(rating =>
      String(rating.trip) === String(trip._id) && String(rating.target) === String(trip.driver._id))
  }]
}

app.get('/', optionalUser, async (req, res) => {
  if (searchError(req)) {
    return res.status(400).render('home', {
      user: req.user,
      trips: [],
      cities: CITIES,
      filters: req.query,
      error: searchError(req)
    })
  }

  res.render('home', {
    user: req.user,
    trips: prepareTrips(await Trip.find({
      date: req.query.date && dayRange(req.query.date) || { $gte: new Date() },
      ...(req.query.from && { from: findCity(req.query.from).name }),
      ...(req.query.to && { to: findCity(req.query.to).name }),
      ...(req.query.maxPrice && { price: { $lte: Number(req.query.maxPrice) } })
    })
      .populate('driver', 'name email')
      .populate('requests.passenger', 'name email')
      .sort({ date: 1 }), req.user).filter(trip => trip.remaining > 0),
    cities: CITIES,
    filters: req.query,
    error: null
  })
})

app.get('/signup', (req, res) => res.render('signup', { error: null, values: { name: '', email: '' } }))

app.post("/signup", async (req, res) => {
  if (req.body.name.trim() === '' || req.body.email.trim() === '' || req.body.password.length < 8) {
    return res.status(400).render('signup', {
      error: "Remplissez tous les champs (8 caractères minimum pour le mot de passe).",
      values: signupValues(req)
    })
  }
  if (req.body.password !== req.body.password_confirm) {
    return res.status(400).render("signup", {
      error: 'Les mots de passe ne correspondent pas.',
      values: signupValues(req)
    })
  }

  try {
    await User.create({
      name: req.body.name.trim(),
      email: req.body.email.trim(),
      password: await bcrypt.hash(req.body.password, 10)
    })
    res.redirect('/login')
  } catch (error) {
    // doublon email ou nom
    res.status(400).render('signup', {
      error: "Ce nom ou cet email est déjà utilisé.",
      values: signupValues(req)
    })
  }
})

app.get("/login", (req, res) => res.render('login', { email: '', error: null }))

app.post('/login', (req, res) => User.findOne({ email: req.body.email.trim() }).then(async user => {
  if (!user || !await bcrypt.compare(req.body.password, user.password)) {
    return res.status(401).render("login", { email: req.body.email.trim(), error: "Email ou mot de passe incorrect." })
  }

  res.cookie("token", jwt.sign({ id: user._id, email: user.email }, process.env.JWT_SECRET, { expiresIn: '1h' }), {
    httpOnly: true,
    sameSite: 'strict',
    maxAge: 3600 * 1000
  })
  res.redirect('/')
}))

app.post('/logout', (req, res) => {
  res.clearCookie("token")
  res.redirect('/')
})

app.post('/trips/:id/requests', requireLogin, (req, res) => Trip.findById(req.params.id).then(async trip => {
  if (!trip || trip.driver && trip.driver.equals(req.user.id) || countAccepted(trip) >= trip.seats ||
    trip.requests.some(request => request.passenger && request.passenger.equals(req.user.id))) {
    return res.redirect('/#trajets')
  }

  trip.requests.push({ passenger: req.user.id })
  await trip.save()
  res.redirect('/#trajets')
}))

app.post('/trips/:id/requests/:requestId/cancel', requireLogin, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id) || !mongoose.isValidObjectId(req.params.requestId)) {
    return res.status(400).send('Demande invalide.')
  }

  // Atomic: only cancels the user's own pending/accepted request on a future trip.
  if (!await Trip.findOneAndUpdate(
    {
      _id: req.params.id,
      date: { $gt: new Date() },
      requests: {
        $elemMatch: {
          _id: req.params.requestId,
          passenger: req.user.id,
          status: { $in: ['pending', 'accepted'] }
        }
      }
    },
    { $set: { 'requests.$.status': 'cancelled' } },
    { new: true }
  )) {
    return res.status(404).send('Réservation introuvable ou non annulable.')
  }
  res.redirect('/#trajets')
})

const showDashboard = async (req, res, status, errorMessage) => {
  res.status(status).render('dashboard', {
    trips: prepareTrips(await Trip.find({ driver: req.user.id })
      .populate('driver', 'name email')
      .populate('requests.passenger', 'name email')
      .sort({ _id: -1 }), req.user),
    user: req.user,
    error: errorMessage,
    cities: CITIES
  })
}

app.get('/dashboard', requireLogin, (req, res) => showDashboard(req, res, 200, null))

app.get('/trips/history', requireLogin, (req, res) => Promise.all([
  Trip.find({ driver: req.user.id, date: { $lt: new Date() } })
    .populate('driver', 'name email')
    .populate('requests.passenger', 'name email')
    .sort({ date: -1 }),
  Trip.find({
    date: { $lt: new Date() },
    requests: { $elemMatch: { passenger: req.user.id, status: 'accepted' } }
  })
    .populate('driver', 'name email')
    .populate('requests.passenger', 'name email')
    .sort({ date: -1 })
]).then(results => Rating.find({
  author: req.user.id,
  trip: { $in: results[0].concat(results[1]).map(trip => trip._id) }
}).then(ratings => {
  res.render('history', {
    user: req.user,
    driverTrips: results[0].map(trip => ({
      _id: trip._id,
      from: cityName(trip.from),
      to: cityName(trip.to),
      dateLabel: formatDate(trip.date),
      priceLabel: formatPrice(trip.price),
      accepted: trip.requests.filter(request => request.status === 'accepted').length,
      seats: trip.seats,
      rateTargets: trip.requests
        .filter(request => request.status === 'accepted' && request.passenger)
        .map(request => ({
          id: request.passenger._id,
          name: request.passenger.name,
          rated: ratings.some(rating =>
            String(rating.trip) === String(trip._id) && String(rating.target) === String(request.passenger._id))
        }))
    })),
    passengerTrips: results[1].map(trip => ({
      _id: trip._id,
      from: cityName(trip.from),
      to: cityName(trip.to),
      dateLabel: formatDate(trip.date),
      priceLabel: formatPrice(trip.price),
      driverName: trip.driver && trip.driver.name || null,
      rateTargets: passengerRateTargets(trip, ratings)
    }))
  })
})))

app.post('/trips/:id/ratings', requireLogin, (req, res) => {
  // 1. Champs envoyes par le formulaire.
  if (!mongoose.isValidObjectId(req.params.id) || !mongoose.isValidObjectId(req.body.target)) {
    return res.status(400).send('Demande de note invalide.')
  }
  if (!Number.isInteger(Number(req.body.score)) || Number(req.body.score) < 1 || Number(req.body.score) > 5) {
    return res.status(400).send('La note doit être un entier entre 1 et 5.')
  }
  if (String(req.body.comment || '').trim().length > 1000) {
    return res.status(400).send('Le commentaire est trop long (1000 caractères maximum).')
  }
  if (String(req.body.target) === String(req.user.id)) {
    return res.status(400).send('Vous ne pouvez pas vous noter vous-même.')
  }

  // 2. Le trajet doit exister et etre deja parti.
  return Trip.findById(req.params.id).then(trip => {
    if (!trip) {
      return res.status(404).send('Trajet introuvable.')
    }
    if (!trip.date || trip.date >= new Date()) {
      return res.status(400).send('Vous pouvez noter seulement après le départ.')
    }

    // 3. L'auteur doit etre le conducteur ou un passager accepte.
    if (!isTripDriver(trip, req.user.id) && !isAcceptedPassenger(trip, req.user.id)) {
      return res.status(400).send('Vous ne pouvez pas noter ce trajet.')
    }

    // 4. Conducteur -> passager accepte ; passager -> conducteur.
    if (isTripDriver(trip, req.user.id) && !isAcceptedPassenger(trip, req.body.target)) {
      return res.status(400).send('Vous pouvez noter seulement les passagers acceptés.')
    }
    if (!isTripDriver(trip, req.user.id) && (!trip.driver || !trip.driver.equals(req.body.target))) {
      return res.status(400).send('Un passager peut noter seulement le conducteur.')
    }

    // 5. Une seule note par auteur, destinataire et trajet (index unique).
    return Rating.create({
      author: req.user.id,
      target: req.body.target,
      trip: trip._id,
      score: Number(req.body.score),
      comment: String(req.body.comment || '').trim()
    }).then(() => res.redirect('/trips/history')).catch(error => {
      if (error.code === 11000) {
        return res.status(400).send('Vous avez déjà noté cette personne pour ce trajet.')
      }
      throw error
    })
  })
})

app.get('/users/:id', optionalUser, (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).send('Utilisateur invalide.')
  }
  return User.findById(req.params.id).then(profileUser => {
    if (!profileUser) {
      return res.status(404).send('Utilisateur introuvable.')
    }
    return Rating.aggregate([
      { $match: { target: new mongoose.Types.ObjectId(req.params.id) } },
      { $group: { _id: null, average: { $avg: '$score' }, count: { $sum: 1 } } }
    ]).then(stats => res.render('profile', {
      user: req.user,
      profileUser: profileUser,
      average: averageScore(stats),
      count: ratingCount(stats)
    }))
  })
})

app.post("/dashboard/trips", requireLogin, async (req, res) => {
  if (!findCity(req.body.from) || !findCity(req.body.to) ||
    findCity(req.body.from).name === findCity(req.body.to).name ||
    isNaN(new Date(req.body.date).getTime()) || new Date(req.body.date) <= new Date() ||
    isNaN(Number(req.body.seats)) || Number(req.body.seats) < 1 || Number(req.body.seats) > 8 ||
    isNaN(Number(req.body.price || 0)) || Number(req.body.price || 0) < 0) {
    return showDashboard(req, res, 400, 'Vérifiez le départ et l’arrivée (villes différentes, dans la liste), la date (dans le futur), les places et le prix.')
  }

  await Trip.create({
    from: findCity(req.body.from).name,
    to: findCity(req.body.to).name,
    date: new Date(req.body.date),
    seats: Number(req.body.seats),
    price: Number(req.body.price || 0),
    driver: req.user.id
  })
  res.redirect("/dashboard")
})

app.post('/dashboard/requests/:tripId/:requestId/:action', requireLogin, (req, res) =>
  Trip.findById(req.params.tripId).then(async trip => {
    if (!trip || !trip.driver || !trip.driver.equals(req.user.id)) {
      return res.redirect('/dashboard')
    }
    if (!trip.requests.id(req.params.requestId)) {
      return res.redirect('/dashboard')
    }

    if (req.params.action === 'accept') {
      if (countAccepted(trip) >= trip.seats) {
        return res.redirect("/dashboard")
      }
      trip.requests.id(req.params.requestId).status = "accepted"
    } else {
      trip.requests.id(req.params.requestId).status = 'rejected'
    }

    await trip.save()
    res.redirect('/dashboard')
  }))

app.listen(process.env.PORT || 3000, () =>
  console.log("Server running on port " + (process.env.PORT || 3000)))
