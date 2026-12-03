const form = document.getElementById("form-contato");
const botaoEnviar = form.querySelector('button[type="submit"]');

form.addEventListener("submit", async function (evento) {
    evento.preventDefault();

    const contato = {
        nome: document.getElementById("titulo").value.trim(),
        email: document.getElementById("email").value.trim(),
        telefone: document.getElementById("telefone").value.trim(),
        mensagem: document.getElementById("mensagem").value.trim()
    };

    botaoEnviar.disabled = true;

    try {
        const resposta = await fetch("/api/contatos", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(contato)
        });

        if (!resposta.ok) {
            throw new Error("A API respondeu com o status " + resposta.status);
        }

        form.reset();
        alert("Mensagem enviada com sucesso!");
    } catch (erro) {
        console.error("Erro ao enviar o contato:", erro);
        alert("Não foi possível enviar sua mensagem. Tente novamente mais tarde.");
    } finally {
        botaoEnviar.disabled = false;
    }
});
