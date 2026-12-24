document.querySelectorAll('.conversation-item').forEach(item => {
    item.addEventListener('click', function() {
        const user = this.getAttribute('data-user');
        window.location.href = mensagens.html?user=${user};
    });
});