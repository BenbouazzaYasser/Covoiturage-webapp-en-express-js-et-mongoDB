const mongoose = require('mongoose')

const ratingSchema = new mongoose.Schema({
	author: {
		type: mongoose.Schema.Types.ObjectId,
		ref: 'User',
		required: true,
	},
	target: {
		type: mongoose.Schema.Types.ObjectId,
		ref: 'User',
		required: true,
	},
	trip: {
		type: mongoose.Schema.Types.ObjectId,
		ref: 'Trip',
		required: true,
	},
	score: {
		type: Number,
		min: 1,
		max: 5,
		required: true,
	},
	comment: {
		type: String,
		trim: true,
		default: '',
	},
})

ratingSchema.index({ author: 1, target: 1, trip: 1 }, { unique: true })

module.exports = mongoose.model('Rating', ratingSchema)
