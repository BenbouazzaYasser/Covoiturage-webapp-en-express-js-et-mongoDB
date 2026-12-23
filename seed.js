// Seed de démonstration : quelques conducteurs et trajets à venir au Maroc.
// Relancer le script remplace uniquement les trajets des conducteurs de démo.
// Les prix sont en dirhams (DH).
const mongoose = require('mongoose')
require('dotenv').config()
const bcrypt = require('bcryptjs')
const User = require('./User.js')
const Trip = require('./Trip.js')

function at(daysFromNow, hour, minute) {
    const date = new Date()
    date.setDate(date.getDate() + daysFromNow)
    date.setHours(hour, minute || 0, 0, 0)
    return date
}

async function seed() {
    await mongoose.connect(process.env.MONGO_URI)

    // Nettoyage des anciens comptes de démo (version française précédente).
    const legacyEmails = ['camille@covoitgo.fr', 'lucas@covoitgo.fr', 'emma@covoitgo.fr']
    const legacyUsers = await User.find({ email: { $in: legacyEmails } })
    if (legacyUsers.length > 0) {
        const legacyIds = legacyUsers.map(function (u) { return u._id })
        await Trip.deleteMany({ driver: { $in: legacyIds } })
        await User.deleteMany({ email: { $in: legacyEmails } })
    }

    const password = await bcrypt.hash('demo1234', 10)
    const drivers = [
        { name: 'Yasmine El Amrani', email: 'yasmine@covoitgo.ma' },
        { name: 'Omar Benali', email: 'omar@covoitgo.ma' },
        { name: 'Salma Idrissi', email: 'salma@covoitgo.ma' }
    ]

    const users = {}
    for (const driver of drivers) {
        users[driver.email] = await User.findOneAndUpdate(
            { email: driver.email },
            { name: driver.name, email: driver.email, password: password },
            { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
        )
    }

    const ids = Object.values(users).map(function (u) { return u._id })
    await Trip.deleteMany({ driver: { $in: ids } })

    await Trip.insertMany([
        {
            from: 'Casablanca', to: 'Rabat', date: at(2, 8, 0), price: 30, seats: 3,
            driver: users['yasmine@covoitgo.ma']._id,
            requests: [
                { passenger: users['salma@covoitgo.ma']._id, status: 'pending' }
            ]
        },
        {
            from: 'Rabat', to: 'Tanger', date: at(3, 9, 30), price: 80, seats: 2,
            driver: users['omar@covoitgo.ma']._id
        },
        {
            from: 'Marrakech', to: 'Agadir', date: at(4, 14, 0), price: 90, seats: 3,
            driver: users['salma@covoitgo.ma']._id
        },
        {
            from: 'Agadir', to: 'Essaouira', date: at(1, 7, 30), price: 60, seats: 2,
            driver: users['yasmine@covoitgo.ma']._id,
            requests: [
                { passenger: users['omar@covoitgo.ma']._id, status: 'accepted' }
            ]
        },
        {
            from: 'Fès', to: 'Meknès', date: at(5, 18, 0), price: 25, seats: 3,
            driver: users['omar@covoitgo.ma']._id
        },
        {
            from: 'Tanger', to: 'Tétouan', date: at(6, 10, 0), price: 20, seats: 2,
            driver: users['salma@covoitgo.ma']._id
        },
        {
            from: 'Casablanca', to: 'Marrakech', date: at(7, 11, 0), price: 100, seats: 3,
            driver: users['yasmine@covoitgo.ma']._id
        },
        {
            from: 'Rabat', to: 'Fès', date: at(8, 16, 30), price: 70, seats: 2,
            driver: users['omar@covoitgo.ma']._id
        }
    ])

    console.log('Seed terminé : 3 conducteurs de démo et 8 trajets ajoutés.')
    console.log('Comptes de démo (mot de passe : demo1234) :')
    for (const driver of drivers) {
        console.log('  - ' + driver.email)
    }
}

seed()
    .catch(function (error) {
        console.error('Seed échoué :', error.message)
        process.exitCode = 1
    })
    .finally(function () {
        mongoose.disconnect()
    })
