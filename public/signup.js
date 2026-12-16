let btn = document.getElementById('button')
let message = document.getElementById('message')
const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/
const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,}$/

const nameInput = document.getElementById('signup-name')
const emailInput = document.getElementById('signup-email')
const passwordInput = document.getElementById('signup-password')
const confirmInput = document.getElementById('signup-confirm')

function validate(){
    let name = nameInput.value.trim()
    let email = emailInput.value.trim()
    let password = passwordInput.value
    let confirm = confirmInput.value

    if(name === "" || email === "" || password === "" || confirm === ""){
        message.textContent = "Saisir tout les champs"
        btn.disabled = true
    }
    else if(!emailRegex.test(email) || !passwordRegex.test(password)){
        message.textContent = "email ou mot de passe invalide"
        btn.disabled = true
    }
    else if(password !== confirm){
        message.textContent = "les mots de passe ne correspondent pas"
        btn.disabled = true
    }
    else{
        message.textContent = ""
        btn.disabled = false
    }

}

;[nameInput, emailInput, passwordInput, confirmInput].forEach(function(input){
    input.addEventListener("input", validate)
})
