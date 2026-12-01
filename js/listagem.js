const container = document.getElementById("lista-livros");
const mensagemVazia = document.getElementById("mensagem-vazia");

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

function mostrarLivros() {
    const livros = buscarLivros();
    container.innerHTML = "";

    if (livros.length === 0) {
        mensagemVazia.hidden = false;
        return;
    }

    for (const livro of livros) {
        container.appendChild(criarCard(livro));
    }
}

mostrarLivros();
