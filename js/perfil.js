// perfil.js
document.addEventListener('DOMContentLoaded', async () => {
    const perfilForm = document.getElementById('perfilForm');
    const btnEdit = document.getElementById('btnEdit');
    const btnSave = document.getElementById('btnSave');
    const inputs = perfilForm.querySelectorAll('input[name]');

    try {
        const res = await fetch('../api/auth.php?action=me');
        if (res.status === 401) {
            window.location.href = 'index.html';
            return;
        }
        
        const data = await res.json();
        if (data.success) {
            const user = data.data;
            
            // Populate fields
            const nameEl = document.querySelector('.login-title');
            const roleEl = document.querySelector('.login-subtitle');
            const avatarImg = document.querySelector('.foto img');
            
            if (nameEl) nameEl.textContent = user.nome;
            if (avatarImg) avatarImg.src = user.avatar_url;
            
            document.getElementById('name').value = user.nome;
            document.getElementById('email').value = user.email;
            
            if (user.role === 'aluno') {
                if (roleEl) roleEl.textContent = `Aluno ${user.classe || ''}`;
                const classeInput = document.getElementById('classe');
                if (classeInput) classeInput.value = user.classe || '';
            } else {
                if (roleEl) roleEl.textContent = user.role.charAt(0).toUpperCase() + user.role.slice(1);
            }
        }
    } catch (e) {
        console.error('Erro ao carregar perfil', e);
    }

    // Toggle Edit Mode
    btnEdit?.addEventListener('click', () => {
        inputs.forEach(input => input.readOnly = false);
        btnEdit.style.display = 'none';
        btnSave.style.display = 'block';
        if (document.getElementById('avatar_label')) {
            document.getElementById('avatar_label').style.display = 'flex';
        }
        inputs[0].focus();
    });

    // Save Changes
    perfilForm?.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const formData = new FormData(perfilForm);

        try {
            btnSave.disabled = true;
            btnSave.textContent = 'A salvar...';

            const res = await fetch('../api/auth.php?action=update_profile', {
                method: 'POST',
                body: formData // Use FormData for file uploads
            });

            const result = await res.json();
            if (result.success) {
                alert(result.message);
                inputs.forEach(input => input.readOnly = true);
                btnEdit.style.display = 'block';
                btnSave.style.display = 'none';
                if (document.getElementById('avatar_label')) {
                    document.getElementById('avatar_label').style.display = 'none';
                }
                
                // Recarregar para ver mudanças (incluindo novo avatar)
                location.reload();
            } else {
                alert(result.message);
            }
        } catch (e) {
            console.error(e);
            alert('Erro ao atualizar perfil.');
        } finally {
            btnSave.disabled = false;
            btnSave.textContent = 'Salvar Alterações';
        }
    });

    // Handle avatar preview
    document.getElementById('avatar_input')?.addEventListener('change', function(e) {
        if (this.files && this.files[0]) {
            const reader = new FileReader();
            reader.onload = function(ex) {
                document.querySelector('.foto img').src = ex.target.result;
            }
            reader.readAsDataURL(this.files[0]);
        }
    });
});
