const form = document.getElementById("form-livro");
const mensagem = document.getElementById("mensagem");

form.addEventListener("submit", function (evento) {
    evento.preventDefault();

    const livros = buscarLivros();

    const novoLivro = {
        id: livros.length > 0 ? Math.max(...livros.map(l => l.id)) + 1 : 1,
        titulo: document.getElementById("titulo").value.trim(),
        autores: document.getElementById("autores").value
            .split(",")
            .map(nome => nome.trim())
            .filter(nome => nome !== ""),
        preco: Number(document.getElementById("preco").value),
        estado: document.getElementById("estado").value,
        descricao: document.getElementById("descricao").value.trim(),
        imagemUrl: document.getElementById("imagemUrl").value.trim()
    };

    livros.push(novoLivro);
    salvarLivros(livros);

    form.reset();
    mensagem.textContent = "Livro \"" + novoLivro.titulo + "\" cadastrado com sucesso!";
    mensagem.hidden = false;
});
