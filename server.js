import express from "express";
import cors from "cors";
import mysql from "mysql2/promise";
import bcrypt from "bcrypt";

const app = express();
const PORT = 3000;

// MIDDLEWARES
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// CONFIGURACIÓN DE BASE DE DATOS
const dbConfig = {
    host: "localhost",
    user: "root",
    password: "",
    database: "proyecto",
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
};

const pool = mysql.createPool(dbConfig);

pool.getConnection()
    .then(connection => {
        console.log("✓ Conexión exitosa a la base de datos");
        connection.release();
    })
    .catch(error => {
        console.error("✗ Error al conectar a la base de datos:", error);
    });

// ENDPOINT DE REGISTRO DE USUARIOS
app.post("/api/auth/registro", async (req, res) => {
    try {
        const { usuario, email, password, nombre } = req.body;

        if (!usuario || !email || !password || !nombre) {
            return res.status(400).json({ 
                message: "Todos los campos son obligatorios" 
            });
        }

        if (password.length < 6) {
            return res.status(400).json({ 
                message: "La contraseña debe tener al menos 6 caracteres" 
            });
        }

        const [existentes] = await pool.execute(
            "SELECT * FROM usuarios WHERE usuario = ? OR email = ?",
            [usuario, email]
        );

        if (existentes.length > 0) {
            return res.status(409).json({ 
                message: "El usuario o email ya está registrado" 
            });
        }

        const passwordHash = await bcrypt.hash(password, 10);

        const query = `INSERT INTO usuarios (usuario, email, password, nombre) VALUES (?, ?, ?, ?)`;

        const [result] = await pool.execute(query, [usuario, email, passwordHash, nombre]);

        return res.status(201).json({
            message: "Usuario registrado exitosamente",
            user: {
                id: result.insertId,
                usuario: usuario,
                nombre: nombre,
                email: email
            }
        });

    } catch (error) {
        console.error("Error en registro:", error);
        return res.status(500).json({ 
            message: "Error al registrar el usuario" 
        });
    }
});

// ENDPOINT DE LOGIN
app.post("/api/auth/login", async (req, res) => {
    try {
        const { usuario, password } = req.body;

        if (!usuario || !password) {
            return res.status(400).json({ 
                message: "Usuario y contraseña son requeridos" 
            });
        }

        const [usuarios] = await pool.execute(
            "SELECT * FROM usuarios WHERE usuario = ? OR email = ?",
            [usuario, usuario]
        );

        if (usuarios.length === 0) {
            return res.status(401).json({ 
                message: "Credenciales incorrectas" 
            });
        }

        const user = usuarios[0];

        const passwordValido = await bcrypt.compare(password, user.password);

        if (!passwordValido) {
            return res.status(401).json({ 
                message: "Credenciales incorrectas" 
            });
        }

        const token = "token-" + Date.now() + "-" + Math.random().toString(36).substr(2, 9);

        return res.json({
            message: "Login exitoso",
            token: token,
            user: {
                id: user.id,
                usuario: user.usuario,
                nombre: user.nombre,
                email: user.email
            }
        });

    } catch (error) {
        console.error("Error en login:", error);
        return res.status(500).json({ 
            message: "Error en el servidor" 
        });
    }
});

// ENDPOINT DE REGISTRO DE EMPLEADOS
app.post("/api/registrar", async (req, res) => {
    try {
        const { identificacion, nombre, cargo, telefono, direccion } = req.body;

        if (!identificacion || !nombre || !cargo || !telefono || !direccion) {
            return res.status(400).json({ 
                mensaje: "Todos los campos son obligatorios" 
            });
        }

        const query = `INSERT INTO empleados (identificacion, nombre, cargo, telefono, direccion) VALUES (?, ?, ?, ?, ?)`;

        const [result] = await pool.execute(query, [identificacion, nombre, cargo, telefono, direccion]);

        return res.status(201).json({ 
            mensaje: "Empleado registrado exitosamente",
            id: result.insertId
        });

    } catch (error) {
        console.error("Error al registrar empleado:", error);

        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ 
                mensaje: "Ya existe un empleado con esa identificación" 
            });
        }

        return res.status(500).json({ 
            mensaje: "Error al registrar el empleado" 
        });
    }
});

// INICIAR SERVIDOR
app.listen(PORT, () => {
    console.log("=====================================");
    console.log(`✓ Servidor corriendo en http://localhost:${PORT}`);
    console.log("=====================================");
    console.log("Rutas disponibles:");
    console.log(`  • Registro usuario: POST http://localhost:${PORT}/api/auth/registro`);
    console.log(`  • Login:            POST http://localhost:${PORT}/api/auth/login`);
    console.log(`  • Registrar empleado: POST http://localhost:${PORT}/api/registrar`);
    console.log("=====================================");
});
