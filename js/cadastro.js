const API_LIVROS = "/api/livros";

const formCadastro = document.getElementById("form-livro");
const formBusca = document.getElementById("form-buscar-livro");
const formEdicao = document.getElementById("form-editar-livro");
const formExclusao = document.getElementById("form-exclusao");
const mensagem = document.getElementById("mensagem");
const botaoBuscar = document.getElementById("botao-buscar-livro");
const botaoSalvarAlteracao = document.getElementById("botao-salvar-alteracao");
const botaoExcluir = document.getElementById("botao-excluir");
let idLivroEmEdicao = null;

function mostrarMensagem(texto) {
    mensagem.textContent = texto;
    mensagem.hidden = false;
}

async function requisitarApi(url, opcoes) {
    const resposta = await fetch(url, opcoes);
    const texto = await resposta.text();
    let dados = null;

    if (texto) {
        try {
            dados = JSON.parse(texto);
        } catch (erro) {
            if (resposta.ok) {
                throw new Error("A API retornou uma resposta que não é JSON.");
            }
            dados = { erro: texto };
        }
    }

    if (!resposta.ok) {
        const erroApi = dados && (dados.erro || dados.message);
        throw new Error(erroApi || "Erro na API (HTTP " + resposta.status + ").");
    }

    return dados;
}

function autoresDoCampo(valor) {
    return valor
        .split(",")
        .map(nome => nome.trim())
        .filter(nome => nome !== "");
}

function dadosDoCadastro() {
    return {
        titulo: document.getElementById("titulo").value.trim(),
        autores: autoresDoCampo(document.getElementById("autores").value),
        preco: Number(document.getElementById("preco").value),
        estado: document.getElementById("estado").value,
        imagemUrl: document.getElementById("imagemUrl").value.trim(),
        descricao: document.getElementById("descricao").value.trim()
    };
}


function dadosDaEdicao() {
    return {
        titulo: formEdicao.elements.titulo.value.trim(),
        autores: autoresDoCampo(formEdicao.elements.autores.value),
        preco: Number(formEdicao.elements.preco.value),
        estado: formEdicao.elements.estado.value,
        imagemUrl: formEdicao.elements.imagemUrl.value.trim(),
        descricao: formEdicao.elements.descricao.value.trim()
    };
}

formCadastro.addEventListener("submit", async function (evento) {
    evento.preventDefault();
    const botao = formCadastro.querySelector('button[type="submit"]');
    botao.disabled = true;

    try {
        const livro = dadosDoCadastro();
        await requisitarApi(API_LIVROS, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(livro)
        });

        formCadastro.reset();
        mostrarMensagem('Livro "' + livro.titulo + '" cadastrado com sucesso.');
    } catch (erro) {
        mostrarMensagem(erro.message);
    } finally {
        botao.disabled = false;
    }
});

botaoBuscar.addEventListener("click", async function () {
    if (!formBusca.reportValidity()) {
        return;
    }

    const titulo = document.getElementById("titulo-alteracao").value.trim();
    botaoBuscar.disabled = true;
    formEdicao.hidden = true;

    try {
        const resultado = await requisitarApi(
            API_LIVROS + "?titulo=" + encodeURIComponent(titulo),
            { method: "GET" }
        );
        const livro = Array.isArray(resultado)
            ? resultado.find(function (item) {
                return item && typeof item.titulo === "string" &&
                    item.titulo.toLocaleLowerCase() === titulo.toLocaleLowerCase();
            })
            : (resultado && resultado.livro ? resultado.livro : resultado);

        if (!livro || livro.id === undefined || livro.id === null) {
            throw new Error("A API não encontrou um livro com esse título.");
        }

        formEdicao.elements.titulo.value = livro.titulo;
        formEdicao.elements.autores.value = Array.isArray(livro.autores)
            ? livro.autores.join(", ")
            : (livro.autores || "");
        formEdicao.elements.preco.value = livro.preco;
        formEdicao.elements.estado.value = livro.estado;
        formEdicao.elements.imagemUrl.value = livro.imagemUrl || "";
        formEdicao.elements.descricao.value = livro.descricao || "";
        idLivroEmEdicao = livro.id;
        formEdicao.hidden = false;
        mostrarMensagem("Livro encontrado. Você pode alterar os campos.");
    } catch (erro) {
        idLivroEmEdicao = null;
        mostrarMensagem(erro.message);
    } finally {
        botaoBuscar.disabled = false;
    }
});

botaoSalvarAlteracao.addEventListener("click", async function () {
    if (idLivroEmEdicao === null || !formEdicao.reportValidity()) {
        if (idLivroEmEdicao === null) {
            mostrarMensagem("Busque um livro antes de salvar alterações.");
        }
        return;
    }

    botaoSalvarAlteracao.disabled = true;

    try {
        const livro = dadosDaEdicao();
        await requisitarApi(
            API_LIVROS + "/" + encodeURIComponent(idLivroEmEdicao),
            {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(livro)
            }
        );

        idLivroEmEdicao = null;
        formEdicao.reset();
        formEdicao.hidden = true;
        mostrarMensagem('Livro "' + livro.titulo + '" alterado com sucesso.');
    } catch (erro) {
        mostrarMensagem(erro.message);
    } finally {
        botaoSalvarAlteracao.disabled = false;
    }
});

botaoExcluir.addEventListener("click", async function () {
    if (!formExclusao.reportValidity()) {
        return;
    }

    const titulo = document.getElementById("titulo-exclusao").value.trim();
    if (!window.confirm('Deseja excluir o livro "' + titulo + '"?')) {
        return;
    }

    botaoExcluir.disabled = true;

    try {
        await requisitarApi(
            API_LIVROS + "?titulo=" + encodeURIComponent(titulo),
            { method: "DELETE" }
        );

        formExclusao.reset();
        mostrarMensagem('Livro "' + titulo + '" excluído com sucesso.');
    } catch (erro) {
        mostrarMensagem(erro.message);
    } finally {
        botaoExcluir.disabled = false;
    }
});
