const mongoose = require('mongoose') 

// A passenger asking the driver for a seat on a trip.
const requestSchema = new mongoose.Schema({
    passenger: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    status: {
        type: String,
        enum: ['pending', 'accepted', 'rejected'],
        default: 'pending',
    },
})

const tripSchema = new mongoose.Schema({
    from:{
        type: String,
        required: true,
        trim: true,
    },
    to: {
        type: String,
        required: true,
        trim: true,
    },
    date: {
        type: Date,
        default: null, // optional so trips created before the dashboard still load
    },
    price: {
        type: Number,
        min: 0,
        default: 0,
    },
    seats: {
        type: Number,
        min: 1,
        max: 8,
        default: 3,
    },
    driver: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null,
    },
    requests: {
        type: [requestSchema],
        default: [],
    },
})

module.exports = mongoose.model("Trip", tripSchema) // creates the model for our schema
