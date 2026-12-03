require("dotenv").config();

const express = require("express");
const { Pool } = require("pg");

const app = express();
const pool = process.env.DATABASE_URL
    ? new Pool({ connectionString: process.env.DATABASE_URL })
    : new Pool();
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

async function sincronizarAutores(client, idLivro, autores) {
    await client.query("DELETE FROM livro_autor WHERE id_livro = $1", [idLivro]);

    for (const nomeAutor of autores) {
        let resultado = await client.query(
            "SELECT id_autor FROM autor WHERE nome_autor = $1",
            [nomeAutor]
        );

        let idAutor;
        if (resultado.rowCount === 0) {
            resultado = await client.query(
                "INSERT INTO autor (nome_autor) VALUES ($1) RETURNING id_autor",
                [nomeAutor]
            );
            idAutor = resultado.rows[0].id_autor;
        } else {
            idAutor = resultado.rows[0].id_autor;
        }

        await client.query(
            "INSERT INTO livro_autor (id_livro, id_autor) VALUES ($1, $2)",
            [idLivro, idAutor]
        );
    }
}

function consultaLivrosComAutores() {
    return `
        SELECT l.id_livro AS id,
               l.nome_livro AS titulo,
               COALESCE(
                   array_agg(a.nome_autor ORDER BY a.nome_autor)
                   FILTER (WHERE a.id_autor IS NOT NULL),
                   ARRAY[]::TEXT[]
               ) AS autores,
               l.preco::float8 AS preco,
               l.estado,
               regexp_replace(COALESCE(l.imagem_url, ''), '[\\r\\n[:space:]]+', '', 'g') AS "imagemUrl",
               COALESCE(l.descricao, '') AS descricao
        FROM livro l
        LEFT JOIN livro_autor la ON la.id_livro = l.id_livro
        LEFT JOIN autor a ON a.id_autor = la.id_autor
    `;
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
                consultaLivrosComAutores() +
                " WHERE l.nome_livro = $1 GROUP BY l.id_livro",
                [req.query.titulo.trim()]
            );

            if (resultado.rowCount === 0) {
                return res.status(404).json({ erro: "Livro não encontrado." });
            }
            return res.json(resultado.rows[0]);
        }

        const resultado = await pool.query(
            consultaLivrosComAutores() +
            " GROUP BY l.id_livro ORDER BY l.id_livro"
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
    const client = await pool.connect();
    try {
        await client.query("BEGIN");
        const resultado = await client.query(
            `INSERT INTO livro (nome_livro, preco, estado, imagem_url, descricao)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING id_livro AS id`,
            [livro.titulo, livro.preco, livro.estado, livro.imagemUrl, livro.descricao]
        );
        await sincronizarAutores(client, resultado.rows[0].id, livro.autores);
        await client.query("COMMIT");
        return res.status(201).json({
            id: resultado.rows[0].id,
            titulo: livro.titulo,
            autores: livro.autores,
            preco: livro.preco,
            estado: livro.estado,
            imagemUrl: livro.imagemUrl,
            descricao: livro.descricao
        });
    } catch (erro) {
        await client.query("ROLLBACK");
        return responderErroBanco(res, erro);
    } finally {
        client.release();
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
    const client = await pool.connect();
    try {
        await client.query("BEGIN");
        const resultado = await client.query(
            `UPDATE livro
             SET nome_livro = $1, preco = $2, estado = $3,
                 imagem_url = $4, descricao = $5
             WHERE id_livro = $6
             RETURNING id_livro AS id`,
            [
                livro.titulo,
                livro.preco,
                livro.estado,
                livro.imagemUrl,
                livro.descricao,
                req.params.id
            ]
        );

        if (resultado.rowCount === 0) {
            await client.query("ROLLBACK");
            return res.status(404).json({ erro: "Livro não encontrado." });
        }
        await sincronizarAutores(client, resultado.rows[0].id, livro.autores);
        await client.query("COMMIT");
        return res.json({
            id: resultado.rows[0].id,
            titulo: livro.titulo,
            autores: livro.autores,
            preco: livro.preco,
            estado: livro.estado,
            imagemUrl: livro.imagemUrl,
            descricao: livro.descricao
        });
    } catch (erro) {
        await client.query("ROLLBACK");
        return responderErroBanco(res, erro);
    } finally {
        client.release();
    }
});

app.delete("/api/livros", async function (req, res) {
    if (typeof req.query.titulo !== "string" || !req.query.titulo.trim()) {
        return res.status(400).json({ erro: "Informe o título do livro para excluir." });
    }

    const client = await pool.connect();
    try {
        await client.query("BEGIN");
        const resultado = await client.query(
            "SELECT id_livro FROM livro WHERE nome_livro = $1",
            [req.query.titulo.trim()]
        );
        if (resultado.rowCount === 0) {
            await client.query("ROLLBACK");
            return res.status(404).json({ erro: "Livro não encontrado." });
        }
        await client.query(
            "DELETE FROM livro_autor WHERE id_livro = $1",
            [resultado.rows[0].id_livro]
        );
        await client.query(
            "DELETE FROM livro WHERE id_livro = $1",
            [resultado.rows[0].id_livro]
        );
        await client.query("COMMIT");
        return res.status(204).send();
    } catch (erro) {
        await client.query("ROLLBACK");
        return responderErroBanco(res, erro);
    } finally {
        client.release();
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
            `INSERT INTO contato_user (nome_user, email, telefone, mensagem)
             VALUES ($1, $2, $3, $4)
             RETURNING id_msg AS id`,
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
