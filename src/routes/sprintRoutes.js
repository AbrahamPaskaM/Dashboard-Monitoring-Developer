// routes/sprintRoutes.js
const express = require('express');
const router = express.Router();
const auth = require('../middlewares/authMiddleware');
const role = require('../middlewares/roleMiddleware');
const sprint = require('../controllers/sprintController');

// Semua endpoint sprint memerlukan autentikasi
router.use(auth);

router.get('/',    sprint.getAll);
router.get('/:id', sprint.getById);

// Hanya tech_lead yang bisa create/update/delete sprint
router.post('/',      role(['tech_lead']), sprint.create);
router.put('/:id',    role(['tech_lead']), sprint.update);
router.delete('/:id', role(['tech_lead']), sprint.delete);

module.exports = router;
