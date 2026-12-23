const express = require('express')
require('dotenv').config()
const mongoose = require('mongoose')
const jwt = require('jsonwebtoken')
const cookieParser = require('cookie-parser')
const bcrypt = require('bcryptjs')
const User = require('./User.js')
const Trip = require('./Trip.js')
const { prepareTrips } = require('./helpers.js')

const nunjucks = require('nunjucks')

const app = express()
nunjucks.configure('views', {
    autoescape: true,
    express: app,
    noCache: process.env.NODE_ENV !== 'production'
})
app.set('view engine', 'njk')
app.use(express.static('public'))
app.use(express.urlencoded({ extended: true }))
app.use(cookieParser())

mongoose.connect(process.env.MONGO_URI).then(function () {
    console.log('Connection to database')
}).catch(function (error) {
    console.log('Database connection failed:', error.message)
})

// Count accepted passengers on a trip.
function countAccepted(trip) {
    let count = 0
    for (let i = 0; i < trip.requests.length; i++) {
        if (trip.requests[i].status === 'accepted') {
            count = count + 1
        }
    }
    return count
}

// Protect pages that need a logged-in user.
function requireLogin(req, res, next) {
    if (!req.cookies.token) {
        return res.redirect('/login')
    }
    try {
        req.user = jwt.verify(req.cookies.token, process.env.JWT_SECRET)
        next()
    } catch (error) {
        res.clearCookie('token')
        res.redirect('/login')
    }
}

// Show the logged-in user on the home page when the cookie is valid.
function optionalUser(req, res, next) {
    req.user = null
    if (req.cookies.token) {
        try {
            req.user = jwt.verify(req.cookies.token, process.env.JWT_SECRET)
        } catch (error) {
            res.clearCookie('token')
        }
    }
    next()
}

app.get('/', optionalUser, async function (req, res) {
    const trips = await Trip.find({ date: { $gte: new Date() } })
        .populate('driver', 'name email')
        .populate('requests.passenger', 'name email')
        .sort({ date: 1 })
    res.render('home', {
        user: req.user,
        trips: prepareTrips(trips, req.user)
    })
})

// ---- Sign up / log in / log out ----

app.get('/signup', function (req, res) {
    res.render('signup', { error: null, values: { name: '', email: '' } })
})

app.post('/signup', async function (req, res) {
    const name = req.body.name.trim()
    const email = req.body.email.trim()
    const password = req.body.password
    const values = { name: name, email: email }

    if (name === '' || email === '' || password.length < 8) {
        return res.status(400).render('signup', {
            error: 'Remplissez tous les champs (8 caractères minimum pour le mot de passe).',
            values: values
        })
    }
    if (password !== req.body.password_confirm) {
        return res.status(400).render('signup', {
            error: 'Les mots de passe ne correspondent pas.',
            values: values
        })
    }

    try {
        const hashedPassword = await bcrypt.hash(password, 10)
        await User.create({ name: name, email: email, password: hashedPassword })
        res.redirect('/login')
    } catch (error) {
        res.status(400).render('signup', {
            error: 'Ce nom ou cet email est déjà utilisé.',
            values: values
        })
    }
})

app.get('/login', function (req, res) {
    res.render('login', { email: '', error: null })
})

app.post('/login', async function (req, res) {
    const email = req.body.email.trim()
    const user = await User.findOne({ email: email })

    let passwordOk = false
    if (user) {
        passwordOk = await bcrypt.compare(req.body.password, user.password)
    }
    if (!passwordOk) {
        return res.status(401).render('login', { email: email, error: 'Email ou mot de passe incorrect.' })
    }

    const token = jwt.sign({ id: user._id, email: user.email }, process.env.JWT_SECRET, { expiresIn: '1h' })
    res.cookie('token', token, {
        httpOnly: true,
        sameSite: 'strict',
        maxAge: 3600 * 1000
    })
    res.redirect('/')
})

app.post('/logout', function (req, res) {
    res.clearCookie('token')
    res.redirect('/')
})

// ---- Seat requests (the trips list is shown on the home page) ----

app.post('/trips/:id/requests', requireLogin, async function (req, res) {
    const trip = await Trip.findById(req.params.id)
    if (!trip || trip.driver.equals(req.user.id) || countAccepted(trip) >= trip.seats) {
        return res.redirect('/#trajets')
    }

    // One request per passenger and per trip.
    for (let i = 0; i < trip.requests.length; i++) {
        if (trip.requests[i].passenger.equals(req.user.id)) {
            return res.redirect('/#trajets')
        }
    }

    trip.requests.push({ passenger: req.user.id })
    await trip.save()
    res.redirect('/#trajets')
})

// ---- Dashboard: publish trips and answer requests ----

async function showDashboard(req, res, status, errorMessage) {
    const trips = await Trip.find({ driver: req.user.id })
        .populate('driver', 'name email')
        .populate('requests.passenger', 'name email')
        .sort({ _id: -1 })
    res.status(status).render('dashboard', { trips: prepareTrips(trips, req.user), user: req.user, error: errorMessage })
}

app.get('/dashboard', requireLogin, async function (req, res) {
    await showDashboard(req, res, 200, null)
})

app.post('/dashboard/trips', requireLogin, async function (req, res) {
    const from = req.body.from.trim()
    const to = req.body.to.trim()
    const date = new Date(req.body.date)
    const seats = Number(req.body.seats)
    const price = Number(req.body.price || 0)

    if (from === '' || to === '' || isNaN(date.getTime()) || date <= new Date() ||
        isNaN(seats) || seats < 1 || seats > 8 || isNaN(price) || price < 0) {
        return await showDashboard(req, res, 400, 'Vérifiez le départ, l’arrivée, la date (dans le futur), les places et le prix.')
    }

    await Trip.create({
        from: from,
        to: to,
        date: date,
        seats: seats,
        price: price,
        driver: req.user.id
    })
    res.redirect('/dashboard')
})

app.post('/dashboard/requests/:tripId/:requestId/:action', requireLogin, async function (req, res) {
    const trip = await Trip.findById(req.params.tripId)
    if (!trip || !trip.driver.equals(req.user.id)) {
        return res.redirect('/dashboard')
    }

    const request = trip.requests.id(req.params.requestId)
    if (!request) {
        return res.redirect('/dashboard')
    }

    if (req.params.action === 'accept') {
        if (countAccepted(trip) >= trip.seats) {
            return res.redirect('/dashboard')
        }
        request.status = 'accepted'
    } else {
        request.status = 'rejected'
    }

    await trip.save()
    res.redirect('/dashboard')
})

const port = process.env.PORT || 3000
app.listen(port, function () {
    console.log('Server running on port ' + port)
})
