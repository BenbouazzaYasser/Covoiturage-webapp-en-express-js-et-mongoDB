const express = require('express') // importing the express library
require('dotenv').config() // for getting credentials safely and not hardcoding them
const app = express() //declaring your application using the express library installed using npm packages
const mongoose = require('mongoose') // to get mongoose wrapper for mongodb (npm install mongoose dotenv)
const User = require("./User.js") // gets the user model from User.js file
const Trip = require('./Trip.js') // same but for trips
const jwt = require("jsonwebtoken") // for jwt tokens 
const cookieParser = require('cookie-parser') // for cookies because we'll need to send jwt trough cookies
const bcrypt = require('bcryptjs') // for encrypting the passwords before adding them to db
const {body, validationResult} = require("express-validator") // 2 functions from express-validator to validate the form backend wise

app.set('view engine','ejs') // setting the view engine as ejs to render dynamically data from the routes to HTML
app.use(express.json()) // to send json data
app.use(express.static('public')) // to render static pages  
app.use(express.urlencoded({extended: true})) // to allow access directly to HTML elements
app.use(cookieParser()); // for our app to be able to use cookies

mongoose.connect(process.env.MONGO_URI).then(
    () => console.log('Connection to database')).catch(
        (err) => console.error('Database connection failed:', err.message)) // connecting to mongodb and showing error messages just in case

function authenticateToken(req, res, next) { // function to check if the user has the jwt key in the cookies 
    const token = req.cookies.token; // looks for token in cookies instead of header (long story short, i used jwt for headers before, it's bad)
    if(!token){
        return res.status(401).json({ message: 'Authentication token required' }); // no tokie no entry
    }
    try{
        const decodedUser = jwt.verify(token, process.env.JWT_SECRET); 
        req.user = decodedUser;
        next();
    }catch(error){
        return res.status(403).json({message: 'Invalid or expired token'});
    }
}

app.get('/login', (req,res)=>{ // render the login page on a get request from the user
    res.render("login")
})

app.post('/login', async (req, res)=>{ // on a post request from the user
    try{
        const {email, password} = req.body
        const user =  await User.findOne({email: email}) //searches the db and sees if there's a matching record
        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({message: 'Invalid email or password'});
        }
        const token = jwt.sign( // to create the jwt 
            {  id: user._id, email: user.email },
            process.env.JWT_SECRET,
            { expiresIn: '1h' }
        );
        res.cookie('token', token, {  // to send the jwt on the cookie
            httpOnly: true, // sending it trough httpOnly to prevent XSS
            secure: process.env.NODE_ENV === "production",
            sameSite: 'strict',
            maxAge: 3600 * 1000
        });
        res.redirect('/');
    }catch(error){
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
})

app.get('/signup', (req,res)=>{
    res.render("signup")
})

app.post('/signup', 
    [
    body("name").trim().notEmpty().withMessage("Donnez votre nom"),
    body("email").trim().notEmpty().withMessage("Donnez votre email").isEmail().withMessage("Email invalide"),
    body("password").notEmpty().withMessage("Donnez votre mot de passe").isLength({ min: 8 }).withMessage("Mot de passe trop court"),
    body("password_confirm").custom((value, { req }) => value === req.body.password).withMessage("Les mots de passe ne correspondent pas")
    ], 
    async (req, res)=>{
    try{ // anything in db requires an async function and good to add a try catch
        const { name, email, password } = req.body; 
        const validationErrors = validationResult(req) // getting validation results
        if(!validationErrors.isEmpty()){  // checking if validation results are all there and none are empty
            return res.status(400).json({ errors: validationErrors.array() }) 
        }
        const existingUser = await User.findOne({ email: email }); 
        if(existingUser) { // for if the user already exists in db
            return res.status(409).json({ message: 'User already exists' });
        }
        const hashedPassword = await bcrypt.hash(password, 10); // using bycript to hash the password
        const newUser = new User({ // creating user data with hashed password and adding it to db
            name,
            email,
            password: hashedPassword // insering the hashed password instead of normal one into the db
        })
        await newUser.save();
        res.status(201).json({ message: 'User registered successfully' })
    }catch(error){
        console.log(error)
        return res.status(400).json({ message: error.message })
    }
})

app.get('/',(req, res)=>{ // check if user has the jwt before letting him into the website
    res.render('home')
})

app.post('/trips', async (req, res)=>{ 
    try{
        const newTrip = new Trip(req.body)
        res.redirect(`/trips/${newTrip._id}`)
    }catch(error){
        console.log(error)
        res.status(400).json({ message: error.message })
    }
})

app.get('/trips', authenticateToken, async (req, res)=>{
    try {
        const trips = await Trip.find() // gets array of trips from db
        res.render('trip', { trips }) // sends the data to the view
    } catch (error) {
        res.status(500).json({ message: error.message })
    }
})

app.get('/trips/:id', authenticateToken, async (req, res)=>{
    try{
        const trip = await Trip.findById(req.params.id)
        if(!trip){  
            return res.status(404).json({message: 'Not found'})
        }
        res.render('trip', {trips : [trip]})
    }catch(error){
        console.log(error)
        res.status(500).json({message: error.message})
    }
})

const usersRouter = require('./routes/routes.js') // in case we want more modularity in the future

app.use('/routes', usersRouter) 

app.listen(process.env.PORT || 3000) // port that our app uses