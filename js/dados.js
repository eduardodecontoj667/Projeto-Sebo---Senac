const livrosIniciais = [
    {
        id: 1,
        titulo: "Bom Presságio",
        autores: ["Terry Pratchett", "Neil Gaiman"],
        preco: 39.9,
        estado: "Bom",
        descricao: "Um anjo e um demônio tentam impedir o fim do mundo.",
        imagemUrl: "https://covers.openlibrary.org/b/isbn/9780060853976-L.jpg"
    },
    {
        id: 2,
        titulo: "O Hobbit",
        autores: ["J. R. R. Tolkien"],
        preco: 25.0,
        estado: "Regular",
        descricao: "A aventura de Bilbo Bolseiro até a Montanha Solitária.",
        imagemUrl: "https://covers.openlibrary.org/b/isbn/9780261102217-L.jpg"
    },
    {
        id: 3,
        titulo: "Dom Casmurro",
        autores: ["Machado de Assis"],
        preco: 18.5,
        estado: "Ótimo",
        descricao: "Bentinho relembra sua vida e seu ciúme de Capitu.",
        imagemUrl: ""
    }
];

const IMAGEM_PADRAO =
    "data:image/svg+xml;charset=UTF-8," +
    encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="260">' +
        '<rect width="100%" height="100%" fill="#e0d6c8"/>' +
        '<text x="50%" y="50%" text-anchor="middle" fill="#6b5b53" ' +
        'font-family="Georgia" font-size="16">Sem capa</text></svg>'
    );

function buscarLivros() {
    const salvos = localStorage.getItem("livros");
    if (salvos) {
        return JSON.parse(salvos);
    }
    return livrosIniciais;
}

function salvarLivros(livros) {
    localStorage.setItem("livros", JSON.stringify(livros));
}
