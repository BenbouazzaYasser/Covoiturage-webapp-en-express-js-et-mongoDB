let btn = document.getElementById('button')
let message = document.getElementById('message')
let emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/
let passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,}$/
let nameInput = document.getElementById('signup-name')
let emailInput = document.getElementById('signup-email')
let passwordInput = document.getElementById('signup-password')
let confirmInput = document.getElementById('signup-confirm')

function validate() {
    let name = nameInput.value.trim()
    let email = emailInput.value.trim()
    let password = passwordInput.value
    let confirm = confirmInput.value

    if (name === '' || email === '' || password === '' || confirm === '') {
        message.textContent = 'Saisir tous les champs'
        btn.disabled = true
    } else if (!emailRegex.test(email) || !passwordRegex.test(password)) {
        message.textContent = 'Email ou mot de passe invalide'
        btn.disabled = true
    } else if (password !== confirm) {
        message.textContent = 'Les mots de passe ne correspondent pas'
        btn.disabled = true
    } else {
        message.className = 'message'
        message.textContent = ''
        btn.disabled = false
    }
}

nameInput.addEventListener('input', validate)
emailInput.addEventListener('input', validate)
passwordInput.addEventListener('input', validate)
confirmInput.addEventListener('input', validate)
