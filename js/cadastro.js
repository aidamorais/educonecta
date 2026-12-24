// Mostrar/Ocultar senha
document.querySelectorAll('.toggle-password').forEach(botao => {
    botao.addEventListener('click', function () {
        const input = this.previousElementSibling;
        const icone = this.querySelector('i');

        if (input.type === 'password') {
            input.type = 'text';
            icone.classList.replace('fa-eye', 'fa-eye-slash');
        } else {
            input.type = 'password';
            icone.classList.replace('fa-eye-slash', 'fa-eye');
        }
    });
});

// Manipular envio do formulário
const cadastroForm = document.getElementById('cadastroForm');
const errorMessage = document.getElementById('errorMessage');
const cadastroButton = document.getElementById('cadastroButton');

function showError(msg) {
    errorMessage.textContent = msg;
    errorMessage.classList.add('show');
}

function clearError() {
    errorMessage.textContent = '';
    errorMessage.classList.remove('show');
}

cadastroForm.addEventListener('submit', async function(e) {
    e.preventDefault();
    clearError();

    const numero = document.getElementById('numero').value.trim();
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirm_password').value;

    if (!numero || !password || !confirmPassword) {
        showError('Preencha todos os campos.');
        return;
    }

    if (password !== confirmPassword) {
        showError('As palavras-passe não coincidem.');
        return;
    }

    if (password.length < 6) {
        showError('A palavra-passe deve ter pelo menos 6 caracteres.');
        return;
    }

    cadastroButton.disabled = true;
    cadastroButton.textContent = 'Aguarde...';

    try {
        const response = await fetch('../api/auth.php?action=register', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: new URLSearchParams({
                numero: numero,
                password: password,
                confirm_password: confirmPassword
            })
        });

        const result = await response.json();

        if (result.success) {
            alert(result.message);
            window.location.href = result.redirect; // redireciona para index.html
        } else {
            showError(result.message);
            cadastroButton.disabled = false;
            cadastroButton.textContent = 'Cadastrar';
        }
    } catch (err) {
        showError('Erro de conexão. Tente novamente.');
        console.error(err);
        cadastroButton.disabled = false;
        cadastroButton.textContent = 'Cadastrar';
    }
});