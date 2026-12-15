// ============================================================
// services/usuarios.service.js — Lógica de negocio de Usuarios
// ============================================================
const bcrypt = require('bcryptjs');
const usuariosRepository = require('../repositories/usuarios.repository');
const produccionRepository = require('../repositories/produccion.repository');
const AppError = require('../utils/AppError');
const { SALT_ROUNDS, HTTP_STATUS } = require('../utils/constants');

class UsuariosService {
  /**
   * Obtiene todos los usuarios de la empresa del usuario logueado.
   * @param {number} empresa_id
   */
  async getAll(empresa_id) {
    if (empresa_id) return await usuariosRepository.findByEmpresa(empresa_id);
    return await usuariosRepository.findAll();
  }

  /**
   * Obtiene un usuario por ID.
   * Verifica que pertenezca a la misma empresa que el usuario logueado.
   * @param {number} id
   * @param {number} empresa_id
   */
  async getById(id, empresa_id) {
    const usuario = await usuariosRepository.findById(id);
    if (!usuario) {
      throw new AppError('Usuario no encontrado.', HTTP_STATUS.NOT_FOUND);
    }
    if (empresa_id && Number(usuario.empresa_id) !== Number(empresa_id)) {
      throw new AppError('No tienes permisos para acceder a este usuario.', HTTP_STATUS.FORBIDDEN);
    }
    return usuario;
  }

  /**
   * Registra un nuevo usuario con validación y encriptación de contraseña.
   * La empresa siempre se fija a la del usuario logueado.
   * @param {Object} userData
   * @param {number} empresa_id
   */
  async create(userData, empresa_id) {
    const { nombre, apellido, correo, password, departamento, rol } = userData;

    // ── Validación de campos obligatorios ──
    if (!nombre || !apellido || !correo || !password) {
      throw new AppError(
        'Los campos nombre, apellido, correo y password son obligatorios.',
        HTTP_STATUS.BAD_REQUEST
      );
    }

    // ── Validar formato de correo ──
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(correo)) {
      throw new AppError('El formato del correo electrónico no es válido.', HTTP_STATUS.BAD_REQUEST);
    }

    // ── Validar longitud de contraseña ──
    if (password.length < 6) {
      throw new AppError('La contraseña debe tener al menos 6 caracteres.', HTTP_STATUS.BAD_REQUEST);
    }

    // ── Verificar que el correo no esté registrado ──
    const existente = await usuariosRepository.findByCorreo(correo);
    if (existente) {
      throw new AppError('Ya existe un usuario registrado con ese correo.', HTTP_STATUS.CONFLICT);
    }

    // ── Resolver IDs (3FN) ──
    const rolFinal = rol || 'visor';
    const empresaObj = await produccionRepository.getEmpresaById(empresa_id);
    const empresaNombre = empresaObj ? empresaObj.nombre : '';
    const departamento_id = await usuariosRepository.findOrCreateDepartamento(departamento);
    const rol_id          = await usuariosRepository.getRolId(rolFinal);

    // ── Encriptar contraseña con bcryptjs ──
    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

    // ── Crear usuario en la BD (empresa fijada al usuario logueado) ──
    const nuevoUsuario = await usuariosRepository.create({
      nombre: nombre.trim(),
      apellido: apellido.trim(),
      correo: correo.toLowerCase().trim(),
      password: hashedPassword,
      empresa_id,
      departamento_id,
      rol_id
    });

    return { ...nuevoUsuario, empresa: empresaNombre, departamento: departamento || 'GENERAL', rol: rolFinal };
  }

  /**
   * Actualiza los datos de un usuario (sin contraseña).
   * @param {number} id
   * @param {Object} userData
   * @param {number} empresa_id
   */
  async update(id, userData, empresa_id) {
    // Verificar que existe y pertenece a la empresa
    await this.getById(id, empresa_id);

    // Si cambia el correo, verificar que no esté en uso por otro
    if (userData.correo) {
      const existente = await usuariosRepository.findByCorreo(userData.correo);
      if (existente && existente.id !== id) {
        throw new AppError('Ese correo ya está en uso por otro usuario.', HTTP_STATUS.CONFLICT);
      }
    }

    // ── Resolver IDs si vienen como texto (3FN) ──
    if (userData.departamento) {
      userData.departamento_id = await usuariosRepository.findOrCreateDepartamento(userData.departamento);
    }
    if (userData.rol) {
      userData.rol_id = await usuariosRepository.getRolId(userData.rol);
    }

    // Mantener la empresa del usuario (nunca se cambia entre empresas)
    userData.empresa_id = empresa_id;

    return await usuariosRepository.update(id, userData);
  }

  /**
   * Elimina un usuario (solo si pertenece a la empresa del logueado).
   * @param {number} id
   * @param {number} empresa_id
   */
  async delete(id, empresa_id) {
    await this.getById(id, empresa_id);
    return await usuariosRepository.delete(id);
  }
}

module.exports = new UsuariosService();
