// routes/taskRoutes.js
const express = require('express');
const router = express.Router();
const auth = require('../middlewares/authMiddleware');
const role = require('../middlewares/roleMiddleware');
const task = require('../controllers/taskController');

// Semua endpoint task memerlukan autentikasi
router.use(auth);

router.get('/',    task.getAll);
router.get('/:id', task.getById);

// tech_lead & developer bisa create/update task
router.post('/',   role(['tech_lead', 'developer']), task.create);
router.put('/:id', role(['tech_lead', 'developer']), task.update);

// Hanya tech_lead yang bisa delete task
router.delete('/:id', role(['tech_lead']), task.delete);

module.exports = router;
