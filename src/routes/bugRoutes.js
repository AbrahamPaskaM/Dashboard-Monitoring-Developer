// routes/bugRoutes.js
const express = require('express');
const router = express.Router();
const auth = require('../middlewares/authMiddleware');
const role = require('../middlewares/roleMiddleware');
const bug = require('../controllers/bugController');

// Semua endpoint bug memerlukan autentikasi
router.use(auth);

router.get('/',    bug.getAll);
router.get('/:id', bug.getById);
router.get('/:id/history', bug.getHistory);

// Hanya tech_lead & developer yang bisa create & update bug
router.post('/',   role(['tech_lead', 'developer']), bug.create);
router.put('/:id', role(['tech_lead', 'developer']), bug.update);

// Hanya tech_lead yang bisa delete bug
router.delete('/:id', role(['tech_lead']), bug.delete);

module.exports = router;
