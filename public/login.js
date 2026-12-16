let btn = document.getElementById('button')
let message = document.getElementById('message')
const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/

const emailInput = document.getElementById('login-email')
const passwordInput = document.getElementById('login-password')

function validate(showError){
    let email = emailInput.value.trim()
    let password = passwordInput.value

    if(email === "" || password === ""){
        if(showError !== false) message.textContent = "Saisir tout les champs"
        btn.disabled = true
    }
    else if(!emailRegex.test(email)){
        if(showError !== false) message.textContent = "email invalide"
        btn.disabled = true
    }
    else{
        message.textContent = ""
        btn.disabled = false
    }

}

;[emailInput, passwordInput].forEach(function(input){
    input.addEventListener("input", function(){
        validate()
    })
})

validate(false) // sets the correct state after autofill without showing an error
