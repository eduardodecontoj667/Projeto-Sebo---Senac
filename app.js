const express = require("express");
const { Pool } = require("pg");

if (!process.env.DATABASE_URL) {
    throw new Error("Defina a variável de ambiente DATABASE_URL para conectar ao PostgreSQL.");
}

const app = express();
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const estadosValidos = ["Novo", "Ótimo", "Bom", "Regular"];
const porta = Number(process.env.PORT) || 3000;

app.use(express.json());

function normalizarLivro(dados) {
    if (!dados || typeof dados !== "object" || Array.isArray(dados)) {
        return { erro: "Envie os dados do livro em formato JSON." };
    }

    const titulo = typeof dados.titulo === "string" ? dados.titulo.trim() : "";
    const autores = Array.isArray(dados.autores)
        ? dados.autores.map(function (autor) {
            return typeof autor === "string" ? autor.trim() : "";
        }).filter(Boolean)
        : [];
    const preco = Number(dados.preco);
    const estado = typeof dados.estado === "string" ? dados.estado : "";
    const imagemUrl = typeof dados.imagemUrl === "string" ? dados.imagemUrl.trim() : "";
    const descricao = typeof dados.descricao === "string" ? dados.descricao.trim() : "";

    if (!titulo || titulo.length > 255) {
        return { erro: "Informe um título com até 255 caracteres." };
    }
    if (autores.length === 0) {
        return { erro: "Informe ao menos um autor." };
    }
    if (!Number.isFinite(preco) || preco < 0) {
        return { erro: "Informe um preço válido, igual ou maior que zero." };
    }
    if (!estadosValidos.includes(estado)) {
        return { erro: "Selecione um estado de conservação válido." };
    }

    return {
        livro: { titulo, autores, preco, estado, imagemUrl, descricao }
    };
}

function responderErroBanco(res, erro) {
    console.error("Erro na operação com o banco de dados:", erro);
    if (erro.code === "23505") {
        return res.status(409).json({ erro: "Já existe um livro com esse título." });
    }
    return res.status(500).json({ erro: "Erro interno ao acessar o banco de dados." });
}

function validarContato(dados) {
    if (!dados || typeof dados !== "object" || Array.isArray(dados)) {
        return { erro: "Envie os dados do contato em formato JSON." };
    }

    const contato = {
        nome: typeof dados.nome === "string" ? dados.nome.trim() : "",
        email: typeof dados.email === "string" ? dados.email.trim() : "",
        telefone: typeof dados.telefone === "string" ? dados.telefone.trim() : "",
        mensagem: typeof dados.mensagem === "string" ? dados.mensagem.trim() : ""
    };

    if (
        !contato.nome ||
        !contato.email ||
        !contato.telefone ||
        !contato.mensagem ||
        contato.nome.length > 120 ||
        contato.email.length > 254 ||
        contato.telefone.length > 30 ||
        contato.mensagem.length > 5000 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contato.email)
    ) {
        return { erro: "Verifique os dados do contato e tente novamente." };
    }

    return { contato };
}

app.get("/api/livros", async function (req, res) {
    try {
        if (req.query.titulo !== undefined) {
            if (typeof req.query.titulo !== "string" || !req.query.titulo.trim()) {
                return res.status(400).json({ erro: "Informe um título válido." });
            }

            const resultado = await pool.query(
                `SELECT id, titulo, autores, preco::float8 AS preco, estado,
                        imagem_url AS "imagemUrl", descricao
                 FROM livros
                 WHERE titulo = $1`,
                [req.query.titulo.trim()]
            );

            if (resultado.rowCount === 0) {
                return res.status(404).json({ erro: "Livro não encontrado." });
            }
            return res.json(resultado.rows[0]);
        }

        const resultado = await pool.query(
            `SELECT id, titulo, autores, preco::float8 AS preco, estado,
                    imagem_url AS "imagemUrl", descricao
             FROM livros
             ORDER BY id`
        );
        return res.json(resultado.rows);
    } catch (erro) {
        return responderErroBanco(res, erro);
    }
});

app.post("/api/livros", async function (req, res) {
    const validacao = normalizarLivro(req.body);
    if (validacao.erro) {
        return res.status(400).json({ erro: validacao.erro });
    }

    const livro = validacao.livro;
    try {
        const resultado = await pool.query(
            `INSERT INTO livros (titulo, autores, preco, estado, imagem_url, descricao)
             VALUES ($1, $2, $3, $4, $5, $6)
             RETURNING id, titulo, autores, preco::float8 AS preco, estado,
                       imagem_url AS "imagemUrl", descricao`,
            [livro.titulo, livro.autores, livro.preco, livro.estado, livro.imagemUrl, livro.descricao]
        );
        return res.status(201).json(resultado.rows[0]);
    } catch (erro) {
        return responderErroBanco(res, erro);
    }
});

app.put("/api/livros/:id", async function (req, res) {
    if (!/^\d+$/.test(req.params.id)) {
        return res.status(400).json({ erro: "O identificador do livro é inválido." });
    }

    const validacao = normalizarLivro(req.body);
    if (validacao.erro) {
        return res.status(400).json({ erro: validacao.erro });
    }

    const livro = validacao.livro;
    try {
        const resultado = await pool.query(
            `UPDATE livros
             SET titulo = $1, autores = $2, preco = $3, estado = $4,
                 imagem_url = $5, descricao = $6
             WHERE id = $7
             RETURNING id, titulo, autores, preco::float8 AS preco, estado,
                       imagem_url AS "imagemUrl", descricao`,
            [
                livro.titulo,
                livro.autores,
                livro.preco,
                livro.estado,
                livro.imagemUrl,
                livro.descricao,
                req.params.id
            ]
        );

        if (resultado.rowCount === 0) {
            return res.status(404).json({ erro: "Livro não encontrado." });
        }
        return res.json(resultado.rows[0]);
    } catch (erro) {
        return responderErroBanco(res, erro);
    }
});

app.delete("/api/livros", async function (req, res) {
    if (typeof req.query.titulo !== "string" || !req.query.titulo.trim()) {
        return res.status(400).json({ erro: "Informe o título do livro para excluir." });
    }

    try {
        const resultado = await pool.query(
            "DELETE FROM livros WHERE titulo = $1 RETURNING id",
            [req.query.titulo.trim()]
        );
        if (resultado.rowCount === 0) {
            return res.status(404).json({ erro: "Livro não encontrado." });
        }
        return res.status(204).send();
    } catch (erro) {
        return responderErroBanco(res, erro);
    }
});

app.post("/api/contatos", async function (req, res) {
    const validacao = validarContato(req.body);
    if (validacao.erro) {
        return res.status(400).json({ erro: validacao.erro });
    }

    const contato = validacao.contato;
    try {
        const resultado = await pool.query(
            `INSERT INTO contatos (nome, email, telefone, mensagem)
             VALUES ($1, $2, $3, $4)
             RETURNING id, criado_em AS "criadoEm"`,
            [contato.nome, contato.email, contato.telefone, contato.mensagem]
        );
        return res.status(201).json(resultado.rows[0]);
    } catch (erro) {
        return responderErroBanco(res, erro);
    }
});

app.use("/api", function (req, res) {
    return res.status(404).json({ erro: "Rota da API não encontrada." });
});

app.use(express.static(__dirname));

async function iniciarServidor() {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS livros (
            id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
            titulo VARCHAR(255) NOT NULL UNIQUE,
            autores TEXT[] NOT NULL,
            preco NUMERIC(10, 2) NOT NULL CHECK (preco >= 0),
            estado VARCHAR(20) NOT NULL CHECK (estado IN ('Novo', 'Ótimo', 'Bom', 'Regular')),
            imagem_url TEXT NOT NULL DEFAULT '',
            descricao TEXT NOT NULL DEFAULT ''
        )
    `);
    await pool.query(`
        CREATE TABLE IF NOT EXISTS contatos (
            id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
            nome VARCHAR(120) NOT NULL,
            email VARCHAR(254) NOT NULL,
            telefone VARCHAR(30) NOT NULL,
            mensagem VARCHAR(5000) NOT NULL,
            criado_em TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
        )
    `);

    app.listen(porta, function () {
        console.log("Servidor e API disponíveis em http://localhost:" + porta);
    });
}

iniciarServidor().catch(function (erro) {
    console.error("Não foi possível iniciar o servidor ou preparar o PostgreSQL:", erro);
    pool.end().finally(function () {
        process.exitCode = 1;
    });
});
