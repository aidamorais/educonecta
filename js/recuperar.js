const recoveryForm = document.getElementById('recoveryForm');
const errorMessage = document.getElementById('errorMessage');
const recoveryButton = document.getElementById('recoveryButton');

function showError(msg) {
    errorMessage.textContent = msg;
    errorMessage.classList.add('show');
}

function clearError() {
    errorMessage.textContent = '';
    errorMessage.classList.remove('show');
}

recoveryForm.addEventListener('submit', async function(e) {
    e.preventDefault();
    clearError();

    const numero = document.getElementById('numero').value.trim();
    const email = document.getElementById('email').value.trim();
    const new_password = document.getElementById('new_password').value;

    if (!numero || !email || !new_password) {
        showError('Preencha todos os campos.');
        return;
    }

    if (new_password.length < 6) {
        showError('A nova palavra-passe deve ter pelo menos 6 caracteres.');
        return;
    }

    recoveryButton.disabled = true;
    recoveryButton.textContent = 'Aguarde...';

    try {
        const response = await fetch('../api/auth.php?action=recover', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: new URLSearchParams({
                numero: numero,
                email: email,
                new_password: new_password
            })
        });

        const result = await response.json();

        if (result.success) {
            alert(result.message);
            window.location.href = result.redirect; // redireciona para index.html
        } else {
            showError(result.message);
            recoveryButton.disabled = false;
            recoveryButton.textContent = 'Alterar Palavra-passe';
        }
    } catch (err) {
        showError('Erro de conexão. Tente novamente.');
        console.error(err);
        recoveryButton.disabled = false;
        recoveryButton.textContent = 'Alterar Palavra-passe';
    }
});
