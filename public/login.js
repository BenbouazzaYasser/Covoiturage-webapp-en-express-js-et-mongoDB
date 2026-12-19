let btn = document.getElementById('button')
let message = document.getElementById('message')
let emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/
let emailInput = document.getElementById('login-email')
let passwordInput = document.getElementById('login-password')

function validate(showError) {
    let email = emailInput.value.trim()
    let password = passwordInput.value

    if (email === '' || password === '') {
        if (showError !== false) {
            message.textContent = 'Saisir tous les champs'
        }
        btn.disabled = true
    } else if (!emailRegex.test(email)) {
        if (showError !== false) {
            message.textContent = 'Email invalide'
        }
        btn.disabled = true
    } else {
        message.className = 'message'
        message.textContent = ''
        btn.disabled = false
    }
}

emailInput.addEventListener('input', function () {
    validate()
})

passwordInput.addEventListener('input', function () {
    validate()
})

validate(false) // set the button state after autofill without showing an error
