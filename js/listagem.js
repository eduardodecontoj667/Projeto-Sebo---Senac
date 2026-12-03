const container = document.getElementById("lista-livros");
const mensagemVazia = document.getElementById("mensagem-vazia");
const IMAGEM_PADRAO =
    "data:image/svg+xml;charset=UTF-8," +
    encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="260">' +
        '<rect width="100%" height="100%" fill="#e0d6c8"/>' +
        '<text x="50%" y="50%" text-anchor="middle" fill="#6b5b53" ' +
        'font-family="Georgia" font-size="16">Sem capa</text></svg>'
    );
    
function formatarPreco(valor) {
    return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function criarCard(livro) {
    const card = document.createElement("article");
    card.className = "card";

    const img = document.createElement("img");
    img.src = livro.imagemUrl || IMAGEM_PADRAO;
    img.alt = "Capa de " + livro.titulo;
    img.onerror = function () {
        img.onerror = null;
        img.src = IMAGEM_PADRAO;
    };

    const corpo = document.createElement("div");
    corpo.className = "card-corpo";

    const titulo = document.createElement("h3");
    titulo.className = "card-titulo";
    titulo.textContent = livro.titulo;

    const autores = document.createElement("p");
    autores.className = "card-autores";
    autores.textContent = livro.autores.join(", ");

    const estado = document.createElement("span");
    estado.className = "card-estado";
    estado.textContent = livro.estado;

    const preco = document.createElement("p");
    preco.className = "card-preco";
    preco.textContent = formatarPreco(livro.preco);

    corpo.append(titulo, autores, estado, preco);
    card.append(img, corpo);
    return card;
}

async function mostrarLivros() {
    container.innerHTML = "";
    mensagemVazia.hidden = true;

    try {
        const resposta = await fetch("/api/livros");
        const livros = await resposta.json();
        if (!resposta.ok) {
            throw new Error(livros.erro || "Falha ao carregar os livros.");
        }

        if (!Array.isArray(livros)) {
            throw new Error("A API retornou uma lista de livros inválida.");
        }

        if (livros.length === 0) {
            mensagemVazia.textContent = "Nenhum livro cadastrado.";
            mensagemVazia.hidden = false;
            return;
        }

        for (const livro of livros) {
            container.appendChild(criarCard(livro));
        }
    } catch (erro) {
        console.error("Erro ao carregar livros:", erro);
        mensagemVazia.textContent = "Não foi possível carregar os livros.";
        mensagemVazia.hidden = false;
    }
}

mostrarLivros();
