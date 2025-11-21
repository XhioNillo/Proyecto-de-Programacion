/**
 * ====================================
 * SISTEMA DE LOGIN SIMPLIFICADO
 * ====================================
 */

'use strict';

// ====================================
// CONFIGURACIÓN
// ====================================

const CONFIG = {
    apiURL: 'http://localhost:3000/api/auth/login',
    timeout: 10000
};

// ====================================
// ELEMENTOS DEL DOM
// ====================================

const elementos = {
    form: document.getElementById('loginForm'),
    usuario: document.getElementById('usuario'),
    password: document.getElementById('password'),
    btnSubmit: document.getElementById('btnSubmit'),
    btnContent: document.querySelector('.btn-content'),
    btnLoader: document.querySelector('.btn-loader'),
    alertMessage: document.getElementById('alertMessage'),
    togglePassword: document.getElementById('togglePassword'),
    rememberMe: document.getElementById('rememberMe'),
    usuarioError: document.getElementById('usuarioError'),
    passwordError: document.getElementById('passwordError')
};

// ====================================
// FUNCIONES DE UTILIDAD
// ====================================

function mostrarAlerta(mensaje, tipo = 'error') {
    const alertText = elementos.alertMessage.querySelector('.alert-text');
    alertText.textContent = mensaje;
    
    elementos.alertMessage.className = 'alert ' + tipo;
    elementos.alertMessage.style.display = 'flex';
    
    if (tipo !== 'success') {
        setTimeout(() => ocultarAlerta(), 5000);
    }
}

function ocultarAlerta() {
    elementos.alertMessage.style.display = 'none';
}

function mostrarError(input, errorElement, mensaje) {
    input.classList.add('error');
    errorElement.textContent = mensaje;
}

function limpiarError(input, errorElement) {
    input.classList.remove('error');
    errorElement.textContent = '';
}

function limpiarErrores() {
    limpiarError(elementos.usuario, elementos.usuarioError);
    limpiarError(elementos.password, elementos.passwordError);
}

function setearCargando(cargando) {
    elementos.btnSubmit.disabled = cargando;
    
    if (cargando) {
        elementos.btnContent.style.display = 'none';
        elementos.btnLoader.style.display = 'flex';
    } else {
        elementos.btnContent.style.display = 'flex';
        elementos.btnLoader.style.display = 'none';
    }
}

// ====================================
// VALIDACIÓN
// ====================================

function validarFormulario() {
    limpiarErrores();
    let valido = true;
    
    const usuario = elementos.usuario.value.trim();
    const password = elementos.password.value;
    
    // Validar usuario
    if (!usuario) {
        mostrarError(elementos.usuario, elementos.usuarioError, 'El usuario es requerido');
        valido = false;
    } else if (usuario.length < 3) {
        mostrarError(elementos.usuario, elementos.usuarioError, 'El usuario debe tener al menos 3 caracteres');
        valido = false;
    }
    
    // Validar contraseña
    if (!password) {
        mostrarError(elementos.password, elementos.passwordError, 'La contraseña es requerida');
        valido = false;
    } else if (password.length < 6) {
        mostrarError(elementos.password, elementos.passwordError, 'La contraseña debe tener al menos 6 caracteres');
        valido = false;
    }
    
    return valido;
}

// ====================================
// ALMACENAMIENTO
// ====================================

function guardarSesion(token, userData) {
    sessionStorage.setItem('authToken', token);
    sessionStorage.setItem('userData', JSON.stringify(userData));
}

function guardarUsuarioRecordado(usuario) {
    if (elementos.rememberMe.checked) {
        localStorage.setItem('rememberedUser', usuario);
    } else {
        localStorage.removeItem('rememberedUser');
    }
}

function cargarUsuarioRecordado() {
    const usuario = localStorage.getItem('rememberedUser');
    if (usuario) {
        elementos.usuario.value = usuario;
        elementos.rememberMe.checked = true;
    }
}

// ====================================
// LOGIN
// ====================================

async function realizarLogin(usuario, password) {
    const response = await fetch(CONFIG.apiURL, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ usuario, password }),
        signal: AbortSignal.timeout(CONFIG.timeout)
    });
    
    const data = await response.json();
    
    if (!response.ok) {
        throw new Error(data.message || 'Error al iniciar sesión');
    }
    
    return data;
}

async function handleSubmit(event) {
    event.preventDefault();
    
    // Validar formulario
    if (!validarFormulario()) {
        return;
    }
    
    const usuario = elementos.usuario.value.trim();
    const password = elementos.password.value;
    
    setearCargando(true);
    ocultarAlerta();
    
    try {
        // Realizar login
        const data = await realizarLogin(usuario, password);
        
        // Guardar sesión
        guardarSesion(data.token, data.user);
        
        // Recordar usuario si está activado
        guardarUsuarioRecordado(usuario);
        
        // Mostrar éxito
        mostrarAlerta('¡Inicio de sesión exitoso! Redirigiendo...', 'success');
        
        // Redirigir después de 1.5 segundos
        setTimeout(() => {
            window.location.href = 'perfil.html';
        }, 1500);
        
    } catch (error) {
        console.error('Error:', error);
        
        if (error.name === 'TimeoutError') {
            mostrarAlerta('La petición tardó demasiado. Intenta nuevamente.');
        } else if (error.message.includes('Failed to fetch')) {
            mostrarAlerta('No se pudo conectar con el servidor.');
        } else {
            mostrarAlerta(error.message || 'Credenciales incorrectas.');
        }
    } finally {
        setearCargando(false);
    }
}

// ====================================
// TOGGLE CONTRASEÑA
// ====================================

function togglePassword() {
    const tipo = elementos.password.type === 'password' ? 'text' : 'password';
    elementos.password.type = tipo;
    
    const eyeOpen = elementos.togglePassword.querySelector('.eye-open');
    const eyeClosed = elementos.togglePassword.querySelector('.eye-closed');
    
    if (tipo === 'text') {
        eyeOpen.style.display = 'none';
        eyeClosed.style.display = 'block';
    } else {
        eyeOpen.style.display = 'block';
        eyeClosed.style.display = 'none';
    }
}

// ====================================
// INICIALIZACIÓN
// ====================================

function inicializar() {
    // Event listeners
    elementos.form.addEventListener('submit', handleSubmit);
    elementos.togglePassword.addEventListener('click', togglePassword);
    
    // Cargar usuario recordado
    cargarUsuarioRecordado();
    
    // Focus en primer campo
    if (!elementos.usuario.value) {
        elementos.usuario.focus();
    }
    
    console.log('Sistema de login inicializado');
}

// Iniciar cuando el DOM esté listo
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', inicializar);
} else {
    inicializar();
}

// ====================================
// API PÚBLICA (opcional)
// ====================================

window.LoginSystem = {
    logout: () => {
        sessionStorage.clear();
        localStorage.removeItem('rememberedUser');
        window.location.href = 'login.html';
    },
    isAuthenticated: () => {
        return sessionStorage.getItem('authToken') !== null;
    },
    getUser: () => {
        const userData = sessionStorage.getItem('userData');
        return userData ? JSON.parse(userData) : null;
    }
};