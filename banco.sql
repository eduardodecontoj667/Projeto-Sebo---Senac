DROP TABLE IF EXISTS livro_autor;
DROP TABLE IF EXISTS livro;
DROP TABLE IF EXISTS autor;
CREATE TABLE autor (
 id_autor SERIAL PRIMARY KEY,
 nome_autor VARCHAR(150) NOT NULL,
 descricao_autor TEXT
);
CREATE TABLE livro (
 id_livro SERIAL PRIMARY KEY,
 nome_livro VARCHAR(200) NOT NULL,
 preco NUMERIC(10, 2) NOT NULL CHECK (preco >= 0),
 estado VARCHAR(20) NOT NULL CHECK (estado IN ('Novo', 'Ótimo', 'Bom', 'Regular')),
 descricao TEXT,
 imagem_url VARCHAR(500)
);
CREATE TABLE livro_autor (
 id_livro INT NOT NULL REFERENCES livro (id_livro) ON DELETE CASCADE,
 id_autor INT NOT NULL REFERENCES autor (id_autor) ON DELETE CASCADE,
 PRIMARY KEY (id_livro, id_autor)
);
CREATE TABLE contato_user (
id_msg SERIAL PRIMARY KEY,
nome_user VARCHAR(150) NOT NULL,
email VARCHAR(300) NOT NULL,
telefone varchar(13),
mensagem varchar(500)
);
INSERT INTO autor (nome_autor, descricao_autor) VALUES
 ('Terry Pratchett', 'Autor britânico conhecido pela série Discworld.'),
 ('Neil Gaiman', 'Autor britânico de Sandman e Deuses Americanos.'),
 ('J. R. R. Tolkien', 'Autor de O Hobbit e O Senhor dos Anéis.'),
 ('Machado de Assis', 'Escritor brasileiro, fundador da Academia Brasileira de Letras.'),
 ('Clarice Lispector', 'Escritora brasileira de A Hora da Estrela.');
INSERT INTO livro (nome_livro, preco, estado, descricao, imagem_url) VALUES
 ('Bom Presságio', 39.90, 'Bom', 'Um anjo e um demônio tentam impedir o fim do mundo.', 'https://
 covers.openlibrary.org/b/isbn/9780060853976-L.jpg'),
 ('O Hobbit', 25.00, 'Regular', 'A aventura de Bilbo Bolseiro até a Montanha Solitária.', 'https:
 //covers.openlibrary.org/b/isbn/9780261102217-L.jpg'),
 ('Dom Casmurro', 18.50, 'Ótimo', 'Bentinho relembra sua vida e seu ciúme de Capitu.', NULL),
 ('Sandman: Prelúdios e Noturnos', 49.90, 'Ótimo', 'Morpheus, o Senhor dos Sonhos, busca
 recuperar seus objetos de poder.', NULL),
 ('Memórias Póstumas de Brás Cubas', 22.00, 'Bom', 'Um defunto autor narra a própria vida.',
 NULL),
 ('A Hora da Estrela', 15.00, 'Regular', 'A história de Macabéa, uma jovem nordestina no Rio de
 Janeiro.', NULL);
INSERT INTO livro_autor (id_livro, id_autor) VALUES
 (1, 1),
 (1, 2),
 (2, 3),
 (3, 4),
 (4, 2),
 (5, 4),
 (6, 5);
SELECT
 l.id_livro,
 l.nome_livro,
 l.preco,
 l.estado,
 l.descricao,
 l.imagem_url,
 STRING_AGG(a.nome_autor, ', ' ORDER BY a.nome_autor) AS autores
FROM livro l
LEFT JOIN livro_autor la ON la.id_livro = l.id_livro
LEFT JOIN autor a ON a.id_autor = la.id_autor
GROUP BY l.id_livro
ORDER BY l.id_livro;
