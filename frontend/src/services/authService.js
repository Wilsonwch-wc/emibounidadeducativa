const API_URL = `http://${window.location.hostname}:3001/api`;

class AuthService {
  // Guardar token y datos del usuario
  static setAuth(token, user) {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
  }

  // Obtener token
  static getToken() {
    return localStorage.getItem('token');
  }

  // Obtener usuario
  static getUser() {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
  }

  // Alias para compatibilidad
  static getCurrentUser() {
    return this.getUser();
  }

  // Alias para compatibilidad
  static getUserInfo() {
    return this.getUser();
  }

  // Verificar si está autenticado
  static isAuthenticated() {
    const token = this.getToken();
    const user = this.getUser();
    return token && user;
  }

  // Limpiar autenticación
  static clearAuth() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  }

  // Verificar token con el servidor
  static async verifyToken() {
    try {
      const token = this.getToken();
      if (!token) {
        return { ok: false, message: 'No hay token' };
      }

      const response = await fetch(`${API_URL}/auth/verify`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();
      
      if (data.ok) {
        // Actualizar datos del usuario en localStorage
        this.setAuth(token, data.user);
        return { ok: true, user: data.user };
      } else {
        this.clearAuth();
        return { ok: false, message: data.message };
      }
    } catch (error) {
      this.clearAuth();
      return { ok: false, message: 'Error de conexión' };
    }
  }

  // Login
  static async login(credentials) {
    try {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(credentials)
      });

      const data = await response.json();
      
      if (data.ok) {
        this.setAuth(data.token, data.user);
        return { ok: true, user: data.user };
      } else {
        return { ok: false, message: data.message };
      }
    } catch (error) {
      return { ok: false, message: 'Error de conexión' };
    }
  }

  // Solicitar recuperación de contraseña
  static async solicitarRecuperacion({ usuario, correo }) {
    try {
      const response = await fetch(`${API_URL}/auth/recuperar`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ usuario, correo })
      });
      const data = await response.json();
      return data;
    } catch (error) {
      return { ok: false, message: 'Error de conexión' };
    }
  }

  // Restablecer contraseña con token
  static async restablecerConToken({ token, nueva_password }) {
    try {
      const response = await fetch(`${API_URL}/auth/restablecer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, nueva_password })
      });
      const data = await response.json();
      return data;
    } catch (error) {
      return { ok: false, message: 'Error de conexión' };
    }
  }

  // Obtener perfil del usuario actual
  static async obtenerPerfil() {
    try {
      const token = this.getToken();
      const response = await fetch(`${API_URL}/auth/perfil`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await response.json();
      if (data.ok && data.user) {
        // Actualizar datos del usuario en localStorage
        this.setAuth(token, data.user);
      }
      return data;
    } catch (error) {
      return { ok: false, message: 'Error de conexión' };
    }
  }

  // Actualizar perfil del usuario actual
  static async actualizarPerfil({ nombre_completo, correo }) {
    try {
      const token = this.getToken();
      const response = await fetch(`${API_URL}/auth/perfil`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ nombre_completo, correo })
      });
      const data = await response.json();
      if (data.ok && data.user) {
        // Actualizar datos del usuario en localStorage
        this.setAuth(token, data.user);
      }
      return data;
    } catch (error) {
      return { ok: false, message: 'Error de conexión' };
    }
  }

  // Cambiar contraseña (usuario autenticado)
  static async cambiarPassword({ password_actual, password_nueva }) {
    try {
      const token = this.getToken();
      const response = await fetch(`${API_URL}/auth/cambiar-password`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ password_actual, password_nueva })
      });
      const data = await response.json();
      return data;
    } catch (error) {
      return { ok: false, message: 'Error de conexión' };
    }
  }

  // Logout
  static logout() {
    this.clearAuth();
  }
}

export default AuthService;

// Exportación nombrada para compatibilidad
export const authService = AuthService;