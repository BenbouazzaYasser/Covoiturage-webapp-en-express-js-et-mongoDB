const mongoose = require('mongoose')

const requestSchema = new mongoose.Schema({
	passenger: {
		type: mongoose.Schema.Types.ObjectId,
		ref: 'User',
		required: true,
	},
	status: {
		type: String,
		enum: ['pending', 'accepted', 'rejected', 'cancelled'],

		default: "pending",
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
		default: null,
	},
	price: {
		type: Number,
		min: 0,

		default: 0
	},
	seats: {
		type: Number,
		min: 1,
		max: 8,
		default: 3,
	},
	driver: {
		type: mongoose.Schema.Types.ObjectId,
		ref: "User",

		default: null
	},
	requests: {
		type: [requestSchema],
		default: [],
	},
})

module.exports = mongoose.model("Trip", tripSchema)
