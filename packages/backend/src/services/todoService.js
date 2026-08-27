const { v4: uuidv4 } = require("uuid");

let todos = [];

const VALID_PRIORITIES = ["low", "medium", "high"];

function getAll() {
  return todos;
}

function getById(id) {
  return todos.find((t) => t.id === id) || null;
}

function validatePriority(priority) {
  if (priority === undefined || priority === null) {
    return null; // Priority is optional, defaults to null for backward compatibility
  }
  if (typeof priority !== "string" || !VALID_PRIORITIES.includes(priority)) {
    throw new Error(
      `INVALID_PRIORITY: priority must be one of ${VALID_PRIORITIES.join(", ")}`,
    );
  }
  return priority;
}

function create(title, priority = null) {
  const todo = {
    id: uuidv4(),
    title,
    completed: false,
    priority: validatePriority(priority),
    createdAt: new Date().toISOString(),
  };
  todos.push(todo);
  return todo;
}

function update(id, changes) {
  const idx = todos.findIndex((t) => t.id === id);
  if (idx === -1) return null;

  // Validate priority if it's being changed
  if ("priority" in changes) {
    changes.priority = validatePriority(changes.priority);
  }

  todos[idx] = { ...todos[idx], ...changes, id };
  return todos[idx];
}

function remove(id) {
  const idx = todos.findIndex((t) => t.id === id);
  if (idx === -1) return false;
  todos.splice(idx, 1);
  return true;
}

// Reset for testing
function _reset() {
  todos = [];
}

module.exports = {
  getAll,
  getById,
  create,
  update,
  remove,
  _reset,
  validatePriority,
  VALID_PRIORITIES,
};
