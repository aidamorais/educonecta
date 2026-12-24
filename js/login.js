// Selecionar elementos do DOM
const loginForm = document.getElementById('loginForm');
const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');
const loginButton = document.getElementById('loginButton');
const errorMessage = document.getElementById('errorMessage');
const togglePasswordBtn = document.querySelector('.toggle-password');

// Função para mostrar/ocultar senha
function togglePasswordVisibility() {
    const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
    passwordInput.setAttribute('type', type);
    
    // Alternar ícone do olho
    const icon = togglePasswordBtn.querySelector('i');
    icon.classList.toggle('fa-eye');
    icon.classList.toggle('fa-eye-slash');
}

// Função para validar email
function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

// Função para validar senha
function isValidPassword(password) {
    return password.length >= 6;
}

// Função para mostrar erro
function showError(message) {
    errorMessage.textContent = message;
    errorMessage.classList.add('show');
    
    // Destacar campos com erro
    if (message.includes('email')) {
        emailInput.style.borderColor = '#e53e3e';
    }
    if (message.includes('palavra-passe') || message.includes('senha')) {
        passwordInput.style.borderColor = '#e53e3e';
    }
}

// Função para limpar erros
function clearErrors() {
    errorMessage.textContent = '';
    errorMessage.classList.remove('show');
    emailInput.style.borderColor = '';
    passwordInput.style.borderColor = '';
}

// Função para realizar login na API
function doLogin(email, password) {
    return fetch('../api/auth.php?action=login', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
            email: email,
            password: password
        })
    }).then(response => response.json());
}

// Função para lidar com o envio do formulário
async function handleSubmit(event) {
    event.preventDefault();
    
    // Limpar erros anteriores
    clearErrors();
    
    // Obter valores dos inputs
    const email = emailInput.value.trim();
    const password = passwordInput.value;
    
    // Validações
    if (!email || !password) {
        showError('Por favor, preencha todos os campos.');
        return;
    }
    
    if (!isValidEmail(email)) {
        showError('Por favor, insira um email válido.');
        return;
    }
    
    if (!isValidPassword(password)) {
        showError('A palavra-passe deve ter pelo menos 6 caracteres.');
        return;
    }
    
    // Mostrar estado de carregamento
    loginButton.classList.add('loading');
    loginButton.disabled = true;
    
    try {
        // Fazer login na API
        const result = await doLogin(email, password);
        
        if (result.success) {
            console.log('Login successful:', result);
            //alert('Login bem-sucedido! Redirecionando...');
            window.location.href = result.redirect;
        } else {
            showError(result.message);
            loginButton.classList.remove('loading');
            loginButton.disabled = false;
        }
    } catch (error) {
        showError('Erro ao comunicar com o servidor. Verifique a conexão.');
        console.error(error);
        loginButton.classList.remove('loading');
        loginButton.disabled = false;
    }
}

// Função para limpar campos (opcional)
function resetForm() {
    loginForm.reset();
    clearErrors();
}

// Event Listeners
loginForm.addEventListener('submit', handleSubmit);

togglePasswordBtn.addEventListener('click', togglePasswordVisibility);

// Limpar erros quando o usuário começa a digitar
emailInput.addEventListener('input', () => {
    if (errorMessage.classList.contains('show')) {
        clearErrors();
    }
});

passwordInput.addEventListener('input', () => {
    if (errorMessage.classList.contains('show')) {
        clearErrors();
    }
});

// Validar email em tempo real (opcional)
emailInput.addEventListener('blur', () => {
    const email = emailInput.value.trim();
    if (email && !isValidEmail(email)) {
        showError('Por favor, insira um email válido.');
    }
});

// Opção para mostrar mensagem de boas-vindas ao carregar a página
document.addEventListener('DOMContentLoaded', async () => {
    console.log('Página de login do EduConecta carregada!');

    // Se já há sessão ativa, redirecionar direto para o feed
    try {
        const res = await fetch('../api/auth.php?action=me');
        if (res.ok) {
            const data = await res.json();
            if (data.success && data.data) {
                const role = data.data.role;
                if (role === 'professor' || role === 'coordenador' || role === 'moderador') {
                    window.location.href = 'paginainicialprof.html';
                } else {
                    window.location.href = 'pagina-inicial.html';
                }
                return;
            }
        }
    } catch (e) {
        // Sem sessão ativa, continuar na página de login normalmente
    }
});

// Prevenir que o botão de mostrar senha submeta o formulário
togglePasswordBtn.addEventListener('mousedown', (e) => {
    e.preventDefault();
});

// Adicionar suporte para tecla Enter no formulário
passwordInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        loginForm.dispatchEvent(new Event('submit'));
    }
});

// Função para verificar se o navegador suporta o tipo "email"
function checkEmailSupport() {
    const input = document.createElement('input');
    input.setAttribute('type', 'email');
    return input.type === 'email';
}

// Fallback para navegadores antigos
if (!checkEmailSupport()) {
    emailInput.type = 'text';
    emailInput.pattern = '[^@\\s]+@[^@\\s]+\\.[^@\\s]+';
    emailInput.placeholder = 'seu@email.com (formato email)';
}

// Exportar funções para uso global (se necessário)
window.eduConecta = {
    resetForm,
    togglePasswordVisibility,
    isValidEmail,
    isValidPassword
};