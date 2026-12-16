const mongoose = require('mongoose') 

const tripSchema = new mongoose.Schema({
    from:{
        type: String,
        required: true,
    },
    to: {
        type: String,
        required: true,
    },
})

module.exports = mongoose.model("Trip", tripSchema) // creates the model for our schema