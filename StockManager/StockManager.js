// Importa o módulo para ler, criar, editar, renomear e apagar arquivos e pastas no sistema operacional.
const fs = require("fs");

// Importa o módulo para montar, resolver e normalizar caminhos de arquivos e pastas de forma compatível entre sistemas (como Windows e Linux/macOS), sem depender de barras fixas (/ ou \).
const path = require("path");

class StockManager {

    // Construtor
    constructor(filePath = "products.json") {
        this.filePath = path.resolve(filePath);

        // Cria o arquivo caso ele não exista.
        if (!fs.existsSync(this.filePath)) {
            this.saveData({
                products: [],
                movements: []
            });
        }
    }

    // Leitura e Armazenamento dos Produtos (JSON)
    // Lê os produtos e o histórico do JSON.
    readData() {
        // Lê o arquivo JSON.
        const data = fs.readFileSync(this.filePath, "utf8");

        // Transforma em objeto o conteúdo.
        const content = JSON.parse(data);

        // Compatibilidade com o formato antigo, que era apenas uma lista.
        // Transforma conteúdo armazenado do formato antigo para o novo.
        if (Array.isArray(content)) {
            return {
                products: content,
                movements: []
            };
        }

        return content;
    }

    // Salvar os produtos e o histórico no JSON.
    saveData(data) {
        fs.writeFileSync(
            this.filePath,
            JSON.stringify(data, null, 4)
        );
    }

    // Validação de Produtos.
    validateProduct(product) {

        if (!product || typeof product !== "object" || Array.isArray(product)) {
            throw new Error("Produto inválido.");
        }

        if (!Number.isInteger(product.id) || product.id <= 0) {
            throw new Error("O ID deve ser um número inteiro positivo.");
        }

        if (typeof product.name !== "string" || product.name.trim().length <= 3) {
            throw new Error("O nome deve possuir mais de 3 caracteres.");
        }

        if (typeof product.category !== "string" || !product.category.trim()) {
            throw new Error("A categoria é obrigatória.");
        }

        if (typeof product.price !== "number" ||
            !Number.isFinite(product.price) || product.price <= 0) {
            throw new Error("O preço deve ser um número positivo.");
        }

        if (!Number.isInteger(product.quantity) || product.quantity < 0) {
            throw new Error("A quantidade deve ser um inteiro não negativo.");
        }

        if (!Number.isInteger(product.minQuantity) || product.minQuantity < 0) {
            throw new Error("A quantidade mínima deve ser um inteiro não negativo.");
        }
    }

    // Construção de Produtos.
    addProduct(product) {

        this.validateProduct(product);

        const data = this.readData();

        // Verifica se o ID já existe.
        if (data.products.some(item => item.id === product.id)) {
            throw new Error("Já existe um produto com esse ID.");
        }

        // Cria uma cópia com nome e categoria sem espaços extras.
        const newProduct = {
            id: product.id,
            name: product.name.trim(),
            category: product.category.trim(),
            price: product.price,
            quantity: product.quantity,
            minQuantity: product.minQuantity
        };

        data.products.push(newProduct);

        // Registra o cadastro no histórico.
        this.registerMovement(
            data,
            newProduct,
            "CADASTRO",
            newProduct.quantity,
            0,
            newProduct.quantity
        );

        this.saveData(data);

        return newProduct;
    }

    // Consulta dos Produtos.

    // ID.
    // Busca um produto pelo ID.
    getProduct(id) {

        const data = this.readData();

        return data.products.find(product => product.id === id) || null;
    }

    // Pegar todos os produtos.
    getAllProducts() {

        const data = this.readData();

        return data.products;
    }

    // Consulta a quantidade atual de um produto.
    getStock(id) {

        const product = this.getProduct(id);

        if (!product) {
            throw new Error("Produto não encontrado.");
        }

        return product.quantity;
    }

    // Update & Delete.

    // Update.
    // Atualiza os dados de um produto.
    updateProduct(id, updates) {

        const data = this.readData();

        const product = data.products.find(item => item.id === id);

        if (!product) {
            throw new Error("Produto não encontrado.");
        }

        if (!updates || typeof updates !== "object" || Array.isArray(updates)) {
            throw new Error("Dados de atualização inválidos.");
        }

        // Não permite alterar o ID.
        if (updates.id !== undefined) {
            throw new Error("Não é permitido alterar o ID.");
        }

        // Atualiza somente os campos informados.
        if (updates.name !== undefined) {
            product.name = updates.name;
        }

        if (updates.category !== undefined) {
            product.category = updates.category;
        }

        if (updates.price !== undefined) {
            product.price = updates.price;
        }

        if (updates.quantity !== undefined) {
            product.quantity = updates.quantity;
        }

        if (updates.minQuantity !== undefined) {
            product.minQuantity = updates.minQuantity;
        }

        this.validateProduct(product);

        product.name = product.name.trim();
        product.category = product.category.trim();

        this.saveData(data);

        return product;
    }

    // Delete.
    // Exclui um produto.
    deleteProduct(id) {

        const data = this.readData();

        // Encontra posição do produto na lista JSON começando a partir do 0.
        const index = data.products.findIndex(item => item.id === id);

        if (index === -1) {
            return false;
        }

        const product = data.products[index];

        // Registra a exclusão no histórico.
        this.registerMovement(
            data,
            product,
            "EXCLUSAO",
            product.quantity,
            product.quantity,
            0
        );

        data.products.splice(index, 1);

        this.saveData(data);

        return true;
    }

    // Movimentações de Estoque.

    // Adiciona unidades ao estoque.
    addStock(id, quantity) {

        if (!Number.isInteger(quantity) || quantity <= 0) {
            throw new Error("A quantidade adicionada deve ser um inteiro positivo.");
        }

        const data = this.readData();

        const product = data.products.find(item => item.id === id);

        if (!product) {
            throw new Error("Produto não encontrado.");
        }

        const previousQuantity = product.quantity;

        product.quantity += quantity;

        // Registra a entrada no histórico.
        this.registerMovement(
            data,
            product,
            "ENTRADA",
            quantity,
            previousQuantity,
            product.quantity
        );

        this.saveData(data);

        return product;
    }

    // Remove unidades do estoque.
    removeStock(id, quantity) {

        if (!Number.isInteger(quantity) || quantity <= 0) {
            throw new Error("A quantidade removida deve ser um inteiro positivo.");
        }

        const data = this.readData();

        const product = data.products.find(item => item.id === id);

        if (!product) {
            throw new Error("Produto não encontrado.");
        }

        if (product.quantity < quantity) {
            throw new Error("Estoque insuficiente.");
        }

        const previousQuantity = product.quantity;

        product.quantity -= quantity;

        // Registra a saída no histórico.
        this.registerMovement(
            data,
            product,
            "SAIDA",
            quantity,
            previousQuantity,
            product.quantity
        );

        this.saveData(data);

        return product;
    }

    // Filtros de Estoque.

    // Retorna produtos com estoque igual ou abaixo do mínimo.
    getLowStock() {

        const data = this.readData();

        return data.products.filter(
            product => product.quantity <= product.minQuantity
        );
    }

    // Retorna produtos sem unidades disponíveis.
    getOutOfStock() {

        const data = this.readData();

        return data.products.filter(
            product => product.quantity === 0
        );
    }

    // Filtra produtos por categoria.
    filterByCategory(category) {

        if (typeof category !== "string" || !category.trim()) {
            throw new Error("Categoria inválida.");
        }

        const data = this.readData();

        return data.products.filter(
            product => product.category.toLowerCase() === category.trim().toLowerCase()
        );
    }

    // Histórico de Movimentações.

    // Registra uma movimentação.
    registerMovement(data, product, type, quantity, previous, current) {

        data.movements.push({
            productId: product.id,
            productName: product.name,
            type: type,
            quantity: quantity,
            previousQuantity: previous,
            currentQuantity: current,
            date: new Date().toISOString()
        });
    }

    // Retorna o histórico completo ou de um produto.
    getMovementHistory(productId) {

        const data = this.readData();

        if (productId === undefined) {
            return data.movements;
        }

        return data.movements.filter(
            movement => movement.productId === productId
        );
    }
}

module.exports = StockManager;