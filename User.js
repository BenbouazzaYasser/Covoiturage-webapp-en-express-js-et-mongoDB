const mongoose = require('mongoose') // creates our schema

const userSchema = new mongoose.Schema({
    name:{
        type: String,
        required: [true, "Name is required"],
        unique: true
    },
    email: {
        type: String,
        required: [true, "Email is required"],
        unique: true
    },
    password: {
        type: String,
        required: [true, "Password is required"]
    }
})

const User = mongoose.model("User", userSchema) // creates the model for our schema

module.exports = User