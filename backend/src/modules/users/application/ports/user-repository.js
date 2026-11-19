const PORT_METHODS = ['findByEmail', 'findById', 'create', 'verifyPassword', 'touchLogin', 'toPublic'];

function createUserRepositoryPort() {
  throw new Error('createUserRepositoryPort is a contract; implement in an adapter.');
}

module.exports = { PORT_METHODS, createUserRepositoryPort };
